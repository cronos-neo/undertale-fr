import { json } from '@sveltejs/kit';
import { getDataRoot } from '$lib/server/instances';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
export async function GET() {
    try {
        const suggestionsPath = path.join(getDataRoot(), 'metadata/suggestions.json');
        if (existsSync(suggestionsPath)) {
            const data = await fs.readFile(suggestionsPath, 'utf8');
            const suggestions = JSON.parse(data);
            return json(suggestions.filter((s) => s.status === 'pending'));
        }
        return json([]);
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        console.error('Error getting suggestions:', error);
        return json({ error: error.message || 'Unknown error' }, { status: 500 });
    }
}
