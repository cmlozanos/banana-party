// Track each finger separately: the last direction wins until it is released.
export const touchInput = { left: false, right: false, jump: false };
const controlPointers = new Map();
const controlButtons = document.querySelectorAll('[data-control]');
function syncControls() {
    let direction = null;
    for (const action of controlPointers.values()) {
        if (action !== 'jump') direction = action;
    }
    touchInput.left = direction === 'left';
    touchInput.right = direction === 'right';
    for (const button of controlButtons) {
        const action = button.dataset.control;
        const held = action === 'jump' ? Array.from(controlPointers.values()).includes(action) : action === direction;
        button.classList.toggle('pressed', held);
    }
}
export function clearControls() {
    controlPointers.clear();
    touchInput.jump = false;
    syncControls();
}
export function showControls(show) {
    clearControls();
    document.getElementById('touch-controls').hidden = !show;
}
function hold(id, action) {
    controlPointers.delete(id);
    controlPointers.set(id, action);
    if (action === 'jump') touchInput.jump = true;
    syncControls();
}
function releaseControl(event) {
    const action = controlPointers.get(event.pointerId);
    if (!controlPointers.delete(event.pointerId)) return;
    // Keep quick taps until Phaser consumes them, but not cancelled jumps.
    syncControls();
    if (action === 'jump' && event.type !== 'pointerup' && !Array.from(controlPointers.values()).includes('jump')) touchInput.jump = false;
}
controlButtons.forEach(button => {
    button.addEventListener('pointerdown', event => {
        if (event.button > 0) return;
        event.preventDefault();
        hold(event.pointerId, button.dataset.control);
        try { button.setPointerCapture(event.pointerId); } catch (_) { /* Window handles release too. */ }
    });
    button.addEventListener('lostpointercapture', releaseControl);
});
window.addEventListener('pointermove', event => {
    const current = controlPointers.get(event.pointerId);
    if (!current || current === 'jump') return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const next = target && target.dataset.control;
    if (next !== current && (next === 'left' || next === 'right')) hold(event.pointerId, next);
}, true);
window.addEventListener('pointerup', releaseControl, true);
window.addEventListener('pointercancel', releaseControl, true);
window.addEventListener('pagehide', clearControls);
