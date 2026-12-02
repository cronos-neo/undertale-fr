import { json } from '@sveltejs/kit';
import { base } from '$app/paths';
import {
	SESSION_COOKIE_NAME,
	authenticateUser,
	checkLoginRateLimit,
	clearLoginRateLimit,
	createSessionToken
} from '$lib/server/auth';
import { LoginSchema, formatZodError } from '$lib/server/schemas';
function getClientIp(event) {
	const fwd = event.request.headers.get('cf-connecting-ip') || event.request.headers.get('x-forwarded-for');
	if (fwd) return fwd.split(',')[0].trim();
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}
function getCookieOptions(event) {
	const isHttps =
		event.url.protocol === 'https:' ||
		event.request.headers.get('x-forwarded-proto') === 'https';
	return {
		path: base || '/',
		httpOnly: true,
		sameSite: /** @type {const} */ ('lax'),
		secure: isHttps,
		maxAge: 60 * 60 * 24 * 7
	};
}
export async function POST(event) {
	try {
		const ip = getClientIp(event);
		const rawBody = await event.request.json().catch(() => null);
		const parsed = LoginSchema.safeParse(rawBody);
		if (!parsed.success) {
			return json({ error: formatZodError(parsed.error) }, { status: 400 });
		}
		const body = parsed.data;
		if (body.mode === 'guest') {
			const user = { name: 'Invité', username: 'Invité', role: 'guest' };
			const token = createSessionToken(user);
			event.cookies.set(SESSION_COOKIE_NAME, token, getCookieOptions(event));
			return json({ success: true, user });
		}
		const rate = checkLoginRateLimit(ip);
		if (!rate.allowed) {
			return json(
				{ error: `Trop de tentatives. Réessayez dans ${rate.retryAfterSec}s.` },
				{ status: 429 }
			);
		}
		const user = authenticateUser(body.username, body.password);
		if (!user) {
			return json({ error: 'Identifiant ou mot de passe incorrect' }, { status: 401 });
		}
		clearLoginRateLimit(ip);
		const token = createSessionToken(user);
		event.cookies.set(SESSION_COOKIE_NAME, token, getCookieOptions(event));
		return json({ success: true, user });
	} catch (e) {
		console.error('Login error:', e);
		return json({ error: 'Erreur interne lors de la connexion' }, { status: 500 });
	}
}
