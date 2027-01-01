export const SPRING = 'cubic-bezier(.3, 1.3, .5, 1)';
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const $ = id => document.getElementById(id);
export const top = () => $('deck').firstElementChild;
export const move = (el, transform, duration, easing) => still.matches ? null : el.animate({ transform }, { duration, easing });

const busy = new Set(), latest = new Map();

export const countsOf = card => latest.get(card.dataset.id) ?? JSON.parse(card.dataset.reactions);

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

export function actions(root, current, changed = () => {}) {
	const box = root.querySelector('.react'), share = root.querySelector('.share');

	function paint() {
		const card = current(), counts = countsOf(card);
		for (const b of box.children) {
			b.disabled = false;
			b.lastElementChild.textContent = counts[b.dataset.emoji] || '';
			b.setAttribute('aria-pressed', mine[card.dataset.id] === b.dataset.emoji);
		}
	}

	async function react(button) {
		const card = current(), { id } = card.dataset, before = countsOf(card);
		if (busy.has(id)) return;
		busy.add(id);

		const was = mine[id] ?? '', emoji = was === button.dataset.emoji ? '' : button.dataset.emoji;
		const counts = { ...before };
		if (counts[was]) counts[was]--;
		if (emoji) counts[emoji] = (counts[emoji] ?? 0) + 1;
		latest.set(id, counts);
		remember(id, emoji);
		paint();
		if (emoji) move(button.firstElementChild, ['none', 'scale(1.5) rotate(-10deg)', 'none'], 420, SPRING);

		try {
			const res = await fetch(`/w/${id}/react`, { method: 'POST', body: JSON.stringify({ me, emoji }) });
			if (!res.ok) throw new Error(`react: ${res.status}`);
			latest.set(id, await res.json());
		} catch (e) {
			console.error(e);
			latest.set(id, before);
			remember(id, was);
			move(button, ['none', 'translateX(-5px)', 'translateX(5px)', 'none'], 240);
		}
		busy.delete(id);
		paint();
		changed(card);
	}

	async function send() {
		const url = `${location.origin}/w/${current().dataset.id}`;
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
	share.hidden = false;
	return paint;
}
