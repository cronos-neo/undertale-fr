import { json } from '@sveltejs/kit';
import { getValidationService, getFileService } from '$lib/server/instances';
export async function POST({ request, locals }) {
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    if (user.role !== 'admin') {
        return json({ error: 'Permission refusée (Admin requis)' }, { status: 403 });
    }
    try {
        const { filename, lineIndex, status } = await request.json();
        const fileService = getFileService();
        fileService.resolvePath(filename);
        const validationService = getValidationService();
        await validationService.setValidation(filename, lineIndex, Boolean(status));
        const blocks = await fileService._parseFile(filename);
        if (blocks) {
            const validations = await validationService.getValidation(filename);
            fileService.metaService.updateFileStats(filename, blocks, validations);
            await fileService.metaService.save();
        }
        return json({ success: true });
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error('Error saving validation:', error);
        return json({ success: false, error: error.message || 'Unknown error' }, { status: 500 });
    }
}
