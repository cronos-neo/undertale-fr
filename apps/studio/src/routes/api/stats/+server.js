import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
export async function GET({ request }) {
    try {
        const fileService = getFileService();
        const version = fileService.getVersion();
        const etag = `W/"stats-${version}"`;
        if (request.headers.get('if-none-match') === etag) {
            return new Response(null, { status: 304 });
        }
        const filesMeta = fileService.getGlobalStats();
        let totalLines = 0;
        let translatedLines = 0;
        let totalBlocks = 0;
        let translatedBlocks = 0;
        const fileList = Object.keys(filesMeta).map(k => {
            const meta = filesMeta[k];
            // 'total' currently tracks bubbles(lines)
            totalLines += meta.total || 0;
            translatedLines += meta.translated || 0;
            const blocks = meta.totalBlocks || Math.max(1, Math.round((meta.total || 0) / 1.5));
            const transBlocks = meta.translatedBlocks || Math.max(0, Math.round((meta.translated || 0) / 1.5));
            totalBlocks += blocks;
            translatedBlocks += transBlocks;
            return {
                filename: k,
                room: meta.room,
                percent: meta.percent,
                total: blocks,
                translated: transBlocks,
                lines: meta.total,
                translatedLines: meta.translated
            };
        }).sort((a, b) => b.total - a.total);
        const percentComplete = totalLines > 0 ? Math.round((translatedLines / totalLines) * 100) : 0;
        return json({
            totalDialogues: totalBlocks,
            translatedDialogues: translatedBlocks,
            untranslatedDialogues: totalBlocks - translatedBlocks,
            percentComplete,
            totalLines: totalLines,
            translatedLines: translatedLines,
            untranslatedLines: totalLines - translatedLines,
            files: fileList
        }, {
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
