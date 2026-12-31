import * as views from './views.js';
import { cleanWish, problem } from './wish.js';

const PER_PAGE = 40, HANDFUL = 12, MAX_BODY = 10 * 1024, REPORTS_TO_HIDE = 3;
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const ID = '([a-z2-9]{8})';

// Browsers always check back, our edge keeps a copy for `seconds`.
const keep = seconds => seconds ? `public, max-age=0, s-maxage=${seconds}` : 'no-store';
const html = (body, status = 200, seconds = 0) => new Response(body, {
	status,
	headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': keep(seconds) },
});

export default {
	async fetch(req, env, ctx) {
		let res;
		try {
			res = await route(req, env, ctx);
		} catch (e) {
			console.error(JSON.stringify({ at: new URL(req.url).pathname, error: e.message, stack: e.stack }));
			res = html(views.oops('Something broke on our side.', 'Go back and try again. What you wrote should still be there.'), 500);
		}
		res = new Response(res.body, res);
		res.headers.set('content-security-policy', CSP);
		res.headers.set('x-content-type-options', 'nosniff');
		res.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
		return res;
	},
};

async function route(req, env, ctx) {
	const url = new URL(req.url), path = url.pathname;
	const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
	if (url.hostname.startsWith('www.') || (url.protocol === 'http:' && !local)) {
		return Response.redirect(`https://${url.hostname.replace(/^www\./, '')}${path}${url.search}`, 301);
	}

	if (req.method === 'POST') {
		if (req.headers.get('origin') !== url.origin) return new Response('Wrong origin', { status: 403 });
		if (path === '/wish') return create(req, env, ctx, url);
		const m = path.match(`^/w/${ID}/report$`);
		return m ? report(req, env, ctx, url, m[1]) : missing();
	}
	if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

	if (path === '/') return cached(req, ctx, () => wall(env, url));
	if (path === '/random.json') return cached(req, ctx, async () => Response.json(await handful(env, HANDFUL), { headers: { 'cache-control': keep(10) } }));
	if (path === '/random') {
		const [w] = await handful(env, 1);
		return new Response(null, { status: 302, headers: { location: w ? `/w/${w.id}` : '/', 'cache-control': 'no-store' } });
	}
	const m = path.match(`^/w/${ID}(/card|\\.png)?$`);
	if (!m) return missing();
	if (m[2] === '.png') return cached(req, ctx, () => image(env, url, m[1]));
	return cached(req, ctx, async () => {
		const w = await find(env, m[1]);
		if (!w) return missing();
		return html(m[2] ? views.picture(w) : views.wish(w, url), 200, 60);
	});
}

const missing = () => html(views.oops('Nothing hangs here.', 'It was taken down, or the link is wrong.'), 404);

async function cached(req, ctx, make) {
	if (req.method !== 'GET') return make();
	const hit = await caches.default.match(req.url);
	if (hit) return hit;
	const res = await make();
	if (res.ok && res.headers.get('cache-control') !== 'no-store') ctx.waitUntil(caches.default.put(req.url, res.clone()));
	return res;
}

const forget = (url, paths) => Promise.all(paths.map(p => caches.default.delete(url.origin + p)));

const find = (env, id) => env.DB.prepare('SELECT * FROM wishes WHERE id = ? AND hidden = 0').bind(id).first();

// Lands on random row numbers instead of sorting the whole table by RANDOM(), so it costs the same at any size.
async function handful(env, count) {
	const last = await env.DB.prepare('SELECT MAX(n) FROM wishes WHERE hidden = 0').first('MAX(n)');
	if (!last) return [];
	const near = env.DB.prepare('SELECT id, text, name FROM wishes WHERE hidden = 0 AND n >= ? ORDER BY n LIMIT 1');
	const found = await env.DB.batch(Array.from({ length: count }, () => near.bind(1 + Math.floor(Math.random() * last))));
	return [...new Map(found.flatMap(r => r.results).map(w => [w.id, w])).values()];
}

