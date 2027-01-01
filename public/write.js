import { hasSheet, say } from './actions.js';
import { randomName, size } from './common.js';

const form = document.querySelector('.write');
const { text, name } = form.elements;
const card = form.querySelector('.card'), picks = form.querySelector('.picks'), left = document.getElementById('left'), error = document.getElementById('error');
const buttons = [...form.querySelectorAll('button')], labels = buttons.map(b => b.textContent);
const nicknamed = location.pathname === '/write';
let made = { draft: '', url: '' };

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

function reset() {
	buttons.forEach((b, i) => {
		b.disabled = false;
		b.textContent = labels[i];
	});
}

async function create() {
	const body = new URLSearchParams(new FormData(form)), draft = body.toString();
	if (draft === made.draft) return made.url;
	const res = await fetch('/note', { method: 'POST', body });
	if (!res.redirected) {
		const page = new DOMParser().parseFromString(await res.text(), 'text/html');
		throw new Error(page.getElementById('error')?.textContent || 'That didn’t work. Try again.');
	}
	made = { draft, url: res.url.split('?')[0] };
	return made.url;
}

function copy(link) {
	if (!window.ClipboardItem) return link.then(url => navigator.clipboard.writeText(url));
	const text = link.then(url => new Blob([url], { type: 'text/plain' }));
	return navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
}

async function share(button) {
	const sheet = hasSheet(), link = create();
	const copied = sheet ? null : copy(link).then(() => true, () => false);
	let url;
	try {
		url = await link;
	} catch (e) {
		console.error(e);
		error.textContent = e instanceof TypeError ? 'You seem to be offline. Try again.' : e.message;
		return reset();
	}
	if (sheet) {
		const problem = await navigator.share({ url }).then(() => '', e => e.name);
		reset();
		if (problem && problem !== 'AbortError') say(button, 'Tap again');
		return;
	}
	const done = await copied;
	reset();
	if (done) say(button, 'Link copied');
	left.textContent = done ? 'Paste it in WhatsApp or anywhere.' : url;
}

if (nicknamed) name.placeholder = randomName();
text.addEventListener('input', resize);
text.addEventListener('keydown', e => {
	if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(buttons[0]);
});
picks.addEventListener('change', dress);
form.addEventListener('submit', e => {
	const button = e.submitter ?? buttons[0];
	const isPublic = (button.getAttribute('formaction') ?? form.getAttribute('action')) === '/wish';
	if (nicknamed) name.value = name.value.trim() || name.placeholder;
	for (const b of buttons) b.disabled = true;
	button.textContent = isPublic ? 'Posting…' : 'Sharing…';
	if (isPublic) return;
	e.preventDefault();
	error.textContent = left.textContent = '';
	share(button);
});
addEventListener('pageshow', () => {
	reset();
	resize();
	dress();
});
