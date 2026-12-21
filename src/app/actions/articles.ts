'use server';

import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { verifyAdminAuth } from '@/lib/auth';
import { getArticleGeoStatus, getArticlesDirectory } from '@/lib/articles';
import { sanitizeArticleHtml } from '@/lib/sanitize';

function sanitizeSlug(slug: string): string {
    return slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
}

export interface AdminArticleItem {
    id: string;
    title: string;
    slug: string;
    description: string;
    content: string;
    author: string;
    date: string;
    tags: string[];
    image?: string;
    locale: string;
    geoStatus: {
        isReady: boolean;
        charCount: number;
        hasImage: boolean;
        hasTags: boolean;
    };
}

const getArticlesDir = (locale: string) => getArticlesDirectory(locale);

export async function getAdminArticlesAction(locale: string = 'en'): Promise<{
    success: boolean;
    data?: AdminArticleItem[];
    error?: string;
}> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }

    try {
        const dir = getArticlesDir(locale);
        if (!fs.existsSync(dir)) {
            return { success: true, data: [] };
        }

        const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

        const articles: AdminArticleItem[] = files.map((file) => {
            const content = fs.readFileSync(path.join(dir, file), 'utf-8');
            const data = JSON.parse(content);
            const desc = data.description || '';
            const geoStatus = getArticleGeoStatus(
                { description: desc, image: data.image || '', tags: data.tags || [] },
                locale
            );

            return {
                id: data.id || file.replace('.json', ''),
                title: data.title || '',
                slug: data.slug || file.replace('.json', ''),
                description: desc,
                content: data.content || '',
                author: data.author || 'WSAI Research',
                date: data.date || new Date().toISOString(),
                tags: data.tags || [],
                image: data.image || '',
                locale,
                geoStatus,
            };
        });

        // Sort by date descending
        articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return { success: true, data: articles };
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Failed to load articles.';
        return { success: false, error: message };
    }
}

export async function saveAdminArticleAction(
    article: {
        id?: string;
        title: string;
        slug: string;
        description: string;
        content: string;
        author: string;
        date?: string;
        tags: string[];
        image?: string;
    },
    locale: string = 'en'
): Promise<{ success: boolean; error?: string }> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }

    if (!article.slug || !article.title) {
        return { success: false, error: 'Slug and Title are required.' };
    }

    try {
        const dir = getArticlesDir(locale);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const safeSlug = sanitizeSlug(article.slug);
        if (!safeSlug) {
            return { success: false, error: 'Invalid slug.' };
        }
        const filePath = path.join(dir, `${safeSlug}.json`);
        if (!article.id && fs.existsSync(filePath)) {
            return { success: false, error: `Slug "${safeSlug}" already exists. Choose another slug or edit the existing article.` };
        }

        const parsedDate = article.date ? new Date(article.date) : new Date();
        if (Number.isNaN(parsedDate.getTime())) {
            return { success: false, error: 'Invalid publish date.' };
        }

        const payload = {
            id: article.id || `${locale}-${safeSlug}`,
            title: article.title.trim(),
            slug: safeSlug,
            description: article.description.trim(),
            content: sanitizeArticleHtml(article.content),
            author: article.author.trim() || 'WSAI Team',
            date: parsedDate.toISOString(),
            tags: article.tags || [],
            image: article.image || '',
        };

        fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');

        // Revalidate frontend paths
        revalidatePath(`/${locale}/blog`);
        revalidatePath(`/${locale}/blog/${safeSlug}`);
        revalidatePath(`/${locale}/admin`);
        revalidatePath(`/${locale}/admin/articles`);
        revalidatePath(`/llms.txt`);
        revalidatePath(`/llms-full.txt`);

        return { success: true };
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Failed to save article.';
        return { success: false, error: message };
    }
}

export async function deleteAdminArticleAction(
    slug: string,
    locale: string = 'en'
): Promise<{ success: boolean; error?: string }> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }

    try {
        const safeSlug = sanitizeSlug(slug);
        if (!safeSlug) {
            return { success: false, error: 'Invalid slug.' };
        }
        const dir = getArticlesDir(locale);
        const filePath = path.join(dir, `${safeSlug}.json`);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        revalidatePath(`/${locale}/blog`);
        revalidatePath(`/${locale}/blog/${safeSlug}`);
        revalidatePath(`/${locale}/admin`);
        revalidatePath(`/${locale}/admin/articles`);
        revalidatePath(`/llms.txt`);
        revalidatePath(`/llms-full.txt`);

        return { success: true };
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Failed to delete article.';
        return { success: false, error: message };
    }
}
