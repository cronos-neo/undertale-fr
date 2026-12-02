import { json } from '@sveltejs/kit';
import { base } from '$app/paths';
import { SESSION_COOKIE_NAME } from '$lib/server/auth';
export async function POST(event) {
	event.cookies.delete(SESSION_COOKIE_NAME, { path: base || '/' });
	return json({ success: true });
}
