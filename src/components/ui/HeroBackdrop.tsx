export default function HeroBackdrop() {
    return (
        <>
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-70 pointer-events-none" />
            <div
                aria-hidden="true"
                className="absolute -top-32 right-[-8%] w-[520px] h-[520px] rounded-full bg-primary/25 blur-[120px] pointer-events-none animate-pulse-glow"
            />
            <div
                aria-hidden="true"
                className="absolute bottom-[-35%] left-[-10%] w-[440px] h-[440px] rounded-full bg-amber-500/15 blur-[120px] pointer-events-none"
            />
            <div
                aria-hidden="true"
                className="absolute bottom-0 inset-x-0 h-px divider-glow pointer-events-none"
            />
        </>
    );
}
