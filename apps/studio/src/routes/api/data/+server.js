import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET({ url, request }) {
    try {
        const fileService = getFileService();
        const forceRefresh = url.searchParams.get('force') === 'true';
        const room = url.searchParams.get('room');
        if (forceRefresh) {
            await fileService.ensureCache(true);
        } else {
            await fileService.ensureIndex(false);
        }
        const version = fileService.getVersion();
        const etag = `W/"${version}-${room || 'all'}"`;
        if (!forceRefresh && request.headers.get('if-none-match') === etag) {
            return new Response(null, { status: 304 });
        }
        const blocks = await fileService.getByZone(room || 'all');
        return json({ blocks }, {
            headers: {
                'ETag': etag,
                'Cache-Control': 'private, max-age=0, must-revalidate',
                'Vary': 'Cookie'
            }
        });
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
