export const SESSION_COOKIE_NAME = "hisabkhata_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function getSessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET environment variable must be set (minimum 16 characters).");
    }
    return new TextEncoder().encode("hisabkhata-local-dev-secret-key-change-in-prod-32chars");
  }
  return new TextEncoder().encode(secret);
}
