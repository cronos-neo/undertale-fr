import { json } from '@sveltejs/kit';
import { getFileService, getValidationService } from '$lib/server/instances';
export async function GET({ params }) {
    try {
        const fileService = getFileService();
        const filename = params.filename;
        fileService.resolvePath(filename);
        const blocks = await fileService._parseFile(filename);
        if (!blocks) {
            return json({ error: 'File not found or empty' }, { status: 404 });
        }
        const validationService = getValidationService();
        const validations = await validationService.getValidation(filename);
        blocks.forEach(block => {
            block.bubbles.forEach(bub => {
                bub.validated = validations[bub.lineIndex] === true;
            });
        });
        return json(blocks);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        const isBad = /Invalid|traversal/i.test(error.message);
        if (!isBad) console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: isBad ? 400 : 500 });
    }
}
