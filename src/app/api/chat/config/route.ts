import { NextResponse } from 'next/server';
import { getAiChatPublicConfig } from '@/lib/ai-chat/config';

export const dynamic = 'force-dynamic';

export async function GET() {
    const config = await getAiChatPublicConfig();
    return NextResponse.json(config, {
        headers: {
            'Cache-Control': 'no-store, max-age=0',
        },
    });
}
