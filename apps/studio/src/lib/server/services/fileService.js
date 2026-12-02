import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { parseGMLFile, matchBlocks } from '../utils/gmlParser.js';
import MetadataService from './metadataService.js';
class FileService {
    constructor(dataRoot, basePath, backupRoot, voPath, dbService, getValidationService) {
        this.dataRoot = dataRoot;
        this.basePath = basePath;
        this.backupRoot = backupRoot;
        this.voPath = voPath;
        this.dbService = dbService;
        this.getValidationService = getValidationService;
        this.metaService = new MetadataService(dataRoot);
        // Load metadata immediately on start
        try {
            this.metaService.load();
        } catch (e) {
            console.error("Warning: Failed to load metadata", e);
        }
        // Cache for ACTIVE content (RAM)
        this.contentCache = {};
        // Robustness: Only warm up if paths are valid
        if (existsSync(basePath)) {
            // Start background warmup
            this.warmupCache();
        } else {
            console.warn(`[WARNING] Main Data Path not found: ${basePath}. Starting in EMPTY mode.`);
        }
    }
    async warmupCache() {
        console.log('[CACHE] Warming up in background...');
        setTimeout(async () => {
            await this.ensureIndex(false);
            const allFiles = Object.keys(this.metaService.data.files || {});
            for (const f of allFiles) {
                if (!this.contentCache[f]) {
                    await this._parseFile(f);
                    await new Promise(r => setTimeout(r, 0));
                }
            }
            console.log('[CACHE] Warmup complete.');
        }, 100);
    }
    /* --- Path Resolvers --- */
    resolvePath(filename) {
        if (typeof filename !== 'string' || !/^[a-zA-Z0-9_.-]+\.gml$/.test(filename)) {
            throw new Error('Invalid filename');
        }
        const resolvedBase = path.resolve(this.basePath);
        const resolved = path.resolve(resolvedBase, filename);
        if (!resolved.startsWith(resolvedBase + path.sep)) {
            throw new Error('Path traversal rejected');
        }
        return resolved;
    }
    async createBackup(filename, content) {
        try {
            this.resolvePath(filename);
            if (!existsSync(this.backupRoot)) {
                await fs.mkdir(this.backupRoot, { recursive: true });
            }
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupPath = path.join(this.backupRoot, `${filename}.${timestamp}.bak`);
            await fs.writeFile(backupPath, content);
        } catch (err) {
            console.error(`[BACKUP] Failed to create backup for ${filename}:`, err);
        }
    }
    getVersion() {
        return this.metaService.data.lastGlobalUpdate;
    }
    // SMART INDEX BUILDER (Asynchronous)
    async ensureIndex(force = false) {
        if (this._indexPromise) return this._indexPromise;
        if (!force && this.lastIndexCheck && (Date.now() - this.lastIndexCheck < 60000)) {
            return;
        }
        this._indexPromise = this._buildIndex(force).finally(() => {
            this._indexPromise = null;
        });
        return this._indexPromise;
    }
    async _buildIndex(force = false) {
        this.lastIndexCheck = Date.now();
        console.log('[FILE] Checking Index...');
        if (!existsSync(this.basePath)) return;
        const files = (await fs.readdir(this.basePath)).filter(f => f.endsWith('.gml'));
        const emptyFiles = this.metaService.data.emptyFiles || (this.metaService.data.emptyFiles = {});
        let hasChanges = false;
        const BATCH = 64;
        for (let i = 0; i < files.length; i += BATCH) {
            const slice = files.slice(i, i + BATCH);
            const statResults = await Promise.all(
                slice.map(async f => {
                    try {
                        const stats = await fs.stat(path.join(this.basePath, f));
                        return { f, stats };
                    } catch {
                        return { f, stats: null };
                    }
                })
            );
            for (const { f, stats } of statResults) {
                if (!stats) continue;
                const meta = this.metaService.getFileMeta(f);
                const knownEmptyMtime = emptyFiles[f];
                if (!force && knownEmptyMtime && stats.mtimeMs <= knownEmptyMtime) {
                    continue;
                }
                if (force || !meta || stats.mtimeMs > (meta.mtime || 0)) {
                    if (this.contentCache[f]) delete this.contentCache[f];
                    const blocks = await this._parseFile(f);
                    if (blocks && blocks.length > 0) {
                        delete emptyFiles[f];
                        const validations = this.getValidationService ? await this.getValidationService().getValidation(f) : {};
                        this.metaService.updateFileStats(f, blocks, validations);
                        if (this.metaService.data.files[f]) {
                            this.metaService.data.files[f].mtime = stats.mtimeMs;
                        }
                        hasChanges = true;
                    } else {
                        emptyFiles[f] = stats.mtimeMs;
                        hasChanges = true;
                    }
                }
            }
        }
        if (hasChanges) {
            await this.metaService.save();
            console.log('[INDEX] Metadata updated.');
        } else {
            console.log('[INDEX] Up to date.');
        }
    }
    // Helper: Parse single file with RAM Cache (Asynchronous)
    async _parseFile(filename) {
        let vfPath;
        try {
            vfPath = this.resolvePath(filename);
        } catch {
            return null;
        }
        if (this.contentCache[filename]) {
            return this.contentCache[filename];
        }
        try {
            const stats = await fs.stat(vfPath);
            if (stats.size < 50) return null;
            const voFile = this.voPath ? path.join(this.voPath, filename) : null;
            const [vfBlocks, voBlocks] = await Promise.all([
                parseGMLFile(vfPath, filename),
                voFile ? parseGMLFile(voFile, filename) : Promise.resolve([])
            ]);
            if (!vfBlocks || vfBlocks.length === 0) return null;
            if (voBlocks && voBlocks.length > 0) {
                matchBlocks(vfBlocks, voBlocks);
            }
            this.contentCache[filename] = vfBlocks;
            return vfBlocks;
        } catch (e) {
            if (/** @type {any} */ (e)?.code !== 'ENOENT') {
                console.error(`Error parsing ${filename}:`, e);
            }
            return null;
        }
    }
    // Legacy support / Startup
    async ensureCache(force = false) {
        return this.ensureIndex(force);
    }
    async getZones() {
        await this.ensureIndex();
        return this.metaService.getZones();
    }
    async getByZone(zoneName) {
        await this.ensureIndex();
        // Find files belonging to this zone
        const allFiles = this.metaService.data.files;
        const targetFiles = Object.keys(allFiles).filter(f =>
            zoneName === 'all' || allFiles[f].room === zoneName
        );
        // Load content for these files
        const blocks = [];
        const valService = this.getValidationService ? this.getValidationService() : null;
        for (const f of targetFiles) {
            const b = await this._parseFile(f);
            if (b) {
                const validations = valService ? await valService.getValidation(f) : {};
                b.forEach(block => {
                    block.bubbles.forEach(bub => {
                        bub.validated = validations[bub.lineIndex] === true;
                    });
                });
                blocks.push(...b);
            }
        }
        return blocks;
    }
    async getRawFile(filename) {
        const filePath = this.resolvePath(filename);
        if (!existsSync(filePath)) return null;
        return await fs.readFile(filePath, 'utf8');
    }
    // Need a method to get ALL stats for the dashboard without loading content
    getGlobalStats() {
        return this.metaService.data.files;
    }
    async updateUserStats(username, linesCount) {
        if (!username || linesCount <= 0) return;
        const timestamp = new Date().toISOString();
        this.dbService.updateUserStats(username, linesCount, timestamp);
    }
    async getUserStats(username) {
        return this.dbService.getUserStats(username) || { username, total_translated: 0, daily: [] };
    }
    async saveFile(filename, lineIndex, content, modifications, modifiedBy) {
        const filePath = this.resolvePath(filename);
        if (!existsSync(filePath)) throw new Error('File not found');
        let fileContent = await fs.readFile(filePath, 'utf8');
        const lines = fileContent.split(/\r?\n/);
        await this.createBackup(filename, fileContent);
        const actualModifications = [];
        const applyMod = (idx, rawTxt, oldL) => {
            if (!Number.isInteger(idx) || idx < 0 || idx >= lines.length) {
                throw new Error(`Invalid lineIndex: ${idx}`);
            }
            if (typeof oldL !== 'string' || typeof rawTxt !== 'string') {
                throw new Error('Invalid modification payload');
            }
            const prefixMatch = oldL.match(/^(.*global\.msg\[\d+\]\s*=\s*")/);
            if (!prefixMatch) {
                throw new Error(`Line ${idx} is not an editable dialogue line`);
            }
            // Sanitize GML string literal to prevent line breaks or quote breakout
            const sanitized = rawTxt.replace(/\r?\n/g, ' ').replace(/"/g, "'");
            const finalLine = `${prefixMatch[1]}${sanitized}";`;
            if (oldL.trim() !== finalLine.trim()) {
                const oldMatch = oldL.match(/global\.msg\[\d+\]\s*=\s*"([^"]*)";/);
                actualModifications.push({
                    lineIndex: idx,
                    newContent: sanitized,
                    oldContent: oldMatch ? oldMatch[1] : ''
                });
                lines[idx] = finalLine;
            }
        };
        if (lineIndex !== undefined) applyMod(Number(lineIndex), content, lines[Number(lineIndex)]);
        if (Array.isArray(modifications)) {
            for (const m of modifications) {
                applyMod(Number(m?.lineIndex), m?.newContent, lines[Number(m?.lineIndex)]);
            }
        }
        if (actualModifications.length === 0) {
            return actualModifications;
        }
        await this.createBackup(filename, fileContent);
        await fs.writeFile(filePath, lines.join('\n'), 'utf8');
        // HOT UPDATE & CACHE INVALIDATION
        if (this.contentCache && this.contentCache[filename]) {
            delete this.contentCache[filename];
        }
        // Re-parse to update stats and warm cache
        const blocks = await this._parseFile(filename);
        if (blocks) {
            const validations = this.getValidationService ? await this.getValidationService().getValidation(filename) : {};
            this.metaService.updateFileStats(filename, blocks, validations);
            const s = await fs.stat(filePath);
            if (this.metaService.data.files[filename]) {
                this.metaService.data.files[filename].mtime = s.mtimeMs;
            }
            await this.metaService.save();
        }
        return actualModifications;
    }
}
export default FileService;
