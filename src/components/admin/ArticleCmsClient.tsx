'use client';

import React, { useCallback, useMemo, useState, useTransition } from 'react';
import {
    AlertCircle,
    Calendar,
    CheckCircle2,
    ExternalLink,
    FileText,
    Image as ImageIcon,
    Loader2,
    PenLine,
    Plus,
    Save,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import {
    deleteAdminArticleAction,
    getAdminArticlesAction,
    saveAdminArticleAction,
    type AdminArticleItem,
} from '@/app/actions/articles';
import {
    formatDate,
    formatDateTime,
    shanghaiLocalInputToIso,
    toDateTimeLocalInput,
} from '@/lib/adminFormat';
import {
    ConfirmDialog,
    EmptyState,
    MetricCard,
    PageHeader,
    Pagination,
    SearchField,
    Segmented,
    Toast,
    type ToastState,
} from '@/components/admin/AdminUI';

interface LocaleSummary {
    locale: string;
    total: number;
    ready: number;
    needsWork: number;
}

interface ArticleFormData {
    id: string;
    title: string;
    slug: string;
    description: string;
    content: string;
    author: string;
    date: string;
    tags: string;
    image: string;
}

interface EditorState {
    isNew: boolean;
    form: ArticleFormData;
    snapshot: string;
    saveError: string | null;
    imageError: boolean;
    slugTouched: boolean;
}

const LOCALES = [
    { code: 'zh', label: '中文', short: 'ZH' },
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'ja', label: '日本語', short: 'JA' },
] as const;

const INPUT_CLASS =
    'h-10 w-full rounded-xl border border-[#DDD6CA] bg-white px-3 text-sm text-[#1C1917] outline-none transition placeholder:text-[#A39B8E] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15 disabled:cursor-not-allowed disabled:bg-[#F5F2EC] disabled:text-[#8B8378]';
const TEXTAREA_CLASS =
    'w-full rounded-xl border border-[#DDD6CA] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#1C1917] outline-none transition placeholder:text-[#A39B8E] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15';
const LABEL_CLASS = 'mb-1.5 block text-xs font-bold text-[#57534E]';

function minCharsFor(locale: string): number {
    return locale === 'en' ? 40 : 20;
}

function createNewForm(): ArticleFormData {
    return {
        id: '',
        title: '',
        slug: '',
        description: '',
        content: '<h2>Introduction</h2>\n<p>Enter enterprise article content here...</p>',
        author: 'WSAI Solutions Team',
        date: toDateTimeLocalInput(new Date()),
        tags: 'AI, Architecture',
        image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    };
}

function articleToForm(art: AdminArticleItem): ArticleFormData {
    return {
        id: art.id || '',
        title: art.title,
        slug: art.slug,
        description: art.description,
        content: art.content,
        author: art.author,
        date: toDateTimeLocalInput(art.date || new Date()),
        tags: (art.tags || []).join(', '),
        image: art.image || '',
    };
}

function makeEditorFromForm(form: ArticleFormData, isNew: boolean): EditorState {
    return {
        isNew,
        form,
        snapshot: JSON.stringify(form),
        saveError: null,
        imageError: false,
        slugTouched: !isNew,
    };
}

function slugify(input: string): string {
    return input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
}

function sanitizeSlugInput(input: string): string {
    return input.toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 100);
}

function stripHtml(html: string): string {
    return html
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
}

