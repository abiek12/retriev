const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array => {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};

const deriveKey = async (
  secret: string,
  usage: ("encrypt" | "decrypt")[],
): Promise<CryptoKey> => {
  if (!secret) {
    throw new Error("Encryption key is required");
  }

  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey(
    "raw",
    digest,
    { name: "AES-GCM" },
    false,
    usage,
  );
};

/** Encrypts a value using the existing AES-256-GCM storage format. */
export const encrypt = async (
  value: string,
  secret: string,
): Promise<string> => {
  const key = await deriveKey(secret, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const ciphertextAndTag = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: AUTH_TAG_LENGTH * 8 },
      key,
      encoder.encode(value),
    ),
  );
  const ciphertext = ciphertextAndTag.slice(0, -AUTH_TAG_LENGTH);
  const authTag = ciphertextAndTag.slice(-AUTH_TAG_LENGTH);

  return [toBase64(iv), toBase64(authTag), toBase64(ciphertext)].join(":");
};

/** Decrypts values written by the API's previous AES-256-GCM helper. */
export const decrypt = async (
  value: string,
  secret: string,
): Promise<string> => {
  const parts = value.split(":");
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    throw new Error("Invalid encrypted value");
  }

  const [ivValue, authTagValue, ciphertextValue] = parts;
  if (!ivValue || !authTagValue || ciphertextValue === undefined) {
    throw new Error("Invalid encrypted value");
  }

  const iv = fromBase64(ivValue);
  const authTag = fromBase64(authTagValue);
  const ciphertext = fromBase64(ciphertextValue);

  if (iv.length !== IV_LENGTH) {
    throw new Error("Invalid initialization vector");
  }

  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error("Invalid authentication tag");
  }

  const key = await deriveKey(secret, ["decrypt"]);
  const ciphertextAndTag = new Uint8Array(ciphertext.length + authTag.length);
  ciphertextAndTag.set(ciphertext);
  ciphertextAndTag.set(authTag, ciphertext.length);

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: AUTH_TAG_LENGTH * 8 },
    key,
    ciphertextAndTag,
  );

  return decoder.decode(plaintext);
};
