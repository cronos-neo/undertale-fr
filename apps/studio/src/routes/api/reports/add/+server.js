import { json } from '@sveltejs/kit';
import { getFileService, getValidationService } from '$lib/server/instances';
import { AddReportSchema, formatZodError } from '$lib/server/schemas';
export async function POST({ request, locals }) {
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    try {
        const rawBody = await request.json().catch(() => null);
        const parsed = AddReportSchema.safeParse(rawBody);
        if (!parsed.success) {
            return json({ error: formatZodError(parsed.error) }, { status: 400 });
        }
        const validationService = getValidationService();
        const fileService = getFileService();
        const { filename, lineIndex, message } = parsed.data;
        fileService.resolvePath(filename);
        const reporter = user.username || 'Inconnu';
        const newReport = await validationService.addReport(filename, lineIndex, message, reporter);
        return json({ success: true, report: newReport });
    } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        const isClientError = /Invalid|traversal/i.test(e.message);
        if (!isClientError) console.error('Error adding report:', e);
        return json({ error: e.message || 'Unknown error' }, { status: isClientError ? 400 : 500 });
    }
}
