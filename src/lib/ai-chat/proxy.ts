import type { NextRequest } from 'next/server';
import { getAiChatRuntimeConfig, isValidBaseUrl } from './config';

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

function describeErrorCause(error: unknown): string {
    if (!error || typeof error !== 'object' || !('cause' in error)) return '';
    const cause = (error as { cause?: unknown }).cause;
    if (!cause || typeof cause !== 'object') return '';
    const record = cause as { code?: unknown; message?: unknown };
    const code = typeof record.code === 'string' ? record.code : '';
    const message = typeof record.message === 'string' ? record.message : '';
    if (code && message) return `${code}: ${message}`;
    return code || message;
}

function sanitizeSetCookie(cookie: string, isHttps: boolean): string {
    let value = cookie.replace(/;\s*Domain=[^;]*/gi, '');
    if (!isHttps) value = value.replace(/;\s*Secure/gi, '');
    return value;
}

function isRetryableNetworkError(error: unknown): boolean {
    if (!(error instanceof Error)) return false;
    if (error.name === 'TimeoutError' || error.name === 'AbortError') return false;
    const cause = describeErrorCause(error);
    return /ECONNRESET|ECONNREFUSED|UND_ERR_SOCKET|UND_ERR_CONNECT|EPIPE|ETIMEDOUT|EAI_AGAIN|socket/i.test(
        `${error.message} ${cause}`
    );
}

async function fetchWithRetry(url: string, init: RequestInit, attempts: number): Promise<Response> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            return await fetch(url, init);
        } catch (error) {
            lastError = error;
            if (attempt >= attempts || !isRetryableNetworkError(error)) break;
            await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
        }
    }
    throw lastError;
}

export async function proxyAiChatRequest(
    req: NextRequest,
    pathSegments: string[],
    upstreamBasePath: string
): Promise<Response> {
    const segments = (pathSegments || []).filter((segment) => segment && segment !== '.' && segment !== '..');
    if (segments.length === 0) {
        return new Response('Not found', { status: 404 });
    }

    const config = await getAiChatRuntimeConfig();
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    if (!baseUrl || !isValidBaseUrl(baseUrl)) {
        return new Response('MaxKB service is not configured', { status: 503 });
    }

    const upstreamSegments =
        upstreamBasePath === '/chat' && segments.length === 1 && segments[0] === 'favicon-v2.ico'
            ? ['favicon.ico']
            : segments;
    const target = new URL(
        `${baseUrl}${upstreamBasePath}/${upstreamSegments.map((s) => encodeURIComponent(s)).join('/')}`
    );
    target.search = req.nextUrl.search;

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

    const retryableMethod = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';

    try {
        const upstream = await fetchWithRetry(
            target.toString(),
            {
                method,
                headers,
                body,
                redirect: 'manual',
                signal: AbortSignal.timeout(30000),
            },
            retryableMethod ? 3 : 1
        );

        if (upstream.status >= 400) {
            console.warn('[chat-proxy] Upstream non-OK:', upstream.status, `${upstreamBasePath}/${upstreamSegments[0]}`);
        }

        const responseHeaders = new Headers();
        upstream.headers.forEach((value, key) => {
            if (!EXCLUDED_RESPONSE_HEADERS.has(key.toLowerCase())) {
                responseHeaders.set(key, value);
            }
        });

        const headerWithCookies = upstream.headers as Headers & { getSetCookie?: () => string[] };
        const setCookies =
            typeof headerWithCookies.getSetCookie === 'function' ? headerWithCookies.getSetCookie() : [];
        const isHttps = req.nextUrl.protocol === 'https:';
        for (const cookie of setCookies) {
            responseHeaders.append('set-cookie', sanitizeSetCookie(cookie, isHttps));
        }

        const location = upstream.headers.get('location');
        if (location) {
            try {
                const baseOrigin = new URL(baseUrl).origin;
                const resolved = new URL(location, target);
                if (resolved.origin === baseOrigin) {
                    const isSelfRedirect =
                        (upstream.status === 301 ||
                            upstream.status === 302 ||
                            upstream.status === 303 ||
                            upstream.status === 307 ||
                            upstream.status === 308) &&
                        resolved.pathname === target.pathname &&
                        resolved.search === target.search;
                    if (isSelfRedirect) {
                        console.error('[chat-proxy] Upstream redirect loop detected:', upstream.status, target.pathname);
                        return new Response('MaxKB upstream redirect loop', {
                            status: 502,
                            headers: { 'Cache-Control': 'no-store' },
                        });
                    }
                    responseHeaders.set(
                        'location',
                        `${resolved.pathname}${resolved.search}${resolved.hash}`
                    );
                }
            } catch {
                // Keep the original location header if it cannot be parsed
            }
        }

        if (upstream.status >= 300 && upstream.status < 400) {
            responseHeaders.set('cache-control', 'no-store');
        }

        let responseBody: BodyInit | null = upstream.body;
        const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
        const isProfileRequest =
            method === 'GET' &&
            upstreamBasePath === '/chat' &&
            upstream.ok &&
            contentType.includes('application/json') &&
            (segments.join('/') === 'api/v3/profile' ||
                (segments[0] === 'api' &&
                    segments[1] === 'v3' &&
                    segments[2] === 'application' &&
                    segments.length === 5 &&
                    segments[4] === 'profile'));
        const isChatDocument =
            method === 'GET' &&
            upstreamBasePath === '/chat' &&
            upstream.ok &&
            contentType.includes('text/html') &&
            segments[0] !== 'api' &&
            segments[0] !== 'assets';
        if (isProfileRequest) {
            const raw = await upstream.text();
            try {
                // MaxKB defaults avatars and icons to ./favicon.ico; route them through a
                // versioned path because a stale redirect for /chat/favicon.ico can be
                // cached at the CDN edge independently of the origin.
                const parsed: unknown = JSON.parse(raw, (_key, value: unknown) =>
                    value === './favicon.ico' ? './favicon-v2.ico' : value
                );
                responseBody = JSON.stringify(parsed);
            } catch {
                responseBody = raw;
            }
        } else if (isChatDocument) {
            const raw = await upstream.text();
            responseBody = raw.replace(/href="\/chat\/favicon\.ico"/g, 'href="/chat/favicon-v2.ico"');
        }

        return new Response(responseBody, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers: responseHeaders,
        });
    } catch (error) {
        const cause = describeErrorCause(error);
        console.error(
            '[chat-proxy] Upstream request failed:',
            error instanceof Error ? error.message : error,
            cause ? `(${cause})` : ''
        );
        return new Response('MaxKB upstream unavailable', {
            status: 502,
            headers: { 'Cache-Control': 'no-store' },
        });
    }
}
