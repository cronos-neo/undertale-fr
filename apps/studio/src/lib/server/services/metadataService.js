import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
class MetadataService {
    constructor(dataRoot) {
        this.metaPath = path.join(dataRoot, 'metadata/metadata_v2.json');
        this.data = { files: {}, emptyFiles: {}, lastGlobalUpdate: 0 };
        this._savePromise = null;
        this._saveQueued = false;
    }
    load() {
        try {
            if (fs.existsSync(this.metaPath)) {
                const parsed = JSON.parse(fs.readFileSync(this.metaPath, 'utf8'));
                this.data = {
                    files: parsed.files || {},
                    emptyFiles: parsed.emptyFiles || {},
                    lastGlobalUpdate: parsed.lastGlobalUpdate || 0
                };
            }
        } catch (e) {
            console.error('[METADATA] Error loading metadata, resetting:', e);
            this.data = { files: {}, emptyFiles: {}, lastGlobalUpdate: 0 };
        }
        return this.data;
    }
    async save() {
        if (this._savePromise) {
            this._saveQueued = true;
            return this._savePromise;
        }
        this._savePromise = (async () => {
            do {
                this._saveQueued = false;
                try {
                    this.data.lastGlobalUpdate = Date.now();
                    await fsp.mkdir(path.dirname(this.metaPath), { recursive: true });
                    const tmpPath = `${this.metaPath}.tmp`;
                    await fsp.writeFile(tmpPath, JSON.stringify(this.data, null, 2));
                    await fsp.rename(tmpPath, this.metaPath);
                } catch (e) {
                    console.error('[METADATA] Error saving metadata:', e);
                }
            } while (this._saveQueued);
            this._savePromise = null;
        })();
        return this._savePromise;
    }
    getFileMeta(filename) {
        return this.data.files[filename];
    }
    // Helper to strip GML tags for translation assessment
    cleanGML(text) {
        if (!text) return "";
        let s = text;
        s = s.replace(/\\\[[A-Za-z0-9_]+\]/g, "");
        s = s.replace(/\\[A-Za-z0-9_]+/g, "");
        s = s.replace(/\\+/g, "");
        s = s.replace(/\^\d+/g, "");
        s = s.replace(/[%/&]/g, " ");
        s = s.replace(/[*~]/g, " ");
        return s.trim();
    }
    // Determine if a bubble is considered translated
    isTranslated(vf, vo) {
        const cleanVO = this.cleanGML(vo);
        const cleanVF = this.cleanGML(vf);
        // 0. If original has no letters/words (only control tags, dots, spaces, numbers, punctuation):
        // It does not need translation and is counted as translated by default.
        if (!/[a-zA-Z\u00C0-\u024F]/.test(cleanVO)) {
            return true;
        }
        // 1. If French is non-empty and has been translated (different from VO)
        if (cleanVF && cleanVF.toLowerCase() !== cleanVO.toLowerCase()) {
            return true;
        }
        return false;
    }
    updateFileStats(filename, blocks, validations = {}) {
        if (!blocks || blocks.length === 0) return;
        let total = 0;
        let translated = 0;
        let totalBlocks = 0;
        let translatedBlocks = 0;
        let firstLine = '';
        blocks.forEach(block => {
            totalBlocks++;
            let isBlockTranslated = false;
            block.bubbles.forEach(bub => {
                total++;
                // Fallback for VO: if missing, assume it needs translation? Or is it new content?
                // Logic: check against internal memory if provided, but here we process blocks 
                // that usually contain both VF and VO if parsed correctly.
                const vf = (bub.content || '').trim();
                const vo = (bub.englishContent || '').trim();
                const isLineValidated = validations[bub.lineIndex] === true;
                if (isLineValidated || this.isTranslated(vf, vo)) {
                    translated++;
                    isBlockTranslated = true;
                }
                if (!firstLine && vf.length > 0) {
                    firstLine = vf.substring(0, 50);
                }
            });
            if (isBlockTranslated) {
                translatedBlocks++;
            }
        });
        const room = blocks[0].room || 'unknown';
        this.data.files[filename] = {
            room,
            total,
            translated,
            totalBlocks,
            translatedBlocks,
            percent: total > 0 ? Math.floor((translated / total) * 100) : 100,
            firstLine,
            lastUpdated: Date.now()
        };
    }
    getZones() {
        const rooms = new Set();
        Object.values(this.data.files).forEach(f => rooms.add(f.room));
        return Array.from(rooms).sort();
    }
}
export default MetadataService;
