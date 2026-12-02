import path from 'path';
import { loadEnv, getEnv } from './env.js';
import DatabaseService from './services/databaseService.js';
import HistoryService from './services/historyService.js';
import FileService from './services/fileService.js';
import ValidationService from './services/validationService.js';
loadEnv();
const DATA_ROOT = getEnv('DATA_ROOT') || path.join(process.cwd(), '../content');
const VF_PATH = getEnv('VF_PATH') || path.join(DATA_ROOT, 'translated_fr');
const BACKUP_PATH = getEnv('BACKUP_PATH') || path.join(DATA_ROOT, 'metadata/backups');
const VO_PATH = getEnv('VO_PATH') || path.join(DATA_ROOT, 'original_en');
export function getDataRoot() {
    return DATA_ROOT;
}
// We use the singleton pattern here so SvelteKit keeps these in memory across requests
let dbServiceInstance;
let historyServiceInstance;
let fileServiceInstance;
let validationServiceInstance;
export function getDbService() {
    if (!dbServiceInstance) {
        dbServiceInstance = new DatabaseService(DATA_ROOT);
    }
    return dbServiceInstance;
}
export function getHistoryService() {
    if (!historyServiceInstance) {
        historyServiceInstance = new HistoryService(getDbService());
    }
    return historyServiceInstance;
}
export function getFileService() {
    if (!fileServiceInstance) {
        fileServiceInstance = new FileService(DATA_ROOT, VF_PATH, BACKUP_PATH, VO_PATH, getDbService(), getValidationService);
    }
    return fileServiceInstance;
}
export function getValidationService() {
    if (!validationServiceInstance) {
        validationServiceInstance = new ValidationService(DATA_ROOT);
    }
    return validationServiceInstance;
}
// Ensure at least fileService triggers its warmup if called once on server start
export function initServer() {
    getFileService();
}
