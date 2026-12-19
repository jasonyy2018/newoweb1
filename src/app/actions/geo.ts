'use server';

import { verifyAdminAuth } from '@/lib/auth';
import { runEnterpriseGeoAudit, GeoAuditReport } from '@/lib/geo/geoOptimizer';

export async function getGeoAuditReportAction(): Promise<{
    success: boolean;
    data?: GeoAuditReport;
    error?: string;
}> {
    const isAuth = await verifyAdminAuth();
    if (!isAuth) {
        return { success: false, error: 'Unauthorized. Please log in.' };
    }

    try {
        const report = await runEnterpriseGeoAudit();
        return { success: true, data: report };
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Failed to run GEO audit.';
        return { success: false, error: message };
    }
}
