const assert = require('node:assert/strict');

// Use the same instrumented Phaser instance as the classic browser route. Read
// the generated mission, but always answer through the visible touch targets.
async function checkExpedition(page) {
    const home = () => page.tap('family-v2-shell #home');
    const points = () => page.evaluate(() => FamilyV2.read().points);
    const state = () => page.evaluate(() => {
        const game = __capturedGame.scene.getScene('LessonGame');
        return {mode:game.mode, index:game.index, level:game.level, lesson:game.lesson};
    });
    const choose = async i => {
        await page.tap(`[data-pad="${i}"]`);
        await page.waitForFunction(() => !__capturedGame.scene.getScene('LessonGame').jumping);
    };
    const start = async (mode, difficulty) => {
        await page.tap(`[data-mode=${mode}]`);
        await page.selectOption('#difficulty', String(difficulty));
        await page.tap('#play-mission');
        await page.waitForSelector('#lesson');
    };
    const solve = async () => {
        const {mode,lesson} = await state();
        if (mode === 'memory') {
            assert.equal(await page.isVisible('#pads'),false);
            await page.tap('#recall');
            assert.equal(await page.textContent('#question'),'Paso 1');
        }
        for (const step of lesson.steps) await choose(step.answer ?? 0);
        if (mode === 'count') await page.tap('#check-count');
        await page.waitForSelector('#continue-lesson');
    };
    await home();
    await page.waitForSelector('#modes');
    assert.equal(await page.locator('#modes button').count(),9);
    await page.tap('[data-mode=reading]');
    const names = new Set();
    for (let i=0; i<8; i++) {
        await page.tap('[data-shift="1"]');
        names.add(await page.textContent('#world-name'));
    }
    assert.equal(names.size,8);
    await page.tap('#play-mission');
    await page.waitForSelector('#pads img');
    const initial = await points();
    const {lesson} = await state();
    await choose((lesson.steps[0].answer + 1) % 3);
    const retry = (await state()).lesson;
    assert(!retry.steps[0].choices.some(id => lesson.steps[0].choices.includes(id)));
    assert.equal(await points(),initial);
    await page.waitForFunction(() => [...document.querySelectorAll('#pads img')].every(i => i.naturalWidth > 0));
    await solve();
    assert.equal(await points(),initial+10);
    await home();
    await start('reading',0);
    await solve();
    assert.equal(await points(),initial+10,'same mission never pays twice');
    await home();
    await start('count',1);
    await page.tap('#check-count');
    assert.equal(await page.textContent('#feedback'),'Faltan bananas');
    await choose(0); await choose(0); await page.tap('#check-count');
    assert.equal(await page.textContent('#feedback'),'Quita una banana');
    await page.tap('#remove-count'); await page.tap('#check-count');
    assert.equal(await points(),initial+20);
    await home();
    await start('math',2);
    const wrong = ((await state()).lesson.steps[0].answer + 1) % 3;
    await choose(wrong); await choose(wrong);
    assert.equal(await page.locator('#pads .clue').count(),1);
    await page.tap('family-v2-shell #adults');
    assert(await page.evaluate(() => __capturedGame.isPaused));
    await page.tap('family-v2-shell #close');
    await solve();
    await home();
    await page.emulateMedia({reducedMotion:'reduce'});
    await start('tour',0);
    for (const mode of ['letters','reading','math','count','syllables','shapes','memory']) {
        assert.equal((await state()).mode,mode);
        await solve();
        await page.tap('#continue-lesson');
    }
    assert.equal((await state()).level,8);
    assert.equal(await points(),initial+100);
    await home();
    await page.waitForSelector('#modes');
    console.log('PASS offline: worlds, retry, awards, basket, hints, pause and seven campaign activities');
}
module.exports = {checkExpedition};
