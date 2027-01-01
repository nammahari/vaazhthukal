import { randomName } from '../public/common.js';

export const MAX_TEXT = 600, MAX_NAME = 30;
export const DESIGNS = {
	leaves: ['Leaves', 'mango'], festival: ['Festival', 'deep'], sun: ['Sunrise', 'pale'], flower: ['Jasmine', 'green'],
	lamp: ['Lamp', 'deep'], mango: ['Mango', 'pale'], tea: ['Tea', 'mango'], palm: ['Coconut trees', 'green'],
	moon: ['Good night', 'deep'], kite: ['Kite', 'pale'], rain: ['Rain', 'green'], lotus: ['Lotus', 'deep'],
	bird: ['Bird', 'mango'], balloons: ['Balloons', 'green'], kolam: ['Kolam', 'mango'], butterfly: ['Butterfly', 'pale'],
};
export const FIRST_DESIGN = 'leaves';

const TONES = ['pale', 'mango', 'green', 'pale', 'deep'], ARTS = ['mango', 'leaves', 'flower'];
const CONTROLS = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;
const PHONE = /(?:\d[\s().-]{0,2}){10,}/;
const LINK = /https?:|www\.|\w\.(?:com|net|org|xyz|shop|top)\b/i;

export function cleanWish(form, nobody = randomName()) {
	const field = name => String(form.get(name) ?? '');
	return {
		text: field('text').replace(/\r\n?/g, '\n').replace(CONTROLS, ' ').replace(/\n{3,}/g, '\n\n').trim(),
		name: oneLine(field('name').replace(CONTROLS, ' ')).trim() || nobody,
		design: Object.hasOwn(DESIGNS, field('design')) ? field('design') : FIRST_DESIGN,
	};
}

export function problem({ text, name }) {
	const has = pattern => pattern.test(text) || pattern.test(name);
	if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text)) return 'Write a few words first.';
	if (text.length > MAX_TEXT) return `That’s ${text.length - MAX_TEXT} characters too long. Trim it a little.`;
	if (name.length > MAX_NAME) return `Keep the name under ${MAX_NAME} characters.`;
	if (has(PHONE)) return 'That looks like a phone number. Take it out and try again.';
	if (has(LINK)) return 'No links here, just words. Take it out and try again.';
	return '';
}

export const oneLine = text => text.replace(/\s+/g, ' ');
export const keepEmoji = text => text.replace(/ (?=[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f ]+$)/gu, '\u00a0');

export function shorten(text, max) {
	const chars = Array.from(oneLine(text));
	return chars.length > max ? `${chars.slice(0, max - 1).join('').trimEnd()}…` : chars.join('');
}

export function look({ id, design }) {
	if (design) return { tone: DESIGNS[design][1], art: design };
	let sum = 0;
	for (const c of id) sum = (sum * 31 + c.charCodeAt(0)) % 997;
	const tone = TONES[sum % TONES.length], art = ARTS[sum % ARTS.length];
	return { tone, art: tone === art ? 'flower' : art };
}
