import { randomName, size } from './common.js';

const form = document.querySelector('form');
const { text, name } = form.elements;
const card = form.querySelector('.card'), picks = form.querySelector('.picks'), button = form.querySelector('button'), left = document.getElementById('left');
const note = location.pathname === '/note';

function resize() {
	const room = text.maxLength - text.value.length;
	left.textContent = room <= 100 ? `${room} left` : '';
	card.className = `card ${text.value ? size(text.value.length) : 'l'}`;
}

function dress() {
	const pick = picks.querySelector(':checked').parentElement;
	card.dataset.tone = pick.dataset.tone;
	card.querySelector('.art').replaceWith(pick.querySelector('.art').cloneNode(true));
}

async function send() {
	button.textContent = 'Making it…';
	const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
	if (!res.redirected) return form.submit();
	if (navigator.share && matchMedia('(pointer: coarse)').matches) {
		await navigator.share({ url: res.url.split('?')[0] }).catch(e => console.warn(e));
	}
	location.href = res.url;
}

if (!note) name.placeholder = randomName();
text.addEventListener('input', resize);
text.addEventListener('keydown', e => {
	if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit();
});
picks.addEventListener('change', dress);
form.addEventListener('submit', e => {
	if (!note) name.value = name.value.trim() || name.placeholder;
	button.disabled = true;
	if (!note) return;
	e.preventDefault();
	send().catch(() => form.submit());
});
addEventListener('pageshow', () => {
	button.disabled = false;
	if (note) button.textContent = 'Share';
	resize();
	dress();
});
