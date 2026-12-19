import crypto from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from '@/i18n/routing';

export const ADMIN_SESSION_COOKIE = 'admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 1 day

let fallbackDevSecret: string | null = null;

function getSessionSecret(): string {
    const secret = process.env.SECRET_KEY;
    const isUsable = Boolean(secret && secret.length >= 16 && secret !== 'dev-secret-key-change-in-production');

    if (process.env.NODE_ENV === 'production') {
        if (!isUsable) {
            throw new Error('SECRET_KEY must be set to a strong value (16+ chars) in production.');
        }
        return secret as string;
    }

    if (isUsable) {
        return secret as string;
    }

    if (!fallbackDevSecret) {
        fallbackDevSecret = crypto.randomBytes(32).toString('hex');
    }
    return fallbackDevSecret;
}

function signPayload(payload: string): string {
    return crypto
        .createHmac('sha256', getSessionSecret())
        .update(payload)
        .digest('base64url');
}

export function createAdminSessionToken(username: string): string {
    const expiresAt = Date.now() + SESSION_TTL_MS;
    const payload = Buffer.from(JSON.stringify({ u: username, exp: expiresAt })).toString('base64url');
    const signature = signPayload(payload);
    return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
    if (!token) return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;

    const [payload, signature] = parts;
    if (!payload || !signature) return false;

    const expectedSig = signPayload(payload);
    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSig);

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return false;
    }

    try {
        const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
            u?: string;
            exp?: number;
        };
        if (!decoded.u || typeof decoded.exp !== 'number') {
            return false;
        }
        return decoded.exp > Date.now();
    } catch {
        return false;
    }
}

export async function verifyAdminAuth(): Promise<boolean> {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE);
    return verifyAdminSessionToken(session?.value);
}

export async function requireAdminAuth(locale: string): Promise<void> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        redirect({ href: '/admin/login', locale });
    }
}
