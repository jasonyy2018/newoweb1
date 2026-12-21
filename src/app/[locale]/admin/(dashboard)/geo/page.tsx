import { requireAdminAuth } from '@/lib/auth';
import GeoDashboardClient from '@/components/admin/GeoDashboardClient';
import { runEnterpriseGeoAudit, type GeoAuditReport } from '@/lib/geo/geoOptimizer';

export default async function AdminGeoPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    await requireAdminAuth(locale);

    let report: GeoAuditReport | null = null;
    let error: string | null = null;
    try {
        report = await runEnterpriseGeoAudit();
    } catch (e) {
        console.error('[admin/geo] Failed to run GEO audit:', e);
        error = e instanceof Error ? e.message : 'GEO 审计执行失败';
    }

    return <GeoDashboardClient initialReport={report} initialError={error} />;
}
