import { randomName } from '../public/names.js';

export const MAX_TEXT = 600, MAX_NAME = 30;

// Controls and direction overrides can break the page around them. Joiners stay, Tamil and emoji need them.
const UNSAFE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;
const PHONE = /(?:\d[\s().-]{0,2}){10,}/;
// Bare .in and .me are left alone, "rest.In time" is a missing space more often than a website.
const LINK = /https?:|www\.|\w\.(?:com|net|org|xyz|shop|top)\b/i;

export function cleanWish(form) {
	const field = name => String(form.get(name) ?? '');
	return {
		text: field('text').replace(/\r\n?/g, '\n').replace(UNSAFE, ' ').replace(/\n{3,}/g, '\n\n').trim(),
		name: field('name').replace(/\n/g, ' ').replace(UNSAFE, ' ').replace(/\s+/g, ' ').trim() || randomName(),
	};
}

export function problem({ text, name }) {
	if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text)) return 'Write a few words first.';
	if (text.length > MAX_TEXT) return `That’s ${text.length - MAX_TEXT} characters too long. Trim it a little.`;
	if (name.length > MAX_NAME) return `Keep the name under ${MAX_NAME} characters.`;
	if (PHONE.test(text) || PHONE.test(name)) return 'That looks like a phone number. Take it out and try again.';
	if (LINK.test(text) || LINK.test(name)) return 'No links here, just words. Take it out and try again.';
	return '';
}

export const oneLine = text => text.replace(/\s+/g, ' ');

export function shorten(text, max) {
	const chars = Array.from(oneLine(text));
	return chars.length > max ? chars.slice(0, max - 1).join('').trimEnd() + '…' : chars.join('');
}

export function size(text) {
	const n = text.length;
	return n <= 40 ? 'xl' : n <= 110 ? 'l' : n <= 240 ? 'm' : 's';
}

// The same wish always gets the same leaf.
export function leaf(id) {
	let sum = 0;
	for (const c of id) sum = (sum * 31 + c.charCodeAt(0)) % 997;
	return { shape: `leaf${sum % 4}`, tone: ['pale', 'green', 'pale', 'deep', 'green'][sum % 5] };
}
