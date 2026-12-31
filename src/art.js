const svg = (name, box, body) => `<svg class="${name}" viewBox="${box}" aria-hidden="true">${body}</svg>`;

function leaf(angle, length, fill) {
	const w = length * .17, low = -length * .16, high = -length * .62;
	return `<g transform="rotate(${angle})"><path class="${fill}" d="M0 0C${w} ${low} ${w} ${high} 0 ${-length}C${-w} ${high} ${-w} ${low} 0 0Z"/><path class="rib" d="M0 -4V${-length * .84}"/></g>`;
}

const petal = angle => `<path class="a1" transform="rotate(${angle})" d="M0 0C34 -18 40 -74 0 -96C-40 -74 -34 -18 0 0Z"/>`;

const MANGO_BOX = '-60 -46 142 174';
const MANGO = '<path class="twig" d="M4 0Q2 -12 10 -22"/><path class="a2" d="M8 -14C22 -40 54 -44 78 -34C62 -12 32 -4 8 -14Z"/><path class="ripe" d="M4 -2C34 -8 54 22 52 58C50 98 22 126 -12 126C-38 126 -58 112 -57 90C-56 48 -30 4 4 -2Z"/>';

export const fruit = svg('fruit', MANGO_BOX, MANGO);

export const ART = {
	mango: svg('art', MANGO_BOX, MANGO),
	leaves: svg('art leaves', '-150 -170 170 170', leaf(-78, 140, 'a3') + leaf(-14, 160, 'a3') + leaf(-46, 166, 'a2')),
	flower: svg('art flower', '-100 -100 200 200', `${[0, 72, 144, 216, 288].map(petal).join('')}<circle class="a2" r="15"/>`),
};
