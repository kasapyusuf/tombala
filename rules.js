const TombalaRules = (() => {
    const total = 99;
    const cardSize = 16;

    function start() {
        return { remaining: Array.from({ length: total }, (_, i) => i + 1), drawn: [] };
    }

    function draw(round, random = Math.random) {
        if (!round.remaining.length) return round;
        const remaining = round.remaining.slice();
        const index = Math.floor(random() * remaining.length);
        const [number] = remaining.splice(index, 1);
        return { remaining, drawn: [...round.drawn, number] };
    }

    function createCard(random = Math.random) {
        let round = start();
        for (let i = 0; i < cardSize; i++) round = draw(round, random);
        return round.drawn.sort((a, b) => a - b);
    }

    // kart.html encodes each cell as two decimal digits in row order.
    function cardCode(index, numbers) {
        if (!Number.isInteger(index) || index < 1 || index > 10 ||
            numbers.length !== cardSize || new Set(numbers).size !== cardSize ||
            !numbers.every((n, i) => Number.isInteger(n) && n >= 1 && n <= total &&
                (i % 4 === 0 || n > numbers[i - 1]))) {
            throw new RangeError('Geçersiz kart.');
        }
        return 't1.99.' + index + '.' + numbers.map(n => String(n).padStart(2, '0')).join('');
    }

    return { total, start, draw, createCard, cardCode };
})();

if (typeof module !== 'undefined') module.exports = TombalaRules;
