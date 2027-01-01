import * as views from './views.js';
import { cleanWish, problem, REACTIONS } from './wish.js';

const PER_PAGE = 40, HANDFUL = 30, MAX_BODY = 10 * 1024, REPORTS_TO_HIDE = 3, NOTE_ID = 16;
const ID_LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
const COUNTS = '(SELECT json_group_object(emoji, c) FROM (SELECT emoji, COUNT(*) AS c FROM reactions WHERE wish_id = id GROUP BY emoji)) AS reactions';
const SAFETY = {
	'content-security-policy': "default-src 'self'; script-src 'self' https://cloud.umami.is; connect-src 'self' https://gateway.umami.is; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin',
};

const reply = (body, type, status, seconds) => new Response(body, {
	status,
	headers: { 'content-type': type, 'cache-control': seconds ? `public, max-age=0, s-maxage=${seconds}` : 'no-store' },
});
const html = (body, status = 200, seconds = 0) => reply(body, 'text/html; charset=utf-8', status, seconds);
const json = (data, status = 200) => reply(JSON.stringify(data), 'application/json', status);
const missing = () => html(views.oops('No card here.', 'It was taken down, or the link is wrong.'), 404);

const log = (at, e) => console.error(JSON.stringify({ at, error: e.message, stack: e.stack }));
const visitor = req => req.headers.get('cf-connecting-ip') ?? 'local';
const fits = (req, max) => Number(req.headers.get('content-length') ?? NaN) <= max;
const isNote = id => id.length === NOTE_ID;
const tableOf = id => isNote(id) ? 'notes' : 'wishes';
const allowed = async (limiter, key) => (await limiter.limit({ key })).success;

export default {
	async fetch(req, env, ctx) {
		const url = new URL(req.url);
		let res;
		try {
			res = await route({ req, env, ctx, url });
		} catch (e) {
			log(url.pathname, e);
			res = html(views.oops('Something broke on our side.', 'Go back and try again. What you wrote should still be there.'), 500);
		}
		res = new Response(res.body, res);
		for (const [name, value] of Object.entries(SAFETY)) res.headers.set(name, value);
		if (res.headers.get('cache-control')?.includes('s-maxage')) res.headers.set('cache-control', 'no-cache');
		return res;
	},
};

function route(c) {
	const { req, url } = c, path = url.pathname;
	const local = ['localhost', '127.0.0.1'].includes(url.hostname);
	if (url.hostname.startsWith('www.') || (url.protocol === 'http:' && !local)) {
		return Response.redirect(`https://${url.hostname.replace(/^www\./, '')}${path}${url.search}`, 301);
	}

	const [, id, rest = ''] = path.match(/^\/w\/([a-z2-9]{8}|[a-z2-9]{16})(\/card|\/report|\/react|\.png)?$/) ?? [];
	if (req.method === 'POST') {
		if (req.headers.get('origin') !== url.origin) return new Response('Wrong origin', { status: 403 });
		if (path === '/wish') return create(c, 'post');
		if (path === '/note') return create(c, 'note');
		if (rest === '/report') return report(c, id);
		if (rest === '/react') return react(c, id);
		return missing();
	}
	if (!['GET', 'HEAD'].includes(req.method)) return new Response('Method not allowed', { status: 405 });

	switch (path) {
	case '/': return cached(c, () => home(c));
	case '/write': return cached(c, () => html(views.write('post', url.origin), 200, 60));
	case '/note': return cached(c, () => html(views.write('note', url.origin), 200, 60));
	case '/cards': return cached(c, async () => html(views.cards(await handful(c.env, HANDFUL)), 200, 10));
	case '/random': return random(c);
	}
	if (!id) return missing();
	switch (rest) {
	case '': return cached(c, () => wish(c, id));
	case '/card': return cached(c, () => card(c, id));
	case '.png': return cached(c, () => image(c, id));
	}
	return missing();
}

async function cached({ req, ctx }, make) {
	if (req.method !== 'GET') return make();
	const hit = await caches.default.match(req.url);
	if (hit) return hit;
	const res = await make();
	if (res.ok && res.headers.get('cache-control') !== 'no-store') ctx.waitUntil(caches.default.put(req.url, res.clone()));
	return res;
}

const forget = ({ ctx, url }, ...paths) => ctx.waitUntil(Promise.all(paths.map(p => caches.default.delete(url.origin + p))));

const unpack = w => w && { ...w, reactions: JSON.parse(w.reactions) };

const find = async (env, id) => unpack(await env.DB.prepare(`SELECT *, ${COUNTS} FROM ${tableOf(id)} WHERE id = ? AND hidden = 0`).bind(id).first());

async function handful(env, count) {
	const last = await env.DB.prepare('SELECT MAX(n) AS n FROM wishes WHERE hidden = 0').first('n');
	if (!last) return [];
	const near = env.DB.prepare(`SELECT id, text, name, design, ${COUNTS} FROM wishes WHERE hidden = 0 AND n >= ? ORDER BY n LIMIT 1`);
	const found = await env.DB.batch(Array.from({ length: count }, () => near.bind(1 + Math.floor(Math.random() * last))));
	return [...new Map(found.flatMap(r => r.results).map(w => [w.id, unpack(w)])).values()];
}

async function home({ env, url }) {
	const before = Number(url.searchParams.get('before'));
	const { results } = await env.DB.prepare(`SELECT *, ${COUNTS} FROM wishes WHERE hidden = 0 AND n < ? ORDER BY n DESC LIMIT ?`).bind(before || Number.MAX_SAFE_INTEGER, PER_PAGE + 1).all();
	const wishes = results.slice(0, PER_PAGE).map(unpack);
	const newest = wishes.slice(0, 3).map(w => w.id), isNew = w => newest.includes(w.id);
	const deck = before ? [] : (await handful(env, 8)).sort((a, b) => isNew(a) - isNew(b)).slice(0, 3);
	return html(views.home({ deck, wishes, origin: url.origin, older: results.length > PER_PAGE && wishes.at(-1).n }), 200, 10);
}

