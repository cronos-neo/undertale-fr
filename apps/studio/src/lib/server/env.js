import fs from 'fs';
import path from 'path';
let loaded = false;
/**
 * Loads variables from `.env` (cwd or parent dir) into `process.env` once without overwriting existing vars.
 */
export function loadEnv() {
	if (loaded) return;
	loaded = true;
	const candidates = [
		path.resolve(process.cwd(), '.env'),
		path.resolve(process.cwd(), '..', '.env')
	];
	for (const filePath of candidates) {
		if (!fs.existsSync(filePath)) continue;
		const content = fs.readFileSync(filePath, 'utf-8');
		for (const rawLine of content.split(/\r?\n/)) {
			const line = rawLine.trim();
			if (!line || line.startsWith('#')) continue;
			const eqIdx = line.indexOf('=');
			if (eqIdx <= 0) continue;
			const key = line.slice(0, eqIdx).trim();
			let val = line.slice(eqIdx + 1).trim();
			if (
				(val.startsWith('"') && val.endsWith('"')) ||
				(val.startsWith("'") && val.endsWith("'"))
			) {
				val = val.slice(1, -1);
			}
			if (process.env[key] === undefined) {
				process.env[key] = val;
			}
		}
		break;
	}
}
export function getEnv(key, fallback = '') {
	loadEnv();
	return process.env[key] ?? fallback;
}
