'use client';

import React, { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import {
    Archive,
    Building2,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Copy,
    Download,
    Loader2,
    Mail,
    MessageSquare,
    Phone,
    Trash2,
    X,
} from 'lucide-react';
import { deleteConsultation, updateConsultationStatus } from '@/app/actions/consultation';
import { formatDateTime, getShanghaiDayKey } from '@/lib/adminFormat';
import {
    ConfirmDialog,
    EmptyState,
    PageHeader,
    SearchField,
    Segmented,
    StatusBadge,
    Toast,
    consultationStatusLabel,
    type ToastState,
} from '@/components/admin/AdminUI';

export interface AdminConsultation {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    service: string | null;
    message: string | null;
    status: string;
    createdAt: string;
}

const PER_PAGE = 10;

const STATUS_OPTIONS = [
    { value: 'pending', label: '待处理', icon: Clock },
    { value: 'processed', label: '已处理', icon: CheckCircle2 },
    { value: 'archived', label: '已归档', icon: Archive },
] as const;

const STATUS_ACTIVE_CLASS: Record<string, string> = {
    pending: 'border-amber-300 bg-amber-50 text-amber-700',
    processed: 'border-emerald-300 bg-emerald-50 text-emerald-700',
    archived: 'border-slate-300 bg-slate-100 text-slate-600',
};

function csvEscape(value: unknown): string {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export default function ConsultationsClient({
    initialConsultations,
    locale,
    initialFocusId = null,
}: {
    initialConsultations: AdminConsultation[];
    locale: string;
    initialFocusId?: number | null;
}) {
    void locale;
    const [items, setItems] = useState<AdminConsultation[]>(initialConsultations);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'processed' | 'archived'>('all');
    const [serviceFilter, setServiceFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState<number | null>(initialFocusId);
    const [deleteTarget, setDeleteTarget] = useState<AdminConsultation | null>(null);
    const [pendingAction, setPendingAction] = useState<string | null>(null);
    const [toast, setToast] = useState<ToastState>(null);
    const [, startTransition] = useTransition();

    const closeToast = useCallback(() => setToast(null), []);

    const counts = useMemo(
        () => ({
            total: items.length,
            pending: items.filter((i) => i.status === 'pending').length,
            processed: items.filter((i) => i.status === 'processed').length,
            archived: items.filter((i) => i.status === 'archived').length,
        }),
        [items]
    );

    const todayKey = getShanghaiDayKey(new Date());
    const todayNew = useMemo(
        () => items.filter((i) => getShanghaiDayKey(i.createdAt) === todayKey).length,
        [items, todayKey]
    );

    const services = useMemo(() => {
        const set = new Set<string>();
        for (const item of items) {
            if (item.service) set.add(item.service);
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [items]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items.filter((item) => {
            if (statusFilter !== 'all' && item.status !== statusFilter) return false;
            if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
            if (q) {
                const haystack = [
                    item.name,
                    item.email,
                    item.company || '',
                    item.phone || '',
                    item.service || '',
                    item.message || '',
                ]
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [items, query, statusFilter, serviceFilter]);

    useEffect(() => {
        setPage(1);
    }, [query, statusFilter, serviceFilter]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const paged = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
    const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PER_PAGE + 1;
    const rangeEnd = Math.min(filtered.length, safePage * PER_PAGE);

    const selected = useMemo(
        () => (selectedId == null ? null : items.find((i) => i.id === selectedId) || null),
        [items, selectedId]
    );
    const drawerOpen = Boolean(selected);
    const hasActiveFilters = Boolean(query.trim()) || statusFilter !== 'all' || serviceFilter !== 'all';

    useEffect(() => {
        if (!drawerOpen && !deleteTarget) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [drawerOpen, deleteTarget]);

    useEffect(() => {
        if (!drawerOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !deleteTarget) setSelectedId(null);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [drawerOpen, deleteTarget]);

    function resetFilters() {
        setQuery('');
        setStatusFilter('all');
        setServiceFilter('all');
    }

    function changeStatus(item: AdminConsultation, next: string) {
        if (item.status === next || pendingAction) return;
        setPendingAction(`status-${item.id}`);
        startTransition(async () => {
            try {
                const res = await updateConsultationStatus(item.id, next);
                if (res.success) {
                    setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, status: next } : x))
                    );
                    setToast({
                        tone: 'success',
                        message: `已将「${item.name}」标记为${consultationStatusLabel(next)}`,
                    });
                } else {
                    setToast({ tone: 'error', message: res.error || '状态更新失败' });
                }
            } catch {
                setToast({ tone: 'error', message: '状态更新失败，请稍后重试' });
            } finally {
                setPendingAction(null);
            }
        });
    }

    function confirmDelete() {
        if (!deleteTarget || pendingAction) return;
        const target = deleteTarget;
        setPendingAction(`delete-${target.id}`);
        startTransition(async () => {
            try {
                const res = await deleteConsultation(target.id);
                if (res.success) {
                    setItems((prev) => prev.filter((x) => x.id !== target.id));
                    setDeleteTarget(null);
                    if (selectedId === target.id) setSelectedId(null);
                    setToast({ tone: 'success', message: `已删除「${target.name}」的咨询记录` });
                } else {
                    setToast({ tone: 'error', message: res.error || '删除失败' });
                }
            } catch {
                setToast({ tone: 'error', message: '删除失败，请稍后重试' });
            } finally {
                setPendingAction(null);
            }
        });
    }

    async function copyText(text: string, label: string) {
        try {
            await navigator.clipboard.writeText(text);
            setToast({ tone: 'info', message: `已复制${label}` });
        } catch {
            setToast({ tone: 'error', message: '复制失败，请手动选择文本复制' });
        }
    }

    function exportCsv() {
        const header = ['ID', '姓名', '邮箱', '电话', '公司', '意向服务', '状态', '提交时间', '留言'];
        const rows = filtered.map((item) => [
            item.id,
            item.name,
            item.email,
            item.phone || '',
            item.company || '',
            item.service || '',
            consultationStatusLabel(item.status),
            formatDateTime(item.createdAt),
            item.message || '',
        ]);
        const csv =
            '\uFEFF' +
            [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `consultations-${todayKey}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setToast({ tone: 'success', message: `已导出 ${filtered.length} 条线索为 CSV` });
    }

    const deleting = deleteTarget ? pendingAction === `delete-${deleteTarget.id}` : false;

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="客户线索"
                title="咨询线索"
                description={`共 ${counts.total} 条线索 · 待处理 ${counts.pending} 条 · 今日新增 ${todayNew} 条`}
                actions={
                    <button
                        type="button"
                        onClick={exportCsv}
                        disabled={filtered.length === 0}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDD6CA] bg-white px-4 text-sm font-semibold text-[#3F3A34] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Download size={15} />
                        导出 CSV
                    </button>
                }
            />

            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E8E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <Segmented
                    value={statusFilter}
                    onChange={(v) => setStatusFilter(v as typeof statusFilter)}
                    options={[
                        { value: 'all', label: '全部', count: counts.total },
                        { value: 'pending', label: '待处理', count: counts.pending },
                        { value: 'processed', label: '已处理', count: counts.processed },
                        { value: 'archived', label: '已归档', count: counts.archived },
                    ]}
                />
                {services.length > 0 && (
                    <select
                        value={serviceFilter}
                        onChange={(e) => setServiceFilter(e.target.value)}
                        className="h-10 rounded-xl border border-[#DDD6CA] bg-white px-3 text-sm font-medium text-[#3F3A34] outline-none transition focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15"
                        aria-label="按意向服务筛选"
                    >
                        <option value="all">全部意向服务</option>
                        {services.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>
                )}
                <div className="ml-auto w-full sm:w-auto">
                    <SearchField
                        value={query}
                        onChange={setQuery}
                        placeholder="搜索姓名、邮箱、公司或留言..."
                    />
                </div>
            </div>

            {/* List */}
            <section className="overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <div className="hidden grid-cols-[minmax(0,1fr)_130px_150px_110px] gap-4 border-b border-[#F0ECE4] bg-[#FAF8F4] px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#A0968A] sm:grid">
                    <span>线索</span>
                    <span>意向服务</span>
                    <span>提交时间</span>
                    <span className="text-right">状态</span>
                </div>

                {paged.length === 0 ? (
                    <div className="p-5">
                        <EmptyState
                            icon={<MessageSquare size={20} />}
                            title={
                                items.length === 0
                                    ? '还没有收到咨询线索'
                                    : '没有符合筛选条件的线索'
                            }
                            description={
                                items.length === 0
                                    ? '访客通过官网联系表单提交后，会显示在这里。'
                                    : '试试调整搜索关键词或筛选条件。'
                            }
                            action={
                                hasActiveFilters ? (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-xs font-bold text-[#3F3A34] transition hover:bg-[#FAF8F4]"
                                    >
                                        清空筛选
                                    </button>
                                ) : undefined
                            }
                        />
                    </div>
                ) : (
                    <div className="divide-y divide-[#F3EFE8]">
                        {paged.map((item) => {
                            const isMarking =
                                pendingAction === `status-${item.id}` ||
                                pendingAction === `delete-${item.id}`;
                            return (
                                <div
                                    key={item.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setSelectedId(item.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setSelectedId(item.id);
                                        }
                                    }}
                                    className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-5 py-4 transition hover:bg-[#FAF8F4] focus:bg-[#FAF8F4] focus:outline-none sm:grid-cols-[minmax(0,1fr)_130px_150px_110px] sm:items-center sm:gap-4"
                                >
                                    <div className="flex min-w-0 items-start gap-3.5">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EDE5] text-sm font-bold text-[#6F685E] transition group-hover:bg-[#FF7A00] group-hover:text-white">
                                            {item.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                <span className="text-sm font-bold text-[#1C1917]">
                                                    {item.name}
                                                </span>
                                                {item.company && (
                                                    <span className="inline-flex items-center gap-1 truncate text-xs text-[#8B8378]">
                                                        <Building2 size={11} className="shrink-0" />
                                                        {item.company}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-0.5 truncate text-xs text-[#6F685E]">
                                                {item.email}
                                                {item.phone ? ` · ${item.phone}` : ''}
                                            </div>
                                            {item.message && (
                                                <p className="mt-1 line-clamp-1 text-xs text-[#9A9286]">
                                                    {item.message}
                                                </p>
                                            )}
                                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8B8378] sm:hidden">
                                                {item.service && (
                                                    <span className="rounded-md bg-[#F1EDE5] px-1.5 py-0.5 font-semibold text-[#57534E]">
                                                        {item.service}
                                                    </span>
                                                )}
                                                <span className="tabular-nums">
                                                    {formatDateTime(item.createdAt)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="hidden sm:block">
                                        {item.service ? (
                                            <span className="inline-flex rounded-md bg-[#F1EDE5] px-2 py-1 text-[11px] font-semibold text-[#57534E]">
                                                {item.service}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-[#B5AEA3]">—</span>
                                        )}
                                    </div>

                                    <div className="hidden text-xs tabular-nums text-[#6F685E] sm:block">
                                        {formatDateTime(item.createdAt)}
                                    </div>

                                    <div className="flex items-center justify-end gap-2">
                                        <StatusBadge status={item.status} />
                                        {item.status === 'pending' && (
                                            <button
                                                type="button"
                                                disabled={Boolean(pendingAction)}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    changeStatus(item, 'processed');
                                                }}
                                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E2D8] bg-white text-[#8B8378] transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                                                title="标记为已处理"
                                                aria-label="标记为已处理"
                                            >
                                                {isMarking ? (
                                                    <Loader2 size={15} className="animate-spin" />
                                                ) : (
                                                    <CheckCircle2 size={15} />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {filtered.length > 0 && (
                    <div className="flex items-center justify-between border-t border-[#F0ECE4] px-5 py-3 text-xs text-[#8B8378]">
                        <span className="tabular-nums">
                            显示 {rangeStart}–{rangeEnd} / 共 {filtered.length} 条
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD6CA] bg-white text-[#57534E] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="上一页"
                            >
                                <ChevronLeft size={15} />
                            </button>
                            <span className="min-w-[52px] text-center font-semibold tabular-nums text-[#57534E]">
                                {safePage} / {totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD6CA] bg-white text-[#57534E] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="下一页"
                            >
                                <ChevronRight size={15} />
                            </button>
                        </div>
                    </div>
                )}
            </section>

            {/* Detail Drawer */}
            {selected && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div
                        className="animate-fade-in absolute inset-0 bg-[#1C1917]/40 backdrop-blur-[2px]"
                        onClick={() => setSelectedId(null)}
                    />
                    <aside className="animate-slide-in-right relative flex h-full w-full max-w-[540px] flex-col border-l border-[#E8E2D8] bg-white shadow-2xl">
                        <div className="flex shrink-0 items-center justify-between border-b border-[#F0ECE4] px-5 py-4">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A0968A]">
                                <span>线索详情</span>
                                <span className="font-mono text-[#CFC8BC]">#{selected.id}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedId(null)}
                                className="rounded-lg p-1.5 text-[#8B8378] transition hover:bg-[#F1EDE5] hover:text-[#1C1917]"
                                aria-label="关闭详情"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 space-y-6 overflow-y-auto p-5">
                            {/* Identity */}
                            <div className="flex items-start gap-4">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E3] text-xl font-black text-[#E56D00]">
                                    {selected.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 className="truncate text-xl font-bold tracking-tight text-[#1C1917]">
                                        {selected.name}
                                    </h2>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#6F685E]">
                                        {selected.company ? (
                                            <span className="inline-flex items-center gap-1">
                                                <Building2 size={13} />
                                                {selected.company}
                                            </span>
                                        ) : (
                                            <span className="text-[#A0968A]">未填写公司</span>
                                        )}
                                    </div>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <StatusBadge status={selected.status} />
                                        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-[#8B8378]">
                                            <Calendar size={12} />
                                            {formatDateTime(selected.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Status control */}
                            <div>
                                <div className="mb-2 text-xs font-bold text-[#57534E]">处理状态</div>
                                <div className="grid grid-cols-3 gap-2">
                                    {STATUS_OPTIONS.map((opt) => {
                                        const Icon = opt.icon;
                                        const active = selected.status === opt.value;
                                        const busy = pendingAction === `status-${selected.id}`;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                disabled={Boolean(pendingAction)}
                                                onClick={() => changeStatus(selected, opt.value)}
                                                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                                    active
                                                        ? STATUS_ACTIVE_CLASS[opt.value]
                                                        : 'border-[#E8E2D8] bg-white text-[#7A7368] hover:bg-[#FAF8F4] hover:text-[#1C1917]'
                                                }`}
                                            >
                                                {busy && !active && pendingAction ? (
                                                    <Loader2 size={14} className="animate-spin" />
                                                ) : (
                                                    <Icon size={14} />
                                                )}
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Contact */}
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE1] bg-[#FAF8F4] px-3.5 py-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#E56D00] shadow-sm">
                                        <Mail size={15} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#A0968A]">
                                            邮箱
                                        </div>
                                        <a
                                            href={`mailto:${selected.email}`}
                                            className="block break-all text-sm font-semibold text-[#1C1917] hover:text-[#E56D00]"
                                        >
                                            {selected.email}
                                        </a>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => copyText(selected.email, '邮箱')}
                                        className="rounded-lg p-2 text-[#A0968A] transition hover:bg-white hover:text-[#1C1917]"
                                        title="复制邮箱"
                                        aria-label="复制邮箱"
                                    >
                                        <Copy size={14} />
                                    </button>
                                </div>

                                <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE1] bg-[#FAF8F4] px-3.5 py-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
                                        <Phone size={15} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#A0968A]">
                                            联系电话
                                        </div>
                                        {selected.phone ? (
                                            <a
                                                href={`tel:${selected.phone}`}
                                                className="block text-sm font-semibold text-[#1C1917] hover:text-[#E56D00]"
                                            >
                                                {selected.phone}
                                            </a>
                                        ) : (
                                            <span className="text-sm text-[#A0968A]">未填写</span>
                                        )}
                                    </div>
                                    {selected.phone && (
                                        <button
                                            type="button"
                                            onClick={() => copyText(selected.phone as string, '电话')}
                                            className="rounded-lg p-2 text-[#A0968A] transition hover:bg-white hover:text-[#1C1917]"
                                            title="复制电话"
                                            aria-label="复制电话"
                                        >
                                            <Copy size={14} />
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="rounded-xl border border-[#EFEAE1] bg-[#FAF8F4] px-3.5 py-2.5">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#A0968A]">
                                            意向服务
                                        </div>
                                        <div className="mt-1 text-sm font-semibold text-[#1C1917]">
                                            {selected.service || <span className="text-[#A0968A]">未指定</span>}
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-[#EFEAE1] bg-[#FAF8F4] px-3.5 py-2.5">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#A0968A]">
                                            公司 / 机构
                                        </div>
                                        <div className="mt-1 break-words text-sm font-semibold text-[#1C1917]">
                                            {selected.company || <span className="text-[#A0968A]">未填写</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Message */}
                            <div>
                                <div className="mb-2 text-xs font-bold text-[#57534E]">咨询内容</div>
                                {selected.message ? (
                                    <div className="whitespace-pre-wrap rounded-2xl border border-[#EFEAE1] bg-[#FAF8F4] p-4 text-sm leading-relaxed text-[#3F3A34]">
                                        {selected.message}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-[#DDD6CA] p-4 text-sm text-[#A0968A]">
                                        访客未填写留言内容
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5 border-t border-[#F0ECE4] p-4">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(selected)}
                                disabled={Boolean(pendingAction)}
                                className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                                <Trash2 size={15} />
                                删除
                            </button>
                            <a
                                href={`mailto:${selected.email}?subject=${encodeURIComponent('回复您的 WSAI 咨询')}`}
                                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-4 text-sm font-bold text-white transition hover:bg-[#FF7A00]"
                            >
                                <Mail size={15} />
                                发送邮件跟进
                            </a>
                        </div>
                    </aside>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="删除这条咨询线索？"
                description={
                    <>
                        将永久删除 <strong>{deleteTarget?.name}</strong>（{deleteTarget?.email}）的咨询记录，
                        此操作不可恢复。
                    </>
                }
                confirmLabel="确认删除"
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => {
                    if (!pendingAction) setDeleteTarget(null);
                }}
            />

            <Toast toast={toast} onClose={closeToast} />
        </div>
    );
}
