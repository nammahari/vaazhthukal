import assert from 'node:assert/strict';
import test from 'node:test';
import { size } from '../public/common.js';
import { REACTIONS, warmth } from '../public/common.js';
import { ART } from '../src/art.js';
import { cleanWish, DESIGNS, FIRST_DESIGN, keepEmoji, look, problem, shorten } from '../src/wish.js';

const wish = fields => cleanWish(new Map(Object.entries(fields)));

test('cleans what people type', () => {
	assert.deepEqual(wish({ text: '  hello\r\n\r\n\r\n\r\nthere\u202e\u0000  ', name: '  Ripe \n Mango ' }), { text: 'hello\n\nthere', name: 'Ripe Mango', design: FIRST_DESIGN });
});

test('gives everyone a name', () => assert.match(wish({ text: 'hi', name: '  ' }).name, /^\S+ \S/));

test('keeps joiners that Tamil and emoji need', () => assert.equal(wish({ text: 'க்‌ஷ 👨‍👩‍👧' }).text, 'க்‌ஷ 👨‍👩‍👧'));

test('says what is wrong', () => {
	const wrong = (text, name = 'A') => problem({ text, name });
	assert.equal(wrong('வாழ்த்துகள்'), '');
	assert.equal(wrong('🎉'), '');
	assert.equal(wrong('Rest.In time it gets better...me too'), '');
	assert.equal(wrong('x'.repeat(600)), '');
	assert.match(wrong('x'.repeat(601)), /1 characters too long/);
	assert.match(wrong('...'), /few words/);
	assert.match(wrong('hi', 'x'.repeat(31)), /name/);
	assert.match(wrong('call +91 98765 43210'), /phone/);
	assert.match(wrong('win at https://x.y'), /links/);
	assert.match(wrong('hi', 'cheap-pills.shop'), /links/);
});

test('keeps a closing emoji with the last word', () => {
	assert.equal(keepEmoji('Happy New Year ❤️ 🎉'), 'Happy New Year\u00a0❤️\u00a0🎉');
	assert.equal(keepEmoji('I ❤️ you, 1 2'), 'I ❤️ you, 1 2');
});
test('shortens without cutting an emoji in half', () => assert.equal(shorten('🎉🎉🎉🎉', 3), '🎉🎉…'));

test('a wish keeps its card and size', () => {
	assert.deepEqual(look({ id: 'treeaaa2' }), look({ id: 'treeaaa2' }));
	assert.deepEqual([12, 100, 200, 600].map(size), ['xl', 'l', 'm', 's']);
});

test('a mango never lands on a mango card', () => {
	for (let i = 0; i < 50; i++) {
		const { tone, art } = look({ id: `tree${i}` });
		assert.notEqual(tone, art);
	}
});

test('reactions are only the kind ones', () => assert.deepEqual(Object.keys(REACTIONS), ['❤️', '🤗', '👏', '🙏', '🎉']));

test('every design has a drawing', () => assert.deepEqual(Object.keys(DESIGNS).sort(), Object.keys(ART).sort()));

test('a chosen design stays, a made-up one does not', () => {
	assert.deepEqual(look({ id: 'treeaaa2', design: 'moon' }), { tone: 'deep', art: 'moon' });
	assert.equal(wish({ text: 'hi', design: 'moon' }).design, 'moon');
	assert.equal(wish({ text: 'hi', design: 'constructor' }).design, FIRST_DESIGN);
});

test('a card shows its most given reactions first', () => {
	assert.equal(warmth({}), '');
	assert.equal(warmth({ '❤️': 0 }), '');
	assert.match(warmth({ '❤️': 1, '🎉': 3 }), /"4 reactions">🎉❤️ 4</);
});
