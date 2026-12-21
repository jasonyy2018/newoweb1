import prisma from '@/lib/prisma/client';

export type AiChatMode = 'embed' | 'api';

export interface AiChatRuntimeConfig {
    enabled: boolean;
    mode: AiChatMode;
    baseUrl: string;
    embedToken: string;
    appId: string;
    apiKey: string;
    title: string;
    subtitle: string;
    welcomeMessage: string;
    source: 'database' | 'environment';
}

export interface AiChatAdminConfig {
    enabled: boolean;
    mode: AiChatMode;
    baseUrl: string;
    embedToken: string;
    appId: string;
    hasApiKey: boolean;
    title: string;
    subtitle: string;
    welcomeMessage: string;
    source: 'database' | 'environment';
    dbAvailable: boolean;
}

export interface AiChatPublicConfig {
    enabled: boolean;
    mode: AiChatMode;
    embedUrl: string | null;
    title: string;
    subtitle: string;
    welcomeMessage: string;
}

const DEFAULT_TITLE = '葳澄简小助理';
const DEFAULT_SUBTITLE = 'WSAI 企业级智能问答';
const DEFAULT_WELCOME = '您好！我是您的专属 AI 客服，点击即可咨询解决方案与技术细节。';

function normalizeUrl(raw: string | undefined): string {
    const value = (raw || '').trim();
    return value ? value.replace(/\/+$/, '') : '';
}

function environmentDefaults(): AiChatRuntimeConfig {
    const baseUrl = normalizeUrl(process.env.MAXKB_BASE_URL || process.env.CHAT_SERVICE_URL);
    const appId = (process.env.MAXKB_APP_ID || '').trim();
    const apiKey = (process.env.MAXKB_API_KEY || '').trim();
    const embedToken = (process.env.MAXKB_EMBED_TOKEN || 'dfacb5320257c918').trim();
    return {
        enabled: true,
        mode: appId && apiKey ? 'api' : 'embed',
        baseUrl,
        embedToken,
        appId,
        apiKey,
        title: process.env.MAXKB_WIDGET_TITLE || DEFAULT_TITLE,
        subtitle: process.env.MAXKB_WIDGET_SUBTITLE || DEFAULT_SUBTITLE,
        welcomeMessage: process.env.MAXKB_WIDGET_WELCOME || DEFAULT_WELCOME,
        source: 'environment',
    };
}

function normalizeMode(value: string): AiChatMode {
    return value === 'api' ? 'api' : 'embed';
}

export async function getAiChatRuntimeConfig(): Promise<AiChatRuntimeConfig> {
    const fallback = environmentDefaults();
    try {
        const row = await prisma.aiChatSetting.findUnique({ where: { id: 1 } });
        if (!row) return fallback;
        return {
            enabled: row.enabled,
            mode: normalizeMode(row.mode),
            baseUrl: normalizeUrl(row.baseUrl) || fallback.baseUrl,
            embedToken: row.embedToken.trim() || fallback.embedToken,
            appId: row.appId.trim() || fallback.appId,
            apiKey: row.apiKey.trim() || fallback.apiKey,
            title: row.title.trim() || fallback.title,
            subtitle: row.subtitle.trim() || fallback.subtitle,
            welcomeMessage: row.welcomeMessage.trim() || fallback.welcomeMessage,
            source: 'database',
        };
    } catch (error) {
        console.warn('[ai-chat] Falling back to environment settings:', error instanceof Error ? error.message : error);
        return fallback;
    }
}

export async function getAiChatAdminConfig(): Promise<AiChatAdminConfig> {
    const fallback = environmentDefaults();
    try {
        const row = await prisma.aiChatSetting.findUnique({ where: { id: 1 } });
        if (!row) {
            return toAdminConfig(fallback, true);
        }
        return toAdminConfig(
            {
                enabled: row.enabled,
                mode: normalizeMode(row.mode),
                baseUrl: normalizeUrl(row.baseUrl) || fallback.baseUrl,
                embedToken: row.embedToken.trim() || fallback.embedToken,
                appId: row.appId.trim() || fallback.appId,
                apiKey: row.apiKey.trim() || fallback.apiKey,
                title: row.title.trim() || fallback.title,
                subtitle: row.subtitle.trim() || fallback.subtitle,
                welcomeMessage: row.welcomeMessage.trim() || fallback.welcomeMessage,
                source: 'database',
            },
            true
        );
    } catch (error) {
        console.warn('[ai-chat] Database unavailable while reading settings:', error instanceof Error ? error.message : error);
        return toAdminConfig(fallback, false);
    }
}

function toAdminConfig(config: AiChatRuntimeConfig, dbAvailable: boolean): AiChatAdminConfig {
    return {
        enabled: config.enabled,
        mode: config.mode,
        baseUrl: config.baseUrl,
        embedToken: config.embedToken,
        appId: config.appId,
        hasApiKey: Boolean(config.apiKey),
        title: config.title,
        subtitle: config.subtitle,
        welcomeMessage: config.welcomeMessage,
        source: config.source,
        dbAvailable,
    };
}

export function buildEmbedUrl(config: Pick<AiChatRuntimeConfig, 'mode' | 'embedToken'>): string | null {
    if (config.mode !== 'embed' || !config.embedToken) return null;
    return `/chat/${encodeURIComponent(config.embedToken)}?mode=embed`;
}

export async function getAiChatPublicConfig(): Promise<AiChatPublicConfig> {
    const config = await getAiChatRuntimeConfig();
    return {
        enabled: config.enabled,
        mode: config.mode,
        embedUrl: config.enabled ? buildEmbedUrl(config) : null,
        title: config.title,
        subtitle: config.subtitle,
        welcomeMessage: config.welcomeMessage,
    };
}

export function isValidBaseUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname);
    } catch {
        return false;
    }
}
