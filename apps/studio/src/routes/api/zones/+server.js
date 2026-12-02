import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET() {
    try {
        const fileService = getFileService();
        const zones = await fileService.getZones();
        return json(zones);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
