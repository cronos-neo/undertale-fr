import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET({ params }) {
    try {
        const fileService = getFileService();
        const username = params.username;
        const stats = await fileService.getUserStats(username);
        return json(stats);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
