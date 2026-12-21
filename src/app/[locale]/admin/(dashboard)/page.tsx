import React from 'react';
import Link from 'next/link';
import {
    ArrowRight,
    Bot,
    ChevronRight,
    Clock,
    FileText,
    Image as ImageIcon,
    MessageSquare,
    PenLine,
    Sparkles,
    Users,
} from 'lucide-react';
import { requireAdminAuth } from '@/lib/auth';
import prisma from '@/lib/prisma/client';
import { getArticleLocaleSummaries } from '@/lib/articles';
import {
    formatDate,
    formatDateTime,
    formatShortDate,
    getShanghaiDayKey,
    getShanghaiDayStart,
} from '@/lib/adminFormat';
import { MetricCard, PageHeader, StatusBadge } from '@/components/admin/AdminUI';

const LOCALE_LABELS: Record<string, string> = {
    zh: '中文',
    en: 'English',
    ja: '日本語',
};

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function AdminDashboardPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    await requireAdminAuth(locale);

    const now = new Date();
    const todayKey = getShanghaiDayKey(now);
    const weekStart = getShanghaiDayStart(new Date(now.getTime() - 6 * DAY_MS));

    const [
        totalConsultations,
        pendingConsultations,
        processedConsultations,
        archivedConsultations,
        recentConsultations,
        weekConsultations,
    ] = await Promise.all([
        prisma.consultation.count(),
        prisma.consultation.count({ where: { status: 'pending' } }),
        prisma.consultation.count({ where: { status: 'processed' } }),
        prisma.consultation.count({ where: { status: 'archived' } }),
        prisma.consultation.findMany({
            orderBy: { createdAt: 'desc' },
            take: 5,
        }),
        prisma.consultation.findMany({
            where: { createdAt: { gte: weekStart } },
            select: { createdAt: true },
        }),
    ]);

    const todayNew = weekConsultations.filter((c) => getShanghaiDayKey(c.createdAt) === todayKey).length;
    const weekNew = weekConsultations.length;

    const trendDays = Array.from({ length: 7 }, (_, i) => {
        const dayStart = new Date(weekStart.getTime() + i * DAY_MS);
        const key = getShanghaiDayKey(dayStart);
        const count = weekConsultations.filter((c) => getShanghaiDayKey(c.createdAt) === key).length;
        return { key, label: formatShortDate(dayStart), count };
    });
    const maxTrend = Math.max(1, ...trendDays.map((d) => d.count));

    const localeSummaries = getArticleLocaleSummaries();
    const articlesTotal = localeSummaries.reduce((sum, s) => sum + s.total, 0);
    const articlesReady = localeSummaries.reduce((sum, s) => sum + s.ready, 0);
    const articlesNeedsWork = localeSummaries.reduce((sum, s) => sum + s.needsWork, 0);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="运营工作台"
                title="运营总览"
                description={`${formatDate(now)} · 咨询线索、内容资产与 GEO 就绪度一屏掌握。`}
                actions={
                    <>
                        <Link
                            href={`/${locale}/admin/consultations`}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDD6CA] bg-white px-4 text-sm font-semibold text-[#3F3A34] transition hover:bg-[#FAF8F4]"
                        >
                            <MessageSquare size={15} />
                            全部线索
                        </Link>
                        <Link
                            href={`/${locale}/admin/articles?new=1`}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00]"
                        >
                            <PenLine size={15} />
                            撰写文章
                        </Link>
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    label="待处理线索"
                    value={pendingConsultations}
                    tone="amber"
                    icon={<Clock size={17} />}
                    hint={`今日新增 ${todayNew} 条 · 近 7 天 ${weekNew} 条`}
                />
                <MetricCard
                    label="累计咨询"
                    value={totalConsultations}
                    tone="blue"
                    icon={<Users size={17} />}
                    hint={`已处理 ${processedConsultations} 条 · 已归档 ${archivedConsultations} 条`}
                />
                <MetricCard
                    label="内容资产"
                    value={articlesTotal}
                    tone="orange"
                    icon={<FileText size={17} />}
                    hint={`${articlesReady} 篇 GEO 就绪 · 覆盖 3 个语种`}
                />
                <MetricCard
                    label="待增强内容"
                    value={articlesNeedsWork}
                    tone={articlesNeedsWork > 0 ? 'amber' : 'emerald'}
                    icon={<Sparkles size={17} />}
                    hint={
                        articlesNeedsWork > 0
                            ? '补充直给结论、头图或标签以提升引用率'
                            : '全部文章均已满足 GEO 基础规范'
                    }
                />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                {/* Recent consultations */}
                <section className="self-start overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                    <div className="flex items-center justify-between gap-4 border-b border-[#F0ECE4] px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-[#1C1917]">最新咨询线索</h2>
                            <p className="mt-0.5 text-xs text-[#8B8378]">按提交时间倒序 · 最近 5 条</p>
                        </div>
                        <Link
                            href={`/${locale}/admin/consultations`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#E56D00] transition hover:text-[#B85600]"
                        >
                            全部线索
                            <ArrowRight size={13} />
                        </Link>
                    </div>

                    {recentConsultations.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1EDE5] text-[#A0968A]">
                                <MessageSquare size={18} />
                            </div>
                            <p className="text-sm font-bold text-[#1C1917]">还没有收到咨询线索</p>
                            <p className="mt-1 text-xs text-[#8B8378]">
                                访客通过官网联系表单提交后，会第一时间出现在这里。
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-[#F3EFE8]">
                            {recentConsultations.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/${locale}/admin/consultations?focus=${item.id}`}
                                    className="group flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-[#FAF8F4]"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EDE5] text-sm font-bold text-[#6F685E] transition group-hover:bg-[#FF7A00] group-hover:text-white">
                                        {item.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                            <span className="text-sm font-bold text-[#1C1917]">{item.name}</span>
                                            {item.company && (
                                                <span className="truncate text-xs text-[#8B8378]">
                                                    {item.company}
                                                </span>
                                            )}
                                            {item.service && (
                                                <span className="rounded-md bg-[#F1EDE5] px-1.5 py-0.5 text-[10px] font-semibold text-[#6F685E]">
                                                    {item.service}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 line-clamp-1 text-xs text-[#8B8378]">
                                            {item.message || item.email}
                                        </p>
                                    </div>
                                    <div className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
                                        <StatusBadge status={item.status} />
                                        <span className="text-[11px] tabular-nums text-[#A0968A]">
                                            {formatDateTime(item.createdAt)}
                                        </span>
                                    </div>
                                    <ChevronRight
                                        size={15}
                                        className="shrink-0 text-[#CFC8BC] transition group-hover:translate-x-0.5 group-hover:text-[#FF7A00]"
                                    />
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Right column */}
                <div className="space-y-5">
                    {/* 7-day trend */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-sm font-bold text-[#1C1917]">近 7 天线索趋势</h2>
                                <p className="mt-0.5 text-xs text-[#8B8378]">每日新增咨询数量</p>
                            </div>
                            <span className="text-2xl font-bold tabular-nums tracking-tight text-[#1C1917]">
                                {weekNew}
                                <span className="ml-1 text-xs font-medium text-[#8B8378]">条</span>
                            </span>
                        </div>
                        <div className="mt-5 flex h-28 items-end gap-2">
                            {trendDays.map((day) => {
                                const height = day.count > 0 ? Math.max(10, (day.count / maxTrend) * 100) : 4;
                                return (
                                    <div
                                        key={day.key}
                                        className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                                        title={`${day.key}：${day.count} 条`}
                                    >
                                        <div className="flex w-full flex-1 items-end justify-center">
                                            <div
                                                className={`w-full max-w-[26px] rounded-t-md transition-all ${
                                                    day.count > 0 ? 'bg-[#FF7A00]' : 'bg-[#EDE7DD]'
                                                }`}
                                                style={{ height: `${height}%` }}
                                            />
                                        </div>
                                        <span className="text-[10px] font-medium tabular-nums text-[#A0968A]">
                                            {day.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Content readiness */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold text-[#1C1917]">内容就绪度</h2>
                                <p className="mt-0.5 text-xs text-[#8B8378]">摘要长度 · 头图 · 标签</p>
                            </div>
                            <Link
                                href={`/${locale}/admin/articles`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#E56D00] transition hover:text-[#B85600]"
                            >
                                管理内容
                                <ArrowRight size={13} />
                            </Link>
                        </div>
                        <div className="mt-4 space-y-3.5">
                            {localeSummaries.map((s) => {
                                const pct = s.total > 0 ? Math.round((s.ready / s.total) * 100) : 0;
                                return (
                                    <div key={s.locale}>
                                        <div className="mb-1.5 flex items-center justify-between text-xs">
                                            <span className="font-bold text-[#3F3A34]">
                                                {LOCALE_LABELS[s.locale] || s.locale}
                                            </span>
                                            <span className="tabular-nums text-[#8B8378]">
                                                {s.ready}/{s.total} 篇就绪
                                            </span>
                                        </div>
                                        <div className="h-1.5 overflow-hidden rounded-full bg-[#F1EDE5]">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    s.total > 0 && s.ready === s.total
                                                        ? 'bg-emerald-500'
                                                        : 'bg-[#FF7A00]'
                                                }`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Quick actions */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-2 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <Link
                            href={`/${locale}/admin/consultations`}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#FAF8F4]"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <MessageSquare size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-[#1C1917]">处理咨询线索</span>
                                <span className="block text-xs text-[#8B8378]">
                                    {pendingConsultations > 0
                                        ? `${pendingConsultations} 条线索等待跟进`
                                        : '当前没有待处理线索'}
                                </span>
                            </span>
                            <ChevronRight size={15} className="text-[#CFC8BC]" />
                        </Link>
                        <Link
                            href={`/${locale}/admin/geo`}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#FAF8F4]"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1E3] text-[#E56D00]">
                                <Sparkles size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-[#1C1917]">运行 GEO 审计</span>
                                <span className="block text-xs text-[#8B8378]">
                                    检查全站页面的大模型引用就绪度
                                </span>
                            </span>
                            <ChevronRight size={15} className="text-[#CFC8BC]" />
                        </Link>
                        <Link
                            href={`/${locale}/admin/ai-chat`}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#FAF8F4]"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Bot size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-[#1C1917]">配置 AI 客服</span>
                                <span className="block text-xs text-[#8B8378]">
                                    管理 MaxKB 接入方式、连接测试与前台展示
                                </span>
                            </span>
                            <ChevronRight size={15} className="text-[#CFC8BC]" />
                        </Link>
                        <Link
                            href={`/${locale}/admin/images`}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#FAF8F4]"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                                <ImageIcon size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold text-[#1C1917]">检查媒体图片</span>
                                <span className="block text-xs text-[#8B8378]">
                                    探活全站图片与品牌资源链接
                                </span>
                            </span>
                            <ChevronRight size={15} className="text-[#CFC8BC]" />
                        </Link>
                    </section>
                </div>
            </div>
        </div>
    );
}