async function wall(env, url) {
	const before = Number(url.searchParams.get('before')) || Number.MAX_SAFE_INTEGER;
	const { results } = await env.DB.prepare('SELECT * FROM wishes WHERE hidden = 0 AND n < ? ORDER BY n DESC LIMIT ?').bind(before, PER_PAGE + 1).all();
	const more = results.length > PER_PAGE, wishes = results.slice(0, PER_PAGE);
	return html(views.wall({ wishes, url, older: more && wishes.at(-1).n, first: !url.searchParams.has('before') }), 200, 10);
}

async function create(req, env, ctx, url) {
	if (!(Number(req.headers.get('content-length')) <= MAX_BODY)) return html(views.oops('That’s a very long wish.', 'Go back and trim it a little.'), 413);
	const form = await req.formData();
	if (form.get('website')) return Response.redirect(url.origin, 303); // Only bots see this field.

	const w = cleanWish(form);
	const again = (error, status) => html(views.wall({ wishes: [], url, first: true, draft: w, error }), status);
	const wrong = problem(w);
	if (wrong) return again(wrong, 422);
	const { success } = await env.LIMIT.limit({ key: `wish:${visitor(req)}` });
	if (!success) return again('That’s a lot of kindness in one minute. Wait a little, then try again.', 429);

	const id = newID();
	await env.DB.prepare('INSERT INTO wishes (id, text, name, created_at) VALUES (?, ?, ?, ?)').bind(id, w.text, w.name, new Date().toISOString()).run();
	ctx.waitUntil(forget(url, ['/']));
	// Drawn now so it is ready by the time the link is pasted somewhere.
	ctx.waitUntil(draw(env, url, id).catch(e => console.error(JSON.stringify({ at: 'draw', id, error: e.message }))));
	return Response.redirect(`${url.origin}/w/${id}?new`, 303);
}

const visitor = req => req.headers.get('cf-connecting-ip') ?? 'local';

function newID() {
	const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
	return Array.from(crypto.getRandomValues(new Uint8Array(8)), b => letters[b % 32]).join('');
}

async function report(req, env, ctx, url, id) {
	const { success } = await env.LIMIT.limit({ key: `report:${visitor(req)}` });
	if (success && await find(env, id)) {
		if (!env.SALT) throw new Error('SALT is not set');
		const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.SALT}:${id}:${visitor(req)}`));
		await env.DB.batch([
			env.DB.prepare('INSERT INTO reports (wish_id, who) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(id, new Uint8Array(digest).toHex()),
			env.DB.prepare('UPDATE wishes SET hidden = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM reports WHERE wish_id = ?1) >= ?2').bind(id, REPORTS_TO_HIDE),
		]);
		if (!await find(env, id)) {
			ctx.waitUntil(forget(url, ['/', '/random.json', `/w/${id}`, `/w/${id}.png`]));
			return html(views.oops('Gone.', 'Enough people reported that one, so it’s off the tree.'));
		}
	}
	return Response.redirect(`${url.origin}/w/${id}?reported`, 303);
}

async function image(env, url, id) {
	if (!await find(env, id)) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
	try {
		const saved = await env.CARDS.get(`${id}.png`);
		return new Response(saved?.body ?? await draw(env, url, id), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
	} catch (e) {
		console.error(JSON.stringify({ at: 'image', id, error: e.message }));
		const plain = await env.ASSETS.fetch(new URL('/og.png', url));
		return new Response(plain.body, { status: plain.status, headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } });
	}
}

// Takes a picture of /w/:id/card and keeps it.
async function draw(env, url, id) {
	const res = await env.BROWSER.quickAction('screenshot', {
		url: `${url.origin}/w/${id}/card`,
		viewport: { width: 1200, height: 630 },
		gotoOptions: { waitUntil: 'networkidle0', timeout: 15000 },
	});
	if (!res.ok) throw new Error(`screenshot failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
	const png = await res.arrayBuffer();
	await env.CARDS.put(`${id}.png`, png, { httpMetadata: { contentType: 'image/png' } });
	return png;
}
