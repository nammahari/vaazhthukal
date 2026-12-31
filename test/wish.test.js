import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanWish, leaf, problem, shorten, size } from '../src/wish.js';

const wish = fields => cleanWish(new Map(Object.entries(fields)));

test('cleans what people type', () => {
	assert.deepEqual(wish({ text: '  hello\r\n\r\n\r\n\r\nthere\u202e\u0000  ', name: '  Ripe \n Mango ' }), { text: 'hello\n\nthere', name: 'Ripe Mango' });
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

test('shortens without cutting an emoji in half', () => assert.equal(shorten('🎉🎉🎉🎉', 3), '🎉🎉…'));

test('a wish keeps its leaf and size', () => {
	assert.deepEqual(leaf('treeaaa2'), leaf('treeaaa2'));
	assert.equal(size('Rest counts.'), 'xl');
	assert.equal(size('x'.repeat(600)), 's');
});
