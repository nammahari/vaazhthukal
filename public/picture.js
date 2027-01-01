const words = document.querySelector('.words');

function fits(size) {
	words.style.fontSize = `${size}px`;
	return words.scrollHeight <= words.clientHeight && words.scrollWidth <= words.clientWidth;
}

let small = 24, big = 400;
fits(small);
await document.fonts.ready;
if (!fits(small)) words.style.overflowWrap = 'anywhere';
while (big - small > 1) {
	const size = (small + big) >> 1;
	if (fits(size)) small = size;
	else big = size;
}
fits(small);
