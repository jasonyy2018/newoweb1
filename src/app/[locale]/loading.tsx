export default function Loading() {
    return (
        <div className="min-h-[60vh] flex items-center justify-center pt-24" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-3">
                <div className="w-9 h-9 rounded-full border-3 border-primary border-t-transparent animate-spin" />
                <span className="sr-only">Loading...</span>
            </div>
        </div>
    );
}
