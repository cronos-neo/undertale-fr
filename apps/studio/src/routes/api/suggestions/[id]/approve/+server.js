import { json } from '@sveltejs/kit';
import { getDataRoot, getFileService, getHistoryService } from '$lib/server/instances';
import { SuggestionIdParamSchema } from '$lib/server/schemas';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
export async function POST({ params, locals }) {
    const user = locals.user;
    if (!user) {
        return json({ error: 'Non autorisé' }, { status: 401 });
    }
    if (user.role !== 'admin') {
        return json({ error: 'Permission refusée' }, { status: 403 });
    }
    if (!SuggestionIdParamSchema.safeParse(params.id).success) {
        return json({ error: 'ID de suggestion invalide' }, { status: 400 });
    }
    try {
        const suggestionsPath = path.join(getDataRoot(), 'metadata/suggestions.json');
        if (!existsSync(suggestionsPath)) {
            return json({ error: 'No suggestions' }, { status: 404 });
        }
        const data = await fs.readFile(suggestionsPath, 'utf8');
        const suggestions = JSON.parse(data);
        const idx = suggestions.findIndex((s) => String(s.id) === String(params.id));
        if (idx === -1) {
            return json({ error: 'Suggestion not found' }, { status: 404 });
        }
        const suggestion = suggestions[idx];
        const fileService = getFileService();
        const historyService = getHistoryService();
        const approverTag = `${suggestion.suggestedBy || 'Invité'} (Approuvé par ${user.username})`;
        const changes = await fileService.saveFile(
            suggestion.filename,
            suggestion.lineIndex,
            suggestion.content,
            null,
            approverTag
        );
        await historyService.addEntry({
            timestamp: new Date().toISOString(),
            filename: suggestion.filename,
            modifiedBy: approverTag,
            source: 'suggestion',
            modifications:
                changes.length > 0
                    ? changes
                    : [{
                        lineIndex: suggestion.lineIndex,
                        oldContent: suggestion.originalContent ?? '',
                        newContent: suggestion.content
                    }]
        });
        suggestions[idx].status = 'approved';
        suggestions[idx].reviewedBy = user.username;
        suggestions[idx].reviewedAt = new Date().toISOString();
        await fs.writeFile(suggestionsPath, JSON.stringify(suggestions, null, 2), 'utf8');
        return json({ success: true });
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error(error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
