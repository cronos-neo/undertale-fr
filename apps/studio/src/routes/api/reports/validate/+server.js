import { json } from '@sveltejs/kit';
import { getValidationService } from '$lib/server/instances';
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
        const validationService = getValidationService();
        await validationService.runFullValidation();
        return json({ success: true });
    } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        console.error('Error running full validation:', e);
        return json({ error: e.message || 'Unknown error' }, { status: 500 });
    }
}
