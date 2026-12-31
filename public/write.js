import { randomName, size } from './common.js';

const form = document.querySelector('form');
const { text, name } = form.elements;
const card = form.querySelector('.card'), button = form.querySelector('button'), left = document.getElementById('left');

function resize() {
	const room = text.maxLength - text.value.length;
	left.textContent = room <= 100 ? `${room} left` : '';
	card.className = `card ${text.value ? size(text.value.length) : 'l'}`;
}

name.placeholder = randomName();
text.addEventListener('input', resize);
text.addEventListener('keydown', e => {
	if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit();
});
form.addEventListener('submit', () => {
	name.value = name.value.trim() || name.placeholder;
	button.disabled = true;
});
addEventListener('pageshow', () => {
	button.disabled = false;
	resize();
});
