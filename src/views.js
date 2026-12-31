import { randomName } from '../public/names.js';
import css from './style.css';
import { fruit, tree } from './tree.js';
import { leaf, MAX_NAME, MAX_TEXT, oneLine, shorten, size } from './wish.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso));
const by = w => `A wish from ${w.name}`;

function page({ title, description, url, path = '', image = '/og.png', robots, body }) {
	const origin = url?.origin ?? '';
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>${esc(title)}</title>
	${robots ? `<meta name="robots" content="${robots}">` : ''}
	${url ? `<meta name="description" content="${esc(description)}">
	<link rel="canonical" href="${esc(origin + path)}">
	<meta property="og:site_name" content="vaazhthukal">
	<meta property="og:type" content="website">
	<meta property="og:url" content="${esc(origin + path)}">
	<meta property="og:title" content="${esc(title)}">
	<meta property="og:description" content="${esc(description)}">
	<meta property="og:image" content="${esc(origin + image)}">
	<meta property="og:image:width" content="1200">
	<meta property="og:image:height" content="630">
	<meta name="twitter:card" content="summary_large_image">` : ''}
	<link rel="preload" href="/fonts/arima.woff2" as="font" type="font/woff2" crossorigin>
	<link rel="icon" href="/icon.svg">
	<style>${css}</style>
	<script type="module" src="/site.js"></script>
</head>
<body>
	<header class="top"><a class="name" href="/">${fruit}vaazhthukal</a></header>
	<main>${body}</main>
	<footer class="end">
		<p>Something unkind on the tree? Open it and press Report.</p>
		<p><a href="https://nammahari.com">Made by Hari</a></p>
		<p class="huge" lang="ta">வாழ்த்துகள்</p>
	</footer>
</body>
</html>`;
}

const composer = (draft, error) => `<form class="write" method="post" action="/wish">
	<label for="text">Leave a good word for whoever comes next</label>
	<textarea id="text" name="text" required maxlength="${MAX_TEXT}" placeholder="You’ve come further than you think…"${error ? ' aria-describedby="error" aria-invalid="true" autofocus' : ''}>${esc(draft?.text ? `\n${draft.text}` : '')}</textarea>
	<p class="error" id="error" role="alert">${esc(error ?? '')}</p>
	<p class="left" id="left" role="status"></p>
	<input class="sr" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
	<div class="row">
		<div class="from"><label for="name">from</label><input id="name" name="name" maxlength="${MAX_NAME}" autocomplete="off" placeholder="${esc(randomName())}" value="${esc(draft?.name ?? '')}"><button type="button" id="rename" aria-label="Another name" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/></svg></button></div>
		<button class="button">Hang it up</button>
	</div>
</form>`;

const card = w => {
	const { shape, tone } = leaf(w.id);
	return `<li class="leaf ${shape} ${tone} ${size(w.text)}" style="view-transition-name:w-${w.id}">
	<a href="/w/${w.id}" class="words" dir="auto">${esc(w.text)}</a>
	<div class="who"><span dir="auto">${esc(w.name)}</span><button type="button" data-share="/w/${w.id}" hidden>Share</button></div>
</li>`;
};

// Filled in by site.js. Without scripts the shake button is a plain link to a random wish.
const popup = `<dialog id="picked" aria-label="A wish for you">
	<button type="button" class="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
	<div class="inside" aria-live="polite"><p class="words" dir="auto"></p><p class="who"><span dir="auto"></span></p></div>
	<div class="acts"><button type="button" class="button" id="again">Another one</button><button type="button" id="send" data-share="">Share</button></div>
</dialog>`;

export function wall({ wishes, url, older, first, draft, error }) {
	return page({
		title: 'vaazhthukal. Take a good word, leave one too.',
		description: 'A tree full of good wishes from strangers. Shake it when you need one. No login, no real name.',
		url, path: '/',
		body: `${first ? `<div class="hero">
		<div class="hello">
			<h1>Take a good word. Leave one too.</h1>
			<p>Vaazhthukal is Tamil for good wishes. Strangers hang them here. No login, no real name.</p>
		</div>
		<div class="shake">${tree}<a class="button" id="shake" href="/random" rel="nofollow">Shake the tree</a></div>
		${composer(draft, error)}
	</div>${popup}` : '<h1 class="sr">Older wishes</h1>'}
	${wishes.length ? `<ul class="wall">${wishes.map(card).join('')}</ul>` : error ? '' : `<p class="empty">${first ? 'The tree is bare. Hang the first one.' : 'That’s all of them.'}</p>`}
	${older ? `<p class="more"><a class="button" href="/?before=${older}">Older wishes</a></p>` : ''}`,
	});
}

export function wish(w, url) {
	const fresh = url.searchParams.has('new'), reported = url.searchParams.has('reported');
	const path = `/w/${w.id}`;
	return page({
		title: by(w), description: shorten(w.text, 160), url, path, image: `${path}.png`,
		body: `<div class="one">
		${fresh ? '<div class="done"><h1>It’s on the tree.</h1><p>Someone will shake it loose on a day they need it. Keep the link if you want to find it again.</p></div>' : `<h1 class="sr">${esc(by(w))}</h1>`}
		<article class="ripe ${size(w.text)}" style="view-transition-name:w-${w.id}">
			<p class="words" dir="auto">${esc(w.text)}</p>
			<p class="who"><span dir="auto">${esc(w.name)}</span><time datetime="${w.created_at}">${day(w.created_at)}</time></p>
		</article>
		<div class="acts">
			<button class="button" type="button" data-share="${path}" hidden>Share</button>
			<a href="https://wa.me/?text=${encodeURIComponent(url.origin + path)}" rel="noopener" target="_blank">WhatsApp</a>
			<a href="/random" rel="nofollow">Another one</a>
			<a href="/">${fresh ? 'Back to the tree' : 'Leave your own'}</a>
			<form method="post" action="${path}/report"><button${reported ? ' disabled' : ''}>${reported ? 'Reported, thanks' : 'Report'}</button></form>
		</div>
	</div>`,
	});
}

// The picture that goes out with a shared link.
export const picture = w => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(by(w))}</title><style>${css}</style></head>
<body class="picture ${size(w.text)}">
	${tree}
	<div class="ripe"><p class="words" dir="auto">${esc(oneLine(w.text))}</p></div>
	<p class="who"><span dir="auto">${esc(w.name)}</span><b>${fruit}vaazhthukal.com</b></p>
</body>
</html>`;

export const oops = (title, words) => page({
	title, robots: 'noindex',
	body: `<div class="one done"><h1>${esc(title)}</h1><p>${esc(words)}</p><p><a class="button" href="/">Back to the tree</a></p></div>`,
});
