const express = require("express");
const multer = require("multer");
const { randomUUID } = require("node:crypto");
const pool = require("../db");
const { authenticateToken } = require("../middleware/auth");
const {
  BUCKET_NAME,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  getStorageClient
} = require("../storage/s3");

const router = express.Router();
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedTypes = new Map([
  ["image/jpeg", { extension: "jpg", matches: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", matches: (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: "webp", matches: (bytes) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }]
]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 0 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error("Only JPEG, PNG, and WebP image files are supported.");
      error.status = 415;
      return callback(error);
    }
    return callback(null, true);
  }
});

function isMissingObject(error) {
  return error.name === "NotFound" || error.$metadata?.httpStatusCode === 404;
}

function validateUploadId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid upload identifier." });
  }
  return next();
}

router.post("/", authenticateToken, upload.single("file"), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'A file is required in the "file" field.' });
  }

  const fileType = allowedTypes.get(req.file.mimetype);
  if (!fileType.matches(req.file.buffer)) {
    return res.status(415).json({ success: false, message: "File content does not match a supported image type." });
  }

  const id = randomUUID();
  const objectKey = `${id}.${fileType.extension}`;
  let objectStored = false;

  try {
    const storage = getStorageClient();
    await storage.send(new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: objectKey,
      Body: req.file.buffer,
      ContentLength: req.file.size,
      ContentType: req.file.mimetype
    }));
    objectStored = true;

    await pool.query(
      `INSERT INTO user_uploads (id, user_id, object_key, content_type, size_bytes)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, req.user.id, objectKey, req.file.mimetype, req.file.size]
    );

    return res.status(201).json({
      success: true,
      upload: { id, contentType: req.file.mimetype, sizeBytes: req.file.size }
    });
  } catch (error) {
    if (objectStored) {
      try {
        await getStorageClient().send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: objectKey }));
      } catch (cleanupError) {
        console.error("Failed to clean up an unlinked upload:", cleanupError.name);
      }
    }
    return next(error);
  }
});

router.get("/:id/metadata", authenticateToken, validateUploadId, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, object_key, content_type, size_bytes, created_at
       FROM user_uploads WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Upload not found." });
    }

    const record = result.rows[0];
    const metadata = await getStorageClient().send(new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: record.object_key
    }));
    return res.json({
      success: true,
      upload: {
        id: record.id,
        contentType: record.content_type,
        sizeBytes: Number(record.size_bytes),
        storedSizeBytes: Number(metadata.ContentLength),
        lastModified: metadata.LastModified,
        createdAt: record.created_at
      }
    });
  } catch (error) {
    if (isMissingObject(error)) {
      return res.status(404).json({ success: false, message: "Upload file is unavailable." });
    }
    return next(error);
  }
});

router.get("/:id", authenticateToken, validateUploadId, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT object_key, content_type FROM user_uploads WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id]
    );
    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Upload not found." });
    }

    const record = result.rows[0];
    const object = await getStorageClient().send(new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: record.object_key
    }));
    if (!object.Body) {
      return res.status(404).json({ success: false, message: "Upload file is unavailable." });
    }

    const bytes = await object.Body.transformToByteArray();
    res.set({
      "Content-Type": record.content_type,
      "Content-Disposition": `attachment; filename="upload-${req.params.id}"`,
      "Content-Length": String(bytes.length),
      "Cache-Control": "private, no-store"
    });
    return res.send(Buffer.from(bytes));
  } catch (error) {
    if (isMissingObject(error)) {
      return res.status(404).json({ success: false, message: "Upload file is unavailable." });
    }
    return next(error);
  }
});

module.exports = router;
