'use client';

import React, { useCallback, useMemo, useState, useTransition } from 'react';
import {
    CheckCircle2,
    ExternalLink,
    Image as ImageIcon,
    RefreshCw,
    Search,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import { auditImagesAction, type ImageHealthItem } from '@/app/actions/images';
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

const CATEGORY_LABELS: Record<string, string> = {
    solution: '解决方案',
    case: '标杆案例',
    blog: '技术博文',
    static: '品牌资源',
};

export default function ImageHealthClient({
    initialData,
}: {
    initialData: {
        total: number;
        healthy: number;
        broken: number;
        items: ImageHealthItem[];
    };
}) {
    const [data, setData] = useState(initialData);
    const [isPending, startTransition] = useTransition();
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [page, setPage] = useState(1);
    const [toast, setToast] = useState<ToastState>(null);
    const closeToast = useCallback(() => setToast(null), []);

    function handleReAudit() {
        startTransition(async () => {
            try {
                const res = await auditImagesAction();
                if (res.success && res.data) {
                    setData(res.data);
                    setToast({
                        tone: res.data.broken > 0 ? 'info' : 'success',
                        message:
                            res.data.broken > 0
                                ? `扫描完成，发现 ${res.data.broken} 个异常资源`
                                : '扫描完成，全站图片访问正常',
                    });
                } else {
                    setToast({ tone: 'error', message: res.error || '图片检测失败' });
                }
            } catch {
                setToast({ tone: 'error', message: '图片检测失败，请稍后重试' });
            }
        });
    }

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return data.items.filter((item) => {
            if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
            if (statusFilter === 'broken' && item.isOk) return false;
            if (statusFilter === 'healthy' && !item.isOk) return false;
            if (q) {
                return (
                    item.url.toLowerCase().includes(q) ||
                    item.sources.some((s) => s.toLowerCase().includes(q))
                );
            }
            return true;
        });
    }, [data.items, categoryFilter, statusFilter, searchQuery]);

    const PAGE_SIZE = 10;
    const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    const availability = data.total > 0 ? (data.healthy / data.total) * 100 : 100;
    const formatSources = (sources: string[]) => {
        if (sources.length <= 2) return sources.join('、');
        return `${sources.slice(0, 2).join('、')} 等 ${sources.length} 个页面`;
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="系统诊断"
                title="媒体健康"
                description="探活全站解决方案、客户标杆案例、技术博文及品牌媒体资源，及时发现 404 或超时图片。"
                actions={
                    <button
                        type="button"
                        onClick={handleReAudit}
                        disabled={isPending}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:opacity-60"
                    >
                        <RefreshCw size={15} className={isPending ? 'animate-spin' : ''} />
                        {isPending ? '全站扫描中...' : '重新检测全站图片'}
                    </button>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard
                    label="媒体资源总数"
                    value={data.total}
                    tone="slate"
                    icon={<ShieldCheck size={17} />}
                    hint="涵盖外链 CDN 与本地图片"
                />
                <MetricCard
                    label="正常访问 (2xx / 3xx)"
                    value={data.healthy}
                    tone="emerald"
                    icon={<CheckCircle2 size={17} />}
                    hint={`可用率 ${availability.toFixed(1)}%`}
                />
                <MetricCard
                    label="失效故障"
                    value={data.broken}
                    tone={data.broken > 0 ? 'amber' : 'slate'}
                    icon={<XCircle size={17} />}
                    hint={data.broken === 0 ? '全站暂无损坏图片' : '建议尽快替换异常图片地址'}
                />
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E8E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <Segmented
                    value={categoryFilter}
                    onChange={(v) => {
                        setCategoryFilter(v);
                        setPage(1);
                    }}
                    options={[
                        { value: 'all', label: '全部分类' },
                        { value: 'solution', label: '解决方案' },
                        { value: 'case', label: '标杆案例' },
                        { value: 'blog', label: '技术博文' },
                        { value: 'static', label: '品牌资源' },
                    ]}
                />
                <Segmented
                    value={statusFilter}
                    onChange={(v) => {
                        setStatusFilter(v);
                        setPage(1);
                    }}
                    options={[
                        { value: 'all', label: '全部状态' },
                        { value: 'healthy', label: '仅正常' },
                        { value: 'broken', label: '仅异常' },
                    ]}
                />
                <div className="ml-auto w-full sm:w-auto">
                    <SearchField
                        value={searchQuery}
                        onChange={(v) => {
                            setSearchQuery(v);
                            setPage(1);
                        }}
                        placeholder="搜索图片 URL 或关联模块..."
                    />
                </div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="flex items-center justify-between border-b border-[#F0ECE4] px-5 py-3">
                    <h2 className="text-sm font-bold text-[#1C1917]">资源检测明细</h2>
                    <span className="text-xs tabular-nums text-[#8B8378]">
                        显示 {filteredItems.length} / {data.items.length} 个资源
                    </span>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="p-5">
                        <EmptyState
                            icon={<Search size={20} />}
                            title="没有符合条件的资源"
                            description="试试调整分类、状态或搜索关键词。"
                            action={
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCategoryFilter('all');
                                        setStatusFilter('all');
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
                        <table className="w-full min-w-[760px] text-left text-xs">
                            <thead className="border-b border-[#F0ECE4] bg-[#FAF8F4] text-[11px] font-bold uppercase tracking-wider text-[#A0968A]">
                                <tr>
                                    <th className="px-5 py-3">预览</th>
                                    <th className="px-4 py-3">关联模块 / 页面</th>
                                    <th className="px-4 py-3">分类</th>
                                    <th className="px-4 py-3">HTTP 状态</th>
                                    <th className="px-5 py-3">资源地址</th>
                                    <th className="px-5 py-3 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F3EFE8]">
                                {paginatedItems.map((item, idx) => (
                                    <tr key={`${item.url}-${idx}`} className="transition hover:bg-[#FAF8F4]">
                                        <td className="px-5 py-3">
                                            <div className="relative flex h-10 w-16 items-center justify-center overflow-hidden rounded-lg border border-[#E8E2D8] bg-[#F1EDE5] text-[#B5AEA3]">
                                                <ImageIcon size={14} />
                                                {item.isOk && (
                                                    <img
                                                        src={item.url}
                                                        alt=""
                                                        className="relative h-full w-full object-cover"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        </td>
                                        <td
                                            className="max-w-[280px] truncate px-4 py-3 font-semibold text-[#1C1917]"
                                            title={item.sources.join(', ')}
                                        >
                                            {item.isOk ? (
                                                formatSources(item.sources)
                                            ) : (
                                                <span className="font-normal text-[#57534E]">
                                                    {formatSources(item.sources)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-[#6F685E]">
                                            {CATEGORY_LABELS[item.category] || item.category}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            {item.isOk ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                                    <CheckCircle2 size={12} /> {item.status}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 ring-1 ring-red-200">
                                                    <XCircle size={12} /> {item.status}
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-w-[280px] truncate px-5 py-3 font-mono text-[11px] text-[#8B8378]">
                                            {item.url}
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <a
                                                href={item.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E2D8] bg-white text-[#8B8378] transition hover:border-[#FF7A00]/40 hover:text-[#E56D00]"
                                                title="打开原始图像"
                                                aria-label="打开原始图像"
                                            >
                                                <ExternalLink size={13} />
                                            </a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        page={safePage}
                        totalPages={totalPages}
                        totalItems={filteredItems.length}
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
