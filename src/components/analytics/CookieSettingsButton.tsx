'use client';

import { CONSENT_CHANGED_EVENT } from './ConsentAnalytics';

export default function CookieSettingsButton({ label }: { label: string }) {
    const openSettings = () => {
        try {
            window.localStorage.removeItem('wisdomitc-cookie-consent');
        } catch {
            // Ignore storage errors.
        }
        window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    };

    return (
        <button
            type="button"
            onClick={openSettings}
            className="hover:text-white transition-colors"
        >
            {label}
        </button>
    );
}
