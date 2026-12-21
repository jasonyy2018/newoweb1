import { NextRequest } from 'next/server';
import { getAiChatRuntimeConfig, isValidBaseUrl } from '@/lib/ai-chat/config';

export const dynamic = 'force-dynamic';

const EXCLUDED_REQUEST_HEADERS = new Set([
    'host',
    'connection',
    'content-length',
    'accept-encoding',
    'x-forwarded-host',
    'x-forwarded-proto',
    'x-forwarded-for',
]);

const EXCLUDED_RESPONSE_HEADERS = new Set([
    'content-encoding',
    'content-length',
    'transfer-encoding',
    'connection',
    'keep-alive',
    'set-cookie',
]);

async function proxyRequest(
    req: NextRequest,
    context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
    const { path } = await context.params;
    const segments = (path || []).filter((segment) => segment && segment !== '.' && segment !== '..');
    if (segments.length === 0) {
        return new Response('Not found', { status: 404 });
    }

    const config = await getAiChatRuntimeConfig();
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    if (!baseUrl || !isValidBaseUrl(baseUrl)) {
        return new Response('MaxKB service is not configured', { status: 503 });
    }

    const target = `${baseUrl}/chat/${segments.map((s) => encodeURIComponent(s)).join('/')}${req.nextUrl.search}`;
    const headers = new Headers();
    req.headers.forEach((value, key) => {
        if (!EXCLUDED_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value);
    });
    headers.set('accept-encoding', 'identity');

    const method = req.method.toUpperCase();
    let body: ArrayBuffer | undefined;
    if (method !== 'GET' && method !== 'HEAD') {
        try {
            body = await req.arrayBuffer();
        } catch {
            body = undefined;
        }
    }

    try {
        const upstream = await fetch(target, {
            method,
            headers,
            body,
            redirect: 'manual',
            signal: AbortSignal.timeout(30000),
        });

        const responseHeaders = new Headers();
        upstream.headers.forEach((value, key) => {
            if (!EXCLUDED_RESPONSE_HEADERS.has(key.toLowerCase())) {
                responseHeaders.set(key, value);
            }
        });

        const location = upstream.headers.get('location');
        if (location) {
            try {
                const baseOrigin = new URL(baseUrl).origin;
                const resolved = new URL(location, target);
                if (resolved.origin === baseOrigin) {
                    responseHeaders.set('location', `${resolved.pathname}${resolved.search}${resolved.hash}`);
                }
            } catch {
                // Keep the original location header if it cannot be parsed
            }
        }

        return new Response(upstream.body, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers: responseHeaders,
        });
    } catch (error) {
        console.error('[chat-proxy] Upstream request failed:', error instanceof Error ? error.message : error);
        return new Response('MaxKB upstream unavailable', { status: 502 });
    }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const HEAD = proxyRequest;
export const OPTIONS = proxyRequest;
