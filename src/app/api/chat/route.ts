import { NextRequest, NextResponse } from 'next/server';
import { getAiChatRuntimeConfig } from '@/lib/ai-chat/config';
import { requestMaxKbChat, type MaxKbChatMessage } from '@/lib/ai-chat/maxkb';

export const dynamic = 'force-dynamic';

const MAX_MESSAGES = 20;
const MAX_CONTENT_CHARS = 4000;
const MAX_TOTAL_CHARS = 16000;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return req.headers.get('x-real-ip') || 'unknown';
}

function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    if (attempts.size > 5000) {
        for (const [key, record] of attempts) {
            if (record.resetAt <= now) attempts.delete(key);
        }
    }
    const record = attempts.get(ip);
    if (!record || record.resetAt <= now) {
        attempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return true;
    }
    if (record.count >= RATE_LIMIT) return false;
    record.count += 1;
    return true;
}

function parseMessages(payload: unknown): MaxKbChatMessage[] | null {
    if (!payload || typeof payload !== 'object') return null;
    const raw = (payload as { messages?: unknown }).messages;
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) return null;

    let totalChars = 0;
    const messages: MaxKbChatMessage[] = [];
    for (const item of raw) {
        if (!item || typeof item !== 'object') return null;
        const role = (item as { role?: unknown }).role;
        const content = (item as { content?: unknown }).content;
        if (role !== 'user' && role !== 'assistant') return null;
        if (typeof content !== 'string') return null;
        const trimmed = content.trim();
        if (!trimmed || trimmed.length > MAX_CONTENT_CHARS) return null;
        totalChars += trimmed.length;
        messages.push({ role, content: trimmed });
    }
    if (totalChars > MAX_TOTAL_CHARS) return null;
    if (messages[messages.length - 1].role !== 'user') return null;
    return messages;
}

export async function POST(req: NextRequest) {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
        return NextResponse.json(
            { success: false, code: 'rate_limit', error: '发送过于频繁，请稍后再试' },
            { status: 429 }
        );
    }

    let payload: unknown;
    try {
        payload = await req.json();
    } catch {
        return NextResponse.json(
            { success: false, code: 'invalid_request', error: '请求格式不正确' },
            { status: 400 }
        );
    }

    const messages = parseMessages(payload);
    if (!messages) {
        return NextResponse.json(
            { success: false, code: 'invalid_request', error: '消息内容无效或过长' },
            { status: 400 }
        );
    }

    const config = await getAiChatRuntimeConfig();
    const result = await requestMaxKbChat(config, messages);
    if (!result.ok) {
        return NextResponse.json(
            { success: false, code: result.code, error: result.message },
            { status: result.status }
        );
    }

    return NextResponse.json({ success: true, reply: result.reply }, { headers: { 'Cache-Control': 'no-store' } });
}
