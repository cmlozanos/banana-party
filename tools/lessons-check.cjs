const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const words = require('../reading-words.js');
const byId = new Map(words.map(item => [String(item.id), item]));
for (const item of words) {
    assert.ok(fs.existsSync(path.join(__dirname, '../reading-images', item.id + '.png')));
    Object.freeze(item.groups);
    Object.freeze(item);
}
Object.freeze(words);

async function check() {
    const source = fs.readFileSync(path.join(__dirname, '../src/lessons.js'), 'utf8');
    const {makeLesson} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const modes = ['letters', 'reading', 'math', 'syllables', 'shapes', 'memory', 'count'];
    const operations = new Set(), counts = [new Set(), new Set(), new Set()];
    const syllables = new Map(), letters = new Set();
    let tested = 0;
    for (const mode of modes) for (let difficulty = 0; difficulty <= 2; difficulty++) {
        const limit = [5,10,20][difficulty];
        let previous = null;
        for (let level = 1; level <= 50; level++) for (const value of [0, 0.499, 0.999999]) {
            const generate = () => makeLesson(mode, difficulty, level, words, () => value, previous);
            const lesson = generate();
            assert.deepEqual(generate(), lesson);
            const {prompt, steps, picture, sequence} = lesson;
            assert.ok(typeof prompt === 'string' && prompt.length);
            assert.ok(steps.length >= 1 && steps.length <= (mode === 'count' ? limit : 5));
            const answers = [];
            for (const s of steps) {
                for (const text of [s.prompt,s.hint]) assert.ok(typeof text === 'string' && text.length);
                if (mode === 'count') {
                    assert.ok(!('choices' in s) && !('answer' in s));
                    continue;
                }
                assert.equal(s.choices.length, 3);
                assert.equal(new Set(s.choices).size, 3);
                assert.ok(s.choices.every(c => typeof c === 'string' && c.length));
                assert.ok([0,1,2].includes(s.answer));
                answers.push(s.choices[s.answer]);
            }
            if (mode === 'count') {
                assert.equal(Number(prompt.match(/\d+/)[0]), steps.length);
                counts[difficulty].add(steps.length);
            } else if (mode === 'reading') {
                assert.equal(byId.get(answers[0]).word, prompt);
                const groups = new Set();
                for (const id of steps[0].choices) {
                    assert.ok(!previous || !previous.steps[0].choices.includes(id));
                    for (const group of byId.get(id).groups) {
                        assert.ok(!groups.has(group));
                        groups.add(group);
                    }
                }
            } else if (mode === 'math') {
                assert.match(prompt, /^\d+( [+-] \d+){1,2}$/);
                const tokens = prompt.split(' ');
                let result = Number(tokens.shift());
                operations.add(tokens.filter(t => t === '+' || t === '-').join(''));
                while (tokens.length) {
                    const sign = tokens.shift() === '+' ? 1 : -1;
                    result += sign * Number(tokens.shift());
                    assert.ok(result >= 0 && result <= limit);
                }
                assert.deepEqual(answers, [String(result)]);
                assert.ok(steps[0].choices.every(c => /^\d+$/.test(c) && Number(c) <= limit));
            } else if (mode === 'memory') {
                assert.deepEqual(answers, sequence);
                for (const s of steps) assert.deepEqual(s.choices, ['●','▲','■']);
            } else if (mode === 'shapes') {
                assert.deepEqual(answers, [prompt]);
                for (const c of steps[0].choices) assert.match(c, /^(círculo|triángulo|cuadrado|rombo|óvalo) (rojo|azul|verde|amarillo|morado)$/);
            } else {
                assert.equal(typeof picture, 'number');
                assert.equal(byId.get(String(picture)).word, prompt);
                if (lesson.vowels) {
                    assert.equal(answers.join(''), prompt.replace(/[^aeiouáéíóú]/g, ''));
                    tested++;
                    previous = lesson;
                    continue;
                }
                assert.equal(answers.join(''), prompt);
                assert.notEqual(picture, previous && previous.picture);
                if (mode === 'letters') assert.deepEqual(answers, Array.from(prompt));
            }
            previous = lesson;
            tested++;
        }
    }
    assert.deepEqual(operations, new Set(['+', '-', '+-', '-+']));
    assert.deepEqual(counts.map(set => set.size), [5,10,20]);
    for (let i = 0; i < words.length; i++) {
        const random = () => (i + 0.5) / words.length;
        const word = makeLesson('letters', 2, 50, words, random);
        letters.add(word.steps.map(s => s.choices[s.answer]).join(''));
        const lesson = makeLesson('syllables', 2, 50, words, random);
        const parts = lesson.steps.map(s => s.choices[s.answer]);
        assert.equal(parts.join(''), lesson.prompt);
        syllables.set(lesson.prompt, parts.join('-'));
    }
    assert.equal(letters.size, words.length);
    assert.equal(syllables.size, words.length - 6); // pan, sol, pez, flor, tren, sal
    for (let i = 0; i < words.length; i++) {
        const fixed = () => (i + 0.5) / words.length;
        const first = makeLesson('reading', 1, 10, words, fixed);
        for (const previous of [first, first.steps[0]]) {
            const retry = makeLesson('reading', 1, 10, words, fixed, previous);
            assert.notEqual(first.prompt, retry.prompt);
            assert.ok(retry.steps[0].choices.every(id => !first.steps[0].choices.includes(id)));
        }
    }
    for (const split of ['pe-rro','lla-ve','a-vión','le-ón','ár-bol','a-ra-ña','hue-vo','que-so','a-rroz']) {
        assert.equal(syllables.get(split.replace(/-/g,'')), split);
    }
    assert.throws(() => makeLesson('reading', 0, 1, words.filter(w => w.groups.includes('aves'))), RangeError);
    assert.throws(() => makeLesson('syllables', 0, 1, [{word:'xyz',id:1}]), RangeError);
    console.log(`PASS ${tested} lessons; ${letters.size} words, ${syllables.size} multisyllabic words, all count targets and operations`);
}
check().catch(error => { console.error(error); process.exitCode = 1; });
