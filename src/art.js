import { paintJungle } from './jungle.js';
import { paintMonkey } from './monkey.js';
import { PLAYER, ASSETS, LEVELS } from './constants.js';

// Cache the illustrations at game resolution, never at the height of a level.
export function paintTexture(scene, key, width, height, draw) {
    const texture = scene.textures.exists(key)
        ? scene.textures.get(key) : scene.textures.createCanvas(key, width, height);
    const ctx = texture.getContext();
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    draw(ctx);
    ctx.restore();
    texture.refresh();
}

export function addJungle(scene) {
    const jungle = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setScrollFactor(0).setDepth(-10);
    function refresh() {
        const { width, height } = scene.scale.gameSize;
        const pixelScale = Math.min(1, 1024 / Math.max(width, height));
        const w = Math.round(width * pixelScale), h = Math.round(height * pixelScale);
        const world = scene.registry.get('world') || 0;
        const dark = FamilyV2.theme() === 'dark';
        const texture = scene.textures.exists('jungle') ? scene.textures.get('jungle')
            : scene.textures.createCanvas('jungle', w, h);
        if (texture.width !== w || texture.height !== h || texture.dark !== dark || texture.world !== world) {
            texture.setSize(w, h);
            const ctx = texture.getContext();
            ctx.save();
            ctx.scale(w / 800, h / 600);
            paintJungle(ctx, dark, world);
            texture.world = world;
            ctx.restore();
            texture.dark = dark;
            texture.refresh();
        }
        jungle.setTexture('jungle').setDisplaySize(width, height);
    }
    refresh();
    scene.registry.events.on('changedata-world', refresh);
    scene.scale.on('resize', refresh);
    window.addEventListener('familyv2:appearance', refresh);
    scene.events.once('shutdown', () => {
        scene.registry.events.off('changedata-world', refresh);
        scene.scale.off('resize', refresh);
        window.removeEventListener('familyv2:appearance', refresh);
    });
    if (!scene.textures.exists('mono-idle')) {
        for (const pose of ['idle','blink','run1','run2','jump','fall','land']) {
            paintTexture(scene, 'mono-' + pose, PLAYER.WIDTH, PLAYER.HEIGHT, ctx => paintMonkey(ctx, pose));
        }
        paintTexture(scene, ASSETS.TEXTURE_BANANA, 40, 60, paintBanana);
        paintTexture(scene, 'lesson-ledge', 250, 50, ctx => paintLedge(ctx, 250, LEVELS.LEVEL_COLORS[0]));
        paintTexture(scene, 'goal', LEVELS.GOAL_SIZE, LEVELS.GOAL_SIZE, paintGoal);
    }
}

function shape(ctx, path, color, outline, width = 2) {
    const contour = new Path2D(path);
    ctx.fillStyle = color;
    ctx.fill(contour);
    if (outline) {
        ctx.lineWidth = width;
        ctx.strokeStyle = outline;
        ctx.stroke(contour);
    }
}

function gradient(ctx, height, ...colors) {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
}

export function paintBanana(ctx) {
    ctx.lineJoin = 'round';
    shape(ctx, 'M27 10 L24 4 L29 2 L32 10 C46 30 31 55 5 56 L2 51 Q27 40 27 10Z',
        gradient(ctx, 57, '#fffbc2','#ffdf20','#ff9709'), '#80401c', 2.5);
    shape(ctx, 'M29 12 Q34 39 6 51 Q27 33 29 12Z', '#fff9ae');
    shape(ctx, 'M31 8 Q22 10 22 3 L30 1Z M2 50 L7 54 L4 58 L0 54Z', '#663423');
    shape(ctx, 'M11 8 Q12 17 19 18 Q12 19 11 27 Q10 19 3 18 Q10 17 11 8Z', '#fffed1', '#f7ad21', 1);
}

function paintGoal(ctx) {
    ctx.lineJoin = 'round';
    shape(ctx, 'M30 78 L10 140 L40 130 L53 147 L75 91 L97 147 L110 130 L140 140 L120 78Z', '#ef5635', '#762832', 5);
    for (const [radius, color] of [[60,'#713822'],[56,'#ffa71b'],[51,'#fff8a0'],[46,'#c8741a'],[42,'#076359']]) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(75, 63, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(52, 28); ctx.scale(1.15, 1.15); paintBanana(ctx);
}

export function paintLedge(ctx, width, colors) {
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    const ground = width === 800;
    ctx.lineJoin = 'round';
    const edge = ground ? `L${width} 50 H0` : `Q${width-3} 47 ${width-23} 48 H23 Q3 47 1 20`;
    shape(ctx, `M1 8 H${width-1} V20 ${edge}Z`,gradient(ctx, 50,'#3a2326',hex(colors.dirt),'#492029'),'#392125');
    for (let x=14; x<width-16; x+=32) {
        const y = 24 + (x * 7 % 9);
        shape(ctx, `M${x} ${y} l10 -6 13 5 -6 9 -12 1Z`, '#ffca7d55');
        shape(ctx, `M${x} ${y} l10 -6 13 5 -13 -1Z`, '#ffd29e77');
    }
    let moss = `M1 7 Q2 1 9 1 H${width-9} Q${width-1} 1 ${width-1} 8 V15`;
    for (let x=width-1; x>20; x-=20) moss+=`q-10 ${8 + x%13} -20 0`;
    shape(ctx, moss+' L1 15Z',gradient(ctx, 23,'#d5fb6d',hex(colors.grass),'#246044'),'#184f38');
    ctx.fillStyle='#efff9e';ctx.fillRect(6,2,width-12,3);
    for (let x=10; x<width-8; x+=17) {
        shape(ctx, `M${x} 7 l6 6 4 -6 -5 2Z`, '#245c3c66');
        if (x%5===0) {
            ctx.fillStyle='#ffb43e';ctx.beginPath();ctx.arc(x, 14, 3, 0, 2*Math.PI);ctx.fill();
        }
    }
}
