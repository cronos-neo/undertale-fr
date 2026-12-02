import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
import archiver from 'archiver';
/** @type {{ version: number, buffer: Buffer | null }} */
let cachedZip = { version: -1, buffer: null };
export async function GET({ request }) {
    try {
        const fileService = getFileService();
        const version = fileService.getVersion();
        const etag = `W/"zip-${version}"`;
        if (request.headers.get('if-none-match') === etag && cachedZip.version === version && cachedZip.buffer) {
            return new Response(null, { status: 304 });
        }
        /** @type {Buffer | null} */
        let zipBuffer = cachedZip.version === version ? cachedZip.buffer : null;
        if (!zipBuffer) {
            const globalStats = fileService.getGlobalStats();
            const filesMeta = Object.keys(globalStats).filter(k => globalStats[k].translated > 0);
            /** @type {Buffer} */
            const generated = await new Promise((resolve, reject) => {
                /** @type {Buffer[]} */
                const chunks = [];
                // @ts-ignore
                const archive = archiver('zip', { zlib: { level: 6 } });
                archive.on('data', chunk => chunks.push(chunk));
                archive.on('error', err => reject(err));
                archive.on('end', () => resolve(Buffer.concat(chunks)));
                (async () => {
                    try {
                        for (const filename of filesMeta) {
                            const content = await fileService.getRawFile(filename);
                            if (content) {
                                archive.append(content, { name: filename });
                            }
                        }
                        await archive.finalize();
                    } catch (err) {
                        reject(err);
                    }
                })();
            });
            zipBuffer = generated;
            cachedZip = { version, buffer: generated };
        }
        const outBuffer = /** @type {Buffer} */ (zipBuffer);
        return new Response(new Uint8Array(outBuffer), {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': 'attachment; filename="UTY_FR_MOD_FILES.zip"',
                'Content-Length': outBuffer.length.toString(),
                'ETag': etag,
                'Cache-Control': 'private, max-age=0, must-revalidate'
            }
        });
    } catch (e) {
        console.error('Error generating zip:', e);
        return json({ error: 'Failed to generate zip file' }, { status: 500 });
    }
}
