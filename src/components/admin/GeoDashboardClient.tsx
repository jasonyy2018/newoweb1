'use client';

import React, { useCallback, useMemo, useState, useTransition } from 'react';
import {
    AlertTriangle,
    Award,
    BarChart2,
    CheckCircle2,
    ExternalLink,
    RefreshCw,
    Search,
    Sparkles,
    XCircle,
} from 'lucide-react';
import { getGeoAuditReportAction } from '@/app/actions/geo';
import type { GeoAuditReport } from '@/lib/geo/geoOptimizer';
import { formatDateTime } from '@/lib/adminFormat';
import {
    EmptyState,
    MetricCard,
    PageHeader,
    Pagination,
    SearchField,
    Segmented,
    Toast,
    type ToastState,
} from '@/components/admin/AdminUI';

const TYPE_LABELS: Record<string, string> = {
    solution: '解决方案',
    'case-study': '标杆案例',
    blog: '技术博文',
    static: '静态页面',
};

function scoreBadgeClass(score: number): string {
    if (score >= 90) return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    if (score >= 80) return 'bg-sky-50 text-sky-700 ring-sky-200';
    if (score >= 70) return 'bg-amber-50 text-amber-700 ring-amber-200';
    return 'bg-red-50 text-red-700 ring-red-200';
}

