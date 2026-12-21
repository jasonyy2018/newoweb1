import { requireAdminAuth } from '@/lib/auth';
import ArticleCmsClient from '@/components/admin/ArticleCmsClient';
import { getAdminArticlesAction } from '@/app/actions/articles';
import { getArticleLocaleSummaries } from '@/lib/articles';

export default async function AdminArticlesPage({
    params,
    searchParams,
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { locale } = await params;
    const sp = await searchParams;
    await requireAdminAuth(locale);

    const res = await getAdminArticlesAction(locale);
    const initialArticles = res.data || [];
    const localeSummaries = getArticleLocaleSummaries();
    const autoNew = sp.new === '1';

    return (
        <ArticleCmsClient
            initialArticles={initialArticles}
            locale={locale}
            localeSummaries={localeSummaries}
            autoNew={autoNew}
        />
    );
}
