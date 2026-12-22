import { LEVELS, ASSETS } from './constants.js';
import { showControls } from './controls.js';
import { addJungle } from './art.js';

import { setupExpedition, launchMission } from './expedition.js';

export class LevelSelectMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelSelectMenu' });
    }

    create() {
        showControls(false);
        if (!this.registry.has('world')) this.registry.set('world', 0);
        addJungle(this);
        const levels = setupExpedition(this);
        if (this.registry.get('page') === 'options') return;
        const { width, height } = this.scale.gameSize;
        const cssWidth = this.game.canvas.clientWidth;
        const cols = Phaser.Math.Clamp(Math.floor(cssWidth / 166), 2, 6);
        const scale = width / (cols * 230);
        const heading = Math.min(1.55, width / 740);
        const rowHeight = 108 * scale;
        const titleY = (levels ? 74 : 62) * width / cssWidth + 58 * heading;
        const firstY = titleY + 78 * heading + rowHeight / 2;
        const rows = Math.ceil(LEVELS.PRESETS.length / cols);
        const worldHeight = firstY + rows * rowHeight;
        this.cameras.main.setBounds(0, 0, width, Math.max(height, worldHeight)).setScroll(0, 0);
        const resize = () => {
            if (this.scale.width !== width || this.scale.height !== height || cssWidth !== this.game.canvas.clientWidth) {
                this.scene.restart();
            }
        };
        this.scale.on('resize', resize);
        this.events.once('shutdown', () => this.scale.off('resize', resize));
        const fontFamily = FamilyV2.fontFamily;
        this.add.image(width / 2 - 267 * heading, titleY, 'mono-idle').setScale(1.15 * heading);
        this.add.image(width / 2 + 270 * heading, titleY, ASSETS.TEXTURE_BANANA).setScale(1.6 * heading);
        this.add.text(width / 2, titleY, 'Banana Party', {
            fontFamily, fontSize:`${53 * heading}px`, fill:'#ffec78', stroke:'#153e37', strokeThickness:9,
            shadow:{offsetY:5,color:'#0c302e',fill:true,stroke:true}
        }).setOrigin(0.5);

        if (!levels) return;
        this.levelButtons = LEVELS.PRESETS.map((level, i) => {
            const x = width / 2 + (i % cols - (cols - 1) / 2) * 220 * scale;
            const y = firstY + Math.floor(i / cols) * rowHeight;
            const bg = this.add.graphics().setPosition(x, y).setScale(scale);
            const paint = active => {
                bg.clear();
                bg.fillStyle(0x072e31, 0.85).fillRoundedRect(-99, -38, 198, 86, 23);
                bg.fillStyle(active ? 0xffdf73 : 0xfff4cf).fillRoundedRect(-99, -43, 198, 84, 23);
                bg.fillStyle(active ? 0x176353 : 0x0e4644).fillRoundedRect(-95, -39, 190, 76, 19);
                bg.fillStyle(LEVELS.LEVEL_COLORS[i % LEVELS.LEVEL_COLORS.length].grass).fillCircle(-74,0,8);
            };
            paint(false);
            const text = this.add.text(x+9 * scale, y, `Nivel ${i+1}`, {
                fontFamily, fontSize:`${31 * scale}px`, fill:'#fff9d9'
            }).setOrigin(0.5);
            const zone = this.add.zone(x, y, 200 * scale, 90 * scale).setInteractive({useHandCursor:true});
            zone.on('pointerover', () => paint(true));
            zone.on('pointerout', () => paint(false));
            zone.on('pointerup', pointer => {
                if (pointer.getDistance() > 12 || Math.abs(pointer.downY + this.cameras.main.scrollY - y) > 45 * scale) return;
                launchMission(this, i+1);
            });
            return {bg, text, zone};
        });
        const scroll = dy => {
            const camera = this.cameras.main;
            camera.scrollY = Phaser.Math.Clamp(camera.scrollY + dy, 0, Math.max(0, worldHeight - height));
        };
        this.input.on('wheel', (pointer, objects, dx, dy) => scroll(dy * 0.5));
        this.input.on('pointermove', pointer => {
            if (pointer.isDown) scroll(pointer.prevPosition.y - pointer.y);
        });
    }
}
