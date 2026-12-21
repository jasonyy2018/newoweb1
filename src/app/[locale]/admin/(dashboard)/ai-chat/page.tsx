import { requireAdminAuth } from '@/lib/auth';
import { getAiChatAdminConfig } from '@/lib/ai-chat/config';
import AiChatSettingsClient from '@/components/admin/AiChatSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminAiChatPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    await requireAdminAuth(locale);

    const config = await getAiChatAdminConfig();

    return <AiChatSettingsClient initialConfig={config} />;
}
