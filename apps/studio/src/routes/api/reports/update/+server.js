import { json } from '@sveltejs/kit';
import { getValidationService } from '$lib/server/instances';
import { UpdateReportSchema, formatZodError } from '$lib/server/schemas';
export async function POST({ request, locals }) {
    // Admin check
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    if (user.role !== 'admin') {
        return json({ error: 'Permission refusée (Admin requis)' }, { status: 403 });
    }
    try {
        const rawBody = await request.json().catch(() => null);
        const parsed = UpdateReportSchema.safeParse(rawBody);
        if (!parsed.success) {
            return json({ error: formatZodError(parsed.error) }, { status: 400 });
        }
        const validationService = getValidationService();
        const { id, status, resolution } = parsed.data;
        const success = await validationService.updateReportStatus(id, status, resolution);
        if (success) {
            return json({ success: true });
        } else {
            return json({ error: 'Report not found' }, { status: 404 });
        }
    } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        console.error('Error updating report:', e);
        return json({ error: e.message || 'Unknown error' }, { status: 500 });
    }
}
