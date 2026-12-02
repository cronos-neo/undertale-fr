import crypto from 'crypto';
import { getEnv } from './env.js';
export const SESSION_COOKIE_NAME = 'studio_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ACCOUNTS = {
	cronos: { username: 'Cronos', role: 'admin', hashEnv: 'STUDIO_USER_CRONOS_HASH' },
	anhtna: { username: 'Anhtna', role: 'admin', hashEnv: 'STUDIO_USER_ANHTNA_HASH' }
};
// Sliding-window rate limit for login attempts
const loginAttempts = new Map();
const MAX_ATTEMPTS = 12;
const WINDOW_MS = 15 * 60 * 1000;
// Ephemeral fallback ONLY for non-production local dev when STUDIO_SESSION_SECRET is unset
const DEV_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret() {
	const configured = getEnv('STUDIO_SESSION_SECRET', '').trim();
	if (configured && configured.length >= 16 && !configured.startsWith('change-me')) {
		return configured;
	}
	if (getEnv('NODE_ENV', '') === 'production') {
		throw new Error('STUDIO_SESSION_SECRET must be set in production (.env)');
	}
	return DEV_FALLBACK_SECRET;
}
export function timingSafeEqualStr(a, b) {
	if (typeof a !== 'string' || typeof b !== 'string') return false;
	const bufA = Buffer.from(a, 'utf-8');
	const bufB = Buffer.from(b, 'utf-8');
	if (bufA.length !== bufB.length) {
		crypto.timingSafeEqual(bufA, bufA);
		return false;
	}
	return crypto.timingSafeEqual(bufA, bufB);
}
/**
 * Verifies a password against a `<salt_hex>:<hash_hex>` scrypt digest.
 */
export function verifyScryptHash(password, stored) {
	if (typeof password !== 'string' || typeof stored !== 'string') return false;
	const parts = stored.split(':');
	if (parts.length !== 2) return false;
	const [saltHex, expectedHex] = parts;
	if (!saltHex || !expectedHex) return false;
	try {
		const expected = Buffer.from(expectedHex, 'hex');
		const derived = crypto.scryptSync(password, saltHex, expected.length);
		if (derived.length !== expected.length) return false;
		return crypto.timingSafeEqual(derived, expected);
	} catch {
		return false;
	}
}
export function authenticateUser(username, password) {
	if (typeof username !== 'string' || typeof password !== 'string') return null;
	const account = ACCOUNTS[username.trim().toLowerCase()];
	if (!account) return null;
	const storedHash = getEnv(account.hashEnv, '').trim();
	if (!storedHash) return null;
	if (!verifyScryptHash(password, storedHash)) return null;
	return { name: account.username, username: account.username, role: account.role };
}
export function checkLoginRateLimit(ip) {
	const now = Date.now();
	const key = ip || 'unknown';
	if (loginAttempts.size > 2000) {
		for (const [k, rec] of loginAttempts) {
			if (now - rec.windowStart > WINDOW_MS) loginAttempts.delete(k);
		}
		if (loginAttempts.size > 4000) loginAttempts.clear();
	}
	const record = loginAttempts.get(key);
	if (!record || now - record.windowStart > WINDOW_MS) {
		loginAttempts.set(key, { count: 1, windowStart: now });
		return { allowed: true, retryAfterSec: 0 };
	}
	record.count += 1;
	if (record.count > MAX_ATTEMPTS) {
		const retryAfterSec = Math.ceil((record.windowStart + WINDOW_MS - now) / 1000);
		return { allowed: false, retryAfterSec };
	}
	return { allowed: true, retryAfterSec: 0 };
}
export function clearLoginRateLimit(ip) {
	if (ip) loginAttempts.delete(ip);
}
function signPayload(payloadB64, secret) {
	return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}
export function createSessionToken(user) {
	const secret = getSessionSecret();
	const uname = user.username || user.name || 'Invité';
	const payload = {
		username: uname,
		role: user.role === 'admin' ? 'admin' : 'guest',
		exp: Date.now() + SESSION_TTL_MS
	};
	const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
	const sig = signPayload(payloadB64, secret);
	return `${payloadB64}.${sig}`;
}
/**
 * @param {string} token
 * @returns {{ name: string, username: string, role: 'admin' | 'guest' } | null}
 */
export function verifySessionToken(token) {
	if (!token || typeof token !== 'string') return null;
	const dotIdx = token.indexOf('.');
	if (dotIdx <= 0) return null;
	const payloadB64 = token.slice(0, dotIdx);
	const sig = token.slice(dotIdx + 1);
	if (!payloadB64 || !sig) return null;
	let secret;
	try {
		secret = getSessionSecret();
	} catch {
		return null;
	}
	const expectedSig = signPayload(payloadB64, secret);
	if (!timingSafeEqualStr(sig, expectedSig)) return null;
	try {
		const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
		if (!data || typeof data.username !== 'string' || typeof data.exp !== 'number') return null;
		if (Date.now() > data.exp) return null;
		/** @type {'admin' | 'guest'} */
		const role = data.role === 'admin' ? 'admin' : 'guest';
		return {
			name: data.username,
			username: data.username,
			role
		};
	} catch {
		return null;
	}
}
export function isReportApiAuthorized(request) {
	const expected = getEnv('STUDIO_REPORT_API_KEY', '').trim();
	if (!expected) return false;
	const headerKey = request.headers.get('x-api-key') || '';
	const authHeader = request.headers.get('authorization') || '';
	const bearerKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
	return (
		(headerKey && timingSafeEqualStr(headerKey, expected)) ||
		(bearerKey && timingSafeEqualStr(bearerKey, expected))
	);
}
