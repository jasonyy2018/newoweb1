import type { AiChatRuntimeConfig } from './config';
import { isValidBaseUrl } from './config';

export interface MaxKbChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface MaxKbTestResult {
    ok: boolean;
    latencyMs: number;
    message: string;
    status?: number;
}

function friendlyNetworkError(error: unknown): string {
    if (error instanceof Error) {
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            return '连接超时，请检查服务地址与网络可达性';
        }
        const message = error.message || '';
        if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|socket/i.test(message)) {
            return '无法连接到 MaxKB 服务，请检查服务地址、端口及网络';
        }
    }
    return '连接失败，请检查 MaxKB 服务配置';
}

function describeStatus(status: number): string {
    if (status === 401 || status === 403) return '鉴权失败，请检查 API Key';
    if (status === 404) return '接口或应用不存在，请检查服务地址、Application ID 或 Token';
    if (status === 429) return '请求过于频繁，MaxKB 暂时限流';
    if (status >= 500) return `MaxKB 服务异常（HTTP ${status}）`;
    return `MaxKB 返回异常状态（HTTP ${status}）`;
}

export async function testMaxKbConnection(config: AiChatRuntimeConfig): Promise<MaxKbTestResult> {
    const startedAt = Date.now();
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    if (!baseUrl || !isValidBaseUrl(baseUrl)) {
        return { ok: false, latencyMs: 0, message: '请先填写有效的 MaxKB 服务地址（http/https）' };
    }

    if (config.mode === 'embed') {
        if (!config.embedToken) {
            return { ok: false, latencyMs: 0, message: '请填写 MaxKB 分享访问 Token' };
        }
        try {
            // Validate the share token through the same profile endpoint MaxKB's embed
            // page uses. The page itself returns 200 even for an invalid token.
            const url = `${baseUrl}/chat/api/v3/profile?access_token=${encodeURIComponent(config.embedToken)}`;
            const res = await fetch(url, {
                method: 'GET',
                redirect: 'manual',
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'WSAI-Admin-Connection-Test/1.0',
                },
                signal: AbortSignal.timeout(8000),
            });
            const latencyMs = Date.now() - startedAt;
            if (res.ok) {
                return {
                    ok: true,
                    latencyMs,
                    status: res.status,
                    message: `MaxKB 分享链接有效（HTTP ${res.status}，${latencyMs}ms）`,
                };
            }
            if (res.status === 404) {
                return {
                    ok: false,
                    latencyMs,
                    status: res.status,
                    message: '分享 Token 无效或分享链接已失效，请检查 Token',
                };
            }
            return { ok: false, latencyMs, status: res.status, message: describeStatus(res.status) };
        } catch (error) {
            return { ok: false, latencyMs: Date.now() - startedAt, message: friendlyNetworkError(error) };
        }
    }

    if (!config.appId || !config.apiKey) {
        return { ok: false, latencyMs: 0, message: '请填写 Application ID 与 API Key' };
    }

    try {
        const endpoint = `${baseUrl}/api/application/${encodeURIComponent(config.appId)}/chat/completions`;
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({
                model: 'maxkb',
                messages: [{ role: 'user', content: 'ping' }],
                stream: false,
            }),
            signal: AbortSignal.timeout(25000),
        });
        const latencyMs = Date.now() - startedAt;
        if (res.ok) {
            return {
                ok: true,
                latencyMs,
                status: res.status,
                message: `MaxKB 应用 API 连通成功（${latencyMs}ms）`,
            };
        }
        return { ok: false, latencyMs, status: res.status, message: describeStatus(res.status) };
    } catch (error) {
        return { ok: false, latencyMs: Date.now() - startedAt, message: friendlyNetworkError(error) };
    }
}

function extractReply(payload: unknown): string {
    if (!payload || typeof payload !== 'object') return '';
    const data = payload as Record<string, unknown>;

    // OpenAI-compatible response shape
    const choices = data.choices;
    if (Array.isArray(choices) && choices.length > 0) {
        const first = choices[0] as Record<string, unknown>;
        const message = first?.message as Record<string, unknown> | undefined;
        if (typeof message?.content === 'string' && message.content.trim()) {
            return message.content.trim();
        }
        if (typeof first?.text === 'string' && first.text.trim()) {
            return first.text.trim();
        }
    }

    // Some MaxKB versions wrap the answer under data / content
    if (typeof data.content === 'string' && data.content.trim()) {
        return data.content.trim();
    }
    const nested = data.data;
    if (typeof nested === 'string' && nested.trim()) {
        return nested.trim();
    }
    if (nested && typeof nested === 'object') {
        const content = (nested as Record<string, unknown>).content;
        if (typeof content === 'string' && content.trim()) {
            return content.trim();
        }
    }
    return '';
}

export async function requestMaxKbChat(
    config: AiChatRuntimeConfig,
    messages: MaxKbChatMessage[]
): Promise<{ ok: true; reply: string } | { ok: false; status: number; code: string; message: string }> {
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    if (!config.enabled) {
        return { ok: false, status: 503, code: 'disabled', message: 'AI 客服当前已停用' };
    }
    if (config.mode !== 'api') {
        return { ok: false, status: 400, code: 'mode_not_supported', message: '当前未启用 API 对话模式' };
    }
    if (!baseUrl || !isValidBaseUrl(baseUrl) || !config.appId || !config.apiKey) {
        return { ok: false, status: 503, code: 'not_configured', message: 'MaxKB 应用 API 尚未配置完整' };
    }

    try {
        const endpoint = `${baseUrl}/api/application/${encodeURIComponent(config.appId)}/chat/completions`;
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({
                model: 'maxkb',
                messages,
                stream: false,
            }),
            signal: AbortSignal.timeout(60000),
        });

        if (!res.ok) {
            console.error('[ai-chat] MaxKB upstream error:', res.status);
            const code = res.status === 401 || res.status === 403 ? 'upstream_auth' : 'upstream_error';
            return { ok: false, status: 502, code, message: 'AI 客服暂时不可用，请稍后重试' };
        }

        let payload: unknown = null;
        try {
            payload = await res.json();
        } catch {
            return { ok: false, status: 502, code: 'invalid_response', message: 'MaxKB 返回内容无法解析' };
        }

        const reply = extractReply(payload);
        if (!reply) {
            return { ok: false, status: 502, code: 'empty_reply', message: 'MaxKB 没有返回有效回答' };
        }
        return { ok: true, reply };
    } catch (error) {
        console.error('[ai-chat] MaxKB request failed:', error instanceof Error ? error.message : error);
        if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
            return { ok: false, status: 504, code: 'timeout', message: 'AI 客服响应超时，请稍后重试' };
        }
        return { ok: false, status: 502, code: 'network_error', message: '无法连接到 AI 客服服务' };
    }
}
