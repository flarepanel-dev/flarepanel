// The Webflow access token is kept only in an AES-GCM encrypted, HttpOnly
// cookie that expires after an hour. Nothing is stored on the server.

export interface Session {
  csrf: string;
  exp: number;
  token: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export function randomToken(bytes = 24): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function importKey(secret: string): Promise<CryptoKey> {
  const raw = fromBase64Url(secret.replace(/=+$/, ''));
  if (raw.length !== 32) {
    throw new Error('COOKIE_KEY must be 32 bytes, base64 encoded');
  }
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function seal(session: Session, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await importKey(secret),
    encoder.encode(JSON.stringify(session))
  );
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(data))}`;
}

export async function unseal(
  value: string | undefined,
  secret: string
): Promise<Session | null> {
  if (!value) {
    return null;
  }
  const [iv, data] = value.split('.');
  if (!(iv && data)) {
    return null;
  }
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64Url(iv) },
      await importKey(secret),
      fromBase64Url(data)
    );
    const session = JSON.parse(decoder.decode(plain)) as Session;
    return session.exp > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      return rest.join('=');
    }
  }
  return undefined;
}

export function cookie(name: string, value: string, maxAge: number): string {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