async function random({ env }) {
	const [w] = await handful(env, 1);
	return new Response(null, { status: 302, headers: { location: w ? `/w/${w.id}` : '/', 'cache-control': 'no-store' } });
}

function noteLine(params) {
	if (params.has('new')) return 'Your note is ready. Now send it.';
	if (params.has('reported')) return 'Reported. Thank you for looking out.';
}

async function wish({ env, url }, id) {
	const w = await find(env, id);
	if (!w) return missing();
	if (isNote(id)) return html(views.note(w, url.origin, noteLine(url.searchParams)), 200, 60);
	const others = (await handful(env, 5)).filter(o => o.id !== id).slice(0, 2);
	const line = url.searchParams.has('new') ? 'It’s up. Now send it to someone.'
		: url.searchParams.has('reported') ? 'Reported. Thank you for looking out.' : undefined;
	return html(views.wish([w, ...others], url.origin, line), 200, 60);
}

async function card({ env }, id) {
	const w = await find(env, id);
	return w ? html(views.picture(w), 200, 60) : missing();
}

async function create(c, kind) {
	const { req, env, ctx, url } = c;
	if (!fits(req, MAX_BODY)) return html(views.oops('That’s a very long wish.', 'Go back and trim it a little.'), 413);
	const form = await req.formData();
	if (form.get('website')) return Response.redirect(url.origin, 303);

	const w = cleanWish(form, kind === 'note' ? 'Someone' : undefined), wrong = problem(w);
	if (wrong) return html(views.write(kind, url.origin, w, wrong), 422);
	if (!await allowed(env.LIMIT, `wish:${visitor(req)}`)) {
		return html(views.write(kind, url.origin, w, 'That’s a lot of kindness in one minute. Wait a little, then try again.'), 429);
	}

	const id = newId(kind === 'note' ? NOTE_ID : 8);
	await env.DB.prepare(`INSERT INTO ${tableOf(id)} (id, text, name, design, created_at) VALUES (?, ?, ?, ?, ?)`).bind(id, w.text, w.name, w.design, new Date().toISOString()).run();
	if (kind === 'post') forget(c, '/');
	ctx.waitUntil(draw(c, id).catch(e => log('draw', e)));
	return Response.redirect(`${url.origin}/w/${id}?new`, 303);
}

const newId = length => Array.from(crypto.getRandomValues(new Uint8Array(length)), b => ID_LETTERS[b % 32]).join('');

async function hash(env, ...parts) {
	if (!env.SALT) throw new Error('SALT is not set');
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([env.SALT, ...parts].join(':')));
	return new Uint8Array(digest).toHex();
}

async function react(c, id) {
	const { req, env } = c;
	if (!fits(req, 200)) return json({}, 413);
	const { me, emoji } = await req.json().catch(() => null) ?? {};
	if (!/^[0-9a-f-]{36}$/.test(me) || !(emoji === '' || Object.hasOwn(REACTIONS, emoji))) return json({}, 400);
	if (!await allowed(env.REACT_LIMIT, visitor(req))) return json({}, 429);
	if (!await find(env, id)) return json({}, 404);

	const who = await hash(env, 'react', id, me);
	await (emoji
		? env.DB.prepare('INSERT INTO reactions (wish_id, who, emoji) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET emoji = excluded.emoji').bind(id, who, emoji)
		: env.DB.prepare('DELETE FROM reactions WHERE wish_id = ? AND who = ?').bind(id, who)).run();
	forget(c, '/', '/cards', `/w/${id}`);
	return json((await find(env, id))?.reactions ?? {});
}

async function report(c, id) {
	const { req, env, url } = c;
	if (!await find(env, id)) return missing();
	if (await allowed(env.LIMIT, `report:${visitor(req)}`)) {
		await env.DB.batch([
			env.DB.prepare('INSERT INTO reports (wish_id, who) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(id, await hash(env, id, visitor(req))),
			env.DB.prepare(`UPDATE ${tableOf(id)} SET hidden = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM reports WHERE wish_id = ?1) >= ?2`).bind(id, isNote(id) ? 1 : REPORTS_TO_HIDE),
		]);
	}
	if (await find(env, id)) return Response.redirect(`${url.origin}/w/${id}?reported`, 303);
	forget(c, '/', '/cards', `/w/${id}`, views.pictureOf(id));
	return html(views.oops('Gone.', isNote(id) ? 'That note has been taken down.' : 'Enough people reported that one, so it’s been taken down.'));
}

const pictureKey = id => `v${views.DRAWING}/${id}.png`;

async function image(c, id) {
	const { env, url } = c;
	if (!await find(env, id)) return missing();
	try {
		const saved = await env.CARDS.get(pictureKey(id));
		return new Response(saved?.body ?? await draw(c, id), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
	} catch (e) {
		log('image', e);
		const plain = await env.ASSETS.fetch(new URL('/og.png', url));
		return reply(plain.body, 'image/png', plain.status);
	}
}

async function draw({ env, url }, id) {
	const res = await env.BROWSER.quickAction('screenshot', {
		url: `${url.origin}/w/${id}/card`,
		viewport: { width: 1200, height: 630 },
		gotoOptions: { waitUntil: 'networkidle0', timeout: 15000 },
	});
	if (!res.ok) throw new Error(`screenshot failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
	const png = await res.arrayBuffer();
	await env.CARDS.put(pictureKey(id), png, { httpMetadata: { contentType: 'image/png' } });
	return png;
}
