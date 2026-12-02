import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET({ params }) {
    try {
        const fileService = getFileService();
        const filename = params.filename;
        const content = await fileService.getRawFile(filename);
        if (!content) {
            return json({ error: 'File not found or empty' }, { status: 404 });
        }
        return json({ content });
    } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        const isBad = /Invalid|traversal/i.test(err.message);
        if (!isBad) console.error('Error serving raw file content:', err);
        return json({ error: isBad ? err.message : 'File not found or unreadable' }, { status: isBad ? 400 : 404 });
    }
}
