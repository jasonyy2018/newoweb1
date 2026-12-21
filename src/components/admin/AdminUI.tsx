'use client';

import React, { useEffect } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Info,
    Loader2,
    Search,
    X,
} from 'lucide-react';

/* ---------------------------------- Types --------------------------------- */

export type ToastState = {
    message: string;
    tone: 'success' | 'error' | 'info';
} | null;

export type MetricTone = 'orange' | 'amber' | 'emerald' | 'slate' | 'blue';

/* --------------------------------- Header --------------------------------- */

export function PageHeader({
    eyebrow,
    title,
    description,
    actions,
}: {
    eyebrow?: string;
    title: string;
    description?: React.ReactNode;
    actions?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {eyebrow && (
                    <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0968A]">
                        {eyebrow}
                    </div>
                )}
                <h1 className="text-2xl font-bold tracking-tight text-[#1C1917] sm:text-[28px]">
                    {title}
                </h1>
                {description && (
                    <div className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6F685E]">
                        {description}
                    </div>
                )}
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {actions}
                </div>
            )}
        </div>
    );
}

/* -------------------------------- MetricCard ------------------------------- */

const METRIC_TONES: Record<MetricTone, { box: string; icon: string }> = {
    orange: { box: 'bg-[#FFF1E3]', icon: 'text-[#E56D00]' },
    amber: { box: 'bg-amber-50', icon: 'text-amber-600' },
    emerald: { box: 'bg-emerald-50', icon: 'text-emerald-600' },
    slate: { box: 'bg-[#F1EDE5]', icon: 'text-[#57534E]' },
    blue: { box: 'bg-sky-50', icon: 'text-sky-600' },
};

