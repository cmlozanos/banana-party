import { WORLD } from './constants.js';

// Keep the school lettering at CSS resolution, outside the scrolling playfield.
export class UIManager {
    constructor(scene) {
        const hud = document.getElementById('mission');
        const levels = document.getElementById('levels');
        const open = () => scene.scene.start('LevelSelectMenu');
        levels.addEventListener('click', open);
        hud.hidden = false;
        this.height = document.getElementById('altitude');
        this.count = document.getElementById('fruit');
        this.level = document.getElementById('stage');
        this.updateHeight(0);
        this.updateBananaCount(scene.bananasCollected);
        scene.events.once('shutdown', () => {
            hud.hidden = true;
            levels.removeEventListener('click', open);
        });
    }

    updateBananaCount(count) { this.count.textContent = count; }

    updateHeight(pixels) {
        const text = `${Math.floor(pixels / WORLD.METERS_DIVISOR)} m`;
        if (this.height.textContent !== text) this.height.textContent = text;
    }

    updateLevel(level) { this.level.textContent = `Nivel ${level}`; }
}
