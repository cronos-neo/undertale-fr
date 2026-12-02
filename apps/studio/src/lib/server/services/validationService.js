import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
class ValidationService {
    constructor(dataRoot) {
        this.validationPath = path.join(dataRoot, 'validation.json');
        this.reportsPath = path.join(dataRoot, 'metadata/issues.json');
        this.cache = null;
        this.reportsCache = null;
    }
    async _load() {
        if (this.cache) return this.cache;
        if (existsSync(this.validationPath)) {
            try {
                const data = await fs.readFile(this.validationPath, 'utf8');
                this.cache = JSON.parse(data);
            } catch (e) {
                console.error("Error reading validation.json:", e);
                this.cache = {};
            }
        } else {
            this.cache = {};
        }
        return this.cache;
    }
    async _save() {
        await fs.mkdir(path.dirname(this.validationPath), { recursive: true });
        await fs.writeFile(this.validationPath, JSON.stringify(this.cache, null, 2), 'utf8');
    }
    async _loadReports() {
        if (this.reportsCache) return this.reportsCache;
        if (existsSync(this.reportsPath)) {
            try {
                const data = await fs.readFile(this.reportsPath, 'utf8');
                const parsed = JSON.parse(data);
                this.reportsCache = Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                console.error("Error reading issues.json:", e);
                this.reportsCache = [];
            }
        } else {
            this.reportsCache = [];
        }
        return this.reportsCache;
    }
    async _saveReports() {
        await fs.mkdir(path.dirname(this.reportsPath), { recursive: true });
        await fs.writeFile(this.reportsPath, JSON.stringify(this.reportsCache, null, 2), 'utf8');
    }
    async setValidation(filename, lineIndex, status) {
        await this._load();
        if (!this.cache[filename]) {
            this.cache[filename] = {};
        }
        if (status) {
            this.cache[filename][lineIndex] = true;
        } else {
            delete this.cache[filename][lineIndex];
            if (Object.keys(this.cache[filename]).length === 0) {
                delete this.cache[filename];
            }
        }
        await this._save();
    }
    async getValidation(filename) {
        await this._load();
        return this.cache[filename] || {};
    }
    async getAllValidations() {
        return await this._load();
    }
    // Reports functionality (referenced in controller)
    async getReports() {
        return await this._loadReports();
    }
    async addReport(filename, lineIndex, message, reporter) {
        const newReport = {
            id: Date.now(),
            file: filename,
            lineNumber: lineIndex,
            description: message,
            reportedBy: reporter,
            timestamp: new Date().toISOString(),
            status: 'open'
        };
        const reports = await this._loadReports();
        reports.push(newReport);
        await this._saveReports();
        return newReport;
    }
    async addIssueReport(reportData) {
        const reports = await this._loadReports();
        const newReport = {
            id: Date.now(),
            file: reportData.file || 'unknown',
            lineNumber: reportData.lineNumber ?? null,
            dialogueText: reportData.dialogueText || '',
            description: reportData.description || '',
            reportedBy: reportData.reportedBy || 'Anonyme',
            status: reportData.status || 'open',
            timestamp: new Date().toISOString()
        };
        if (reportData.codeFile) newReport.codeFile = reportData.codeFile;
        if (reportData.saveData) newReport.saveData = reportData.saveData;
        if (reportData.codeSearchQuery) newReport.codeSearchQuery = reportData.codeSearchQuery;
        if (Array.isArray(reportData.tags) && reportData.tags.length > 0) newReport.tags = reportData.tags;
        reports.push(newReport);
        await this._saveReports();
        return newReport;
    }
    async updateReportStatus(id, status, resolution) {
        const reports = await this._loadReports();
        const report = reports.find(r => String(r.id) === String(id));
        if (report) {
            report.status = status;
            if (resolution) report.resolution = resolution;
            if (status === 'resolved') report.resolvedAt = new Date().toISOString();
            await this._saveReports();
            return true;
        }
        return false;
    }
    async runFullValidation() {
        // Placeholder for heavy validation logic
        return true;
    }
}
export default ValidationService;
