// A mango bough: leaves droop in sprays, fruit hangs below them on long stalks.
const MANGO = 'M4 -2C34 -8 54 22 52 58C50 98 22 126 -12 126C-38 126 -58 112 -57 90C-56 48 -30 4 4 -2Z';

const leaf = (x, y, angle, length, back) => {
	const w = length * .125, bend = -angle * length * .0024;
	return `<g transform="translate(${x} ${y}) rotate(${angle})"><path class="${back ? 'back' : 'front'}" d="M0 0C${w + bend} ${length * .16} ${w + bend} ${length * .62} 0 ${length}C${bend - w} ${length * .62} ${bend - w} ${length * .16} 0 0Z"/><path class="rib" d="M0 4Q${bend * 1.3} ${length * .45} 0 ${length * .88}"/></g>`;
};

// Leaves leave the twig one after another and hang down. A round fan would be some other tree.
// `turn` shifts every spray a little so no two match.
const spray = (x, y, s, turn) => [[-26, 62, 150, 1], [30, -58, 156, 1], [-4, 14, 196, 1], [-18, 38, 178], [22, -34, 184], [4, -10, 168]]
	.map(([dx, angle, length, back], i) => leaf(x + dx * s, y, angle + turn * (i % 2 ? 1 : -.6), Math.round(length * s * (1 + turn * (i % 3 - 1) / 90)), back)).join('');

const mango = (x, y, stalk, s, tilt) => `<g transform="translate(${x} ${y})"><g class="hang"><path class="stalk" d="M0 0Q${tilt} ${stalk / 2} 0 ${stalk}"/><g transform="translate(0 ${stalk}) scale(${s})"><path class="mango" d="${MANGO}"/></g></g></g>`;

export const tree = `<svg class="tree" viewBox="0 0 760 560" aria-hidden="true">
	<path class="bough" d="M790 -40C640 40 430 28 84 118C74 122 78 134 90 132C430 78 640 112 790 74Z"/>
	${spray(728, 50, 1.05, 8)}${spray(520, 62, .9, -9)}${spray(250, 92, .95, 6)}
	${mango(168, 112, 196, .92, -10)}${mango(296, 88, 256, 1.08, 12)}${mango(432, 72, 170, .86, -8)}${mango(556, 66, 300, 1.12, 10)}${mango(676, 64, 186, 1, -12)}
	${spray(626, 58, .95, -5)}${spray(388, 74, 1, 10)}${spray(118, 116, .8, -8)}
</svg>`;

export const fruit = '<svg class="fruit" viewBox="0 0 40 40" aria-hidden="true"><path class="mango" d="M21 9C30 7 36 15 35 23C34 32 27 38 19 38C10 38 4 33 5 25C6 17 13 11 21 9Z"/><path class="front" d="M21 10C20 4 26 1 35 2C34 8 28 12 21 10Z"/></svg>';
