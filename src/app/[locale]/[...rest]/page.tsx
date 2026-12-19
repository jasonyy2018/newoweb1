import { notFound } from 'next/navigation';

// Catch-all for unknown localized routes so the localized not-found page is used.
export default function CatchAllPage() {
    notFound();
}
