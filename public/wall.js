import { actions, countsOf, still } from './actions.js';
import { warmth } from './common.js';

const wall = document.querySelector('.wall'), popup = document.querySelector('dialog');
const place = popup.querySelector('.deck'), report = popup.querySelector('.report'), flag = report.querySelector('button');
const reported = new Set();
let from;

const cardOf = id => wall.querySelector(`[data-id="${id}"]`);

const paint = actions(popup, () => place.firstElementChild, ({ dataset: { id } }) => {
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
	const done = reported.has(from.dataset.id);
	flag.textContent = done ? 'Reported. Thank you.' : 'Report';
	flag.disabled = done;
}

function open(card) {
	from = card;
	morph(card, () => place.firstElementChild, () => {
		place.replaceChildren(copy(card));
		report.action = `/w/${card.dataset.id}/report`;
		label();
		paint();
		popup.showModal();
		place.scrollTop = 0;
	});
	history.pushState({ popup: true }, '');
}

function shut() {
	if (popup.open) morph(place.firstElementChild, () => from, () => popup.close());
}

async function flagCard(e) {
	e.preventDefault();
	const card = from, { id } = card.dataset;
	flag.disabled = true;
	try {
		const res = await fetch(report.action, { method: 'POST' });
		if (!res.ok) throw new Error(`report: ${res.status}`);
		reported.add(id);
		if (!res.redirected) card.remove();
		if (from === card) label();
	} catch (e) {
		console.error(e);
		if (from !== card) return;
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
	if (from.isConnected) from.querySelector('.words').focus({ preventScroll: true });
});
report.addEventListener('submit', flagCard);
addEventListener('popstate', shut);

if (history.state?.popup) history.replaceState(null, '');
