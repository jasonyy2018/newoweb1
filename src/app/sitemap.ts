import { MetadataRoute } from 'next';
import { getAllArticles } from '@/lib/articles';
import { CASE_SLUGS, SOLUTION_SLUGS } from '@/lib/siteData';
import { LOCALES, localizedUrl } from '@/lib/seo';

function alternatesFor(path: string) {
    const languages: Record<string, string> = {};
    for (const locale of LOCALES) {
        languages[locale] = localizedUrl(locale, path);
    }
    languages['x-default'] = localizedUrl('zh', path);
    return { languages };
}

export default function sitemap(): MetadataRoute.Sitemap {
    const staticPages = [
        { path: '', priority: 1, changeFrequency: 'weekly' as const },
        { path: '/solutions', priority: 0.8, changeFrequency: 'weekly' as const },
        { path: '/case-studies', priority: 0.8, changeFrequency: 'weekly' as const },
        { path: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
        { path: '/about', priority: 0.7, changeFrequency: 'monthly' as const },
        { path: '/contact', priority: 0.7, changeFrequency: 'monthly' as const },
        { path: '/privacy', priority: 0.3, changeFrequency: 'monthly' as const },
        { path: '/terms', priority: 0.3, changeFrequency: 'monthly' as const },
        { path: '/pricing', priority: 0.8, changeFrequency: 'weekly' as const },
        { path: '/refund', priority: 0.3, changeFrequency: 'monthly' as const },
    ];

    const sitemapEntries: MetadataRoute.Sitemap = [];
    const now = new Date();

    // Static pages for each locale
    LOCALES.forEach((locale) => {
        staticPages.forEach((page) => {
            sitemapEntries.push({
                url: localizedUrl(locale, page.path),
                lastModified: now,
                changeFrequency: page.changeFrequency,
                priority: page.priority,
                alternates: alternatesFor(page.path),
            });
        });
    });

    // Dynamic blog article pages
    LOCALES.forEach((locale) => {
        const articles = getAllArticles(locale);
        articles.forEach((article) => {
            const path = `/blog/${article.slug}`;
            const parsedDate = new Date(article.date);
            sitemapEntries.push({
                url: localizedUrl(locale, path),
                lastModified: Number.isNaN(parsedDate.getTime()) ? now : parsedDate,
                changeFrequency: 'monthly',
                priority: 0.6,
                alternates: alternatesFor(path),
            });
        });
    });

    // Dynamic case study pages
    LOCALES.forEach((locale) => {
        CASE_SLUGS.forEach((slug) => {
            const path = `/case-studies/${slug}`;
            sitemapEntries.push({
                url: localizedUrl(locale, path),
                lastModified: now,
                changeFrequency: 'monthly',
                priority: 0.7,
                alternates: alternatesFor(path),
            });
        });
    });

    // Dynamic solution pages
    LOCALES.forEach((locale) => {
        SOLUTION_SLUGS.forEach((slug) => {
            const path = `/solutions/${slug}`;
            sitemapEntries.push({
                url: localizedUrl(locale, path),
                lastModified: now,
                changeFrequency: 'monthly',
                priority: 0.8,
                alternates: alternatesFor(path),
            });
        });
    });

    return sitemapEntries;
}
