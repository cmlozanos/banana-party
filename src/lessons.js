// Explicit divisions only: never infer a syllable boundary from a spelling rule.
const lessonSyllables = `
    me-sa ca-ma ca-sa ma-no lu-na pa-to ga-to va-ca fo-ca o-so pe-ra u-va co-co pi-ña a-jo
    ta-za va-so o-jo pan sol da-do bo-ta pa-la lu-pa mo-to bo-ca so-fá be-bé cu-na de-do
    ni-do nu-be ra-na lo-bo to-ro ra-ta pa-vo o-ve-ja a-be-ja pe-rro bu-rro ga-llo po-llo
    si-lla lla-ve co-che na-riz hue-vo que-so pez flor tren ár-bol bar-co bol-sa fal-da
    go-rro li-bro ca-ja le-ón me-lón li-món ja-món ja-bón glo-bo bo-tón a-vión o-re-ja
    ba-lón bi-ci ro-bot pia-no cu-bo lá-piz re-gla go-ma pei-ne re-loj pla-to ve-la ho-ja
    le-che zu-mo sal so-pa a-rroz fre-sa ki-wi pas-ta piz-za tar-ta hie-lo fue-go nie-ve
    mo-no ti-gre pul-po a-ra-ña cas-co pa-pel
`.trim().split(/\s+/).map(word => word.split('-'));
const lessonParts = new Map(lessonSyllables.map(parts => [parts.join(''), parts]));
const lessonTiles = [...new Set(lessonSyllables.flat())];

export function makeLesson(mode, difficulty, level, words, random = Math.random, previous = null) {
    const pick = items => items[Math.floor(random() * items.length)];
    const progress = (level - 1) / 49;
    const limit = [5, 10, 20][difficulty];

    function step(prompt, correct, pool, hint) {
        const others = pool.filter(value => value !== correct);
        const first = pick(others);
        const choices = [first, pick(others.filter(value => value !== first))];
        const answer = Math.floor(random() * 3);
        choices.splice(answer, 0, correct);
        return {prompt, choices, answer, hint};
    }

    if (mode === 'count') {
        const amount = Math.min(limit, level);
        const prompt = amount === 1 ? 'Recoge 1 banana' : `Recoge ${amount} bananas`;
        const steps = Array.from({length: amount}, (_, i) => ({prompt: `${i + 1} / ${amount}`, hint: 'Recoge la banana'}));
        return {prompt, steps};
    }

    if (mode === 'memory') {
        const symbols = ['●', '▲', '■'];
        const length = Math.min(5, 2 + difficulty + Math.floor((level - 1) / 20));
        const sequence = [];
        for (let i = 0; i < length; i++) {
            sequence.push(pick(symbols.filter(symbol => symbol !== sequence[i - 1])));
        }
        const steps = sequence.map((symbol, i) => ({
            prompt: `Paso ${i + 1}`, choices: symbols.slice(), answer: symbols.indexOf(symbol), hint: symbol
        }));
        return {prompt: 'Recuerda el orden', sequence, steps};
    }

    if (mode === 'math') {
        const max = 3 + Math.floor(progress * (limit - 3));
        const numbers = Array.from({length: max + 1}, (_, n) => String(n));
        let total = 1 + Math.floor(random() * (max - 1));
        let prompt = String(total);
        let add = random() < 0.5;
        const combined = difficulty === 2 || (difficulty === 1 && level > 25);
        for (let i = 0; i < (combined ? 2 : 1); i++) {
            const operand = 1 + Math.floor(random() * (add ? max - total : total));
            prompt += ` ${add ? '+' : '-'} ${operand}`;
            total += add ? operand : -operand;
            add = !add;
        }
        return {prompt, steps: [step(prompt, String(total), numbers, `Resultado: ${total}`)]};
    }

    if (mode === 'shapes') {
        const shapes = ['círculo', 'triángulo', 'cuadrado', 'rombo', 'óvalo'].slice(0, 3 + difficulty);
        const colors = ['rojo', 'azul', 'verde', 'amarillo', 'morado'].slice(0, 3 + difficulty);
        const shape = pick(shapes), color = pick(colors);
        const prompt = `${shape} ${color}`;
        const others = [pick(shapes.filter(s => s !== shape)) + ' ' + color,
            shape + ' ' + pick(colors.filter(c => c !== color))];
        return {prompt, steps: [step(prompt, prompt, others, `Busca el ${prompt}`)]};
    }

    if (mode === 'reading') {
        const old = previous?.steps?.[0]?.choices || previous?.choices || [];
        const pool = words.filter(item => !old.includes(String(item.id)) && item.word.length <= 3 + difficulty);
        const chosen = [];
        while (chosen.length < 3) {
            const available = pool.filter(item => chosen.every(other =>
                item.id !== other.id && item.word !== other.word &&
                !item.groups.some(group => other.groups.includes(group))));
            if (!available.length) throw new RangeError('Faltan pictogramas sin ambigüedad');
            chosen.push(pick(available));
        }
        const prompt = chosen[0].word;
        const ids = chosen.map(item => String(item.id));
        return {prompt, steps: [step(prompt, ids[0], ids, `Lee: ${prompt}`)]};
    }

    if (mode !== 'letters' && mode !== 'syllables') throw new RangeError('Modo desconocido');
    const letters = mode === 'letters';
    const candidates = words.filter(item => {
        if (previous && previous.picture === item.id) return false;
        if (letters) return item.word.length <= 3 + difficulty;
        const parts = lessonParts.get(item.word);
        return parts && parts.length > 1 && (difficulty === 2 || (parts.length === 2 &&
            (difficulty === 1 || parts.every(part => part.length <= 2))));
    });
    if (!candidates.length) throw new RangeError('Faltan palabras para esta actividad');
    const {word, id} = pick(candidates);
    const parts = letters ? Array.from(word) : lessonParts.get(word);
    if (letters && difficulty === 0 && level <= 5) {
        const vowels = parts.filter(letter => 'aeiouáéíóú'.includes(letter));
        return {prompt:word, picture:id, vowels:true, steps:vowels.map((part,i) =>
            step(vowels.slice(0,i).join('') + '…', part, Array.from('aeiou'), part))};
    }
    const tiles = letters ? Array.from('abcdefghijklmnñopqrstuvwxyz') : lessonTiles;
    const steps = parts.map((part, i) => step(parts.slice(0, i).join('') + '…', part, tiles, part));
    return {prompt: word, picture: id, steps};
}
