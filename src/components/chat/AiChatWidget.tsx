'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
    AlertTriangle,
    Bot,
    ChevronLeft,
    EyeOff,
    Loader2,
    Maximize2,
    MessageSquare,
    Minimize2,
    RotateCw,
    Send,
    Sparkles,
    X,
} from 'lucide-react';

interface PublicChatConfig {
    enabled: boolean;
    mode: 'embed' | 'api';
    embedUrl: string | null;
    title: string;
    subtitle: string;
    welcomeMessage: string;
}

interface ApiMessage {
    role: 'user' | 'assistant';
    content: string;
}

const FALLBACK_CONFIG: PublicChatConfig = {
    enabled: true,
    mode: 'embed',
    embedUrl: '/chat/dfacb5320257c918?mode=embed',
    title: '',
    subtitle: '',
    welcomeMessage: '',
};

const MAX_INPUT_CHARS = 4000;

export default function AiChatWidget() {
    const pathname = usePathname();
    const t = useTranslations('Chat');
    const [config, setConfig] = useState<PublicChatConfig | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isDocked, setIsDocked] = useState(false);
    const [showTip, setShowTip] = useState(true);
    const [iframeKey, setIframeKey] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isTimeout, setIsTimeout] = useState(false);

    // Native API chat state
    const [messages, setMessages] = useState<ApiMessage[]>([]);
    const [input, setInput] = useState('');
    const [isReplying, setIsReplying] = useState(false);
    const [chatError, setChatError] = useState<string | null>(null);
    const [pendingHistory, setPendingHistory] = useState<ApiMessage[] | null>(null);
    const sessionRef = useRef(0);
    const endRef = useRef<HTMLDivElement | null>(null);
    const configRef = useRef<PublicChatConfig | null>(null);
    const configLoadedOnceRef = useRef(false);

    // Load public config (runtime, so admin changes apply without redeploying)
    const refreshConfig = useCallback(async () => {
        if (pathname && pathname.includes('/admin')) return;
        try {
            const res = await fetch('/api/chat/config', {
                cache: 'no-store',
                headers: { 'Cache-Control': 'no-cache' },
            });
            if (!res.ok) throw new Error('config request failed');
            const data = (await res.json()) as PublicChatConfig;
            if (!data || typeof data.enabled !== 'boolean') return;
            const previous = configRef.current;
            const targetChanged =
                !!previous &&
                (previous.embedUrl !== data.embedUrl || previous.mode !== data.mode || previous.enabled !== data.enabled);
            configRef.current = data;
            setConfig(data);
            if (targetChanged) {
                if (data.mode === 'api' || !data.enabled) {
                    sessionRef.current += 1;
                    setIsReplying(false);
                    setChatError(null);
                    setPendingHistory(null);
                }
                if (data.mode === 'embed' && data.enabled && data.embedUrl) {
                    setIframeKey((prev) => prev + 1);
                    setIsLoading(true);
                    setIsTimeout(false);
                }
            }
            if (!data.enabled) {
                setIsOpen(false);
                setIsDocked(false);
            }
        } catch {
            // Keep the current config on later refresh failures; only use the fallback on first load.
            if (!configLoadedOnceRef.current) {
                configRef.current = FALLBACK_CONFIG;
                setConfig(FALLBACK_CONFIG);
            }
        } finally {
            configLoadedOnceRef.current = true;
        }
    }, [pathname]);

    useEffect(() => {
        void refreshConfig();
    }, [refreshConfig]);

    // Sync admin changes when the visitor returns to an already-open tab
    useEffect(() => {
        if (pathname && pathname.includes('/admin')) return;
        const handleFocus = () => {
            if (document.visibilityState === 'visible') void refreshConfig();
        };
        window.addEventListener('focus', handleFocus);
        document.addEventListener('visibilitychange', handleFocus);
        return () => {
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('visibilitychange', handleFocus);
        };
    }, [pathname, refreshConfig]);

    // Auto dismiss tip after 10s if not interacted
    useEffect(() => {
        const timer = setTimeout(() => {
            setShowTip(false);
        }, 10000);
        return () => clearTimeout(timer);
    }, []);

    // If iframe takes >6s to load, show helper fallback
    useEffect(() => {
        if (!isOpen || !isLoading || config?.mode !== 'embed') return;
        const timer = setTimeout(() => {
            setIsTimeout(true);
        }, 6000);
        return () => clearTimeout(timer);
    }, [isOpen, isLoading, iframeKey, config?.mode]);

    // Keep the latest exchange in view
    useEffect(() => {
        if (!isOpen || config?.mode !== 'api') return;
        endRef.current?.scrollIntoView({ block: 'end' });
    }, [messages, isReplying, chatError, isOpen, config?.mode]);

    const requestReply = useCallback(
        async (history: ApiMessage[]) => {
            const session = sessionRef.current;
            setMessages(history);
            setIsReplying(true);
            setChatError(null);
            setPendingHistory(history);
            try {
                const res = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: history }),
                });
                let data: { success?: boolean; reply?: string; error?: string } | null = null;
                try {
                    data = (await res.json()) as { success?: boolean; reply?: string; error?: string };
                } catch {
                    data = null;
                }
                if (session !== sessionRef.current) return;
                if (res.ok && data?.success && typeof data.reply === 'string' && data.reply.trim()) {
                    const assistantMessage: ApiMessage = { role: 'assistant', content: data.reply };
                    setMessages([...history, assistantMessage]);
                    setPendingHistory(null);
                } else {
                    setChatError(data?.error || t('errorGeneric'));
                }
            } catch {
                if (session !== sessionRef.current) return;
                setChatError(t('errorGeneric'));
            } finally {
                if (session === sessionRef.current) setIsReplying(false);
            }
        },
        [t]
    );

    const sendMessage = useCallback(
        (raw?: string) => {
            const text = (raw ?? input).trim();
            if (!text || isReplying) return;
            const userMessage: ApiMessage = { role: 'user', content: text.slice(0, MAX_INPUT_CHARS) };
            const next: ApiMessage[] = [...messages, userMessage].slice(-20);
            if (raw === undefined) setInput('');
            void requestReply(next);
        },
        [input, isReplying, messages, requestReply]
    );

    // NEVER render in backend admin pages
    if (pathname && pathname.includes('/admin')) {
        return null;
    }

    if (!config || !config.enabled) {
        return null;
    }

    const isApiMode = config.mode === 'api';
    const title = config.title || t('brand');
    const subtitle = config.subtitle || t('subtitle');
    const welcome = config.welcomeMessage || t('tipText');
    const embedUrl = config.embedUrl || '';
    const suggestions = [t('suggestion1'), t('suggestion2'), t('suggestion3')];

    const handleReload = () => {
        if (isApiMode) {
            sessionRef.current += 1;
            setMessages([]);
            setInput('');
            setChatError(null);
            setPendingHistory(null);
            setIsReplying(false);
            return;
        }
        setIsTimeout(false);
        setIsLoading(true);
        setIframeKey((prev) => prev + 1);
    };

    const handleDock = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsOpen(false);
        setShowTip(false);
        setIsDocked(true);
    };

    const handleUndock = () => {
        setIsDocked(false);
        setIsOpen(true);
        void refreshConfig();
        if (!isApiMode) {
            setIsLoading(true);
            setIsTimeout(false);
        }
    };

    const handleToggleOpen = () => {
        const next = !isOpen;
        setIsOpen(next);
        setShowTip(false);
        if (next) {
            void refreshConfig();
            if (!isApiMode) {
                setIsTimeout(false);
                setIsLoading(true);
            }
        }
    };

    return (
        <>
            {/* 1. Docked Edge Trigger Tab (Shown when user chose to hide the floating button) */}
            {isDocked && (
                <button
                    onClick={handleUndock}
                    title={t('dockTitle')}
                    aria-label={t('dockAria')}
                    className="fixed right-0 bottom-28 z-[9999] group flex items-center gap-1.5 bg-gradient-to-l from-primary via-orange-500 to-amber-500 text-white pl-2.5 pr-1.5 py-2.5 rounded-l-2xl shadow-2xl hover:pl-3.5 hover:shadow-primary/30 transition-all duration-200 border-y border-l border-white/30 cursor-pointer"
                >
                    <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                    <div className="relative flex items-center justify-center">
                        <Bot size={18} />
                        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                    </div>
                    <span className="text-xs font-bold [writing-mode:vertical-rl] tracking-wider py-0.5">
                        {t('dockLabel')}
                    </span>
                </button>
            )}

            {/* 2. Normal Floating Widget Container */}
            {!isDocked && (
                <aside aria-label={t('iframeTitle')} className="fixed bottom-6 right-6 z-[9999] font-sans antialiased">
                    {/* Welcome Tip Bubble (Shown before opening) */}
                    {!isOpen && showTip && (
                        <div className="relative mb-3 mr-1 max-w-[280px] bg-white text-slate-800 p-4 rounded-2xl shadow-2xl border border-slate-200 animate-bounce-subtle">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowTip(false);
                                }}
                                className="absolute top-2 right-2 text-slate-400 hover:text-slate-600 p-1 rounded-full transition-colors"
                                aria-label={t('tipClose')}
                            >
                                <X size={14} />
                            </button>
                            <div className="flex items-center gap-2 mb-1">
                                <Sparkles size={16} className="text-primary fill-primary/20" />
                                <span className="font-bold text-xs text-slate-900">{title}</span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{welcome}</p>
                            <div className="absolute -bottom-2 right-8 w-3 h-3 bg-white border-r border-b border-slate-200 transform rotate-45" />
                        </div>
                    )}

                    {/* Chat Window Dialog Container */}
                    {isOpen && (
                        <div
                            className={`bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-300 ease-in-out mb-3 ${
                                isExpanded
                                    ? 'fixed inset-4 sm:inset-10 w-auto h-auto max-w-none max-h-none z-[10000]'
                                    : 'w-[90vw] sm:w-[420px] h-[580px] max-h-[82vh]'
                            }`}
                        >
                            {/* Header */}
                            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative flex items-center justify-center w-9 h-9 shrink-0 rounded-xl bg-gradient-to-tr from-primary to-orange-400 text-white shadow-md">
                                        <Bot size={20} />
                                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-slate-900 rounded-full" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-sm leading-tight flex items-center gap-1.5 text-white">
                                            <span className="truncate">{title}</span>
                                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-normal">
                                                {t('online')}
                                            </span>
                                        </h3>
                                        <p className="text-[11px] text-slate-400 leading-none mt-1 truncate">{subtitle}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        onClick={handleReload}
                                        title={isApiMode ? t('newChat') : t('reloadTitle')}
                                        aria-label={isApiMode ? t('newChat') : t('reloadTitle')}
                                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <RotateCw size={15} />
                                    </button>
                                    <button
                                        onClick={() => setIsExpanded(!isExpanded)}
                                        title={isExpanded ? t('restoreTitle') : t('expandTitle')}
                                        aria-label={isExpanded ? t('restoreTitle') : t('expandTitle')}
                                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors hidden sm:block"
                                    >
                                        {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                                    </button>
                                    <button
                                        onClick={handleDock}
                                        title={t('hideTitle')}
                                        aria-label={t('hideAria')}
                                        className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <EyeOff size={15} />
                                    </button>
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        title={t('minimizeTitle')}
                                        aria-label={t('minimizeTitle')}
                                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <X size={17} />
                                    </button>
                                </div>
                            </div>

                            {isApiMode ? (
                                /* Native API Chat Body */
                                <div className="relative flex-1 min-h-0 bg-slate-50 flex flex-col">
                                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                                        {messages.length === 0 ? (
                                            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-orange-400 text-white shadow-lg">
                                                    <Sparkles size={22} />
                                                </div>
                                                <p className="text-sm font-bold text-slate-900">{title}</p>
                                                <p className="mt-1.5 max-w-[280px] text-xs leading-relaxed text-slate-600">
                                                    {welcome}
                                                </p>
                                                <div className="mt-4 flex w-full max-w-[320px] flex-col gap-2">
                                                    {suggestions.map((suggestion) => (
                                                        <button
                                                            key={suggestion}
                                                            type="button"
                                                            onClick={() => sendMessage(suggestion)}
                                                            disabled={isReplying}
                                                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-primary/50 hover:bg-orange-50/40 hover:text-slate-900 disabled:opacity-60"
                                                        >
                                                            {suggestion}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            messages.map((message, index) =>
                                                message.role === 'user' ? (
                                                    <div key={index} className="flex justify-end">
                                                        <div className="max-w-[84%] rounded-2xl rounded-tr-md bg-primary px-3.5 py-2.5 text-[13px] leading-relaxed text-white whitespace-pre-wrap break-words shadow-sm">
                                                            {message.content}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div key={index} className="flex items-start gap-2">
                                                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-primary">
                                                            <Bot size={15} />
                                                        </span>
                                                        <div className="max-w-[84%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-700 whitespace-pre-wrap break-words shadow-sm">
                                                            {message.content}
                                                        </div>
                                                    </div>
                                                )
                                            )
                                        )}

                                        {isReplying && (
                                            <div className="flex items-start gap-2">
                                                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-primary">
                                                    <Bot size={15} />
                                                </span>
                                                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500 shadow-sm">
                                                    <Loader2 size={14} className="animate-spin text-primary" />
                                                    {t('thinking')}
                                                </div>
                                            </div>
                                        )}
                                        <div ref={endRef} />
                                    </div>

                                    {chatError && (
                                        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                            <AlertTriangle size={14} className="shrink-0" />
                                            <span className="flex-1 leading-relaxed">{chatError}</span>
                                            {pendingHistory && (
                                                <button
                                                    type="button"
                                                    onClick={() => void requestReply(pendingHistory)}
                                                    disabled={isReplying}
                                                    className="shrink-0 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
                                                >
                                                    {t('retry')}
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            sendMessage();
                                        }}
                                        className="shrink-0 border-t border-slate-200 bg-white p-3"
                                    >
                                        <div className="flex items-end gap-2">
                                            <textarea
                                                rows={1}
                                                value={input}
                                                onChange={(e) => setInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                                        e.preventDefault();
                                                        sendMessage();
                                                    }
                                                }}
                                                maxLength={MAX_INPUT_CHARS}
                                                placeholder={t('inputPlaceholder')}
                                                aria-label={t('inputPlaceholder')}
                                                className="min-h-[42px] max-h-28 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!input.trim() || isReplying}
                                                title={t('sendAria')}
                                                aria-label={t('sendAria')}
                                                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-orange-400 text-white shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {isReplying ? (
                                                    <Loader2 size={17} className="animate-spin" />
                                                ) : (
                                                    <Send size={17} />
                                                )}
                                            </button>
                                        </div>
                                        <p className="mt-1.5 text-center text-[10px] text-slate-400">{t('apiHint')}</p>
                                    </form>
                                </div>
                            ) : (
                                /* Iframe Body with Loading State */
                                <div className="relative flex-1 w-full bg-slate-50 overflow-hidden">
                                    {isLoading && embedUrl && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-500 p-6 gap-3 z-10 text-center">
                                            {!isTimeout ? (
                                                <>
                                                    <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                                                    <span className="text-xs font-medium text-slate-600">
                                                        {t('loading')}
                                                    </span>
                                                </>
                                            ) : (
                                                <div className="space-y-3 max-w-xs">
                                                    <p className="text-xs text-slate-600">{t('timeout')}</p>
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={handleReload}
                                                            className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors"
                                                        >
                                                            {t('reconnect')}
                                                        </button>
                                                        <a
                                                            href={embedUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-300 transition-colors"
                                                        >
                                                            {t('openNewWindow')}
                                                        </a>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {embedUrl ? (
                                        <iframe
                                            key={iframeKey}
                                            src={embedUrl}
                                            onLoad={() => {
                                                setIsLoading(false);
                                                setIsTimeout(false);
                                            }}
                                            className="w-full h-full border-0"
                                            allow="microphone"
                                            title={t('iframeTitle')}
                                        />
                                    ) : (
                                        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                                            <AlertTriangle size={22} className="text-amber-500" />
                                            <p className="text-xs leading-relaxed text-slate-600">
                                                {t('unavailable')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Floating Pill with Integrated Hide Button */}
                    <div className="flex items-center gap-1 bg-gradient-to-r from-primary via-orange-500 to-amber-500 text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-200 border border-white/20 p-1 pl-3.5 ml-auto">
                        {/* Main Trigger Button */}
                        <button
                            onClick={handleToggleOpen}
                            className="flex items-center gap-2.5 py-1.5 text-white font-bold text-sm tracking-wide cursor-pointer select-none"
                            aria-label={isOpen ? t('closeAria') : t('openAria')}
                        >
                            <div className="relative">
                                {isOpen ? (
                                    <X size={20} />
                                ) : (
                                    <MessageSquare size={20} className="hover:rotate-12 transition-transform" />
                                )}
                                {!isOpen && (
                                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                    </span>
                                )}
                            </div>
                            <span>{isOpen ? t('closeText') : t('openText')}</span>
                        </button>

                        {/* Distinct Hide Button */}
                        <button
                            onClick={handleDock}
                            title={t('hideFloatingTitle')}
                            aria-label={t('hideAria')}
                            className="w-7 h-7 rounded-full bg-black/15 hover:bg-black/35 text-white/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <EyeOff size={13} />
                        </button>
                    </div>
                </aside>
            )}
        </>
    );
}
