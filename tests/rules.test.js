const { test } = require('node:test');
const assert = require('node:assert/strict');
const { start, draw, createCard, cardCode } = require('../rules.js');

test('each number is called exactly once, including first and last possible picks', () => {
    for (const random of [() => 0, () => 0.51, () => 0.999999]) {
        let round = start();
        for (let i = 1; i <= 99; i++) {
            round = draw(round, random);
            assert.equal(round.remaining.length, 99 - i);
            assert.equal(round.drawn.length, i);
            assert.equal(new Set([...round.remaining, ...round.drawn]).size, 99);
        }
        assert.equal(draw(round), round);
        assert.deepEqual([...round.drawn].sort((a, b) => a - b), start().remaining);
    }
});

test('earlier rounds are unchanged and a reset gets fresh arrays', () => {
    const first = start();
    const second = draw(first, () => 0);
    assert.deepEqual(first, start());
    assert.notEqual(first.remaining, second.remaining);
    assert.deepEqual(second.drawn, [1]);
});

test('card links preserve all 16 numbers using two digits per cell', () => {
    const card = createCard(() => 0);
    assert.equal(cardCode(10, card), 't1.99.10.01020304050607080910111213141516');
    for (let i = 1; i <= 10; i++) {
        const high = createCard(() => 0.999999);
        const data = cardCode(i, high).split('.')[3];
        assert.deepEqual(data.match(/../g).map(Number), high);
        assert.equal(high[15], 99);
    }
});

test('invalid card IDs, duplicate values and unsorted rows are rejected', () => {
    const card = createCard(() => 0);
    for (const id of [0, 11, 1.5]) assert.throws(() => cardCode(id, card), RangeError);
    for (const values of [[], Array(16).fill(3), card.slice().reverse(), [...card.slice(1), 100]]) {
        assert.throws(() => cardCode(1, values), RangeError);
    }
});
