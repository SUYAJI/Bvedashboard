// Identities. Every agent holds an Ed25519 key, made by the browser's own Web Crypto, and is known
// by a did:key identifier that is that key's public half. The keys of this demonstration's members
// are derived from the world's seed, which is what makes the same seed give the same signatures.
// A real member's key would be generated on their device and never leave it.
const PKCS8_ED25519 = [
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
];
const MULTICODEC_ED25519 = [0xed, 0x01];
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const text = new TextEncoder();

function toBase58(bytes: Uint8Array): string {
  let value = 0n;
  for (const byte of bytes) value = value * 256n + BigInt(byte);
  let out = '';
  for (; value > 0n; value /= 58n) out = BASE58[Number(value % 58n)] + out;
  return out;
}

function fromBase58(encoded: string): Uint8Array<ArrayBuffer> {
  let value = 0n;
  for (const char of encoded) value = value * 58n + BigInt(BASE58.indexOf(char));
  const bytes: number[] = [];
  for (; value > 0n; value /= 256n) bytes.unshift(Number(value % 256n));
  return Uint8Array.from(bytes);
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const fromBase64Url = (encoded: string) =>
  Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));

interface Key {
  did: string;
  /** Missing in a browser without Ed25519: the agent still has an identifier and signs nothing. */
  secret: CryptoKey | null;
}

const didOf = (publicKey: Uint8Array) =>
  `did:key:z${toBase58(Uint8Array.from([...MULTICODEC_ED25519, ...publicKey]))}`;

async function deriveKey(seed: number, agentId: string): Promise<Key> {
  const material = new Uint8Array(
    await crypto.subtle.digest('SHA-256', text.encode(`blue-voice/${seed}/${agentId}`)),
  );
  try {
    const pkcs8 = Uint8Array.from([...PKCS8_ED25519, ...material]);
    const secret = await crypto.subtle.importKey('pkcs8', pkcs8, 'Ed25519', true, ['sign']);
    const { x } = await crypto.subtle.exportKey('jwk', secret);
    return { did: didOf(fromBase64Url(x!)), secret };
  } catch {
    // Browsers older than 2025 have no Ed25519. Everything else still runs, unsigned.
    return { did: didOf(material), secret: null };
  }
}

export interface Keyring {
  /** The identifier of an agent. */
  did(agentId: string): Promise<string>;
  /** An agent's signature over a text. */
  sign(agentId: string, message: string): Promise<string>;
}

const keyrings = new Map<number, Keyring>();

/** The keys of one world. Each is derived on first use and kept. */
export function keyringFor(seed: number): Keyring {
  const known = keyrings.get(seed);
  if (known) return known;
  const keys = new Map<string, Promise<Key>>();
  const keyOf = (agentId: string) => {
    if (!keys.has(agentId)) keys.set(agentId, deriveKey(seed, agentId));
    return keys.get(agentId)!;
  };
  const keyring: Keyring = {
    did: async (agentId) => (await keyOf(agentId)).did,
    sign: async (agentId, message) => {
      const { secret } = await keyOf(agentId);
      if (!secret) return '';
      return toBase64Url(new Uint8Array(await crypto.subtle.sign('Ed25519', secret, text.encode(message))));
    },
  };
  keyrings.set(seed, keyring);
  return keyring;
}

/** Whether a signature over a text was made by the key an identifier names. Needs no keyring. */
export async function verify(did: string, message: string, signature: string): Promise<boolean> {
  const bytes = did.startsWith('did:key:z') ? fromBase58(did.slice(9)) : new Uint8Array();
  if (bytes.length !== 34 || bytes[0] !== MULTICODEC_ED25519[0] || bytes[1] !== MULTICODEC_ED25519[1])
    return false;
  try {
    const key = await crypto.subtle.importKey('raw', bytes.slice(2), 'Ed25519', false, ['verify']);
    return await crypto.subtle.verify('Ed25519', key, fromBase64Url(signature), text.encode(message));
  } catch {
    return false;
  }
}
