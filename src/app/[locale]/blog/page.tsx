import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getAllArticles } from '@/lib/articles';
import { Link } from '@/i18n/routing';
import { buildPageMetadata } from '@/lib/seo';
import HeroBackdrop from '@/components/ui/HeroBackdrop';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Blog' });
    return buildPageMetadata({
        locale,
        path: '/blog',
        title: t('metaTitle'),
        description: t('metaDescription'),
    });
}

export default async function ArticlesPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'Blog' });
    const articles = getAllArticles(locale);

    return (
        <div className="bg-white min-h-screen">
            <div className="bg-[#0d0d0e] pt-40 pb-20 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        <span className="text-gradient-primary">{t('title')}</span>
                    </h1>
                    <p className="text-xl text-gray-400 max-w-2xl">
                        {t('subtitle')}
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {articles.map((article) => (
                        <Link
                            key={article.id}
                            href={`/blog/${article.slug}`}
                            className="group block bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                        >
                            {article.image && (
                                <div className="relative aspect-video overflow-hidden bg-gray-100">
                                    <Image
                                        src={article.image}
                                        alt={article.title}
                                        fill
                                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                </div>
                            )}
                            <div className="p-8">
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
                                        {article.tags[0]}
                                    </span>
                                    <span className="text-gray-400 text-xs">
                                        {new Date(article.date).toLocaleDateString(locale)}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors line-clamp-2">
                                    {article.title}
                                </h3>
                                <p className="text-gray-500 mb-6 line-clamp-3">
                                    {article.description}
                                </p>
                                <div className="flex items-center text-primary font-semibold">
                                    {t('readPost')}
                                    <svg
                                        className="w-4 h-4 ml-2 transform group-hover:translate-x-1 transition-transform"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M17 8l4 4m0 0l-4 4m4-4H3"
                                        />
                                    </svg>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
