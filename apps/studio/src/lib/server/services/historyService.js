import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
class HistoryService {
    constructor(dbService) {
        this.dbService = dbService;
    }
    async getHistory() {
        return this.dbService.getHistory();
    }
    async addEntry(entry) {
        if (!entry.timestamp) entry.timestamp = new Date().toISOString();
        // Count modifications to update user stats
        const modificationCount = Array.isArray(entry.modifications) ? entry.modifications.length : 0;
        if (modificationCount > 0 && entry.modifiedBy) {
            this.dbService.updateUserStats(entry.modifiedBy, modificationCount, entry.timestamp);
        }
        this.dbService.insertHistory(entry);
    }
    async saveHistory() {
        // No-op with SQLite as each addEntry is persistent
    }
}
export default HistoryService;
