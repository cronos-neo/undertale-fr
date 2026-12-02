import { json } from '@sveltejs/kit';
import { getValidationService } from '$lib/server/instances';
import { isReportApiAuthorized } from '$lib/server/auth';
import { IssueReportSchema, formatZodError } from '$lib/server/schemas';
export async function POST({ request, locals }) {
    if (!locals.user && !isReportApiAuthorized(request)) {
        return json({ error: 'Clé API invalide' }, { status: 401 });
    }
    try {
        const rawBody = await request.json().catch(() => null);
        const parsed = IssueReportSchema.safeParse(rawBody);
        if (!parsed.success) {
            return json({ error: formatZodError(parsed.error) }, { status: 400 });
        }
        const body = parsed.data;
        const validationService = getValidationService();
        const report = await validationService.addIssueReport({
            ...body,
            reportedBy: body.reportedBy || locals.user?.username || 'API'
        });
        return json({ success: true, report }, { status: 201 });
    } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        console.error('Error creating in-game report:', error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
