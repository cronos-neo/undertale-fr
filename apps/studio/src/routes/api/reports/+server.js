import { json } from '@sveltejs/kit';
import { getValidationService } from '$lib/server/instances';
export async function GET({ locals }) {
    // Auth check
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    try {
        const validationService = getValidationService();
        const reports = await validationService.getReports();
        return json(reports);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error('Error getting reports:', error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
