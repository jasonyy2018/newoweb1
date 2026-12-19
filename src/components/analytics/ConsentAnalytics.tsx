'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'wisdomitc-cookie-consent';
export const CONSENT_CHANGED_EVENT = 'wisdomitc:consent-changed';
const MATOMO_SCRIPT_ID = 'matomo-script';
const ADSENSE_SCRIPT_ID = 'adsbygoogle-script';

type ConsentValue = 'granted' | 'denied';
type ConsentSnapshot = ConsentValue | null | 'loading';

export interface ConsentMessages {
    text: string;
    accept: string;
    decline: string;
    privacy: string;
    privacyHref: string;
}

interface Props {
    adsEnabled: boolean;
    matomoEnabled: boolean;
    messages: ConsentMessages;
}

declare global {
    interface Window {
        _paq?: unknown[][];
    }
}

function loadMatomo() {
    if (typeof document === 'undefined' || document.getElementById(MATOMO_SCRIPT_ID)) return;
    if (window.location.hostname.indexOf('wisdomitc.com') === -1) return;

    const _paq = (window._paq = window._paq || []);
    _paq.push(['setDocumentTitle', document.domain + '/' + document.title]);
    _paq.push(['setCookieDomain', '*.www.wisdomitc.com']);
    _paq.push(['setDomains', ['*.www.wisdomitc.com']]);
    _paq.push(['trackPageView']);
    _paq.push(['enableLinkTracking']);
    _paq.push(['setTrackerUrl', 'https://matomo.wisdomitc.com/matomo.php']);
    _paq.push(['setSiteId', '2']);

    const script = document.createElement('script');
    script.id = MATOMO_SCRIPT_ID;
    script.async = true;
    script.src = 'https://matomo.wisdomitc.com/matomo.js';
    document.head.appendChild(script);
}

function loadAdSense() {
    if (typeof document === 'undefined' || document.getElementById(ADSENSE_SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = ADSENSE_SCRIPT_ID;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1986601466530113';
    document.head.appendChild(script);
}

function subscribe(callback: () => void) {
    window.addEventListener(CONSENT_CHANGED_EVENT, callback);
    window.addEventListener('storage', callback);
    return () => {
        window.removeEventListener(CONSENT_CHANGED_EVENT, callback);
        window.removeEventListener('storage', callback);
    };
}

function getSnapshot(): ConsentSnapshot {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        return stored === 'granted' || stored === 'denied' ? stored : null;
    } catch {
        return null;
    }
}

function getServerSnapshot(): ConsentSnapshot {
    // Prevents the banner from flashing during SSR/hydration.
    return 'loading';
}

export default function ConsentAnalytics({ adsEnabled, matomoEnabled, messages }: Props) {
    const pathname = usePathname();
    const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    useEffect(() => {
        if (consent !== 'granted') return;
        if (matomoEnabled) loadMatomo();
        if (adsEnabled) loadAdSense();
    }, [consent, adsEnabled, matomoEnabled]);

    // Track client-side route changes for Matomo once consent is granted.
    useEffect(() => {
        if (consent !== 'granted' || !matomoEnabled) return;
        const _paq = (window._paq = window._paq || []);
        _paq.push(['setCustomUrl', window.location.href]);
        _paq.push(['setDocumentTitle', document.title]);
        _paq.push(['trackPageView']);
    }, [pathname, consent, matomoEnabled]);

    const decide = useCallback((value: ConsentValue) => {
        try {
            window.localStorage.setItem(STORAGE_KEY, value);
        } catch {
            // Storage can be unavailable in private mode; still notify listeners for this page view.
        }
        window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    }, []);

    if (consent !== null) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-live="polite"
            aria-label="Cookie consent"
            className="fixed bottom-4 left-4 right-4 z-[10001] mx-auto max-w-xl rounded-2xl border border-white/15 bg-[#1F1F1F] p-5 text-sm text-gray-200 shadow-2xl sm:left-auto sm:right-6 sm:bottom-6"
        >
            <p className="leading-relaxed mb-4">{messages.text}</p>
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => decide('granted')}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                    {messages.accept}
                </button>
                <button
                    type="button"
                    onClick={() => decide('denied')}
                    className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-gray-200 hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    {messages.decline}
                </button>
                <a
                    href={messages.privacyHref}
                    className="text-xs text-gray-400 underline hover:text-white transition-colors"
                >
                    {messages.privacy}
                </a>
            </div>
        </div>
    );
}
