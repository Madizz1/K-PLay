require("../src/config/load-env")();

const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const test = require("node:test");
const {
  BUCKET_NAME,
  DeleteObjectCommand,
  getStorageClient
} = require("../src/storage/s3");

if (!process.env.JWT_ACCESS_SECRET || Buffer.byteLength(process.env.JWT_ACCESS_SECRET) < 32) {
  process.env.JWT_ACCESS_SECRET = randomBytes(32).toString("hex");
}

const servicesConfigured = Boolean(process.env.DATABASE_URL) && [
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_ENDPOINT_URL_S3",
  "AWS_REGION"
].every((name) => Boolean(process.env[name]));

const png = Buffer.from([
  137, 80, 78, 71, 13, 10, 26, 10,
  0, 0, 0, 13, 73, 72, 68, 82,
  0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0,
  31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84,
  8, 215, 99, 248, 207, 192, 240, 31, 0, 5, 0, 1, 255,
  137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130
]);

test("Authenticated upload API checks metadata and downloads a private test image", {
  skip: !servicesConfigured && "PostgreSQL or Neon Object Storage environment variables are not configured."
}, async () => {
  const pool = require("../src/db");
  const createApp = require("../src/app");
  const server = createApp().listen(0, "127.0.0.1");
  const email = `upload-test-${randomUUID()}@example.invalid`;
  let userId;
  let uploadId;
  let uploadKey;

  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const registration = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: randomBytes(18).toString("hex"), displayName: "Upload integration test" })
    });
    assert.equal(registration.status, 201);
    const registered = await registration.json();
    userId = registered.user.id;

    const unauthenticated = await fetch(`${baseUrl}/api/uploads`, { method: "POST" });
    assert.equal(unauthenticated.status, 401);

    const form = new FormData();
    form.append("file", new Blob([png], { type: "image/png" }), "test.png");
    const uploaded = await fetch(`${baseUrl}/api/uploads`, {
      method: "POST",
      headers: { Authorization: `Bearer ${registered.accessToken}` },
      body: form
    });
    assert.equal(uploaded.status, 201);
    const uploadResult = await uploaded.json();
    uploadId = uploadResult.upload.id;

    const record = await pool.query(
      "SELECT object_key FROM user_uploads WHERE id = $1 AND user_id = $2",
      [uploadId, userId]
    );
    uploadKey = record.rows[0]?.object_key;

    const metadataResponse = await fetch(`${baseUrl}/api/uploads/${uploadId}/metadata`, {
      headers: { Authorization: `Bearer ${registered.accessToken}` }
    });
    assert.equal(metadataResponse.status, 200);
    const metadata = await metadataResponse.json();
    assert.equal(metadata.upload.contentType, "image/png");
    assert.equal(metadata.upload.sizeBytes, png.length);
    assert.equal(metadata.upload.storedSizeBytes, png.length);

    const download = await fetch(`${baseUrl}/api/uploads/${uploadId}`, {
      headers: { Authorization: `Bearer ${registered.accessToken}` }
    });
    assert.equal(download.status, 200);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), png);
  } finally {
    if (!uploadKey && uploadId && userId) {
      const record = await pool.query(
        "SELECT object_key FROM user_uploads WHERE id = $1 AND user_id = $2",
        [uploadId, userId]
      );
      uploadKey = record.rows[0]?.object_key;
    }
    if (uploadKey) {
      await getStorageClient().send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: uploadKey }));
    }
    if (userId) {
      await pool.query("DELETE FROM users WHERE id = $1", [userId]);
    }
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    await pool.end();
  }
});