export function MetricCard({
    label,
    value,
    hint,
    icon,
    tone = 'slate',
}: {
    label: string;
    value: React.ReactNode;
    hint?: React.ReactNode;
    icon?: React.ReactNode;
    tone?: MetricTone;
}) {
    const t = METRIC_TONES[tone];
    return (
        <div className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold text-[#7A7368]">{label}</span>
                {icon && (
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${t.box} ${t.icon}`}>
                        {icon}
                    </span>
                )}
            </div>
            <div className="mt-2 text-[30px] font-bold leading-none tracking-tight text-[#1C1917] tabular-nums">
                {value}
            </div>
            {hint && <div className="mt-2.5 text-xs leading-relaxed text-[#8B8378]">{hint}</div>}
        </div>
    );
}

/* -------------------------------- Segmented -------------------------------- */

export interface SegmentOption {
    value: string;
    label: string;
    count?: number;
}

export function Segmented({
    options,
    value,
    onChange,
    disabled,
}: {
    options: SegmentOption[];
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    return (
        <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-[#E8E2D8] bg-white p-1">
            {options.map((opt) => {
                const active = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(opt.value)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-60 ${
                            active
                                ? 'bg-[#1C1917] text-white shadow-sm'
                                : 'text-[#6F685E] hover:bg-[#F5F2EC] hover:text-[#1C1917]'
                        }`}
                    >
                        <span>{opt.label}</span>
                        {typeof opt.count === 'number' && (
                            <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                    active ? 'bg-white/15 text-white' : 'bg-[#F1EDE5] text-[#7A7368]'
                                }`}
                            >
                                {opt.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/* ------------------------------- SearchField ------------------------------- */

export function SearchField({
    value,
    onChange,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}) {
    return (
        <div className="relative w-full sm:w-72">
            <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A39B8E]"
            />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder || '搜索...'}
                className="h-10 w-full rounded-xl border border-[#DDD6CA] bg-white pl-9 pr-8 text-sm text-[#1C1917] outline-none transition placeholder:text-[#A39B8E] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#A39B8E] hover:bg-[#F1EDE5] hover:text-[#1C1917]"
                    aria-label="清空搜索"
                >
                    <X size={14} />
                </button>
            )}
        </div>
    );
}

/* ------------------------------- StatusBadge ------------------------------- */

const CONSULTATION_STATUS: Record<
    string,
    { label: string; className: string; dot: string }
> = {
    pending: {
        label: '待处理',
        className: 'bg-amber-50 text-amber-700 ring-amber-200',
        dot: 'bg-amber-500',
    },
    processed: {
        label: '已处理',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        dot: 'bg-emerald-500',
    },
    archived: {
        label: '已归档',
        className: 'bg-slate-100 text-slate-600 ring-slate-200',
        dot: 'bg-slate-400',
    },
};

export function consultationStatusLabel(status: string): string {
    return CONSULTATION_STATUS[status]?.label || status;
}

export function StatusBadge({ status }: { status: string }) {
    const meta = CONSULTATION_STATUS[status] || {
        label: status,
        className: 'bg-slate-100 text-slate-600 ring-slate-200',
        dot: 'bg-slate-400',
    };
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${meta.className}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
            {meta.label}
        </span>
    );
}

/* ------------------------------- EmptyState -------------------------------- */

export function EmptyState({
    icon,
    title,
    description,
    action,
}: {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DDD6CA] bg-white/70 px-6 py-16 text-center">
            {icon && (
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1EDE5] text-[#A0968A]">
                    {icon}
                </div>
            )}
            <h3 className="text-base font-bold text-[#1C1917]">{title}</h3>
            {description && (
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#7A7368]">{description}</p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

/* ------------------------------ ConfirmDialog ------------------------------ */

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = '确认',
    cancelLabel = '取消',
    tone = 'danger',
    loading = false,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    description?: React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'default';
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onCancel();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, loading, onCancel]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-[#1C1917]/45 backdrop-blur-[2px]"
                onClick={() => !loading && onCancel()}
            />
            <div className="animate-fade-in relative w-full max-w-md rounded-2xl border border-[#E8E2D8] bg-white p-6 shadow-2xl">
                <div className="flex items-start gap-4">
                    <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-[#FFF1E3] text-[#E56D00]'
                        }`}
                    >
                        <AlertTriangle size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-[#1C1917]">{title}</h3>
                        {description && (
                            <div className="mt-2 text-sm leading-relaxed text-[#6F685E]">{description}</div>
                        )}
                    </div>
                </div>
                <div className="mt-6 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        className="h-9 rounded-xl border border-[#DDD6CA] bg-white px-4 text-sm font-semibold text-[#57534E] transition hover:bg-[#F5F2EC] disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white transition disabled:opacity-60 ${
                            tone === 'danger'
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-[#1C1917] hover:bg-[#FF7A00]'
                        }`}
                    >
                        {loading && <Loader2 size={14} className="animate-spin" />}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* -------------------------------- Pagination ------------------------------- */

export function Pagination({
    page,
    totalPages,
    totalItems,
    pageSize,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
}) {
    if (totalPages <= 1) return null;
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, totalItems);
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE4] px-5 py-3">
            <span className="text-xs tabular-nums text-[#8B8378]">
                第 {from}–{to} 条，共 {totalItems} 条
            </span>
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8E2D8] bg-white px-2.5 text-xs font-semibold text-[#57534E] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="上一页"
                >
                    <ChevronLeft size={14} />
                    上一页
                </button>
                <span className="px-2 text-xs font-semibold tabular-nums text-[#57534E]">
                    {page} / {totalPages}
                </span>
                <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8E2D8] bg-white px-2.5 text-xs font-semibold text-[#57534E] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="下一页"
                >
                    下一页
                    <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
}

/* ---------------------------------- Toast ---------------------------------- */

export function Toast({
    toast,
    onClose,
}: {
    toast: ToastState;
    onClose: () => void;
}) {
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(onClose, 3200);
        return () => clearTimeout(timer);
    }, [toast, onClose]);

    if (!toast) return null;

    const Icon =
        toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertTriangle : Info;
    const iconColor =
        toast.tone === 'success'
            ? 'text-emerald-400'
            : toast.tone === 'error'
                ? 'text-red-400'
                : 'text-sky-400';

    return (
        <div className="animate-fade-up fixed bottom-5 right-5 z-[90] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#1C1917] px-4 py-3 text-sm font-medium text-white shadow-2xl">
            <Icon size={16} className={`shrink-0 ${iconColor}`} />
            <span className="min-w-0 flex-1">{toast.message}</span>
            <button
                type="button"
                onClick={onClose}
                className="rounded-md p-0.5 text-white/50 transition hover:bg-white/10 hover:text-white"
                aria-label="关闭提示"
            >
                <X size={14} />
            </button>
        </div>
    );
}
