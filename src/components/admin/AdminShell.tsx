'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Bot,
    ExternalLink,
    FileText,
    Image as ImageIcon,
    LayoutDashboard,
    Loader2,
    LogOut,
    Menu,
    MessageSquare,
    Sparkles,
    X,
} from 'lucide-react';
import { adminLogout } from '@/app/actions/auth';
import { formatDate } from '@/lib/adminFormat';

type IconType = React.ComponentType<{ size?: number | string; className?: string }>;

interface NavItem {
    key: string;
    href: string;
    label: string;
    icon: IconType;
    badge?: 'pending';
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
    {
        label: '工作台',
        items: [{ key: 'overview', href: '/admin', label: '运营总览', icon: LayoutDashboard }],
    },
    {
        label: '客户',
        items: [
            {
                key: 'consultations',
                href: '/admin/consultations',
                label: '咨询线索',
                icon: MessageSquare,
                badge: 'pending',
            },
            { key: 'ai-chat', href: '/admin/ai-chat', label: 'AI 客服', icon: Bot },
        ],
    },
    {
        label: '内容',
        items: [
            { key: 'articles', href: '/admin/articles', label: '文章与内容', icon: FileText },
            { key: 'geo', href: '/admin/geo', label: 'GEO 审计', icon: Sparkles },
        ],
    },
    {
        label: '系统',
        items: [{ key: 'images', href: '/admin/images', label: '媒体健康', icon: ImageIcon }],
    },
];

const PAGE_META: Record<string, { title: string; section: string }> = {
    overview: { title: '运营总览', section: '工作台' },
    consultations: { title: '咨询线索', section: '客户' },
    'ai-chat': { title: 'AI 客服', section: '客户' },
    articles: { title: '文章与内容', section: '内容' },
    geo: { title: 'GEO 审计', section: '内容' },
    images: { title: '媒体健康', section: '系统' },
};

function resolveActiveKey(pathname: string): string {
    const normalized = pathname.replace(/^\/(zh|en|ja)(?=\/|$)/, '') || '/';
    if (normalized === '/admin' || normalized === '/admin/') return 'overview';
    if (normalized.startsWith('/admin/consultations')) return 'consultations';
    if (normalized.startsWith('/admin/ai-chat')) return 'ai-chat';
    if (normalized.startsWith('/admin/articles')) return 'articles';
    if (normalized.startsWith('/admin/geo')) return 'geo';
    if (normalized.startsWith('/admin/images')) return 'images';
    return 'overview';
}

function SidebarBody({
    locale,
    activeKey,
    pendingCount,
    onNavigate,
    loggingOut,
    onLogout,
}: {
    locale: string;
    activeKey: string;
    pendingCount: number;
    onNavigate?: () => void;
    loggingOut: boolean;
    onLogout: () => void;
}) {
    return (
        <div className="flex h-full flex-col bg-[#151412] text-white">
            {/* Brand */}
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.07] px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF7A00] text-sm font-black text-white shadow-[0_8px_24px_-10px_rgba(255,122,0,0.9)]">
                    W
                </div>
                <div className="leading-none">
                    <div className="text-[15px] font-black tracking-tight">WSAI</div>
                    <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.24em] text-white/35">
                        Ops Console
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
                {NAV_GROUPS.map((group) => (
                    <div key={group.label}>
                        <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/28">
                            {group.label}
                        </div>
                        <div className="space-y-1">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = activeKey === item.key;
                                const showPending = item.badge === 'pending' && pendingCount > 0;
                                return (
                                    <Link
                                        key={item.key}
                                        href={`/${locale}${item.href}`}
                                        onClick={onNavigate}
                                        className={`group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all ${
                                            active
                                                ? 'bg-[#FF7A00] text-white shadow-[0_10px_28px_-12px_rgba(255,122,0,0.95)]'
                                                : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                                        }`}
                                    >
                                        <Icon
                                            size={16}
                                            className={active ? 'text-white' : 'text-white/40 group-hover:text-white/80'}
                                        />
                                        <span className="flex-1">{item.label}</span>
                                        {showPending && (
                                            <span
                                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                                    active
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-[#FF7A00]/20 text-[#FFB166]'
                                                }`}
                                            >
                                                {pendingCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Footer */}
            <div className="shrink-0 space-y-1 border-t border-white/[0.07] p-3">
                <Link
                    href={`/${locale}`}
                    target="_blank"
                    onClick={onNavigate}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-white/50 transition hover:bg-white/[0.06] hover:text-white"
                >
                    <ExternalLink size={15} className="text-white/35" />
                    <span>访问官网</span>
                </Link>
                <button
                    type="button"
                    onClick={onLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-white/50 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-60"
                >
                    {loggingOut ? (
                        <Loader2 size={15} className="animate-spin" />
                    ) : (
                        <LogOut size={15} className="text-white/35" />
                    )}
                    <span>{loggingOut ? '正在退出...' : '退出登录'}</span>
                </button>
                <div className="mt-2 flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-[11px] font-bold text-white/80">
                        A
                    </div>
                    <div className="min-w-0 leading-tight">
                        <div className="text-xs font-semibold text-white/85">管理员</div>
                        <div className="text-[10px] text-white/35">WSAI Content &amp; CRM</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AdminShell({
    locale,
    pendingCount,
    children,
}: {
    locale: string;
    pendingCount: number;
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isLoggingOut, startLogout] = useTransition();
    const activeKey = resolveActiveKey(pathname);
    const meta = PAGE_META[activeKey] || PAGE_META.overview;

    useEffect(() => {
        if (!mobileOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [mobileOpen]);

    const handleLogout = () => {
        startLogout(async () => {
            await adminLogout(locale);
        });
    };

    return (
        <div className="min-h-screen bg-[#F5F2EC] text-[#1C1917]">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">
                <SidebarBody
                    locale={locale}
                    activeKey={activeKey}
                    pendingCount={pendingCount}
                    loggingOut={isLoggingOut}
                    onLogout={handleLogout}
                />
            </aside>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="animate-fade-in absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside
                        className="animate-slide-in-right relative h-full w-[264px] max-w-[82vw] shadow-2xl"
                        onClick={(e) => {
                            if ((e.target as HTMLElement).closest('a')) setMobileOpen(false);
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
                            aria-label="关闭导航"
                        >
                            <X size={18} />
                        </button>
                        <SidebarBody
                            locale={locale}
                            activeKey={activeKey}
                            pendingCount={pendingCount}
                            onNavigate={() => setMobileOpen(false)}
                            loggingOut={isLoggingOut}
                            onLogout={handleLogout}
                        />
                    </aside>
                </div>
            )}

            <div className="lg:pl-[248px]">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E8E2D8]/80 bg-[#F5F2EC]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DDD6CA] bg-white text-[#57534E] lg:hidden"
                            aria-label="打开导航"
                        >
                            <Menu size={18} />
                        </button>
                        <div className="flex items-center gap-2 text-sm">
                            <span className="hidden text-[#A0968A] sm:inline">{meta.section}</span>
                            <span className="hidden text-[#CFC8BC] sm:inline">/</span>
                            <span className="font-bold text-[#1C1917]">{meta.title}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {pendingCount > 0 && (
                            <Link
                                href={`/${locale}/admin/consultations`}
                                className="hidden items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 sm:inline-flex"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                {pendingCount} 条待处理线索
                            </Link>
                        )}
                        <span className="text-xs font-medium tabular-nums text-[#8B8378]">
                            {formatDate(new Date())}
                        </span>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
