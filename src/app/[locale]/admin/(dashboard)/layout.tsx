import React from 'react';
import { requireAdminAuth } from '@/lib/auth';
import prisma from '@/lib/prisma/client';
import AdminShell from '@/components/admin/AdminShell';

export default async function AdminPanelLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    await requireAdminAuth(locale);

    let pendingCount = 0;
    try {
        pendingCount = await prisma.consultation.count({ where: { status: 'pending' } });
    } catch {
        pendingCount = 0;
    }

    return (
        <AdminShell locale={locale} pendingCount={pendingCount}>
            {children}
        </AdminShell>
    );
}
