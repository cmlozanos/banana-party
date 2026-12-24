const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { checkExpedition } = require('./expedition-check.cjs');
const { checkTouchUI } = require('./touch-check.cjs');
const root = path.resolve(__dirname, '..');
async function startLevel(page) {
    await page.waitForFunction(() => __capturedGame.scene.isActive('LevelSelectMenu'));
    if (page.viewportSize().width === 740) {
        assert(await page.locator('#modes').evaluate(grid => grid.scrollHeight <= grid.clientHeight),
            'All nine modes fit in short landscape');
    }
    await page.tap('[data-mode=classic]');
    await page.tap('#pick-level');
    await page.waitForFunction(() => __capturedGame.scene.getScene('LevelSelectMenu').levelButtons?.[0].zone.active);
    const scene = await page.evaluate(() => { const z=__capturedGame.scene.getScene('LevelSelectMenu').levelButtons[0].zone; return {x:z.x/__capturedGame.scale.width,y:z.y/__capturedGame.scale.height}; });
    const canvasBox = await page.locator('#game-container canvas').boundingBox();
    await page.touchscreen.tap(canvasBox.x+scene.x*canvasBox.width,canvasBox.y+scene.y*canvasBox.height);
    await page.waitForFunction(() => __capturedGame.scene.isActive('BananaPartyGame'));
    await page.locator('#touch-controls').waitFor({state:'visible'});
}
async function checkHome(page) {
    const url = page.url();
    const points = await page.evaluate(() => FamilyV2.read().points);
    for (let tap = 0; tap < 2; tap++) {
        await page.locator('family-v2-shell #home').tap();
        await page.waitForFunction(() => __capturedGame.scene.isActive('LevelSelectMenu'));
        assert.deepEqual(await page.evaluate(() => __capturedGame.scene.getScenes(true).map(scene => scene.sys.settings.key)), ['LevelSelectMenu']);
        assert.equal(await page.isVisible('#touch-controls'), false);
        assert.equal(page.url(), url);
        assert.equal(await page.evaluate(() => FamilyV2.read().points), points);
    }
    await startLevel(page);
    assert.equal(await page.evaluate(() => __capturedGame.scene.isActive('LevelSelectMenu')), false);
}
async function checkControlsLayout(page, stage) {
    const viewport = page.viewportSize(), size = viewport.height <= 440 ? 54 : 64;
    const label = viewport.width+'x'+viewport.height+' '+stage;
    await page.waitForFunction(() => {
        const game = __capturedGame, scene = game.scene.getScene('BananaPartyGame');
        const rect = game.canvas.getBoundingClientRect();
        return rect.width === innerWidth && rect.height === innerHeight &&
            Math.abs(scene.playWidth / scene.playHeight - innerWidth / innerHeight) < 0.005 &&
            scene.cameras.main.worldView.height >= 959 && scene.floor.body.width === scene.playWidth;
    }, null, {timeout:4000});
    const controls = page.locator('#touch-controls button');
    assert.equal(await controls.count(), 3, label+' retains all controls');
    const boxes = [];
    for (const control of await controls.all()) {
        assert(await control.isVisible(), label+' control visible');
        const box = await control.boundingBox();
        assert.equal(box.width, size, label+' control width unchanged');
        assert.equal(box.height, size, label+' control height unchanged');
        assert(box.x >= 0 && box.y >= 0 && box.x+box.width <= viewport.width && box.y+box.height <= viewport.height, label+' control inside viewport');
        const bottomGap = viewport.height-box.y-box.height;
        assert(bottomGap >= 64, label+' bottom clearance must be at least 64px, got '+bottomGap+'px');
        boxes.push(box);
    }
    const mission = await page.locator('#mission').boundingBox();
    assert(mission.x >= 0 && mission.x + mission.width <= viewport.width, label+' mission inside viewport');
    assert((await page.locator('#levels').boundingBox()).height >= 44);
    boxes.push(mission, await page.locator('family-v2-shell').boundingBox());
    for (let i=0; i<boxes.length; i++) for (let j=i+1; j<boxes.length; j++) {
        const a=boxes[i], b=boxes[j];
        assert(a.x+a.width <= b.x || b.x+b.width <= a.x || a.y+a.height <= b.y || b.y+b.height <= a.y, label+' controls and home link must not overlap');
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), label+' no document overflow');
}
async function checkRecovery(page, context) {
    await page.waitForFunction(() => __capturedGame.scene.getScene('BananaPartyGame').player.isGrounded);
    const client = await context.newCDPSession(page);
    const point = async (action,id) => {
        const b = await page.locator(`[data-control=${action}]`).boundingBox();
        return {id,x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const left = await point('left',1), right = await point('right',1), jump = await point('jump',2);
    const send = (type,touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
    const moving = (axis, sign) => page.waitForFunction(([axis,sign]) =>
        __capturedGame.scene.getScene('BananaPartyGame').player.sprite.body.velocity[axis]*sign>10,
        [axis,sign], {timeout:1500});
    try {
        await send('touchStart',[left]);
        await moving('x',-1);
        await send('touchMove',[right]);
        await moving('x',1);
        await send('touchStart',[right,jump]);
        await moving('y',-1);
        await moving('x',1);
        await send('touchCancel',[]);
        assert.equal(await page.locator('#touch-controls .pressed').count(),0);
        await send('touchStart',[left]);
        await moving('x',-1);
        await send('touchEnd',[]);
    } finally { await client.detach(); }
}
async function checkLanding(page) {
    await page.waitForFunction(() => __capturedGame.scene.getScene('BananaPartyGame').player.isGrounded);
    await page.tap('[data-control=jump]');
    await page.waitForFunction(() => {
        const s = __capturedGame.scene.getScene('BananaPartyGame');
        return s.player.isGrounded && s.player.sprite.y < 5600;
    }, null, {timeout:4500});
    await page.waitForTimeout(800);
    const heights = await page.evaluate(async () => {
        const s = __capturedGame.scene.getScene('BananaPartyGame');
        const rows = new Set();
        for (let i=0; i<90; i++) {
            await new Promise(requestAnimationFrame);
            const sprite = s.player.sprite;
            rows.add([sprite.y, sprite.body.velocity.y, s.cameras.main.scrollY].join(':'));
        }
        return [...rows];
    });
    assert.equal(heights.length, 1, 'no oscillation after landing: '+heights);
    assert.equal(Number(heights[0].split(':')[1]), 0, 'no residual bounce');
    const count = await page.textContent('#fruit');
    const viewport = page.viewportSize();
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    await checkControlsLayout(page, 'on a platform');
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => __capturedGame.scene.getScene('BananaPartyGame').player.sprite.y), Number(heights[0].split(':')[0]));
    assert.equal(await page.textContent('#fruit'), count);
    await page.setViewportSize(viewport);
    await checkControlsLayout(page, 'restored on platform');
    await checkHome(page);
    if (viewport.width === 1280) {
        assert(await page.evaluate(() => document.activeElement === __capturedGame.canvas));
        const client = await page.context().newCDPSession(page);
        for (const direction of ['right', 'left']) {
            const r = await page.locator(`[data-control=${direction}]`).boundingBox();
            await client.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:r.x+32,y:r.y+32,id:1}]});
            await page.waitForFunction(side => {
                const s = __capturedGame.scene.getScene('BananaPartyGame');
                const body = s.player.sprite.body;
                return side === 'left' ? body.left <= 1 : body.right >= s.playWidth - 1;
            }, direction, {timeout:5000});
            await client.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
            console.log('Reached edge:', direction);
        }
        await client.detach();
    }
}
async function solve(page) {
    const prompt = page.locator('#gate-prompt');
    if (await prompt.isVisible()) {
        const parts = (await prompt.textContent()).match(/(\d)\s*([+−-])\s*(\d)/);
        const answer = parts[2] === '+' ? +parts[1] + +parts[3] : +parts[1] - +parts[3];
        await page.locator('[data-gate-key="' + answer + '"]').click();
    } else {
        const canvas = page.locator('#gate-trace'), box = await canvas.boundingBox();
        const strokes = await canvas.evaluate(node => LearningGate.Core.glyphs[node.dataset.letter]);
        for (const stroke of strokes) {
            await page.mouse.move(box.x + stroke[0][0]*box.width/100, box.y + stroke[0][1]*box.height/100); await page.mouse.down();
            for (const p of stroke.slice(1)) await page.mouse.move(box.x+p[0]*box.width/100,box.y+p[1]*box.height/100,{steps:3});
            await page.mouse.up();
        }
    }
    await page.waitForFunction(() => !document.getElementById('learning-gate'));
}
(async () => {
    const server = http.createServer((req, res) => {
        let file = decodeURIComponent(req.url.split('?')[0]); if (file.endsWith('/')) file += 'index.html';
        const target = path.join(root, file);
        if (!target.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
        fs.readFile(target, (error, data) => { if (error) { res.writeHead(404); return res.end(); } res.setHeader('Content-Type', ({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png'})[path.extname(target)] || 'application/octet-stream'); res.end(data); });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME95_PATH || undefined});
    try {
        for (const viewport of [{width:1280,height:800},{width:800,height:1280},{width:360,height:740},{width:740,height:360}]) {
            const context = await browser.newContext({viewport,hasTouch:true});
            const page = await context.newPage(), errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.addInitScript(() => { window.__testOffset=0; const now=Date.now; Date.now=()=>now()+window.__testOffset; const Original=Phaser=>Phaser; window.__capturedGame=null; Object.defineProperty(window,'Phaser',{configurable:true,set(value){const Game=value.Game;value.Game=class extends Game{constructor(config){super(config);window.__capturedGame=this;}};Object.defineProperty(window,'Phaser',{value,writable:true,configurable:true});}}); });
            await page.goto('http://127.0.0.1:' + server.address().port + '/');
            await page.locator('#learning-gate').waitFor();
            assert(await page.evaluate(() => __capturedGame.isPaused));
            await solve(page);
            await startLevel(page);
            await checkTouchUI(page, '[data-control=left]');
            assert.equal(await page.textContent('#stage'), 'Nivel 1');
            assert.equal(await page.evaluate(() => __capturedGame.scene.getScene('LevelSelectMenu').levelButtons.length), 50);
            await page.waitForTimeout(700);
            await checkControlsLayout(page, 'entry');
            assert.equal(await page.evaluate(() => FamilyV2.read().points), 0, 'starting is not completion');
            await page.locator('family-v2-shell #adults').click();
            assert(await page.evaluate(() => __capturedGame.isPaused));
            const frozen = await page.evaluate(() => { const p=__capturedGame.scene.getScene('BananaPartyGame').player.sprite; return [p.x,p.y]; });
            await page.waitForTimeout(120);
            assert.deepEqual(await page.evaluate(() => { const p=__capturedGame.scene.getScene('BananaPartyGame').player.sprite; return [p.x,p.y]; }), frozen);
            await page.locator('family-v2-shell #close').click();
            await page.waitForFunction(() => !__capturedGame.isPaused);
            if (process.env.SCREENSHOT_DIR) {
                fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
                for (const theme of ['light','dark']) {
                    await page.locator('family-v2-shell #theme').selectOption(theme);
                    await page.waitForTimeout(80);
                    await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'banana-'+viewport.width+'-'+theme+'.png')});
                }
                await page.locator('family-v2-shell #theme').selectOption('light');
            }
            const before = await page.evaluate(() => __capturedGame.scene.getScene('BananaPartyGame').player.sprite.x);
            const right=await page.locator('[data-control="right"]').boundingBox();
            const touch = await context.newCDPSession(page);
            await touch.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:right.x+20,y:right.y+20,id:1}]});
            await page.waitForTimeout(800);
            assert(await page.locator('[data-control="right"]').evaluate(node=>node.classList.contains('pressed')));
            const heldVelocity=await page.evaluate(()=>__capturedGame.scene.getScene('BananaPartyGame').player.sprite.body.velocity.x);
            await touch.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
            assert.equal(await page.locator('[data-control="right"]').evaluate(node=>node.classList.contains('pressed')),false);
            await touch.detach();
            assert(await page.evaluate(old => __capturedGame.scene.getScene('BananaPartyGame').player.sprite.x>old,before));
            const releasedX=await page.evaluate(()=>__capturedGame.scene.getScene('BananaPartyGame').player.sprite.x);
            await page.waitForTimeout(160);
            assert(await page.evaluate(held=>Math.abs(__capturedGame.scene.getScene('BananaPartyGame').player.sprite.body.velocity.x)<Math.abs(held)/2,heldVelocity),'touch release restores existing friction instead of holding movement');
            await page.keyboard.down('ArrowLeft');await page.waitForTimeout(120);await page.keyboard.up('ArrowLeft');
            assert(await page.evaluate(old=>__capturedGame.scene.getScene('BananaPartyGame').player.sprite.x<old,releasedX),'keyboard still moves');
            await page.setViewportSize({width:viewport.height,height:viewport.width});
            await checkControlsLayout(page, 'rotated during play');
            assert(await page.evaluate(() => __capturedGame.scene.isActive('BananaPartyGame')), 'rotation keeps the current game active');
            await page.setViewportSize(viewport);
            await checkControlsLayout(page, 'rotated back');
            if (viewport.width === 1280) {
                const route = await page.evaluate(async () => {
                    let altitude = 0;
                    const poses = new Set();
                    const scene=__capturedGame.scene.getScene('BananaPartyGame'), visited=[];
                    const jump=document.querySelector('[data-control=jump]');
                    for(let tick=0;tick<2000 && scene.currentLevel===1;tick++) {
                        const p=scene.player, body=p.sprite.body;
                        poses.add(p.sprite.texture.key);
                        altitude = Math.max(altitude, parseInt(document.getElementById('altitude').textContent, 10));
                        const above=scene.platforms.filter(platform=>platform.body.top<body.bottom-10).sort((a,b)=>b.body.top-a.body.top)[0];
                        const target=above?above.x:scene.goal.x;
                        scene.cursors.left.isDown=p.sprite.x>target+8;
                        scene.cursors.right.isDown=p.sprite.x<target-8;
                        if(p.isGrounded) {
                            const h=Math.round(body.bottom);if(visited[visited.length-1]!==h)visited.push(h);
                            jump.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,bubbles:true}));
                            await new Promise(resolve=>setTimeout(resolve,35));
                            jump.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true}));
                        }
                        await new Promise(resolve=>setTimeout(resolve,20));
                    }
                    scene.cursors.left.isDown=scene.cursors.right.isDown=false;
                    return {level:scene.currentLevel,visited,altitude,poses:[...poses],fruit:scene.bananasCollected};
                });
                console.log('Banana native physics route', JSON.stringify(route));
                assert(route.poses.includes('mono-jump') && route.poses.includes('mono-fall'));
                assert(route.altitude >= 300, 'height is converted to metres only once');
                assert(route.fruit > 0 && String(route.fruit) === await page.textContent('#fruit'));
                assert.equal(await page.textContent('#stage'), 'Nivel 2');
                assert.equal(route.level,2,'real platform contacts and jumps must complete the first mission');
                assert.equal(await page.evaluate(() => FamilyV2.read().points),10,'real goal awards points once');
                // Walk off naturally and fall to the safe floor, then use a real touch jump again.
                await page.keyboard.down('ArrowRight');await page.waitForTimeout(1800);await page.keyboard.up('ArrowRight');
                await page.waitForFunction(() => {
                    const s=__capturedGame.scene.getScene('BananaPartyGame');
                    return s.player.isGrounded && s.player.sprite.y>5800;
                });
                const floorY=await page.evaluate(() => __capturedGame.scene.getScene('BananaPartyGame').player.sprite.y);
                await page.locator('[data-control=jump]').tap();await page.waitForTimeout(150);
                assert(await page.evaluate(y => __capturedGame.scene.getScene('BananaPartyGame').player.sprite.y<y-30,floorY),'falling does not leave the player stuck');
            }
            await page.evaluate(() => {window.__testOffset+=600001;});
            await page.locator('#learning-gate').waitFor();
            const locked=await page.evaluate(() => {const s=__capturedGame.scene.getScene('BananaPartyGame').player.sprite;return [s.x,s.y];});
            await page.waitForTimeout(250);
            assert.deepEqual(await page.evaluate(() => {const s=__capturedGame.scene.getScene('BananaPartyGame').player.sprite;return [s.x,s.y];}),locked);
            await solve(page);
            await page.waitForFunction(() => !__capturedGame.isPaused);
            await checkRecovery(page, context);
            if (viewport.width === 1280) {
                // Exercise another ten-minute lock while the game is already paused.
                await page.locator('family-v2-shell #adults').click();
                await page.evaluate(() => {window.__testOffset+=600001;});
                await page.locator('#learning-gate').waitFor();
                await solve(page);
                await page.waitForFunction(() => !__capturedGame.isPaused);
                await checkRecovery(page, context);
            }
            await checkHome(page);
            await page.evaluate(async () => {await navigator.serviceWorker.ready;});
            await page.waitForFunction(() => !!navigator.serviceWorker.controller);
            await context.setOffline(true); await page.reload(); await page.locator('#learning-gate').waitFor(); await solve(page);
            await startLevel(page);
            await checkHome(page);
            await checkControlsLayout(page, 'offline reload');
            await checkLanding(page);
            await page.tap('#levels');
            await page.waitForSelector('#mission', {state:'hidden'});
            await page.mouse.move(viewport.width/2, viewport.height/2);
            await page.mouse.wheel(0, 15000);
            await page.waitForFunction(() => {
                const menu = __capturedGame.scene.getScene('LevelSelectMenu');
                return menu.levelButtons[49].zone.y - menu.cameras.main.scrollY < menu.cameras.main.height - 40;
            });
            const last = await page.evaluate(() => {
                const menu = __capturedGame.scene.getScene('LevelSelectMenu');
                const zone = menu.levelButtons[49].zone;
                return {x:zone.x/menu.scale.width,y:(zone.y-menu.cameras.main.scrollY)/menu.scale.height};
            });
            const area = await page.locator('#game-container canvas').boundingBox();
            await page.touchscreen.tap(area.x+last.x*area.width, area.y+last.y*area.height);
            await page.waitForSelector('#mission');
            assert.equal(await page.textContent('#stage'), 'Nivel 50');
            if (viewport.width === 1280) await checkExpedition(page);
            assert.deepEqual(errors,[]);
            await context.close();
            console.log('PASS',viewport.width+'x'+viewport.height, 'entry/layout/rotation/touch/keyboard/10min/pause/resume/offline');
        }
        console.log('Browser',await browser.version());
    } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
