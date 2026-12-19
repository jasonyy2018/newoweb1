'use server';

import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from '@/i18n/routing';
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from '@/lib/auth';

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 5000;

type AttemptRecord = { count: number; resetAt: number };
const loginAttempts = new Map<string, AttemptRecord>();

function safeEqual(a: string, b: string): boolean {
    // Hash both values first so the comparison time never leaks input length.
    const hashA = crypto.createHash('sha256').update(a).digest();
    const hashB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
}

async function getClientIp(): Promise<string> {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return h.get('x-real-ip') || 'unknown';
}

function pruneAttempts(now: number) {
    if (loginAttempts.size < MAX_TRACKED_KEYS) return;
    for (const [key, record] of loginAttempts) {
        if (record.resetAt <= now) loginAttempts.delete(key);
    }
}

function checkRateLimit(key: string): { blocked: boolean; retryAfterMinutes: number } {
    const now = Date.now();
    pruneAttempts(now);
    const record = loginAttempts.get(key);
    if (!record || record.resetAt <= now) return { blocked: false, retryAfterMinutes: 0 };
    if (record.count >= MAX_ATTEMPTS) {
        return { blocked: true, retryAfterMinutes: Math.ceil((record.resetAt - now) / 60000) };
    }
    return { blocked: false, retryAfterMinutes: 0 };
}

function recordFailure(key: string) {
    const now = Date.now();
    const record = loginAttempts.get(key);
    if (!record || record.resetAt <= now) {
        loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
        record.count += 1;
    }
}

export async function adminLogin(formData: FormData, locale: string) {
    void locale;
    const username = ((formData.get('username') as string) || '').trim();
    const password = (formData.get('password') as string) || '';

    const ip = await getClientIp();
    const rateKey = `${ip}:${username.toLowerCase()}`;
    const rate = checkRateLimit(rateKey);
    if (rate.blocked) {
        return {
            success: false,
            error: `Too many failed attempts. Please try again in ${rate.retryAfterMinutes} minute(s).`,
        };
    }

    const adminUser = process.env.ADMIN_USERNAME;
    const adminPass = process.env.ADMIN_PASSWORD;

    if (!adminUser || !adminPass) {
        return { success: false, error: 'Admin credentials are not configured on the server.' };
    }

    if (safeEqual(username, adminUser) && safeEqual(password, adminPass)) {
        loginAttempts.delete(rateKey);
        const token = createAdminSessionToken(adminUser);
        (await cookies()).set(ADMIN_SESSION_COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24, // 1 day
            path: '/',
        });
        return { success: true };
    }

    recordFailure(rateKey);
    return { success: false, error: 'Invalid credentials' };
}

export async function adminLogout(locale: string) {
    (await cookies()).delete(ADMIN_SESSION_COOKIE);
    redirect({ href: '/admin/login', locale });
}
