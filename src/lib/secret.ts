import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

// AES-256-GCM needs a key of exactly 32 bytes.
const keyOf = (secret: string) => createHash("sha256").update(secret).digest();

/** Only opens again with the same secret and context. */
export function encrypt(text: string, secret: string, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function decrypt(value: string, secret: string, context: string) {
  const bytes = Buffer.from(value, "base64url");
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      keyOf(secret),
      bytes.subarray(0, 12),
      { authTagLength: 16 },
    );
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return (
      decipher.update(bytes.subarray(28), undefined, "utf8") +
      decipher.final("utf8")
    );
  } catch {
    return null;
  }
}
