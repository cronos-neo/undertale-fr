import { json } from '@sveltejs/kit';
import { getFileService } from '$lib/server/instances';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
export async function POST({ request }) {
    try {
        const { bubbles } = await request.json();
        if (!bubbles || !Array.isArray(bubbles) || bubbles.length > 50) {
            return json({ error: 'bubbles array (max 50) required' }, { status: 400 });
        }
        const fileService = getFileService();
        const VF_DIR = fileService.basePath;
        const VO_DIR = fileService.voPath;
        if (!VF_DIR || !existsSync(VF_DIR)) {
            return json({ results: bubbles.map(b => ({ text: b, found: false })) });
        }
        const dirContents = await fs.readdir(VF_DIR);
        const files = dirContents.filter(f => f.endsWith('.gml'));
        const cleanGML = (/** @type {string|null} */ text) => {
            if (!text) return "";
            return text
                .replace(/\\TS\s*/g, '')
                .replace(/\\E[0-9A-Z]/g, '')
                .replace(/\\F[0-9A-Z]/g, '')
                .replace(/\\T[A-Z]/g, '')
                .replace(/\\FB/g, '')
                .replace(/\\FA/g, '')
                .replace(/\\[A-Z][A-Z]?/g, '')
                .replace(/\^[0-9]/g, '')
                .replace(/&/g, ' ')
                .replace(/\|/g, '')
                .replace(/\/%+/g, '')
                .replace(/\//g, '')
                .replace(/\s+/g, ' ')
                .trim();
        };
        const searchTasks = bubbles.map(bubble => ({
            original: bubble,
            cleaned: cleanGML(bubble),
            found: false,
            result: null
        }));
        const validTasks = searchTasks.filter(t => t.cleaned.length >= 5);
        if (validTasks.length === 0) {
            return json({ results: searchTasks.map(t => ({ text: t.original, found: false })) });
        }
        for (const file of files) {
            if (validTasks.every(t => t.found)) break;
            const vfPath = path.join(VF_DIR, file);
            const vfContent = await fs.readFile(vfPath, 'utf8');
            const vfLines = vfContent.split(/\r?\n/);
            const voPath = path.join(VO_DIR, file);
            let voLines = null;
            if (existsSync(voPath)) {
                const voContent = await fs.readFile(voPath, 'utf8');
                voLines = voContent.split(/\r?\n/);
            }
            for (let i = 0; i < vfLines.length; i++) {
                const lineClean = cleanGML(vfLines[i]);
                if (!lineClean) continue;
                for (const task of validTasks) {
                    if (task.found) continue;
                    if (lineClean.includes(task.cleaned)) {
                        let voText = null;
                        let character = null;
                        let faceId = '0';
                        const msgMatch = vfLines[i].match(/global\.msg\[(\d+)\]\s*=\s*"(.*)"/);
                        let msgIndex = -1;
                        let vfText = task.original;
                        if (msgMatch) {
                            msgIndex = parseInt(msgMatch[1]);
                            vfText = msgMatch[2].replace(/\/+%%?$/, '').replace(/\/+$/, '');
                        }
                        if (voLines && i < voLines.length) {
                            const voMsgMatch = voLines[i].match(/global\.msg\[\d+\]\s*=\s*"(.*)"/);
                            if (voMsgMatch) {
                                voText = voMsgMatch[1].replace(/\/+%%?$/, '').replace(/\/+$/, '');
                            }
                            if (msgIndex !== -1) {
                                let bestStartIdx = -1;
                                for (let j = 0; j <= i; j++) {
                                    const cloMatch = voLines[j].match(/scr_cloface\((\d+),\s*["']?(\w+)["']?\)/);
                                    if (cloMatch) {
                                        const startIdx = parseInt(cloMatch[1]);
                                        if (startIdx <= msgIndex && startIdx > bestStartIdx) {
                                            bestStartIdx = startIdx;
                                            character = 'clover';
                                            faceId = cloMatch[2];
                                        }
                                    }
                                    const charMatch = voLines[j].match(/scr_charface\((\d+),\s*["']?(\w+)["']?\)/);
                                    if (charMatch) {
                                        const startIdx = parseInt(charMatch[1]);
                                        if (startIdx <= msgIndex && startIdx > bestStartIdx) {
                                            bestStartIdx = startIdx;
                                            character = 'chara';
                                            faceId = charMatch[2];
                                        }
                                    }
                                }
                            }
                        }
                        task.found = true;
                        // @ts-ignore
                        task.result = {
                            text: vfText,
                            voText: voText,
                            character: character,
                            faceId: faceId,
                            lineNumber: i + 1,
                            file: file,
                            found: true
                        };
                    }
                }
            }
        }
        const finalResults = searchTasks.map(t => t.found ? t.result : { text: t.original, found: false });
        return json({ results: finalResults });
    } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        console.error('Error searching text:', e);
        return json({ error: e.message || 'Unknown error' }, { status: 500 });
    }
}
