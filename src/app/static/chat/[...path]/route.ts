import type { NextRequest } from 'next/server';
import { proxyAiChatRequest } from '@/lib/ai-chat/proxy';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ path: string[] }> };

async function handler(req: NextRequest, context: RouteContext): Promise<Response> {
    const { path } = await context.params;
    return proxyAiChatRequest(req, path, '/static/chat');
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const HEAD = handler;
export const OPTIONS = handler;
