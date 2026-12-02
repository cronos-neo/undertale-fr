import { json, type Handle } from '@sveltejs/kit';
import { base } from '$app/paths';
import { loadEnv } from '$lib/server/env';
import {
	SESSION_COOKIE_NAME,
	verifySessionToken,
	isReportApiAuthorized
} from '$lib/server/auth';

loadEnv();

const PUBLIC_API_PATHS = new Set([
	`${base}/api/login`,
	`${base}/api/logout`,
	`${base}/api/auth/me`
]);

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE_NAME);
	event.locals.user = token ? verifySessionToken(token) : null;

	const pathname = event.url.pathname;
	const apiPrefix = `${base}/api/`;

	if (pathname.startsWith(apiPrefix)) {
		if (!PUBLIC_API_PATHS.has(pathname)) {
			const isReportEndpoint = pathname === `${base}/api/report-issue`;
			const authorized =
				Boolean(event.locals.user) ||
				(isReportEndpoint && isReportApiAuthorized(event.request));

			if (!authorized) {
				return json({ error: 'Non autorisé. Authentification requise.' }, { status: 401 });
			}
		}
	}

	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	return response;
};
