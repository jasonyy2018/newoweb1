import type { Metadata } from 'next';

export const SITE_URL = 'https://www.wisdomitc.com';
export const SITE_NAME = 'WSAI';
export const LOCALES = ['zh', 'en', 'ja'] as const;
export const DEFAULT_LOCALE = 'zh';

export type AppLocale = (typeof LOCALES)[number];

export function isAppLocale(value: string): value is AppLocale {
    return (LOCALES as readonly string[]).includes(value);
}

/** Normalize a route path such as "" | "/" | "/blog" | "blog" into "" or "/blog". */
export function normalizePath(path = ''): string {
    if (!path || path === '/') return '';
    return path.startsWith('/') ? path : `/${path}`;
}

export function localizedPath(locale: string, path = ''): string {
    return `/${locale}${normalizePath(path)}`;
}

export function localizedUrl(locale: string, path = ''): string {
    return `${SITE_URL}${localizedPath(locale, path)}`;
}

export function buildAlternates(locale: string, path = ''): NonNullable<Metadata['alternates']> {
    const cleanPath = normalizePath(path);
    const languages: Record<string, string> = {};
    for (const loc of LOCALES) {
        languages[loc] = `/${loc}${cleanPath}`;
    }
    languages['x-default'] = `/${DEFAULT_LOCALE}${cleanPath}`;

    return {
        canonical: `/${locale}${cleanPath}`,
        languages,
    };
}

interface PageMetadataInput {
    locale: string;
    path?: string;
    title: string;
    description: string;
    image?: string;
    keywords?: string[];
    type?: 'website' | 'article';
    publishedTime?: string;
    authors?: string[];
    tags?: string[];
    noIndex?: boolean;
}

export function buildPageMetadata({
    locale,
    path = '',
    title,
    description,
    image,
    keywords,
    type = 'website',
    publishedTime,
    authors,
    tags,
    noIndex = false,
}: PageMetadataInput): Metadata {
    const cleanPath = normalizePath(path);
    const url = `/${locale}${cleanPath}`;
    const imageUrl = image || '/logo.png';

    return {
        title,
        description,
        keywords,
        alternates: buildAlternates(locale, cleanPath),
        openGraph: {
            title,
            description,
            url,
            siteName: SITE_NAME,
            locale,
            type,
            images: imageUrl.startsWith('http')
                ? [{ url: imageUrl }]
                : [{ url: imageUrl, width: 800, height: 600 }],
            ...(type === 'article'
                ? {
                      publishedTime,
                      authors,
                      tags,
                  }
                : {}),
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [imageUrl],
        },
        ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    };
}
