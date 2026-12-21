import { requireAdminAuth } from '@/lib/auth';
import prisma from '@/lib/prisma/client';
import ConsultationsClient from '@/components/admin/ConsultationsClient';

export default async function AdminConsultationsPage({
    params,
    searchParams,
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { locale } = await params;
    const sp = await searchParams;
    await requireAdminAuth(locale);

    const rows = await prisma.consultation.findMany({
        orderBy: { createdAt: 'desc' },
    });

    const consultations = rows.map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        phone: item.phone,
        company: item.company,
        service: item.service,
        message: item.message,
        status: item.status,
        createdAt: item.createdAt.toISOString(),
    }));

    const focusRaw = typeof sp.focus === 'string' ? Number(sp.focus) : NaN;
    const initialFocusId = Number.isInteger(focusRaw) && focusRaw > 0 ? focusRaw : null;

    return (
        <ConsultationsClient
            initialConsultations={consultations}
            locale={locale}
            initialFocusId={initialFocusId}
        />
    );
}
