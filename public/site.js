import { randomName } from './names.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);

for (const b of document.querySelectorAll('[data-share], #rename')) b.hidden = false;

document.addEventListener('click', async e => {
	const b = e.target.closest('[data-share]');
	if (!b || b.classList.contains('said')) return;
	const url = location.origin + b.dataset.share;
	if (navigator.share && matchMedia('(pointer: coarse)').matches) {
		// Closing the share sheet rejects too, and needs no answer.
		return navigator.share({ url }).catch(err => { if (err.name !== 'AbortError') say(b, 'Didn’t open'); });
	}
	try {
		await navigator.clipboard.writeText(url);
		say(b, 'Copied');
	} catch {
		say(b, 'Couldn’t copy');
	}
});

function say(b, words) {
	const before = b.textContent;
	b.textContent = words;
	b.classList.add('said');
	setTimeout(() => { b.textContent = before; b.classList.remove('said'); }, 1600);
}

// A shared address should open the plain wish, not the "it's on the tree" page.
if (location.pathname.startsWith('/w/') && location.search) history.replaceState(null, '', location.pathname);

const form = document.querySelector('.write');
if (form) write(form);
if ($('shake')) shuffle($('shake'), $('picked'), document.querySelector('.tree'));

function write(form) {
	const { text, name } = form.elements, button = form.querySelector('.button');
	const count = () => {
		const n = text.maxLength - text.value.length;
		$('left').textContent = n <= 100 ? `${n} left` : '';
	};
	if ($('error').textContent) {
		form.scrollIntoView({ block: 'center' });
		text.focus({ preventScroll: true });
	}
	name.placeholder = randomName();
	$('rename').addEventListener('click', () => { name.value = ''; name.placeholder = randomName(); });
	text.addEventListener('input', count);
	text.addEventListener('keydown', e => {
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit();
	});
	form.addEventListener('submit', () => {
		// The name on show is the name it goes out with.
		if (!name.value.trim()) name.value = name.placeholder;
		button.disabled = true;
	});
	addEventListener('pageshow', () => { button.disabled = false; count(); });
}

function shuffle(link, dialog, tree) {
	const mangoes = [...tree.querySelectorAll('.mango')];
	const words = dialog.querySelector('.words'), who = dialog.querySelector('.who span'), send = $('send');
	let basket = [], last = '', busy = false, fallen;

	async function fill() {
		const res = await fetch('/random.json');
		if (!res.ok) throw new Error(`random.json: ${res.status}`);
		basket = await res.json();
		for (let i = basket.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[basket[i], basket[j]] = [basket[j], basket[i]];
		}
		// Never the same wish twice in a row, unless it's the only one.
		if (basket.length > 1 && basket.at(-1).id === last) basket.reverse();
	}

	async function pick() {
		if (!basket.length) await fill();
		const w = basket.pop();
		if (w) last = w.id;
		return w;
	}

	function show(w) {
		words.textContent = w.text;
		who.textContent = w.name;
		send.dataset.share = `/w/${w.id}`;
		const n = w.text.length;
		dialog.className = n <= 40 ? 'xl' : n <= 110 ? 'l' : n <= 240 ? 'm' : 's';
		dialog.scrollTop = 0;
	}

	const swing = (el, degrees) => el.animate(
		[0, 1, -.7, .45, -.25, .1, 0].map(k => ({ transform: `rotate(${k * degrees}deg)` })),
		{ duration: 1100, easing: 'ease-out' },
	);

	// Falls from its stalk to the middle of the screen, speeding up on the way like a real one.
	function drop(mango) {
		const box = mango.getBoundingClientRect(), scale = mango.getScreenCTM().a;
		const dx = (innerWidth / 2 - box.x - box.width / 2) / scale, dy = (innerHeight / 2 - box.y - box.height / 2) / scale;
		const frames = Array.from({ length: 11 }, (_, i) => {
			const t = i / 10;
			return { transform: `translate(${dx * t}px, ${dy * t * t}px)` };
		});
		return mango.animate(frames, { duration: 460, delay: 120, fill: 'forwards' });
	}

	async function shake(mango) {
		if (busy) return;
		busy = true;
		try {
			const picked = pick();
			picked.catch(() => {}); // Awaited below, after the fall.
			if (!still.matches) {
				mangoes.forEach(m => swing(m.closest('.hang'), 5 + Math.random() * 6));
				navigator.vibrate?.(12);
				fallen = { mango, fall: drop(mango) };
				await fallen.fall.finished;
			}
			const w = await picked;
			if (!w) throw new Error('no wishes');
			show(w);
			dialog.showModal();
			if (fallen) {
				mango.style.visibility = 'hidden';
				dialog.animate({ transform: ['scale(.22) rotate(-14deg)', 'none'] }, { duration: 420, easing: 'cubic-bezier(.34, 1.35, .5, 1)' });
				for (const part of dialog.children) part.animate({ opacity: [0, 0, 1] }, { duration: 380 });
			}
		} catch (e) {
			console.error(e);
			regrow();
			say(link, 'Nothing fell. Try again');
		} finally {
			busy = false;
		}
	}

	function regrow() {
		if (!fallen) return;
		const { mango, fall } = fallen;
		fallen = null;
		fall.cancel();
		mango.style.visibility = '';
		mango.animate({ transform: ['scale(.2)', 'none'] }, { duration: 600, easing: 'cubic-bezier(.34, 1.35, .5, 1)' });
	}

	link.addEventListener('click', e => {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		shake(mangoes[Math.floor(Math.random() * mangoes.length)]);
	});
	for (const m of mangoes) {
		m.addEventListener('click', () => shake(m));
		m.addEventListener('pointerenter', e => {
			if (e.pointerType === 'mouse' && !busy && !still.matches) swing(m.closest('.hang'), e.movementX < 0 ? 6 : -6);
		});
	}

	$('again').addEventListener('click', async () => {
		if (busy) return;
		busy = true;
		try {
			const w = await pick();
			if (!w) throw new Error('no wishes');
			show(w);
			if (!still.matches) {
				dialog.animate({ transform: ['rotate(0)', 'rotate(-2.5deg)', 'rotate(1.5deg)', 'rotate(0)'] }, { duration: 320, easing: 'ease-out' });
				dialog.querySelector('.inside').animate({ opacity: [0, 1], transform: ['translateY(-14px)', 'none'] }, { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' });
			}
		} catch (e) {
			console.error(e);
			say($('again'), 'Try again');
		} finally {
			busy = false;
		}
	});

	dialog.querySelector('.close').addEventListener('click', () => dialog.close());
	dialog.addEventListener('click', e => { if (e.target === dialog && outside(e, dialog)) dialog.close(); });
	dialog.addEventListener('close', regrow);

	// Have some ready, so the first shake never waits for the network. A failure here is retried on the shake.
	fill().catch(() => {});
}

function outside(e, el) {
	const b = el.getBoundingClientRect();
	return e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom;
}
