import { actions, countsOf, move, say, still } from './actions.js';
import { warmth } from './common.js';

const wall = document.querySelector('.wall'), popup = document.querySelector('dialog');
const place = popup.querySelector('.deck'), report = popup.querySelector('.report'), flag = report.querySelector('button');
const next = popup.querySelector('.another');
const reported = new Set(), seen = new Set();
let from, basket = [];

const shown = () => place.firstElementChild;
const cardOf = id => wall.querySelector(`[data-id="${id}"]`);

const paint = actions(popup, shown, ({ dataset: { id } }) => {
	const card = cardOf(id);
	if (!card) return;
	card.querySelector('.warmth')?.remove();
	card.querySelector('.who').insertAdjacentHTML('beforeend', warmth(countsOf(card)));
});

function copy(card) {
	const big = document.createElement('article'), words = document.createElement('p');
	big.className = card.className;
	Object.assign(big.dataset, card.dataset);
	big.innerHTML = card.innerHTML;
	words.className = 'words';
	words.dir = 'auto';
	words.textContent = card.querySelector('.words').textContent;
	big.querySelector('.words').replaceWith(words);
	big.querySelector('.warmth')?.remove();
	return big;
}

function morph(before, after, change) {
	if (still.matches || !document.startViewTransition) return change();
	if (before) before.style.viewTransitionName = 'card';
	const clear = () => [before, after()].forEach(c => c?.style.removeProperty('view-transition-name'));
	document.startViewTransition(() => {
		change();
		before?.style.removeProperty('view-transition-name');
		if (after()) after().style.viewTransitionName = 'card';
	}).finished.finally(clear);
}

function label() {
	const done = reported.has(shown().dataset.id);
	flag.textContent = done ? 'Reported. Thank you.' : 'Report';
	flag.disabled = done;
}

function show(card) {
	place.replaceChildren(copy(card));
	place.scrollTop = 0;
	report.action = `/w/${card.dataset.id}/report`;
	seen.add(card.dataset.id);
	label();
	paint();
}

function open(card, opener = card) {
	from = opener;
	morph(opener === card ? card : null, shown, () => {
		show(card);
		popup.showModal();
	});
	history.pushState({ popup: true }, '');
}

async function fill() {
	const res = await fetch('/cards');
	if (!res.ok) throw new Error(`cards: ${res.status}`);
	const drawn = document.createElement('template');
	drawn.innerHTML = await res.text();
	const cards = [...drawn.content.children].filter(c => c.dataset.id !== shown()?.dataset.id);
	basket = cards.filter(c => !seen.has(c.dataset.id));
	if (basket.length) return;
	seen.clear();
	basket = cards;
}

async function draw() {
	basket = basket.filter(c => !seen.has(c.dataset.id));
	if (!basket.length) await fill();
	if (!basket.length) throw new Error('no more cards');
	return basket.pop();
}

async function lucky(e) {
	if (e.metaKey || e.ctrlKey || e.shiftKey) return;
	e.preventDefault();
	const link = e.currentTarget;
	try {
		const card = await draw();
		if (!popup.open) open(card, link);
	} catch (error) {
		console.error(error);
		location.href = link.href;
	}
}

async function another() {
	try {
		show(await draw());
		move(shown(), ['scale(.94)', 'none'], 300, 'cubic-bezier(.23, 1, .32, 1)');
	} catch (e) {
		console.error(e);
		say(next, 'Try again');
	}
}

function shut() {
	const home = from?.dataset.id === shown()?.dataset.id ? from : null;
	if (popup.open) morph(home && shown(), () => home, () => popup.close());
}

async function flagCard(e) {
	e.preventDefault();
	const card = shown(), { id } = card.dataset;
	flag.disabled = true;
	try {
		const res = await fetch(report.action, { method: 'POST' });
		if (!res.ok) throw new Error(`report: ${res.status}`);
		reported.add(id);
		if (!res.redirected) cardOf(id)?.remove();
		if (shown() === card) label();
	} catch (e) {
		console.error(e);
		if (shown() !== card) return;
		flag.disabled = false;
		flag.textContent = 'Didn’t work. Try again';
	}
}

wall.addEventListener('click', e => {
	const link = e.target.closest('.words');
	if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
	e.preventDefault();
	if (!popup.open) open(link.closest('.card'));
});
popup.addEventListener('click', e => {
	if (e.target === popup || e.target.closest('.close')) shut();
});
popup.addEventListener('cancel', e => {
	e.preventDefault();
	shut();
});
popup.addEventListener('close', () => {
	if (history.state?.popup) history.back();
	if (from.isConnected) (from.querySelector('.words') ?? from).focus({ preventScroll: true });
});
next.addEventListener('click', another);
for (const link of document.querySelectorAll('a[href="/random"]')) link.addEventListener('click', lucky);
report.addEventListener('submit', flagCard);
addEventListener('popstate', shut);

if (history.state?.popup) history.replaceState(null, '');
fill().catch(console.error);
