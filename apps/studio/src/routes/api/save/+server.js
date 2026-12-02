import { json } from '@sveltejs/kit';
import { getDataRoot, getFileService, getHistoryService } from '$lib/server/instances';
import { SaveTranslationSchema, formatZodError } from '$lib/server/schemas';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
export async function POST({ request, locals }) {
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    try {
        const rawBody = await request.json().catch(() => null);
        const parsed = SaveTranslationSchema.safeParse(rawBody);
        if (!parsed.success) {
            return json({ success: false, error: formatZodError(parsed.error) }, { status: 400 });
        }
        const { filename, lineIndex, content, modifications, source } = parsed.data;
        const modifiedBy = user.username || 'Inconnu';
        const role = user.role;
        const fileService = getFileService();
        const historyService = getHistoryService();
        // Validate filename syntax & traversal safety
        fileService.resolvePath(filename);
        if (role === 'guest') {
            const suggestionsPath = path.join(getDataRoot(), 'metadata/suggestions.json');
            let suggestions = [];
            if (existsSync(suggestionsPath)) {
                const data = await fs.readFile(suggestionsPath, 'utf8');
                suggestions = JSON.parse(data);
            }
            const firstMod = Array.isArray(modifications) ? modifications[0] : null;
            suggestions.push({
                id: Date.now(),
                filename,
                lineIndex: lineIndex ?? firstMod?.lineIndex,
                content: content ?? firstMod?.newContent ?? '',
                originalContent: firstMod?.oldContent ?? '',
                suggestedBy: modifiedBy,
                timestamp: new Date().toISOString(),
                status: 'pending'
            });
            await fs.mkdir(path.dirname(suggestionsPath), { recursive: true });
            await fs.writeFile(suggestionsPath, JSON.stringify(suggestions, null, 2), 'utf8');
            return json({ success: true, isSuggestion: true });
        }
        if (role !== 'admin') {
            return json({ error: 'Permission refusée (Admin requis)' }, { status: 403 });
        }
        const changes = await fileService.saveFile(filename, lineIndex, content, modifications, modifiedBy);
        if (changes.length > 0) {
            await historyService.addEntry({
                timestamp: new Date().toISOString(),
                filename,
                modifiedBy,
                source: source || 'web',
                modifications: changes
            });
        }
        return json({ success: true, changes: changes.length });
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        const isClientError = /Invalid|traversal|not an editable/i.test(error.message);
        if (!isClientError) console.error('Error saving:', error);
        return json(
            { success: false, error: error.message || 'Unknown error' },
            { status: isClientError ? 400 : 500 }
        );
    }
}
