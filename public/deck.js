import { $, move, say, SPRING, still, top } from './actions.js';
import { paint } from './card.js';

const TONES = ['pale', 'mango', 'green', 'deep'];
const deck = $('deck'), next = $('next'), back = $('back');

const seen = new Set(), past = [];
let basket = [], flying, hold;

const newTab = e => e.metaKey || e.ctrlKey || e.shiftKey;

async function fill() {
	const res = await fetch('/cards');
	if (!res.ok) throw new Error(`cards: ${res.status}`);
	const drawn = document.createElement('template');
	drawn.innerHTML = await res.text();
	const table = [...deck.children].map(c => c.dataset.id);
	const cards = [...drawn.content.children].filter(c => !table.includes(c.dataset.id));
	basket = cards.filter(c => !seen.has(c.dataset.id));
	if (basket.length) return;
	seen.clear();
	basket = cards;
}

function deal() {
	const taken = [...deck.children].map(c => c.dataset.tone);
	const other = basket.findLastIndex(c => !taken.includes(c.dataset.tone));
	const [card] = basket.splice(other, 1);
	if (other < 0 && 'any' in card.dataset) {
		card.dataset.tone = TONES.find(t => !taken.includes(t) && !(t === 'mango' && card.querySelector('.ripe')));
	}
	deck.append(card);
}

function restack(change) {
	const was = new Map([...deck.children].map(c => [c, getComputedStyle(c).transform]));
	change();
	for (const c of deck.children) {
		if (was.has(c)) move(c, [was.get(c), getComputedStyle(c).transform], 420, SPRING);
	}
}

function show() {
	const { id } = top().dataset;
	const words = top().querySelector('.words').textContent, name = top().querySelector('.who').textContent;
	[...deck.children].forEach((c, i) => { c.inert = i > 0; });
	seen.add(id);
	paint();
	document.querySelector('.table .report').action = `/w/${id}/report`;
	$('read').textContent = `${words} ${name}`;
	back.hidden = !past.length;
	history.replaceState(null, '', `/w/${id}`);
	document.title = `A wish from ${name}`;
}

function land() {
	if (!flying) return;
	flying.effect.target.remove();
	flying.cancel();
	flying = null;
}

async function toss(way = -1, dx = 0) {
	clearTimeout(nudge);
	land();
	if (!basket.length && deck.children.length < 3) {
		await fill();
		land();
	}
	if (!basket.length && deck.children.length < 2) throw new Error('no more cards');

	const card = top(), height = card.offsetHeight, far = innerWidth / 2 + card.offsetWidth;
	past.push(card);
	restack(() => {
		card.remove();
		if (basket.length) deal();
	});
	show();
	if (!basket.length) fill().catch(console.error);
	if (still.matches) return;

	card.inert = true;
	card.classList.add('gone');
	card.style.height = `${height}px`;
	deck.append(card);
	flying = move(card, [`translateX(${dx}px) rotate(${dx / 24}deg)`, `translate(${way * far}px, 40px) rotate(${way * 22}deg)`], 460, 'cubic-bezier(.4, .1, .7, 1)');
	flying.onfinish = land;
}

function recall() {
	const card = past.pop();
	if (!card) return;
	land();
	card.classList.remove('gone');
	card.style.height = '';
	restack(() => {
		if (deck.children.length > 2) {
			basket.push(deck.lastElementChild);
			deck.lastElementChild.remove();
		}
		deck.prepend(card);
	});
	show();
	move(card, [`translate(${-innerWidth / 2 - card.offsetWidth}px, 40px) rotate(-22deg)`, 'none'], 460, 'cubic-bezier(.23, 1, .32, 1)');
}

const go = (way, dx) => toss(way, dx).catch(e => {
	console.error(e);
	say(next, 'Try again');
});

function grab(e) {
	if (e.button || !top().contains(e.target)) return;
	hold = { id: e.pointerId, x: e.clientX, at: e.timeStamp, dx: 0, card: top() };
}

function drag(e) {
	if (hold?.id !== e.pointerId) return;
	hold.dx = e.clientX - hold.x;
	if (Math.abs(hold.dx) < 6) return;
	clearTimeout(nudge);
	deck.setPointerCapture(e.pointerId);
	hold.card.style.transform = `translateX(${hold.dx}px) rotate(${hold.dx / 24}deg)`;
}

function release(e) {
	if (hold?.id !== e.pointerId) return;
	const { card, dx, at } = hold, held = card.style.transform, far = Math.abs(dx);
	const thrown = far > 100 || (far > 24 && far / (e.timeStamp - at) > .5);
	hold = null;
	card.style.transform = '';
	if (e.type === 'pointerup' && thrown && card === top()) go(Math.sign(dx), dx);
	else if (held) move(card, [held, 'none'], 420, SPRING);
}

async function pluck(e) {
	if (newTab(e)) return;
	e.preventDefault();
	const mango = e.currentTarget;
	await move(mango, ['none', 'translateY(-30%) rotate(-12deg)', `translateY(${innerHeight}px) rotate(50deg)`], 560, 'ease-in')?.finished;
	move(mango, ['scale(0)', 'none'], 700, SPRING);
	scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
	go();
	next.focus({ preventScroll: true });
}

const nudge = setTimeout(() => {
	if (!document.hidden) move(top(), ['none', 'translateX(-46px) rotate(-3deg)', 'none'], 900, 'ease-in-out');
}, 2600);

next.addEventListener('click', e => {
	if (newTab(e)) return;
	e.preventDefault();
	go();
});
back.addEventListener('click', () => {
	recall();
	if (back.hidden) next.focus({ preventScroll: true });
});
addEventListener('keydown', e => {
	if (newTab(e) || e.altKey || document.querySelector('dialog[open]')) return;
	if (e.key === 'ArrowRight') go();
	if (e.key === 'ArrowLeft') recall();
});
deck.addEventListener('pointerdown', grab);
addEventListener('pointermove', drag);
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
for (const mango of document.querySelectorAll('.dot')) mango.addEventListener('click', pluck);

seen.add(top().dataset.id);
fill().catch(console.error);
