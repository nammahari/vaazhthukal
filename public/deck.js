const TONES = ['pale', 'mango', 'green', 'deep'];
const SPRING = 'cubic-bezier(.3, 1.3, .5, 1)';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);
const deck = $('deck'), box = $('react'), next = $('next'), back = $('back'), share = $('share');

const seen = new Set(), busy = new Set(), past = [];
let basket = [], flying, hold;

const top = () => deck.firstElementChild;
const newTab = e => e.metaKey || e.ctrlKey || e.shiftKey;
const move = (el, transform, duration, easing) => still.matches ? null : el.animate({ transform }, { duration, easing });

function say(button, words) {
	if (button.dataset.label) return;
	button.dataset.label = button.textContent;
	button.textContent = words;
	setTimeout(() => {
		button.textContent = button.dataset.label;
		delete button.dataset.label;
	}, 1600);
}

function load() {
	try {
		return { me: localStorage.getItem('me') ?? crypto.randomUUID(), mine: JSON.parse(localStorage.getItem('reactions')) ?? {} };
	} catch {
		return { me: crypto.randomUUID(), mine: {} };
	}
}

const { me, mine } = load();

function remember(id, emoji) {
	if (emoji) mine[id] = emoji;
	else delete mine[id];
	try {
		localStorage.setItem('me', me);
		localStorage.setItem('reactions', JSON.stringify(mine));
	} catch (e) {
		console.warn('reactions last until this page closes', e);
	}
}

function paint() {
	const { id, reactions } = top().dataset, counts = JSON.parse(reactions);
	for (const b of box.children) {
		b.disabled = false;
		b.lastElementChild.textContent = counts[b.dataset.emoji] || '';
		b.setAttribute('aria-pressed', mine[id] === b.dataset.emoji);
	}
}

async function react(button) {
	const card = top(), { id, reactions } = card.dataset;
	if (busy.has(id)) return;
	busy.add(id);

	const was = mine[id] ?? '', emoji = was === button.dataset.emoji ? '' : button.dataset.emoji;
	const counts = JSON.parse(reactions);
	if (counts[was]) counts[was]--;
	if (emoji) counts[emoji] = (counts[emoji] ?? 0) + 1;
	card.dataset.reactions = JSON.stringify(counts);
	remember(id, emoji);
	paint();
	if (emoji) move(button.firstElementChild, ['none', 'translateY(-14px) scale(1.5) rotate(-10deg)', 'none'], 420, SPRING);

	try {
		const res = await fetch(`/w/${id}/react`, { method: 'POST', body: JSON.stringify({ me, emoji }) });
		if (!res.ok) throw new Error(`react: ${res.status}`);
		card.dataset.reactions = JSON.stringify(await res.json());
	} catch (e) {
		console.error(e);
		card.dataset.reactions = reactions;
		remember(id, was);
		move(button, ['none', 'translateX(-5px)', 'translateX(5px)', 'none'], 240);
	}
	busy.delete(id);
	paint();
}

async function send() {
	const url = `${location.origin}/w/${top().dataset.id}`;
	const sheet = navigator.share && matchMedia('(pointer: coarse)').matches;
	try {
		await (sheet ? navigator.share({ url }) : navigator.clipboard.writeText(url));
		if (!sheet) say(share, 'Copied');
	} catch (e) {
		if (e.name !== 'AbortError') say(share, 'Didn’t work');
	}
}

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

function deal(card) {
	const taken = [...deck.children].map(c => c.dataset.tone);
	if (taken.includes(card.dataset.tone)) {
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
	$('report').action = `/w/${id}/report`;
	$('read').textContent = `${words} ${name}`;
	back.hidden = !past.length;
	if (location.pathname === '/') return;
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
		if (basket.length) deal(basket.pop());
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
share.addEventListener('click', send);
box.addEventListener('click', e => {
	const button = e.target.closest('button');
	if (button) react(button);
});
addEventListener('keydown', e => {
	if (newTab(e) || e.altKey) return;
	if (e.key === 'ArrowRight') go();
	if (e.key === 'ArrowLeft') recall();
});
deck.addEventListener('pointerdown', grab);
addEventListener('pointermove', drag);
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
for (const mango of document.querySelectorAll('.dot')) mango.addEventListener('click', pluck);

if (location.pathname !== '/') history.replaceState(null, '', location.pathname);
seen.add(top().dataset.id);
share.hidden = false;
paint();
fill().catch(console.error);
