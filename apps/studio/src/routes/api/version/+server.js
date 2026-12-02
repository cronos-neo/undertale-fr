import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET() {
    const fileService = getFileService();
    return json({ lastModified: fileService.getVersion() });
}
