import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

class DatabaseService {
    /** @param {string} dataRoot */
    constructor(dataRoot) {
        const dbDir = path.join(dataRoot, 'database');
        if (!fs.existsSync(dbDir)) {
            fs.mkdirSync(dbDir, { recursive: true });
        }
        const dbPath = path.join(dbDir, 'studio.db');
        this.db = new Database(dbPath);
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('synchronous = NORMAL');

        this.db.exec(`
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                filename TEXT NOT NULL,
                modifiedBy TEXT NOT NULL,
                source TEXT DEFAULT 'web',
                modifications TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_history_timestamp ON history(timestamp DESC);
            CREATE TABLE IF NOT EXISTS user_stats (
                username TEXT PRIMARY KEY,
                total_translated INTEGER DEFAULT 0,
                last_active TEXT
            );
            CREATE TABLE IF NOT EXISTS user_daily_activity (
                username TEXT,
                day TEXT,
                count INTEGER DEFAULT 0,
                PRIMARY KEY (username, day)
            );
        `);

        this._stmtInsertHistory = this.db.prepare(`
            INSERT INTO history (timestamp, filename, modifiedBy, source, modifications)
            VALUES (?, ?, ?, ?, ?)
        `);
        this._stmtGetHistory = this.db.prepare('SELECT * FROM history ORDER BY timestamp DESC LIMIT ?');
        this._stmtUpsertUserStats = this.db.prepare(`
            INSERT INTO user_stats (username, total_translated, last_active)
            VALUES (?, ?, ?)
            ON CONFLICT(username) DO UPDATE SET
                total_translated = total_translated + EXCLUDED.total_translated,
                last_active = EXCLUDED.last_active
        `);
        this._stmtUpsertDaily = this.db.prepare(`
            INSERT INTO user_daily_activity (username, day, count)
            VALUES (?, ?, ?)
            ON CONFLICT(username, day) DO UPDATE SET
                count = count + EXCLUDED.count
        `);
        this._stmtGetUserStats = this.db.prepare('SELECT * FROM user_stats WHERE username = ?');
        this._stmtGetDaily = this.db.prepare('SELECT day, count FROM user_daily_activity WHERE username = ? ORDER BY day DESC LIMIT 30');
        this._stmtGetAllUserStats = this.db.prepare('SELECT * FROM user_stats');
    }

    /** @param {{ timestamp: string; filename: string; modifiedBy: string; source?: string; modifications: unknown }} entry */
    insertHistory(entry) {
        return this._stmtInsertHistory.run(
            entry.timestamp,
            entry.filename,
            entry.modifiedBy,
            entry.source || 'web',
            JSON.stringify(entry.modifications)
        );
    }

    getHistory(limit = 100) {
        const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 1000);
        /** @type {Array<{ id: number; timestamp: string; filename: string; modifiedBy: string; source: string; modifications: string }>} */
        const rows = /** @type {any} */ (this._stmtGetHistory.all(safeLimit));
        return rows.map((row) => {
            let mods = [];
            try {
                mods = JSON.parse(row.modifications);
            } catch {
                mods = [];
            }
            return { ...row, modifications: mods };
        });
    }

    /**
     * @param {string} username
     * @param {number} count
     * @param {string} timestamp
     */
    updateUserStats(username, count, timestamp) {
        const day = timestamp.split('T')[0];
        this._stmtUpsertUserStats.run(username, count, timestamp);
        this._stmtUpsertDaily.run(username, day, count);
    }

    /** @param {string} username */
    getUserStats(username) {
        /** @type {{ total_translated?: number } | undefined} */
        const globalStats = /** @type {any} */ (this._stmtGetUserStats.get(username));
        /** @type {Array<{ day: string; count: number }>} */
        const dailyRows = /** @type {any} */ (this._stmtGetDaily.all(username));
        if (!globalStats) return { global: 0, daily: {} };
        /** @type {Record<string, number>} */
        const daily = {};
        for (const row of dailyRows) {
            daily[row.day] = row.count;
        }
        return {
            global: globalStats.total_translated || 0,
            daily
        };
    }

    getAllUserStats() {
        return this._stmtGetAllUserStats.all();
    }
}

export default DatabaseService;
