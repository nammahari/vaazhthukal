import { randomName, size } from './common.js';

const form = document.querySelector('.write');
const { text, name } = form.elements;
const card = form.querySelector('.card'), picks = form.querySelector('.picks'), left = document.getElementById('left');
const buttons = [...form.querySelectorAll('button')], labels = buttons.map(b => b.textContent);
const nicknamed = location.pathname === '/write';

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
	button.textContent = isPublic ? 'Posting…' : 'Creating…';
});
addEventListener('pageshow', () => {
	buttons.forEach((b, i) => {
		b.disabled = false;
		b.textContent = labels[i];
	});
	resize();
	dress();
});
