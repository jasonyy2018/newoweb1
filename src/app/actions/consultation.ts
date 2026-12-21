'use server';

import prisma from '@/lib/prisma/client';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { verifyAdminAuth } from '@/lib/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_STATUSES = new Set(['pending', 'processed', 'archived']);

const SUBMIT_MAX_PER_WINDOW = 5;
const SUBMIT_WINDOW_MS = 10 * 60 * 1000;
const submitAttempts = new Map<string, { count: number; resetAt: number }>();

type SubmitErrorCode = 'validation' | 'rate_limit' | 'privacy' | 'captcha' | 'server';

export interface SubmitConsultationResult {
    success: boolean;
    error?: string;
    code?: SubmitErrorCode;
}

function revalidateConsultations() {
    for (const locale of ['zh', 'en', 'ja']) {
        revalidatePath(`/${locale}/admin`);
        revalidatePath(`/${locale}/admin/consultations`);
    }
}

async function getClientIp(): Promise<string> {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return h.get('x-real-ip') || 'unknown';
}

function checkSubmitRateLimit(ip: string): boolean {
    const now = Date.now();
    const record = submitAttempts.get(ip);
    if (!record || record.resetAt <= now) {
        submitAttempts.set(ip, { count: 1, resetAt: now + SUBMIT_WINDOW_MS });
        return true;
    }
    if (record.count >= SUBMIT_MAX_PER_WINDOW) {
        return false;
    }
    record.count += 1;
    return true;
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) return true; // Captcha is optional until configured.
    if (!token) return false;

    try {
        const body = new URLSearchParams({ secret, response: token, remoteip: ip });
        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            body,
            signal: AbortSignal.timeout(5000),
        });
        const data = (await res.json()) as { success?: boolean };
        return data.success === true;
    } catch (error) {
        console.error('Turnstile verification failed:', error);
        return false;
    }
}

async function notifyWebhook(payload: Record<string, unknown>) {
    const url = process.env.CONSULTATION_WEBHOOK_URL;
    if (!url) return;

    try {
        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(5000),
        });
    } catch (error) {
        // Notification failure must never fail the visitor's submission.
        console.error('Consultation webhook failed:', error);
    }
}

export async function submitConsultation(formData: FormData): Promise<SubmitConsultationResult> {
    const name = ((formData.get('name') as string) || '').trim();
    const email = ((formData.get('email') as string) || '').trim();
    const company = ((formData.get('company') as string) || '').trim() || null;
    const phone = ((formData.get('phone') as string) || '').trim() || null;
    const service = ((formData.get('service') as string) || '').trim() || null;
    const message = ((formData.get('message') as string) || '').trim() || null;
    const honeypot = ((formData.get('website') as string) || '').trim();

    // Honeypot: bots fill hidden fields; pretend success and drop silently.
    if (honeypot) {
        return { success: true };
    }

    const privacyAccepted = formData.get('privacy') === 'on' || formData.get('privacy') === 'true';
    if (!privacyAccepted) {
        return { success: false, code: 'privacy', error: 'Privacy consent is required' };
    }

    if (!name || name.length > 100) {
        return { success: false, code: 'validation', error: 'Invalid name' };
    }
    if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
        return { success: false, code: 'validation', error: 'Invalid email' };
    }
    if ((company && company.length > 200) || (phone && phone.length > 50) || (service && service.length > 100)) {
        return { success: false, code: 'validation', error: 'Input exceeds maximum length' };
    }
    if (message && message.length > 5000) {
        return { success: false, code: 'validation', error: 'Message is too long' };
    }

    const ip = await getClientIp();
    if (!checkSubmitRateLimit(ip)) {
        return { success: false, code: 'rate_limit', error: 'Too many submissions' };
    }

    const captchaToken = (formData.get('cf-turnstile-response') as string) || '';
    if (!(await verifyTurnstile(captchaToken, ip))) {
        return { success: false, code: 'captcha', error: 'Captcha verification failed' };
    }

    try {
        const created = await prisma.consultation.create({
            data: {
                name,
                email,
                company,
                phone,
                service,
                message,
            },
        });

        revalidateConsultations();
        void notifyWebhook({
            event: 'consultation.created',
            id: created.id,
            name,
            email,
            company,
            phone,
            service,
            message,
            createdAt: created.createdAt,
        });

        return { success: true };
    } catch (error) {
        console.error('Failed to submit consultation:', error);
        return { success: false, code: 'server', error: 'Database error' };
    }
}

export async function updateConsultationStatus(id: number, status: string) {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }
    if (!Number.isInteger(id) || id <= 0 || !ALLOWED_STATUSES.has(status)) {
        return { success: false, error: 'Invalid parameters' };
    }

    try {
        await prisma.consultation.update({
            where: { id },
            data: { status },
        });

        revalidateConsultations();
        return { success: true };
    } catch (error) {
        console.error('Failed to update consultation status:', error);
        return { success: false, error: 'Database error' };
    }
}

export async function deleteConsultation(id: number) {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }
    if (!Number.isInteger(id) || id <= 0) {
        return { success: false, error: 'Invalid consultation ID' };
    }

    try {
        await prisma.consultation.delete({
            where: { id },
        });

        revalidateConsultations();
        return { success: true };
    } catch (error) {
        console.error('Failed to delete consultation:', error);
        return { success: false, error: 'Database error' };
    }
}
