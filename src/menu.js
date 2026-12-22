import { LEVELS, ASSETS } from './constants.js';
import { showControls } from './controls.js';
import { addJungle } from './art.js';

export class LevelSelectMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelSelectMenu' });
    }

    create() {
        showControls(false);
        addJungle(this);
        const { width, height } = this.cameras.main;
        const cols = 3, rowHeight = 110, firstY = 202;
        const rows = Math.ceil(LEVELS.PRESETS.length / cols);
        const worldHeight = firstY + (rows - 1) * rowHeight + 90;
        this.cameras.main.setBounds(0, 0, width, worldHeight).setScroll(0, 0);
        const fontFamily = FamilyV2.fontFamily;
        this.add.image(133, 86, 'mono-idle').setScale(1.15);
        this.add.image(670, 82, ASSETS.TEXTURE_BANANA).setScale(1.6);
        this.add.text(400, 82, 'Banana Party', {
            fontFamily, fontSize:'53px', fill:'#ffec78', stroke:'#153e37', strokeThickness:9,
            shadow:{offsetY:5,color:'#0c302e',fill:true,stroke:true}
        }).setOrigin(0.5);

        this.levelButtons = LEVELS.PRESETS.map((level, i) => {
            const x = width / 2 + (i % cols - 1) * 220;
            const y = firstY + Math.floor(i / cols) * rowHeight;
            const bg = this.add.graphics();
            const paint = active => {
                bg.clear();
                bg.fillStyle(0x072e31, 0.85).fillRoundedRect(x-99, y-38, 198, 86, 23);
                bg.fillStyle(active ? 0xffdf73 : 0xfff4cf).fillRoundedRect(x-99, y-43, 198, 84, 23);
                bg.fillStyle(active ? 0x176353 : 0x0e4644).fillRoundedRect(x-95, y-39, 190, 76, 19);
                bg.fillStyle(LEVELS.LEVEL_COLORS[i % LEVELS.LEVEL_COLORS.length].grass).fillCircle(x-74,y,8);
            };
            paint(false);
            const text = this.add.text(x+9, y, `Nivel ${i+1}`, {
                fontFamily, fontSize:'31px', fill:'#fff9d9'
            }).setOrigin(0.5);
            const zone = this.add.zone(x, y, 200, 90).setInteractive({useHandCursor:true});
            zone.on('pointerover', () => paint(true));
            zone.on('pointerout', () => paint(false));
            zone.on('pointerup', pointer => {
                if (pointer.getDistance() > 12 || Math.abs(pointer.downY + this.cameras.main.scrollY - y) > 45) return;
                FamilyV2.touch();
                this.registry.set('selectedLevel', i+1);
                this.scene.start('BananaPartyGame');
            });
            return {bg, text, zone};
        });
        const scroll = dy => {
            const camera = this.cameras.main;
            camera.scrollY = Phaser.Math.Clamp(camera.scrollY + dy, 0, worldHeight - height);
        };
        this.input.on('wheel', (pointer, objects, dx, dy) => scroll(dy * 0.5));
        this.input.on('pointermove', pointer => {
            if (pointer.isDown) scroll(pointer.prevPosition.y - pointer.y);
        });
    }
}
