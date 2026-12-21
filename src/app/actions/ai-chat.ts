'use server';

import prisma from '@/lib/prisma/client';
import { verifyAdminAuth } from '@/lib/auth';
import {
    getAiChatAdminConfig,
    getAiChatRuntimeConfig,
    isValidBaseUrl,
    type AiChatAdminConfig,
    type AiChatMode,
    type AiChatRuntimeConfig,
} from '@/lib/ai-chat/config';
import { testMaxKbConnection, type MaxKbTestResult } from '@/lib/ai-chat/maxkb';

export interface AiChatSettingsInput {
    enabled: boolean;
    mode: string;
    baseUrl: string;
    embedToken: string;
    appId: string;
    apiKey?: string;
    clearApiKey?: boolean;
    title: string;
    subtitle: string;
    welcomeMessage: string;
}

export interface AiChatTestInput {
    mode: string;
    baseUrl: string;
    embedToken: string;
    appId: string;
    apiKey?: string;
    clearApiKey?: boolean;
}

export interface AiChatSaveResult {
    success: boolean;
    data?: AiChatAdminConfig;
    error?: string;
}

export interface AiChatTestActionResult {
    success: boolean;
    data?: MaxKbTestResult;
    error?: string;
}

const SAFE_IDENTIFIER = /^[A-Za-z0-9._-]+$/;

function normalizeBaseUrl(raw: string): string {
    return raw.trim().replace(/\/+$/, '');
}

function validateCommon(input: AiChatSettingsInput): string | null {
    if (input.mode !== 'embed' && input.mode !== 'api') return '无效的接入方式';
    if (!input.baseUrl.trim()) return '请填写 MaxKB 服务地址';
    const baseUrl = normalizeBaseUrl(input.baseUrl);
    if (baseUrl.length > 500 || !isValidBaseUrl(baseUrl)) {
        return '服务地址格式不正确，请填写 http:// 或 https:// 开头的地址';
    }
    if (!input.title.trim()) return '请填写客服标题';
    if (input.title.trim().length > 60) return '客服标题不能超过 60 个字符';
    if (input.subtitle.trim().length > 120) return '副标题不能超过 120 个字符';
    if (input.welcomeMessage.trim().length > 300) return '欢迎语不能超过 300 个字符';

    if (input.mode === 'embed') {
        const token = input.embedToken.trim();
        if (!token) return '请填写 MaxKB 分享访问 Token';
        if (token.length > 200 || !SAFE_IDENTIFIER.test(token)) {
            return '分享访问 Token 只能包含字母、数字、点、下划线和短横线';
        }
    }

    if (input.mode === 'api') {
        const appId = input.appId.trim();
        if (!appId) return '请填写 MaxKB 应用 Application ID';
        if (appId.length > 200 || !SAFE_IDENTIFIER.test(appId)) {
            return 'Application ID 格式不正确';
        }
    }

    if (input.apiKey && input.apiKey.trim().length > 500) return 'API Key 过长';
    return null;
}

export async function saveAiChatSettingsAction(input: AiChatSettingsInput): Promise<AiChatSaveResult> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) return { success: false, error: 'Unauthorized. Please log in.' };

    const validationError = validateCommon(input);
    if (validationError) return { success: false, error: validationError };

    const mode: AiChatMode = input.mode === 'api' ? 'api' : 'embed';
    const baseUrl = normalizeBaseUrl(input.baseUrl);
    const embedToken = input.embedToken.trim();
    const appId = input.appId.trim();
    const newKey = (input.apiKey || '').trim();

    try {
        const existing = await prisma.aiChatSetting.findUnique({ where: { id: 1 } });
        const effectiveKey = input.clearApiKey
            ? ''
            : newKey || existing?.apiKey.trim() || '';

        if (mode === 'api' && !effectiveKey && !(process.env.MAXKB_API_KEY || '').trim()) {
            return { success: false, error: 'API 模式下需要填写 MaxKB 应用 API Key' };
        }

        const commonData = {
            enabled: input.enabled,
            mode,
            baseUrl,
            embedToken,
            appId,
            apiKey: effectiveKey,
            title: input.title.trim(),
            subtitle: input.subtitle.trim(),
            welcomeMessage: input.welcomeMessage.trim(),
        };

        await prisma.aiChatSetting.upsert({
            where: { id: 1 },
            create: { id: 1, ...commonData },
            update: commonData,
        });

        const data = await getAiChatAdminConfig();
        return { success: true, data };
    } catch (error) {
        console.error('[ai-chat] Failed to save settings:', error instanceof Error ? error.message : error);
        return { success: false, error: '数据库暂时不可用，无法保存设置，请稍后重试' };
    }
}

export async function testAiChatConnectionAction(input: AiChatTestInput): Promise<AiChatTestActionResult> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) return { success: false, error: 'Unauthorized. Please log in.' };

    const baseUrl = normalizeBaseUrl(input.baseUrl || '');
    if (!baseUrl) return { success: false, error: '请先填写 MaxKB 服务地址' };
    if (!isValidBaseUrl(baseUrl)) return { success: false, error: '服务地址格式不正确' };

    const saved = await getAiChatRuntimeConfig();
    const config: AiChatRuntimeConfig = {
        ...saved,
        enabled: true,
        mode: input.mode === 'api' ? 'api' : 'embed',
        baseUrl,
        embedToken: (input.embedToken || '').trim(),
        appId: (input.appId || '').trim(),
        apiKey: input.clearApiKey ? '' : (input.apiKey || '').trim() || saved.apiKey,
    };

    const result = await testMaxKbConnection(config);
    return { success: true, data: result };
}
