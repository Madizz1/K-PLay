require("../src/config/load-env")();

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const test = require("node:test");
const {
  BUCKET_NAME,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  getStorageClient
} = require("../src/storage/s3");

const storageConfigured = [
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_ENDPOINT_URL_S3",
  "AWS_REGION"
].every((name) => Boolean(process.env[name]));

test("Object Storage uploads, verifies, downloads, and deletes a test file", {
  skip: !storageConfigured && "Neon Object Storage environment variables are not configured."
}, async () => {
  const client = getStorageClient();
  const key = `integration-test/${randomUUID()}.png`;
  const body = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 75, 80, 76, 65, 89]);
  let uploaded = false;

  try {
    await client.send(new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: "image/png"
    }));
    uploaded = true;

    const metadata = await client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    assert.equal(metadata.ContentLength, body.length);
    assert.equal(metadata.ContentType, "image/png");

    const downloaded = await client.send(new GetObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    assert.deepEqual(Buffer.from(await downloaded.Body.transformToByteArray()), body);

    await client.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    uploaded = false;
    await assert.rejects(
      client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: key })),
      (error) => error.name === "NotFound" || error.$metadata?.httpStatusCode === 404
    );
  } finally {
    if (uploaded) {
      await client.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    }
  }
});
