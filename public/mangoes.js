const PULL = 190, DRAG = 9, REACH = 260, LEAN = 16, HIT = 90, KICK = 14, BOUNCE = -.5;
const words = [...document.querySelectorAll('.end .word')];
const mangoes = words.flatMap(word => [...word.querySelectorAll('.dot')].map(el => ({ el, word, x: 0, y: 0, vx: 0, vy: 0, wait: 0 })));
let pointer = null, last = 0, frame = 0;

function wake() {
	if (frame) return;
	last = performance.now();
	frame = requestAnimationFrame(tick);
}

function measure() {
	for (const m of mangoes) {
		const box = m.word.getBoundingClientRect();
		m.cx = box.left + m.el.offsetLeft + m.el.offsetWidth / 2;
		m.cy = box.top + m.el.offsetTop + m.el.offsetHeight / 2;
		m.floor = -m.el.offsetTop - m.el.offsetHeight;
	}
}

function lean(m) {
	if (!pointer) return [0, 0];
	const dx = pointer.x - m.cx, dy = pointer.y - m.cy, far = Math.hypot(dx, dy);
	if (far > REACH) return [0, 0];
	const much = LEAN * (1 - far / REACH) / Math.max(far, LEAN);
	return [dx * much, Math.min(dy * much, m.floor)];
}

function step(m, dt) {
	if (m.wait > 0) {
		m.wait -= dt;
		return true;
	}
	const [tx, ty] = lean(m);
	m.vx += ((tx - m.x) * PULL - m.vx * DRAG) * dt;
	m.vy += ((ty - m.y) * PULL - m.vy * DRAG) * dt;
	m.x += m.vx * dt;
	m.y += m.vy * dt;
	if (m.y > m.floor) {
		m.y = m.floor;
		m.vy *= BOUNCE;
	}
	return Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(tx - m.x) + Math.abs(ty - m.y) > .5;
}

function tick(now) {
	const dt = Math.min((now - last) / 1000, .032) / 2;
	last = now;
	let moving = false;
	for (const m of mangoes) {
		moving = [step(m, dt), step(m, dt)].some(Boolean) || moving;
		m.el.style.opacity = m.wait > 0 ? 0 : '';
		m.el.style.transform = `translate(${m.x}px, ${m.y}px) rotate(${m.x * .9 + m.vx * .03}deg)`;
	}
	frame = moving ? requestAnimationFrame(tick) : 0;
}

function brush(e) {
	const from = pointer;
	pointer = { x: e.clientX, y: e.clientY };
	measure();
	for (const m of mangoes) {
		const far = Math.hypot(pointer.x - m.cx - m.x, pointer.y - m.cy - m.y);
		if (!from || far > HIT) continue;
		const kick = KICK * (1 - far / HIT);
		m.vx += Math.max(-40, Math.min(40, pointer.x - from.x)) * kick;
		m.vy += Math.max(-40, Math.min(40, pointer.y - from.y)) * kick;
	}
	wake();
}

function leave() {
	pointer = null;
	wake();
}

function drop(entries) {
	for (const { target, isIntersecting } of entries) {
		if (!isIntersecting) continue;
		seen.unobserve(target);
		measure();
		mangoes.filter(m => m.word === target).forEach((m, i) => Object.assign(m, { y: -innerHeight / 4, wait: i * .12 }));
		wake();
	}
}

const seen = new IntersectionObserver(drop, { threshold: .3 });

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
	const end = document.querySelector('.end');
	for (const word of words) seen.observe(word);
	for (const m of mangoes) m.el.style.opacity = 0;
	end.addEventListener('pointermove', brush);
	end.addEventListener('pointerleave', leave);
	end.addEventListener('pointercancel', leave);
}
