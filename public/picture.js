const words = document.querySelector('.words'), art = document.querySelector('.art:not(.hang)')?.getBoundingClientRect();
const LARGEST = 180, SMALLEST = 24;

const fits = () => words.scrollHeight <= words.clientHeight && words.scrollWidth <= words.clientWidth;

function clear(size) {
	if (!art) return true;
	const text = document.createRange();
	text.selectNodeContents(words);
	return [...text.getClientRects()].every(line => line.right < art.left || line.bottom - size * .3 < art.top);
}

function grow(good) {
	for (let size = LARGEST; size >= SMALLEST; size -= 2) {
		words.style.fontSize = `${size}px`;
		if (good(size)) return true;
	}
	return false;
}

words.style.fontSize = `${SMALLEST}px`;
await document.fonts.ready;
if (!fits()) words.style.overflowWrap = 'anywhere';
grow(size => fits() && clear(size)) || grow(fits);
