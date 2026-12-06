import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PBKDF2_PREFIX = "pbkdf2_sha256";
const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function legacySha256Hex(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(hashBuffer));
}

async function derivePbkdf2Hex(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derivedHex = await derivePbkdf2Hex(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${toHex(salt)}$${derivedHex}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith(`${PBKDF2_PREFIX}$`)) {
    const parts = storedHash.split("$");
    if (parts.length !== 4) return { valid: false, needsRehash: false };
    const iterations = Number(parts[1]);
    if (!Number.isFinite(iterations) || iterations <= 0) return { valid: false, needsRehash: false };
    const salt = fromHex(parts[2]);
    const expectedHex = parts[3];
    const derivedHex = await derivePbkdf2Hex(password, salt, iterations);
    return {
      valid: timingSafeEqual(derivedHex, expectedHex),
      needsRehash: iterations < PBKDF2_ITERATIONS,
    };
  }

  // Backward-compatible fallback for legacy unsalted SHA-256 hashes
  const legacyHex = await legacySha256Hex(password);
  const valid = timingSafeEqual(legacyHex, storedHash);
  return { valid, needsRehash: valid };
}

export function generateCryptographicPassword(length = 32): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(bytes[i] % chars.length);
  }
  return password;
}

export async function findAuthUserByEmail(
  supabaseAdmin: ReturnType<typeof createClient>,
  email: string,
): Promise<{ user: { id: string; email?: string | null } | null; error: string | null }> {
  const targetEmail = email.toLowerCase();
  const perPage = 200;
  const maxPages = 100;
  let page = 1;

  for (let i = 0; i < maxPages; i++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error) return { user: null, error: error.message };

    const users = data?.users ?? [];
    const found = users.find((u) => u.email?.toLowerCase() === targetEmail) ?? null;
    if (found) return { user: found, error: null };

    const nextPage = data?.nextPage;
    if (!nextPage || nextPage === page || users.length === 0) break;
    page = nextPage;
  }

  return { user: null, error: null };
}
