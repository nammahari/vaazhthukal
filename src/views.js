import { randomName, REACTIONS, size, warmth } from '../public/common.js';
import { ART, fruit } from './art.js';
import css from './style.css';
import { DESIGNS, FIRST_DESIGN, keepEmoji, look, MAX_NAME, MAX_TEXT, oneLine, shorten } from './wish.js';

export const DRAWING = 4;
export const pictureOf = id => `/w/${id}.png?v=${DRAWING}`;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s).replace(/[&<>"']/g, c => ESCAPES[c]);
const by = w => `A wish from ${w.name}`;
const dots = places => places.map(x => `<a class="dot" href="/random" rel="nofollow" style="left:${x}%" aria-label="Open a card">${fruit}</a>`).join('');

const turn = `<section class="turn">
		<h2>Your turn.</h2>
		<p>Leave one good word for whoever opens this next.</p>
		<div class="pair"><a class="button" href="/write">Write one</a><a class="button soft" href="/note">Send a private note</a></div>
	</section>`;

const footer = `<footer class="end">
	<div class="word wide">${dots([33.8, 45.3, 90.8])}</div>
	<div class="word one">${dots([63.7, 89])}</div>
	<div class="word two">${dots([80.4])}</div>
	<p class="by">Made by <a href="https://nammahari.com">Hari</a>. This site is <a href="https://github.com/nammahari/vaazhthukal">open source</a>.</p>
</footer>`;

const meta = ({ title, description, link, image }) => `<meta name="description" content="${esc(description)}">
	<link rel="canonical" href="${esc(link)}">
	<meta property="og:site_name" content="vaazhthukal">
	<meta property="og:type" content="website">
	<meta property="og:url" content="${esc(link)}">
	<meta property="og:title" content="${esc(title)}">
	<meta property="og:description" content="${esc(description)}">
	<meta property="og:image" content="${esc(image)}">
	<meta property="og:image:width" content="1200">
	<meta property="og:image:height" content="630">
	<meta name="twitter:card" content="summary_large_image">`;

const page = ({ title, description, origin, path, image = '/og.png?v=3', scripts = [], body, secret, action = '<a class="button" href="/write">Write one</a>', end = footer }) => `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
	<title>${esc(title)}</title>
	${origin ? meta({ title, description, link: origin + path, image: origin + image }) : ''}
	${origin && !secret ? '' : '<meta name="robots" content="noindex">'}
	<link rel="preload" href="/fonts/arima.woff2" as="font" type="font/woff2" crossorigin>
	<link rel="icon" href="/icon.svg">
	<style>${css}</style>
	${[...scripts, end && 'mangoes'].filter(Boolean).map(name => `<script type="module" src="/${name}.js"></script>`).join('')}
	${secret ? '' : '<script defer src="https://cloud.umami.is/script.js" data-website-id="6181adb6-8892-4c56-8dcc-e14c2611d226" data-domains="vaazhthukal.com"></script>'}
</head>
<body>
	<header class="top"><a class="name" href="/">${fruit}vaazhthukal</a>${action}</header>
	<main>${body}</main>
	${end}
</body>
</html>`;

function card(w, { tag = 'article', link, note = '' } = {}) {
	const { tone: colour, art } = look(w);
	const words = link ? `<a href="/w/${w.id}" class="words" dir="auto">${esc(w.text)}</a>` : `<p class="words" dir="auto">${esc(w.text)}</p>`;
	return `<${tag} class="card ${size(w.text.length)}" data-id="${w.id}" data-tone="${colour}" data-reactions="${esc(JSON.stringify(w.reactions))}">${ART[art]}${words}<p class="who"><span dir="auto">${esc(w.name)}</span>${note}</p></${tag}>`;
}

const reaction = ([emoji, label]) => `<button type="button" data-emoji="${emoji}" aria-label="${label}" aria-pressed="false" disabled><span class="emoji" aria-hidden="true">${emoji}</span><span class="count"></span></button>`;

const reactions = `<div class="react" role="group" aria-label="React to this card">${Object.entries(REACTIONS).map(reaction).join('')}</div>`;
const report = id => `<form method="post" action="/w/${id}/report" class="report"><button class="quiet">Report</button></form>`;

const popup = `<dialog class="popup" aria-label="A card">
	<div>
		<div class="deck"></div>
		<div class="acts">
			${reactions}
			<div class="go"><button class="button soft close" type="button">Close</button><button class="button soft share" type="button" hidden>Share</button><button class="button another" type="button" autofocus>Another</button></div>
		</div>
		<div class="small">${report('')}</div>
	</div>
</dialog>`;

export const cards = wishes => wishes.map(w => card(w)).join('');

export function shared(w, { origin, secret, line, sender }) {
	return page({
		title: secret ? `A note from ${w.name}` : by(w),
		description: secret ? 'Someone wrote this for you.' : shorten(w.text, 160),
		origin, path: `/w/${w.id}`, image: pictureOf(w.id), scripts: ['card'], secret, action: '',
		body: `<h1 class="line">${line}</h1>
	<section class="table shared" aria-label="A card for you">
		<div class="deck">${card(w)}</div>
		<div class="acts">
			${reactions}
			${sender ? '<div class="go"><button class="button share" type="button" hidden>Share</button></div>' : ''}
		</div>
	</section>
	${sender ? '' : turn}
	<div class="flag">${report(w.id)}</div>`,
	});
}

const choice = picked => ([design, [label, tone]]) => `<label class="pick" data-tone="${tone}"><input class="sr" type="radio" name="design" value="${design}" aria-label="${label}"${design === picked ? ' checked' : ''}>${ART[design]}</label>`;

const HOME = {
	action: '/note', line: 'Write something good for someone.', from: 'your name',
	buttons: '<button class="button soft">Send privately</button><button class="button" formaction="/wish">Post for everyone</button>',
};
const PAGES = {
	post: { path: '/write', action: '/wish', title: 'Write a card', description: 'Leave one good word for a stranger. No login, no real name.', line: 'Write to whoever opens this next.', buttons: '<button class="button">Post it</button>' },
	note: { path: '/note', action: '/note', title: 'Send a private note', description: 'Write a card for one person and send them the link. It never goes on the wall.', line: 'Write a private note. Only people with the link can see it.', from: 'your name', buttons: '<button class="button">Share</button>' },
};

const composer = ({ path, action, line, from = randomName(), buttons }, { text = '', name = '', design = FIRST_DESIGN } = {}, error = '') => `<form class="table write${path ? '' : ' first'}${from === 'your name' ? ' note' : ''}" method="post" action="${action}">
		<h1 class="line"><label for="text">${line}</label></h1>
		<div class="card l" data-tone="${DESIGNS[design][1]}">${ART[design]}
			<textarea class="words" id="text" name="text" required${path ? ' autofocus' : ''} maxlength="${MAX_TEXT}" placeholder="You’ve come further than you think…"${error && ' aria-describedby="error" aria-invalid="true"'}>
${esc(text)}</textarea>
			<div class="who"><label for="name">from</label><input id="name" name="name" maxlength="${MAX_NAME}" autocomplete="off" placeholder="${esc(from)}" value="${esc(name)}"></div>
		</div>
		<fieldset class="picks"><legend class="sr">Choose a card</legend>${Object.entries(DESIGNS).map(choice(design)).join('')}</fieldset>
		<input class="sr" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
		<div class="acts"><div><p class="error" id="error" role="alert">${esc(error)}</p><p id="left" role="status"></p></div>${path ? buttons : `<div class="go">${buttons}</div>`}</div>
	</form>`;

export function home({ wishes, origin, older, first }) {
	const line = !first ? 'Older cards' : wishes.length ? 'Good words from strangers' : 'No cards yet. Write the first one.';
	const heading = first ? 'h2' : 'h1';
	return page({
		title: 'vaazhthukal. Leave a good word, take one too.',
		description: 'Write a good word for everyone, or send it privately to one person. No login, no real name.',
		origin, path: '/', scripts: [first && 'write', wishes.length && 'wall'].filter(Boolean),
		action: '<a class="button soft" href="/random" rel="nofollow">Random card</a>',
		body: `${first ? composer(HOME) : ''}
	<${heading} class="line below">${line}</${heading}>
	${wishes.length ? `<ul class="wall" aria-label="All cards">${wishes.map(w => card(w, { tag: 'li', link: true, note: warmth(w.reactions) })).join('')}</ul>${popup}` : ''}
	${older ? `<p class="more"><a class="button soft" href="/?before=${older}">Older cards</a></p>` : ''}
	${turn}`,
	});
}

export function write(kind, origin, draft, error) {
	const { path, title, description } = PAGES[kind];
	return page({
		title, description, origin, path, scripts: ['write'], action: '<a class="quiet" href="/">Close</a>', end: '',
		body: composer(PAGES[kind], draft, error),
	});
}

export const picture = w => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(by(w))}</title><style>${css}</style><script type="module" src="/picture.js"></script></head>
<body class="picture">
	${card({ ...w, text: keepEmoji(oneLine(w.text)) }, { note: '<span class="name">vaazhthukal.com</span>' })}
</body>
</html>`;

export const oops = (title, words) => page({
	title,
	body: `<div class="oops"><h1>${esc(title)}</h1><p>${esc(words)}</p><p><a class="button" href="/">See the cards</a></p></div>`,
});
