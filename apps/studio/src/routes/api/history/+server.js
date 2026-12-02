import { json } from '@sveltejs/kit';
import { getHistoryService } from '$lib/server/instances';
export async function GET({ url, locals }) {
    // Auth check using locals (user context from hooks.server.js)
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    try {
        const historyService = getHistoryService();
        const history = await historyService.getHistory();
        return json(history);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
export async function POST({ request, locals }) {
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    try {
        if (user.role !== 'admin') {
            return json({ error: 'Permission refusée (Admin requis)' }, { status: 403 });
        }
        const body = await request.json();
        const { action } = body;
        if (action === 'revert') {
            // Placeholder: await getHistoryService().revert(body.id);
            return json({ success: true });
        } else if (action === 'clear') {
            // Placeholder: await getHistoryService().clear();
            return json({ success: true });
        }
        return json({ error: 'Invalid action' }, { status: 400 });
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message }, { status: 500 });
    }
}
