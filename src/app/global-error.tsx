'use client';

import { useEffect } from 'react';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error('Global error:', error);
    }, [error]);

    return (
        <html lang="en">
            <body style={{ margin: 0, background: '#181818', color: '#fff', fontFamily: 'system-ui, sans-serif' }}>
                <div
                    style={{
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px',
                    }}
                >
                    <div style={{ maxWidth: 480, textAlign: 'center' }}>
                        <h1 style={{ fontSize: 24, marginBottom: 12 }}>Something went wrong</h1>
                        <p style={{ color: '#ccc', marginBottom: 24 }}>
                            An unexpected error occurred. Please try again.
                        </p>
                        <button
                            type="button"
                            onClick={reset}
                            style={{
                                background: '#FF7A00',
                                color: '#fff',
                                border: 0,
                                borderRadius: 12,
                                padding: '10px 20px',
                                fontWeight: 600,
                                cursor: 'pointer',
                            }}
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
