import HeroBackdrop from '@/components/ui/HeroBackdrop';

export default function PageHeader({ title, description }: { title: string; description?: string }) {
    return (
        <section className="relative pt-32 pb-16 bg-[#0d0d0e] text-white overflow-hidden">
            <HeroBackdrop />
            <div className="container mx-auto px-4 text-center relative z-10">
                <h1 className="animate-fade-up text-4xl md:text-5xl font-bold mb-6">
                    <span className="text-gradient-primary">{title}</span>
                </h1>
                {description && (
                    <p className="animate-fade-up text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed [animation-delay:100ms]">
                        {description}
                    </p>
                )}
                <div className="w-20 h-1 bg-gradient-to-r from-primary to-amber-400 mx-auto mt-8 rounded-full glow-primary" />
            </div>
        </section>
    );
}