export default function GeoDashboardClient({
    initialReport,
    initialError = null,
}: {
    initialReport: GeoAuditReport | null;
    initialError?: string | null;
}) {
    const [report, setReport] = useState<GeoAuditReport | null>(initialReport);
    const [loadError, setLoadError] = useState<string | null>(initialError);
    const [isPending, startTransition] = useTransition();
    const [filterType, setFilterType] = useState<string>('all');
    const [filterLocale, setFilterLocale] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [page, setPage] = useState(1);
    const [expandedPageId, setExpandedPageId] = useState<string | null>(null);
    const [toast, setToast] = useState<ToastState>(null);
    const closeToast = useCallback(() => setToast(null), []);

    function handleReAudit() {
        startTransition(async () => {
            try {
                const res = await getGeoAuditReportAction();
                if (res.success && res.data) {
                    setReport(res.data);
                    setLoadError(null);
                    setToast({ tone: 'success', message: '已完成全站 GEO 重新审计' });
                } else {
                    setLoadError(res.error || 'GEO 审计失败');
                    setToast({ tone: 'error', message: res.error || 'GEO 审计失败' });
                }
            } catch {
                setToast({ tone: 'error', message: 'GEO 审计失败，请稍后重试' });
            }
        });
    }

    const filteredPages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const pages = report?.pages ?? [];
        return pages.filter((p) => {
            if (filterType !== 'all' && p.type !== filterType) return false;
            if (filterLocale !== 'all' && p.locale !== filterLocale) return false;
            if (q) {
                return p.title.toLowerCase().includes(q) || p.path.toLowerCase().includes(q);
            }
            return true;
        });
    }, [report, filterType, filterLocale, searchQuery]);

    const PAGE_SIZE = 10;
    const totalPages = Math.max(1, Math.ceil(filteredPages.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedPages = filteredPages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    if (!report) {
        return (
            <div className="space-y-5">
                <PageHeader
                    eyebrow="内容诊断"
                    title="全站 GEO 审计"
                    description="基于结论前置、量化指标、权威来源、真实引述与 Schema 覆盖五个维度评分。"
                />
                <div className="rounded-2xl border border-[#E8E2D8] bg-white p-8 text-center shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <AlertTriangle size={22} />
                    </div>
                    <h2 className="mt-4 text-base font-bold text-[#1C1917]">GEO 审计暂时无法加载</h2>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#8B8378]">
                        页面文件可能暂时不可用，可点击下方按钮重新执行一次全站审计。
                    </p>
                    {loadError && (
                        <p className="mx-auto mt-3 max-w-xl break-words rounded-xl bg-[#FAF8F4] px-4 py-2.5 font-mono text-xs text-[#7A7368]">
                            {loadError}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={handleReAudit}
                        disabled={isPending}
                        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:opacity-60"
                    >
                        <RefreshCw size={15} className={isPending ? 'animate-spin' : ''} />
                        {isPending ? '深度审计中...' : '重新全量审计'}
                    </button>
                </div>
                <Toast toast={toast} onClose={closeToast} />
            </div>
        );
    }

    const highReady = report.gradeSummary.aPlus + report.gradeSummary.a;

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="内容诊断"
                title="全站 GEO 审计"
                description={`上次扫描：${formatDateTime(report.timestamp)} · 基于结论前置、量化指标、权威来源、真实引述与 Schema 覆盖五个维度评分。`}
                actions={
                    <button
                        type="button"
                        onClick={handleReAudit}
                        disabled={isPending}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:opacity-60"
                    >
                        <RefreshCw size={15} className={isPending ? 'animate-spin' : ''} />
                        {isPending ? '深度审计中...' : '重新全量审计'}
                    </button>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    label="全站平均得分"
                    value={
                        <span>
                            {report.averageScore.toFixed(1)}
                            <span className="ml-1 text-sm font-medium text-[#9A9286]">/ 100</span>
                        </span>
                    }
                    tone="orange"
                    icon={<Award size={17} />}
                    hint="五个核心维度加权评测"
                />
                <MetricCard
                    label="已扫描页面"
                    value={report.totalPages}
                    tone="slate"
                    icon={<BarChart2 size={17} />}
                    hint="覆盖解决方案、案例与博客（中 / EN / 日）"
                />
                <MetricCard
                    label="高引用就绪 (A+/A)"
                    value={highReady}
                    tone="emerald"
                    icon={<CheckCircle2 size={17} />}
                    hint={`${
                        report.totalPages > 0
                            ? ((highReady / report.totalPages) * 100).toFixed(1)
                            : '0.0'
                    }% 页面达到高曝光基准`}
                />
                <MetricCard
                    label="待优化页面 (<70 分)"
                    value={report.gradeSummary.c}
                    tone={report.gradeSummary.c > 0 ? 'amber' : 'emerald'}
                    icon={<AlertTriangle size={17} />}
                    hint="建议补充数据点、权威依据与客户证言"
                />
            </div>

            {/* Scoring dimensions */}
            <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="flex items-center gap-2">
                    <Sparkles size={15} className="text-[#E56D00]" />
                    <h2 className="text-sm font-bold text-[#1C1917]">GEO 五维评分模型</h2>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {[
                        ['1. Conclusion First', '首屏提供直给独立判断句，拒绝营销废话'],
                        ['2. Statistics & Metrics', '提供 %, 毫秒, ROI 等可验证量化指标'],
                        ['3. Authoritative Sources', 'ISO / SOC2 / 实测协议等权威背书'],
                        ['4. Quotations & Proof', '客户原声、落地评价与负责人证言'],
                        ['5. Schema.org Coverage', 'Service / CaseStudy / Article / FAQPage'],
                    ].map(([title, desc]) => (
                        <div key={title} className="rounded-xl border border-[#F0ECE4] bg-[#FAF8F4] p-3">
                            <div className="text-xs font-bold text-[#3F3A34]">{title}</div>
                            <p className="mt-1 text-[11px] leading-relaxed text-[#8B8378]">{desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Filter bar */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E8E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <Segmented
                    value={filterType}
                    onChange={(v) => {
                        setFilterType(v);
                        setPage(1);
                    }}
                    options={[
                        { value: 'all', label: '全部类型' },
                        { value: 'solution', label: '解决方案' },
                        { value: 'case-study', label: '标杆案例' },
                        { value: 'blog', label: '技术博文' },
                    ]}
                />
                <Segmented
                    value={filterLocale}
                    onChange={(v) => {
                        setFilterLocale(v);
                        setPage(1);
                    }}
                    options={[
                        { value: 'all', label: '全部语种' },
                        { value: 'zh', label: '中文' },
                        { value: 'en', label: 'EN' },
                        { value: 'ja', label: '日本語' },
                    ]}
                />
                <div className="ml-auto w-full sm:w-auto">
                    <SearchField
                        value={searchQuery}
                        onChange={(v) => {
                            setSearchQuery(v);
                            setPage(1);
                        }}
                        placeholder="搜索页面标题或路径..."
                    />
                </div>
            </div>

            {/* Pages table */}
            <section className="overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="flex items-center justify-between border-b border-[#F0ECE4] px-5 py-3">
                    <h2 className="text-sm font-bold text-[#1C1917]">页面诊断明细</h2>
                    <span className="text-xs tabular-nums text-[#8B8378]">
                        显示 {filteredPages.length} / {report.pages.length} 个页面
                    </span>
                </div>

                {filteredPages.length === 0 ? (
                    <div className="p-5">
                        <EmptyState
                            icon={<Search size={20} />}
                            title="没有符合条件的页面"
                            description="试试调整类型、语种或搜索关键词。"
                            action={
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFilterType('all');
                                        setFilterLocale('all');
                                        setSearchQuery('');
                                        setPage(1);
                                    }}
                                    className="rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-xs font-bold text-[#3F3A34] transition hover:bg-[#FAF8F4]"
                                >
                                    清空筛选
                                </button>
                            }
                        />
                    </div>
                ) : (
                    <div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-xs">
                            <thead className="border-b border-[#F0ECE4] bg-[#FAF8F4] text-[11px] font-bold uppercase tracking-wider text-[#A0968A]">
                                <tr>
                                    <th className="px-5 py-3">页面 / 标题</th>
                                    <th className="px-4 py-3">类型 / 语种</th>
                                    <th className="px-4 py-3">GEO 得分</th>
                                    <th className="px-4 py-3">结论前置</th>
                                    <th className="px-4 py-3">量化数据点</th>
                                    <th className="px-4 py-3">权威来源</th>
                                    <th className="px-4 py-3">Schema</th>
                                    <th className="px-5 py-3 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F3EFE8]">
                                {paginatedPages.map((page) => {
                                    const isExpanded = expandedPageId === page.id;
                                    return (
                                        <React.Fragment key={page.id}>
                                            <tr className="transition hover:bg-[#FAF8F4]">
                                                <td className="max-w-[280px] px-5 py-3.5">
                                                    <div className="truncate font-bold text-[#1C1917]">
                                                        {page.title}
                                                    </div>
                                                    <div className="mt-0.5 truncate text-[11px] text-[#9A9286]">
                                                        {page.path}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span className="mr-1.5 rounded-md bg-[#F1EDE5] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#57534E]">
                                                        {page.locale}
                                                    </span>
                                                    <span className="text-[#6F685E]">
                                                        {TYPE_LABELS[page.type] || page.type}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 tabular-nums ${scoreBadgeClass(
                                                            page.score
                                                        )}`}
                                                    >
                                                        {page.score}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {page.hasConclusionFirst ? (
                                                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                                                            <CheckCircle2 size={13} /> 达标
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                                                            <XCircle size={13} /> 不足
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 font-semibold tabular-nums text-[#57534E]">
                                                    {page.statisticCount} 个
                                                </td>
                                                <td className="px-4 py-3.5 font-semibold tabular-nums text-[#57534E]">
                                                    {page.sourceCitations} 个
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {page.hasSchemaMarkup ? (
                                                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                                                            <CheckCircle2 size={13} /> 已注入
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                                                            <AlertTriangle size={13} /> 缺失
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setExpandedPageId(isExpanded ? null : page.id)
                                                            }
                                                            className="rounded-lg border border-[#E8E2D8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#57534E] transition hover:bg-[#FAF8F4]"
                                                        >
                                                            {isExpanded ? '收起' : '诊断建议'}
                                                        </button>
                                                        <a
                                                            href={page.path}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E2D8] bg-white text-[#8B8378] transition hover:border-[#FF7A00]/40 hover:text-[#E56D00]"
                                                            title="访问页面"
                                                            aria-label="访问页面"
                                                        >
                                                            <ExternalLink size={13} />
                                                        </a>
                                                    </div>
                                                </td>
                                            </tr>

                                            {isExpanded && (
                                                <tr className="bg-[#FAF8F4]">
                                                    <td colSpan={8} className="px-5 py-4">
                                                        <div className="rounded-xl border border-[#E8E2D8] bg-white p-4 text-xs">
                                                            <div className="mb-2 flex items-center gap-1.5 font-bold text-[#1C1917]">
                                                                <AlertTriangle
                                                                    size={14}
                                                                    className="text-amber-500"
                                                                />
                                                                <span>逐页 GEO 诊断差距与优化建议</span>
                                                            </div>
                                                            {page.gaps.length > 0 ? (
                                                                <ul className="list-disc space-y-1.5 pl-5 text-[#57534E]">
                                                                    {page.gaps.map((gap, i) => (
                                                                        <li key={i}>{gap}</li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="flex items-center gap-1.5 font-semibold text-emerald-600">
                                                                    <CheckCircle2 size={14} />
                                                                    本页完全符合 GEO 高引用就绪标准，可被大模型直接引用。
                                                                </p>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        page={safePage}
                        totalPages={totalPages}
                        totalItems={filteredPages.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setPage}
                    />
                    </div>
                )}
            </section>

            <Toast toast={toast} onClose={closeToast} />
        </div>
    );
}
