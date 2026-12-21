import fs from 'fs';
import path from 'path';

export interface Article {
    id: string;
    title: string;
    slug: string;
    description: string;
    content: string;
    author: string;
    date: string;
    tags: string[];
    image?: string;
}

const VALID_LOCALES = new Set(['zh', 'en', 'ja']);
const SAFE_SLUG_REGEX = /^[a-z0-9-_]+$/i;

export const getArticlesRoot = () => {
    // ARTICLES_DIR allows the content directory to live on a persistent volume in production
    return process.env.ARTICLES_DIR
        ? path.resolve(process.env.ARTICLES_DIR)
        : path.join(process.cwd(), 'src', 'content', 'articles');
};

export const getArticlesDirectory = (locale: string) => {
    const safeLocale = VALID_LOCALES.has(locale) ? locale : 'en';
    return path.join(getArticlesRoot(), safeLocale);
};

export function getAllArticles(locale: string): Article[] {
    const articlesDirectory = getArticlesDirectory(locale);
    // Ensure directory exists to avoid crashes if empty
    if (!fs.existsSync(articlesDirectory)) {
        return [];
    }

    const fileNames = fs.readdirSync(articlesDirectory);
    const articles: Article[] = [];

    for (const fileName of fileNames) {
        if (!fileName.endsWith('.json')) continue;
        try {
            const fullPath = path.join(articlesDirectory, fileName);
            const fileContents = fs.readFileSync(fullPath, 'utf8');
            articles.push(JSON.parse(fileContents) as Article);
        } catch {
            // Skip malformed article JSON instead of crashing the listing
        }
    }

    // Sort articles by date descending
    return articles.sort((a, b) => {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
}

export function getArticleMinDescriptionChars(locale: string): number {
    return locale === 'en' ? 40 : 20;
}

export interface ArticleGeoStatus {
    isReady: boolean;
    charCount: number;
    hasImage: boolean;
    hasTags: boolean;
}

export function getArticleGeoStatus(
    article: Pick<Article, 'description' | 'image' | 'tags'>,
    locale: string
): ArticleGeoStatus {
    const desc = (article.description || '').trim();
    const hasImage = Boolean(article.image);
    const hasTags = (article.tags || []).length > 0;
    return {
        isReady: desc.length >= getArticleMinDescriptionChars(locale) && hasImage && hasTags,
        charCount: desc.length,
        hasImage,
        hasTags,
    };
}

export interface LocaleArticleSummary {
    locale: string;
    total: number;
    ready: number;
    needsWork: number;
}

export function getArticleLocaleSummaries(): LocaleArticleSummary[] {
    return ['zh', 'en', 'ja'].map((locale) => {
        const list = getAllArticles(locale);
        const ready = list.filter((a) => getArticleGeoStatus(a, locale).isReady).length;
        return { locale, total: list.length, ready, needsWork: list.length - ready };
    });
}

export function getArticleBySlug(slug: string, locale: string): Article | null {
    if (!slug || !SAFE_SLUG_REGEX.test(slug)) {
        return null;
    }

    const articlesDirectory = path.resolve(getArticlesDirectory(locale));
    const fullPath = path.resolve(articlesDirectory, `${slug}.json`);

    if (!fullPath.startsWith(articlesDirectory + path.sep) || !fs.existsSync(fullPath)) {
        return null;
    }

    try {
        const fileContents = fs.readFileSync(fullPath, 'utf8');
        return JSON.parse(fileContents) as Article;
    } catch {
        return null;
    }
}