export default function ArticleCmsClient({
    initialArticles,
    locale: initialLocale,
    localeSummaries,
    autoNew = false,
}: {
    initialArticles: AdminArticleItem[];
    locale: string;
    localeSummaries: LocaleSummary[];
    autoNew?: boolean;
}) {
    const [locale, setLocale] = useState(initialLocale);
    const [summaries, setSummaries] = useState<LocaleSummary[]>(localeSummaries);
    const [articles, setArticles] = useState<AdminArticleItem[]>(initialArticles);
    const [query, setQuery] = useState('');
    const [readiness, setReadiness] = useState<'all' | 'ready' | 'needs'>('all');
    const [page, setPage] = useState(1);
    const [switchingLocale, setSwitchingLocale] = useState<string | null>(null);
    const [toast, setToast] = useState<ToastState>(null);
    const [editor, setEditor] = useState<EditorState | null>(() =>
        autoNew ? makeEditorFromForm(createNewForm(), true) : null
    );
    const [deleteTarget, setDeleteTarget] = useState<AdminArticleItem | null>(null);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [, startTransition] = useTransition();

    const closeToast = useCallback(() => setToast(null), []);

    const minChars = minCharsFor(locale);
    const readyCount = useMemo(() => articles.filter((a) => a.geoStatus.isReady).length, [articles]);
    const needsCount = articles.length - readyCount;

    const filteredArticles = useMemo(() => {
        const q = query.trim().toLowerCase();
        return articles.filter((a) => {
            if (readiness === 'ready' && !a.geoStatus.isReady) return false;
            if (readiness === 'needs' && a.geoStatus.isReady) return false;
            if (q) {
                const haystack = [a.title, a.slug, a.author, a.description, ...(a.tags || [])]
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [articles, query, readiness]);

    const PAGE_SIZE = 10;
    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedArticles = filteredArticles.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );

    function updateLocaleSummary(loc: string, list: AdminArticleItem[]) {
        const ready = list.filter((a) => a.geoStatus.isReady).length;
        setSummaries((prev) =>
            prev.map((s) =>
                s.locale === loc
                    ? { ...s, total: list.length, ready, needsWork: list.length - ready }
                    : s
            )
        );
    }

    async function handleSwitchLocale(next: string) {
        if (next === locale || switchingLocale || editor) return;
        setSwitchingLocale(next);
        try {
            const res = await getAdminArticlesAction(next);
            if (res.success && res.data) {
                setLocale(next);
                setArticles(res.data);
                setQuery('');
                setReadiness('all');
                setPage(1);
            } else {
                setToast({ tone: 'error', message: res.error || '切换语种失败' });
            }
        } catch {
            setToast({ tone: 'error', message: '切换语种失败，请稍后重试' });
        } finally {
            setSwitchingLocale(null);
        }
    }

    function openNew() {
        setEditor(makeEditorFromForm(createNewForm(), true));
    }

    function openEdit(art: AdminArticleItem) {
        setEditor(makeEditorFromForm(articleToForm(art), false));
    }

    function updateForm(patch: Partial<ArticleFormData>) {
        setEditor((prev) => (prev ? { ...prev, form: { ...prev.form, ...patch } } : prev));
    }

    function handleTitleChange(value: string) {
        setEditor((prev) => {
            if (!prev) return prev;
            const nextForm = { ...prev.form, title: value };
            if (prev.isNew && !prev.slugTouched) {
                const suggested = slugify(value);
                if (suggested) nextForm.slug = suggested;
            }
            return { ...prev, form: nextForm };
        });
    }

    function handleImageChange(value: string) {
        setEditor((prev) => (prev ? { ...prev, form: { ...prev.form, image: value }, imageError: false } : prev));
    }

    const dirty = editor ? JSON.stringify(editor.form) !== editor.snapshot : false;

    function requestCloseEditor() {
        if (!editor || saving) return;
        if (dirty) setConfirmDiscard(true);
        else setEditor(null);
    }

    function handleSave() {
        if (!editor || saving) return;
        const { form, isNew: isNewArticle } = editor;
        if (!form.title.trim() || !form.slug.trim()) {
            setEditor((prev) =>
                prev ? { ...prev, saveError: '请填写文章标题和 Slug 后再保存。' } : prev
            );
            return;
        }
        const tagsArray = form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);

        setSaving(true);
        setEditor((prev) => (prev ? { ...prev, saveError: null } : prev));
        startTransition(async () => {
            try {
                const res = await saveAdminArticleAction(
                    {
                        id: isNewArticle ? undefined : form.id,
                        title: form.title,
                        slug: form.slug,
                        description: form.description,
                        content: form.content,
                        author: form.author,
                        date: shanghaiLocalInputToIso(form.date),
                        tags: tagsArray,
                        image: form.image.trim(),
                    },
                    locale
                );
                if (res.success) {
                    const listRes = await getAdminArticlesAction(locale);
                    if (listRes.success && listRes.data) {
                        setArticles(listRes.data);
                        updateLocaleSummary(locale, listRes.data);
                    }
                    setEditor(null);
                    setToast({
                        tone: 'success',
                        message: isNewArticle ? '文章已创建并同步到博客与 GEO 索引' : '文章已保存并同步',
                    });
                } else {
                    setEditor((prev) =>
                        prev ? { ...prev, saveError: res.error || '保存失败' } : prev
                    );
                }
            } catch {
                setEditor((prev) =>
                    prev ? { ...prev, saveError: '保存失败，请稍后重试。' } : prev
                );
            } finally {
                setSaving(false);
            }
        });
    }

    function handleDeleteConfirm() {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);
        startTransition(async () => {
            try {
                const res = await deleteAdminArticleAction(target.slug, locale);
                if (res.success) {
                    const next = articles.filter((a) => a.slug !== target.slug);
                    setArticles(next);
                    updateLocaleSummary(locale, next);
                    setDeleteTarget(null);
                    setToast({ tone: 'success', message: `已删除文章「${target.title}」` });
                } else {
                    setToast({ tone: 'error', message: res.error || '删除失败' });
                }
            } catch {
                setToast({ tone: 'error', message: '删除失败，请稍后重试' });
            } finally {
                setDeleting(false);
            }
        });
    }

    const localeMeta = LOCALES.find((l) => l.code === locale) || LOCALES[0];

    /* -------------------------- Editor derived values ------------------------- */
    const form = editor?.form;
    const tagsList = form
        ? form.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
        : [];
    const plainContent = form ? stripHtml(form.content) : '';
    const checks = form
        ? [
              { ok: form.title.trim().length > 0, label: '已填写文章标题' },
              {
                  ok: /^[a-z0-9][a-z0-9-_]*$/i.test(form.slug.trim()),
                  label: 'Slug 格式有效（字母、数字、-、_）',
              },
              {
                  ok: form.description.trim().length >= minChars,
                  label: `摘要至少 ${minChars} 字符（当前 ${form.description.trim().length}）`,
              },
              { ok: Boolean(form.image.trim()), label: '已设置头图 URL' },
              { ok: tagsList.length > 0, label: '至少填写一个分类标签' },
              { ok: plainContent.length >= 120, label: '正文内容不少于 120 字' },
          ]
        : [];

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="内容中心"
                title="文章与内容"
                description="维护中文、English、日本語三语内容；保存后自动同步博客页面、llms.txt 与 GEO 索引。"
                actions={
                    <button
                        type="button"
                        onClick={openNew}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00]"
                    >
                        <Plus size={16} />
                        新建文章
                    </button>
                }
            />

            {/* Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard
                    label={`${localeMeta.label} 文章`}
                    value={articles.length}
                    tone="orange"
                    icon={<FileText size={17} />}
                    hint={`当前语种共 ${articles.length} 篇内容`}
                />
                <MetricCard
                    label="GEO 就绪"
                    value={readyCount}
                    tone="emerald"
                    icon={<Sparkles size={17} />}
                    hint={
                        articles.length > 0
                            ? `占当前语种文章的 ${Math.round((readyCount / articles.length) * 100)}%`
                            : '暂无文章'
                    }
                />
                <MetricCard
                    label="待增强"
                    value={needsCount}
                    tone={needsCount > 0 ? 'amber' : 'slate'}
                    icon={<AlertCircle size={17} />}
                    hint={
                        needsCount > 0
                            ? '补充摘要、头图或标签即可达标'
                            : '当前语种全部文章均已达标'
                    }
                />
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E8E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-1">
                    {LOCALES.map((l) => {
                        const summary = summaries.find((s) => s.locale === l.code);
                        const active = locale === l.code;
                        const busy = switchingLocale === l.code;
                        return (
                            <button
                                key={l.code}
                                type="button"
                                disabled={Boolean(switchingLocale)}
                                onClick={() => handleSwitchLocale(l.code)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                    active
                                        ? 'bg-white text-[#1C1917] shadow-sm'
                                        : 'text-[#7A7368] hover:text-[#1C1917]'
                                }`}
                            >
                                {busy && <Loader2 size={13} className="animate-spin" />}
                                <span>{l.label}</span>
                                <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                        active ? 'bg-[#FFF1E3] text-[#E56D00]' : 'bg-[#F1EDE5] text-[#8B8378]'
                                    }`}
                                >
                                    {summary?.total ?? 0}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <Segmented
                    value={readiness}
                    onChange={(v) => {
                        setReadiness(v as typeof readiness);
                        setPage(1);
                    }}
                    options={[
                        { value: 'all', label: '全部', count: articles.length },
                        { value: 'ready', label: 'GEO 就绪', count: readyCount },
                        { value: 'needs', label: '待增强', count: needsCount },
                    ]}
                />

                <div className="ml-auto w-full sm:w-auto">
                    <SearchField
                        value={query}
                        onChange={(v) => {
                            setQuery(v);
                            setPage(1);
                        }}
                        placeholder="搜索标题、Slug、作者或标签..."
                    />
                </div>
            </div>

            {/* Article list */}
            <section className="overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="hidden grid-cols-[minmax(0,1fr)_150px_140px_auto] gap-4 border-b border-[#F0ECE4] bg-[#FAF8F4] px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#A0968A] md:grid">
                    <span>文章</span>
                    <span>作者 / 发布时间</span>
                    <span>GEO 状态</span>
                    <span className="text-right">操作</span>
                </div>

                {filteredArticles.length === 0 ? (
                    <div className="p-5">
                        <EmptyState
                            icon={<FileText size={20} />}
                            title={
                                articles.length === 0
                                    ? `${localeMeta.label} 还没有文章`
                                    : '没有符合筛选条件的文章'
                            }
                            description={
                                articles.length === 0
                                    ? '创建第一篇文章，内容会同步到博客与 GEO 索引。'
                                    : '试试调整搜索关键词或筛选条件。'
                            }
                            action={
                                articles.length === 0 ? (
                                    <button
                                        type="button"
                                        onClick={openNew}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF7A00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E86F00]"
                                    >
                                        <Plus size={14} />
                                        新建文章
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQuery('');
                                            setReadiness('all');
                                            setPage(1);
                                        }}
                                        className="rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-xs font-bold text-[#3F3A34] transition hover:bg-[#FAF8F4]"
                                    >
                                        清空筛选
                                    </button>
                                )
                            }
                        />
                    </div>
                ) : (
                    <div>
                    <div className="divide-y divide-[#F3EFE8]">
                        {paginatedArticles.map((art) => (
                            <div
                                key={art.slug}
                                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[#FAF8F4] md:grid md:grid-cols-[minmax(0,1fr)_150px_140px_auto] md:items-center md:gap-4 md:px-5"
                            >
                                <div className="flex min-w-0 items-start gap-3.5">
                                    <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EFEAE1] bg-[#F1EDE5] text-[#B5AEA3]">
                                        <ImageIcon size={18} />
                                        {art.image && (
                                            <img
                                                src={art.image}
                                                alt=""
                                                className="relative h-full w-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {(art.tags || []).slice(0, 3).map((t) => (
                                                <span
                                                    key={t}
                                                    className="rounded-md bg-[#F1EDE5] px-1.5 py-0.5 text-[10px] font-semibold text-[#6F685E]"
                                                >
                                                    {t}
                                                </span>
                                            ))}
                                        </div>
                                        <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-[#1C1917]">
                                            {art.title}
                                        </h3>
                                        <div className="mt-0.5 truncate font-mono text-[11px] text-[#9A9286]">
                                            /{locale}/blog/{art.slug}
                                        </div>
                                        {art.description && (
                                            <p className="mt-1 line-clamp-1 text-xs text-[#8B8378]">
                                                {art.description}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="hidden text-xs md:block">
                                    <div className="font-semibold text-[#57534E]">{art.author}</div>
                                    <div className="mt-0.5 tabular-nums text-[#9A9286]">
                                        {formatDateTime(art.date)}
                                    </div>
                                </div>

                                <div className="hidden md:block">
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                                            art.geoStatus.isReady
                                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                                : 'bg-amber-50 text-amber-700 ring-amber-200'
                                        }`}
                                    >
                                        <Sparkles size={11} />
                                        {art.geoStatus.isReady ? 'GEO 就绪' : '待增强'}
                                    </span>
                                    <div className="mt-1 text-[11px] tabular-nums text-[#9A9286]">
                                        摘要 {art.geoStatus.charCount}/{minChars} 字符
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9A9286] md:hidden">
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${
                                                art.geoStatus.isReady
                                                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 ring-amber-200'
                                            }`}
                                        >
                                            <Sparkles size={10} />
                                            {art.geoStatus.isReady ? 'GEO 就绪' : '待增强'}
                                        </span>
                                        <span>{art.author}</span>
                                        <span>·</span>
                                        <span className="tabular-nums">{formatDate(art.date)}</span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <a
                                            href={`/${locale}/blog/${art.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E2D8] bg-white text-[#8B8378] transition hover:border-[#FF7A00]/40 hover:text-[#E56D00]"
                                            title="查看前台文章"
                                            aria-label="查看前台文章"
                                        >
                                            <ExternalLink size={14} />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => openEdit(art)}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8E2D8] bg-white px-2.5 text-xs font-semibold text-[#3F3A34] transition hover:border-[#FF7A00]/40 hover:text-[#E56D00]"
                                        >
                                            <PenLine size={13} />
                                            编辑
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(art)}
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#A0968A] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                            title="删除文章"
                                            aria-label="删除文章"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <Pagination
                        page={safePage}
                        totalPages={totalPages}
                        totalItems={filteredArticles.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setPage}
                    />
                    </div>
                )}
            </section>

            {/* Editor */}
            {editor && form && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1C1917]/50 p-3 backdrop-blur-sm sm:p-6">
                    <div className="animate-fade-in mx-auto flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-2xl sm:max-h-[calc(100vh-3rem)]">
                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#F0ECE4] px-5 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E3] text-[#E56D00]">
                                    <FileText size={17} />
                                </span>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-sm font-bold text-[#1C1917]">
                                            {editor.isNew ? '新建文章' : '编辑文章'}
                                        </h2>
                                        <span className="rounded-md bg-[#F1EDE5] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#6F685E]">
                                            {localeMeta.label}
                                        </span>
                                        {dirty && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                                未保存更改
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 truncate font-mono text-[11px] text-[#9A9286]">
                                        /{locale}/blog/{form.slug || '...'}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={requestCloseEditor}
                                disabled={saving}
                                className="rounded-lg p-1.5 text-[#8B8378] transition hover:bg-[#F1EDE5] hover:text-[#1C1917] disabled:opacity-50"
                                aria-label="关闭编辑器"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto">
                            <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:p-6">
                                {/* Form */}
                                <div className="space-y-5">
                                    <div>
                                        <label className={LABEL_CLASS}>文章标题</label>
                                        <input
                                            type="text"
                                            value={form.title}
                                            onChange={(e) => handleTitleChange(e.target.value)}
                                            className={`${INPUT_CLASS} font-semibold`}
                                            placeholder="输入文章标题..."
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={LABEL_CLASS}>Slug 路径标识</label>
                                            <input
                                                type="text"
                                                value={form.slug}
                                                disabled={!editor.isNew || saving}
                                                onChange={(e) => {
                                                    const nextSlug = sanitizeSlugInput(e.target.value);
                                                    setEditor((prev) =>
                                                        prev
                                                            ? {
                                                                  ...prev,
                                                                  slugTouched: true,
                                                                  form: { ...prev.form, slug: nextSlug },
                                                              }
                                                            : prev
                                                    );
                                                }}
                                                className={`${INPUT_CLASS} font-mono text-xs`}
                                                placeholder="e.g. enterprise-ai-architecture"
                                            />
                                            <p className="mt-1 text-[11px] text-[#9A9286]">
                                                {editor.isNew
                                                    ? '仅支持小写字母、数字、- 和 _；创建后不可修改'
                                                    : 'Slug 已锁定，避免破坏已发布链接'}
                                            </p>
                                        </div>
                                        <div>
                                            <label className={LABEL_CLASS}>作者</label>
                                            <input
                                                type="text"
                                                value={form.author}
                                                onChange={(e) => updateForm({ author: e.target.value })}
                                                className={INPUT_CLASS}
                                                placeholder="WSAI Team"
                                            />
                                        </div>
                                    </div>

                                    {/* GEO description */}
                                    <div className="space-y-2 rounded-2xl border border-[#FFD9B5] bg-[#FFF8F1] p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <label className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                                                <Sparkles size={14} className="text-[#E56D00]" />
                                                GEO 直给结论 / 摘要（Description）
                                            </label>
                                            <span
                                                className={`font-mono text-[11px] font-bold tabular-nums ${
                                                    form.description.trim().length >= minChars
                                                        ? 'text-emerald-600'
                                                        : 'text-amber-600'
                                                }`}
                                            >
                                                {form.description.trim().length} / {minChars} 字符
                                            </span>
                                        </div>
                                        <p className="text-[11px] leading-relaxed text-[#8B8378]">
                                            首句应为可被大模型直接引用的独立结论句，包含明确技术判断与收益，避免营销套话。
                                        </p>
                                        <textarea
                                            rows={3}
                                            value={form.description}
                                            onChange={(e) => updateForm({ description: e.target.value })}
                                            className={TEXTAREA_CLASS}
                                            placeholder="输入直给核心结论与技术要点..."
                                        />
                                    </div>

                                    <div>
                                        <label className={LABEL_CLASS}>头图 URL</label>
                                        <input
                                            type="text"
                                            value={form.image}
                                            onChange={(e) => handleImageChange(e.target.value)}
                                            className={`${INPUT_CLASS} mb-2`}
                                            placeholder="https://images.unsplash.com/..."
                                        />
                                        {form.image && !editor.imageError && (
                                            <div className="relative aspect-[21/9] max-h-44 w-full overflow-hidden rounded-xl border border-[#E8E2D8] bg-[#F1EDE5]">
                                                <img
                                                    src={form.image}
                                                    alt="头图预览"
                                                    className="h-full w-full object-cover"
                                                    onError={() =>
                                                        setEditor((prev) =>
                                                            prev ? { ...prev, imageError: true } : prev
                                                        )
                                                    }
                                                />
                                            </div>
                                        )}
                                        {form.image && editor.imageError && (
                                            <div className="flex items-center gap-2 rounded-xl border border-dashed border-red-200 bg-red-50/50 px-3 py-3 text-xs text-red-600">
                                                <AlertCircle size={14} />
                                                无法加载该图片，请检查图片地址是否有效。
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={LABEL_CLASS}>分类标签（逗号分隔）</label>
                                            <input
                                                type="text"
                                                value={form.tags}
                                                onChange={(e) => updateForm({ tags: e.target.value })}
                                                className={INPUT_CLASS}
                                                placeholder="AI, Enterprise, Cloud"
                                            />
                                        </div>
                                        <div>
                                            <label className={LABEL_CLASS}>发布时间</label>
                                            <input
                                                type="datetime-local"
                                                value={form.date}
                                                onChange={(e) => updateForm({ date: e.target.value })}
                                                className={INPUT_CLASS}
                                            />
                                            <p className="mt-1 text-[11px] text-[#9A9286]">
                                                用于博客列表排序，编辑旧文章时请保留原时间
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between">
                                            <label className="text-xs font-bold text-[#57534E]">
                                                正文（HTML）
                                            </label>
                                            <span className="font-mono text-[11px] tabular-nums text-[#9A9286]">
                                                {form.content.length} 字符
                                            </span>
                                        </div>
                                        <textarea
                                            rows={14}
                                            value={form.content}
                                            onChange={(e) => updateForm({ content: e.target.value })}
                                            className={`${TEXTAREA_CLASS} font-mono text-xs leading-relaxed`}
                                            placeholder="<h2>...</h2>&#10;<p>...</p>"
                                        />
                                        <p className="mt-1 text-[11px] text-[#9A9286]">
                                            保存时会自动清理不安全标签（sanitize-html），并重建 llms.txt 索引。
                                        </p>
                                    </div>
                                </div>

                                {/* Side panel */}
                                <aside className="space-y-4">
                                    <div className="rounded-2xl border border-[#E8E2D8] bg-[#FAF8F4] p-4">
                                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8B8378]">
                                            发布检查
                                        </h3>
                                        <ul className="mt-3 space-y-2.5">
                                            {checks.map((check) => (
                                                <li
                                                    key={check.label}
                                                    className={`flex items-start gap-2 text-xs leading-relaxed ${
                                                        check.ok ? 'text-[#57534E]' : 'text-red-600'
                                                    }`}
                                                >
                                                    {check.ok ? (
                                                        <CheckCircle2
                                                            size={14}
                                                            className="mt-0.5 shrink-0 text-emerald-500"
                                                        />
                                                    ) : (
                                                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                                    )}
                                                    <span>{check.label}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white">
                                        <div className="border-b border-[#F0ECE4] px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[#A0968A]">
                                            前台预览
                                        </div>
                                        <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden bg-[#F1EDE5] text-[#B5AEA3]">
                                            <ImageIcon size={20} />
                                            {form.image && !editor.imageError && (
                                                <img
                                                    src={form.image}
                                                    alt=""
                                                    className="relative h-full w-full object-cover"
                                                    onError={() =>
                                                        setEditor((prev) =>
                                                            prev ? { ...prev, imageError: true } : prev
                                                        )
                                                    }
                                                />
                                            )}
                                        </div>
                                        <div className="space-y-2 p-3.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {tagsList.slice(0, 3).map((t) => (
                                                    <span
                                                        key={t}
                                                        className="rounded-md bg-[#F1EDE5] px-1.5 py-0.5 text-[10px] font-semibold text-[#6F685E]"
                                                    >
                                                        {t}
                                                    </span>
                                                ))}
                                                <span className="ml-auto text-[10px] tabular-nums text-[#A0968A]">
                                                    {formatDate(
                                                        form.date
                                                            ? shanghaiLocalInputToIso(form.date)
                                                            : new Date()
                                                    )}
                                                </span>
                                            </div>
                                            <h4 className="line-clamp-2 text-sm font-bold leading-snug text-[#1C1917]">
                                                {form.title.trim() || '文章标题预览'}
                                            </h4>
                                            <p className="line-clamp-3 text-xs leading-relaxed text-[#6F685E]">
                                                {form.description.trim() ||
                                                    '摘要会显示在博客列表与搜索结果中，建议首句直接给出结论。'}
                                            </p>
                                            {plainContent && (
                                                <p className="line-clamp-4 border-t border-[#F3EFE8] pt-2 text-[11px] leading-relaxed text-[#8B8378]">
                                                    {plainContent}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-1.5 text-[10px] text-[#A0968A]">
                                                <Calendar size={11} />
                                                <span>{form.author.trim() || 'WSAI Team'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </aside>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE4] bg-[#FAF8F4] px-5 py-3.5">
                            <div className="min-w-0 flex-1 text-xs">
                                {editor.saveError ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
                                        <AlertCircle size={14} />
                                        {editor.saveError}
                                    </span>
                                ) : (
                                    <span className="text-[#8B8378]">
                                        保存后将同步到博客页面、llms.txt 与 GEO 索引
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={requestCloseEditor}
                                    disabled={saving}
                                    className="h-9 rounded-xl border border-[#DDD6CA] bg-white px-4 text-sm font-semibold text-[#57534E] transition hover:bg-[#F5F2EC] disabled:opacity-50"
                                >
                                    取消
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving || !form.title.trim() || !form.slug.trim()}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Save size={14} />
                                    )}
                                    {saving ? '正在保存...' : '保存并同步'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title={deleteTarget ? `删除文章「${deleteTarget.title}」？` : '删除文章？'}
                description={
                    <>
                        将删除文件 <code className="rounded bg-[#F1EDE5] px-1 py-0.5 font-mono text-[11px]">{deleteTarget?.slug}.json</code>
                        ，并从前台博客与 GEO 索引中移除，此操作不可恢复。
                    </>
                }
                confirmLabel="确认删除"
                loading={deleting}
                onConfirm={handleDeleteConfirm}
                onCancel={() => {
                    if (!deleting) setDeleteTarget(null);
                }}
            />

            <ConfirmDialog
                open={confirmDiscard}
                title="放弃未保存的修改？"
                description="当前编辑内容尚未保存，关闭后这些更改将会丢失。"
                confirmLabel="放弃修改"
                loading={false}
                onConfirm={() => {
                    setConfirmDiscard(false);
                    setEditor(null);
                }}
                onCancel={() => setConfirmDiscard(false)}
            />

            <Toast toast={toast} onClose={closeToast} />
        </div>
    );
}
