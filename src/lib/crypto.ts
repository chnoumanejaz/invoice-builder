/**
 * Password-based encryption for everything the app stores.
 * PBKDF2 stretches the password into an AES-256-GCM key; GCM also detects a
 * wrong key or altered data, so there is no separate password hash to steal.
 */
export interface SealedVault {
  v: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

/** A derived key, kept as base64 so a tab can remember it across reloads. */
export interface VaultKey {
  raw: string;
  salt: string;
  iterations: number;
}

const ITERATIONS = 600_000;
export const MIN_PASSWORD_LENGTH = 4;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  // Chunked: spreading a large array into one call overflows the stack.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

export async function deriveKey(
  password: string,
  salt = toBase64(crypto.getRandomValues(new Uint8Array(16))),
  iterations = ITERATIONS,
): Promise<VaultKey> {
  // NFKC: the same accented password typed on another keyboard still matches.
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromBase64(salt), iterations },
    material,
    256,
  );
  return { raw: toBase64(new Uint8Array(bits)), salt, iterations };
}

const importAesKey = (key: VaultKey) =>
  crypto.subtle.importKey("raw", fromBase64(key.raw), "AES-GCM", false, ["encrypt", "decrypt"]);

export async function seal(key: VaultKey, text: string): Promise<SealedVault> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await importAesKey(key),
    encoder.encode(text),
  );
  return {
    v: 1,
    iterations: key.iterations,
    salt: key.salt,
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data)),
  };
}

/** Returns null when the key is wrong or the data was altered. */
export async function open(key: VaultKey, vault: SealedVault): Promise<string | null> {
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(vault.iv) },
      await importAesKey(key),
      fromBase64(vault.data),
    );
    return decoder.decode(plain);
  } catch {
    return null;
  }
}
