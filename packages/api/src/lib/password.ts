/**
 * Verify PBKDF2 password hashes using Web Crypto API.
 * Compatible with Cloudflare Workers (max 100k iterations).
 *
 * Django 5.x hashes use 1.2M iterations which exceed this limit.
 * Use scripts/rehash-password.mjs to downgrade existing hashes to 100k
 * before deploying.
 *
 * Supports: pbkdf2_sha256, pbkdf2_sha1
 * Format: <algorithm>$<iterations>$<salt>$<hash>
 */
export async function verifyPasswordHash(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4) return false;

  const algorithm = parts[0];
  const hashAlg = algorithm === "pbkdf2_sha1" ? "SHA-1" : "SHA-256";
  if (algorithm !== "pbkdf2_sha256" && algorithm !== "pbkdf2_sha1") {
    return false;
  }

  const iterations = parseInt(parts[1], 10);
  const decodedSalt = base64Decode(parts[2]);
  const saltBytes =
    decodedSalt && decodedSalt.length === 12
      ? decodedSalt
      : new TextEncoder().encode(parts[2]);
  const expectedHash = base64Decode(parts[3]);
  if (isNaN(iterations) || iterations < 1 || saltBytes.length === 0 || !expectedHash) return false;

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: hashAlg,
    },
    keyMaterial,
    expectedHash.byteLength * 8
  );

  return constantTimeEqual(new Uint8Array(derived), expectedHash);
}

/** Hash a password for storage (PBKDF2-SHA256, 600k iterations). Used by signup and staff invite. */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 600000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  const hashB64 = btoa(String.fromCharCode(...new Uint8Array(derived)));
  const saltB64 = btoa(String.fromCharCode(...salt));
  return `pbkdf2_sha256$600000$${saltB64}$${hashB64}`;
}

function base64Decode(str: string): Uint8Array | null {
  try {
    let s = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad = s.length % 4;
    if (pad) s += "=".repeat(4 - pad);
    const binary = atob(s);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
