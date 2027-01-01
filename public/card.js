export const SPRING = 'cubic-bezier(.3, 1.3, .5, 1)';
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const $ = id => document.getElementById(id);
export const top = () => $('deck').firstElementChild;
export const move = (el, transform, duration, easing) => still.matches ? null : el.animate({ transform }, { duration, easing });

const box = $('react'), share = $('share'), busy = new Set();

export function say(button, words) {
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

export function paint() {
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

share.addEventListener('click', send);
box.addEventListener('click', e => {
	const button = e.target.closest('button');
	if (button) react(button);
});

if (location.pathname !== '/') history.replaceState(null, '', location.pathname);
share.hidden = false;
paint();
