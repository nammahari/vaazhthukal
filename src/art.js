const svg = (name, box, body) => `<svg class="${name}" viewBox="${box}" aria-hidden="true">${body}</svg>`;

function leaf(angle, length, fill) {
	const w = length * .17, low = -length * .16, high = -length * .62;
	return `<g transform="rotate(${angle})"><path class="${fill}" d="M0 0C${w} ${low} ${w} ${high} 0 ${-length}C${-w} ${high} ${-w} ${low} 0 0Z"/><path class="rib" d="M0 -4V${-length * .84}"/></g>`;
}

const petal = angle => `<path class="a1" transform="rotate(${angle})" d="M0 0C34 -18 40 -74 0 -96C-40 -74 -34 -18 0 0Z"/>`;

const MANGO_BOX = '-60 -46 142 174';
const MANGO = '<path class="twig" d="M4 0Q2 -12 10 -22"/><path class="a2" d="M8 -14C22 -40 54 -44 78 -34C62 -12 32 -4 8 -14Z"/><path class="ripe" d="M4 -2C34 -8 54 22 52 58C50 98 22 126 -12 126C-38 126 -58 112 -57 90C-56 48 -30 4 4 -2Z"/>';

export const fruit = svg('fruit', MANGO_BOX, MANGO);

const spin = (angles, draw) => angles.map(draw).join('');
const ring = count => Array.from({ length: count }, (_, i) => i * 360 / count);
const frond = (angle, fill) => `<path class="${fill}" transform="rotate(${angle})" d="M0 0C22 -30 62 -30 88 4C58 -10 26 -8 0 0Z"/>`;
const palm = (x, y, tall) => `<path class="trunk" d="M${x} ${y + tall}Q${x - 14} ${y + tall / 2} ${x} ${y}"/><g transform="translate(${x} ${y})">${frond(-64, 'a3')}${frond(-22, 'a2')}${frond(24, 'a3')}<g transform="scale(-1 1)">${frond(-44, 'a2')}${frond(0, 'a3')}${frond(40, 'a2')}</g><circle class="a1" cx="-7" cy="8" r="7"/><circle class="a1" cx="8" cy="9" r="7"/></g>`;
const star = (x, y, r) => `<path class="a2" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
const drop = (x, y) => `<path class="a1" d="M${x} ${y}C${x + 9} ${y + 13} ${x + 8} ${y + 23} ${x} ${y + 23}C${x - 8} ${y + 23} ${x - 9} ${y + 13} ${x} ${y}Z"/>`;
const balloon = (x, y, fill) => `<path class="string" d="M${x} ${y + 44}Q${x * .8} ${y + 90} 0 120"/><path class="${fill}" d="M${x} ${y - 42}C${x + 46} ${y - 42} ${x + 42} ${y + 22} ${x + 5} ${y + 42}L${x + 9} ${y + 51}H${x - 9}L${x - 5} ${y + 42}C${x - 42} ${y + 22} ${x - 46} ${y - 42} ${x} ${y - 42}Z"/>`;
const hanging = Array.from({ length: 13 }, (_, i) => {
	const x = 12 + i * 48, y = 8 + 14 * Math.abs(Math.sin(i * Math.PI / 4));
	return `<g transform="translate(${x} ${y})">${leaf(180, i % 2 ? 62 : 76, i % 2 ? 'a3' : 'a2')}</g><circle class="a1" cx="${x + 24}" cy="${y + 4}" r="11"/>`;
}).join('');

export const ART = {
	leaves: svg('art leaves', '-150 -170 170 170', leaf(-78, 140, 'a3') + leaf(-14, 160, 'a3') + leaf(-46, 166, 'a2')),
	festival: svg('art hang', '0 0 600 100', hanging),
	sun: svg('art burst', '-100 -100 200 200', `<circle class="a1" r="48"/>${spin(ring(14), a => `<path class="ray" transform="rotate(${a})" d="M0 -64V-90"/>`)}`),
	flower: svg('art burst', '-100 -100 200 200', `${spin(ring(5), petal)}<circle class="a2" r="15"/>`),
	lamp: svg('art whole', '-84 -112 168 176', '<path class="a1" d="M44 0C12 -22 34 -62 46 -104C62 -62 78 -22 44 0Z"/><path class="a2" d="M45 -6C34 -18 40 -38 46 -56C54 -38 58 -18 45 -6Z"/><path class="a3" d="M-76 -6C-64 46 -34 60 0 60C38 60 70 40 82 -14C50 8 -34 8 -76 -6Z"/><path class="a2" d="M-76 -6C-40 -18 40 -20 82 -14C50 8 -34 8 -76 -6Z"/>'),
	mango: svg('art', MANGO_BOX, MANGO),
	tea: svg('art', '-92 -116 184 176', '<path class="steam" d="M-16 -66Q-28 -80 -16 -92T-16 -114M16 -66Q4 -80 16 -92T16 -114"/><path class="a1" d="M-44 -50H44L32 30H-32Z"/><ellipse class="a2" cy="-50" rx="44" ry="9"/><path class="a3" d="M-84 6H84C80 40 58 56 40 56H-40C-58 56 -80 40 -84 6Z"/><path class="a2" d="M-90 0H90V10H-90Z"/>'),
	palm: svg('art', '-100 -110 220 210', `<path class="a3" d="M-100 100C-60 62 60 52 120 76V100Z"/>${palm(-22, -34, 118)}${palm(56, 4, 76)}`),
	moon: svg('art whole', '-80 -90 170 170', `<path class="a1" d="M14 -66A68 68 0 1 0 68 34A56 56 0 0 1 14 -66Z"/>${star(46, -44, 20)}${star(70, -4, 11)}${star(22, -14, 9)}`),
	kite: svg('art whole', '-70 -104 158 200', '<path class="string" d="M-16 40C-50 62 20 70 -10 96"/><g transform="rotate(18)"><path class="a1" d="M0 -96L58 -28L0 62L-58 -28Z"/><path class="a2" d="M0 -96L58 -28H0ZM0 62L-58 -28H0Z"/></g><path class="a3" d="M-44 54L-24 62L-38 76ZM-4 62L-24 62L-12 78Z"/>'),
	rain: svg('art whole', '-96 -110 192 190', `${drop(-70, -98)}${drop(-22, -108)}${drop(70, -94)}<path class="trunk" d="M0 -70V48Q0 68 18 68T36 52"/><path class="a2" d="M-88 6C-84 -84 84 -84 88 6C74 -12 46 -12 30 6C18 -10 -18 -10 -30 6C-46 -12 -74 -12 -88 6Z"/><path class="a3" d="M-30 6C-28 -30 -14 -56 0 -61C14 -56 28 -30 30 6C18 -10 -18 -10 -30 6Z"/>`),
	lotus: svg('art', '-106 -100 212 160', `<path class="a3" d="M-100 30C-60 66 60 66 100 30C60 16 -60 16 -100 30Z"/><g transform="translate(0 34)">${spin([-72, 72], a => `<path class="a3" transform="rotate(${a})" d="M0 0C34 -26 32 -74 0 -104C-32 -74 -34 -26 0 0Z"/>`)}${spin([-40, 40], a => `<path class="a2" transform="rotate(${a})" d="M0 0C36 -28 34 -84 0 -116C-34 -84 -36 -28 0 0Z"/>`)}<path class="a1" d="M0 0C38 -30 36 -92 0 -128C-36 -92 -38 -30 0 0Z"/></g>`),
	bird: svg('art', '-96 -84 196 160', '<path class="trunk" d="M-96 58Q0 44 100 62"/><path class="a3" d="M58 54C66 26 84 18 100 18C98 38 84 52 58 54Z"/><path class="a2" d="M-50 -38C-36 -74 10 -72 18 -36C24 -10 48 2 92 4C70 22 50 30 30 40C4 56 -34 46 -42 12C-46 -6 -48 -16 -50 -38Z"/><path class="a3" d="M-14 -4C6 -20 32 -2 58 14C34 34 -8 34 -14 -4Z"/><path class="a1" d="M-78 -32L-48 -44L-46 -24Z"/><circle class="a1" cx="-24" cy="-38" r="6"/>'),
	balloons: svg('art', '-84 -100 168 220', balloon(-42, -28, 'a2') + balloon(44, -18, 'a1') + balloon(2, -56, 'ripe')),
	kolam: svg('art burst', '-100 -100 200 200', `${spin(ring(8), a => `<path class="line" transform="rotate(${a})" d="M0 0C30 -22 34 -62 0 -86C-34 -62 -30 -22 0 0Z"/><circle class="a1" transform="rotate(${a})" cy="-54" r="5"/><circle class="a1" transform="rotate(${a + 22.5})" cy="-90" r="5"/>`)}`),
	butterfly: svg('art whole', '-96 -84 192 160', `${[1, -1].map(x => `<g transform="scale(${x} 1)"><path class="a2" d="M4 6C40 -2 72 18 62 46C52 72 14 58 4 6Z"/><path class="a1" d="M4 4C14 -50 62 -88 88 -66C106 -40 62 14 4 4Z"/><circle class="a3" cx="62" cy="-44" r="11"/></g>`).join('')}<path class="trunk" d="M0 -14V44M0 -14Q-4 -40 -20 -52M0 -14Q4 -40 20 -52"/>`),
};
