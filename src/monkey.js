// Original 80 × 100 texture. The caller owns the canvas and any horizontal flip.
export function paintMonkey(ctx, pose) {
    const run = pose === 'run1' || pose === 'run2';
    const jump = pose === 'jump', fall = pose === 'fall', land = pose === 'land';
    const front = pose === 'idle' || pose === 'blink';
    const drop = land ? 11 : run ? 3 : 0;
    const outline = '#422032', dark = '#291933';
    const gradient = (top, bottom, light, shade) => {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, light);
        g.addColorStop(1, shade);
        return g;
    };
    function paint(path, fill, stroke, width = 1.8) {
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(path);
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke(path);
        }
    }
    function oval(x, y, rx, ry, fill, stroke, angle = 0) {
        const path = new Path2D();
        path.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
        paint(path, fill, stroke);
    }
    function curve(d, fill, stroke, width) {
        paint(new Path2D(d), fill, stroke, width);
    }
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    const coat = gradient(49, 91, '#c3632e', '#753429');
    const paw = gradient(77, 99, '#ffd591', '#e68a54');
    const silk = gradient(49 + drop, 71 + drop, '#45fff1', '#009497');
    const tail = jump ? 'M35 77 C9 96 0 68 14 66 C24 64 22 76 15 74'
        : fall ? 'M34 79 C3 81 1 52 15 55 C26 59 16 69 13 63'
        : `M36 ${78 + drop} C8 99 -2 61 13 61 C25 61 20 74 13 70`;
    curve(tail, null, outline, 8.5);
    curve(tail, null, coat, 5);
    curve(tail, null, '#e49148', 1.2);

    // Endpoints are independent of the torso squash so the supporting toes stay planted.
    const feet = {
        run1: [[16, 86], [60, 94]], run2: [[48, 94], [27, 83]],
        jump: [[27, 94], [58, 80]], fall: [[25, 88], [54, 94]],
        land: [[24, 94], [57, 94]]
    }[pose] || [[28, 94], [52, 94]];
    const hands = {
        run1: [[15, 57], [66, 72]], run2: [[55, 72], [26, 59]],
        jump: [[15, 68], [72, 10]], fall: [[8, 42], [72, 49]],
        land: [[15, 90], [67, 90]]
    }[pose] || [[19, 79], [61, 79]];
    function limb(side, foot) {
        const [x, y] = (foot ? feet : hands)[side];
        const start = foot ? 33 + side * 14 : 27 + side * 26;
        const joint = foot ? 77 + drop * 0.55 : 62 + drop;
        const bend = foot ? 5 : side ? 4 : -4;
        const line = `M${start} ${joint} Q${(start+x)/2+bend} ${(joint+y)/2+3} ${x} ${foot ? y - 2 : y}`;
        curve(line, null, outline, foot ? 13 : 11);
        curve(line, null, side ? '#833b27' : coat, foot ? 9.5 : 7.5);
        oval(x, y, foot ? 9 : 5.7, foot ? 4.9 : 6, paw, outline);
        const toe = x + (front && !side ? -4 : 4);
        if (foot) {
            oval(toe, y - 1.4, 3.3, 1.6, '#ffe2a4');
            curve(`M${toe} ${y+1}v2`, null, '#ad5537', 1.2);
        } else {
            oval(x + (side ? -4 : 4), y - 2, 2.5, 3, '#ffcf89');
        }
    }
    limb(1, true);
    limb(0, true);
    if (pose !== 'run2') limb(1, false);
    const chest = 69 + drop * 0.72;
    oval(40, chest, 17 + Number(land)*3, land ? 14 : 19, coat, outline);
    oval(front ? 40 : 44, chest + 2, 11, land ? 9 : 13, paw);
    if (pose === 'run2') limb(1, false);
    limb(0, false);

    ctx.translate(front ? 0 : 2, drop);
    const ribbon = fall ? 'M27 57 Q10 52 5 40 L5 53 L1 56 Q11 65 28 62Z'
        : run || jump ? 'M28 56 Q15 60 2 51 L6 59 L1 63 Q16 68 29 61Z'
        : 'M28 55 Q18 57 17 70 L23 66 L26 72 Q31 66 32 58Z';
    curve(ribbon, silk, '#124052');
    curve('M23 51 Q40 57 56 51 L56 59 Q52 63 41 68 Q30 65 23 60Z', silk, '#124052');
    curve('M30 59 Q39 63 51 59', null, '#9effe8', 1.5);
    oval(25, 58, 5, 4.5, silk, '#124052');

    ctx.translate(40, jump ? 33 : 32);
    ctx.rotate(jump ? -0.13 : fall ? 0.09 : run ? 0.055 : 0);
    if (land) ctx.scale(1.01, 0.91);
    const fur = gradient(-26, 25, '#df8541', '#793325');
    const face = gradient(-14, 24, '#ffeab9', '#f6aa68');
    for (const side of [-1, 1]) {
        oval(side * 26, 2, 10, 11, fur, outline);
        oval(side * 26, 2, 6.7, 7.3, '#f59369', '#8f432c');
        oval(side * 26, 4, 3.8, 4, '#c15b45');
    }
    curve('M-26 3 C-29 -11 -19 -22 -9 -23 Q-14 -27 -17 -26 Q-9 -31 -2 -26 Q1 -31 10 -30 L6 -25 Q13 -27 18 -22 L12 -21 C26 -16 29 -3 26 7 L29 11 L25 11 Q19 26 0 26 Q-19 26 -25 11 L-29 10Z', fur, outline);
    curve('M-19 -13 Q-14 -20 -5 -20 M-2 -23 L3 -26', null, '#ffc270', 2.2);
    ctx.translate(front ? 0 : 4, 0);
    curve('M0 -9 C-13 -23 -27 -4 -19 9 C-25 15 -13 24 0 24 C14 24 24 16 19 9 C26 -6 11 -22 0 -9Z', face);
    for (const side of [-1, 1]) {
        const x = side * 9;
        oval(side * 15, 10, 4, 2.4, '#ed8362');
        curve(`M${x-4} -9 q4 ${fall ? -5 : -3} 8 ${-side}`, null, outline, 2);
        if (pose === 'blink' || land) {
            curve(`M${x-5} 4 q5 ${land ? -6 : 6} 10 0`, null, dark, 2.6);
        } else {
            oval(x, 2, 6.5, 8, '#fffdf3');
            const gaze = x + (front ? 0 : 1.6);
            const y = jump ? 0 : fall ? 4 : 2;
            oval(gaze, y, 4.8, 6.3, dark);
            oval(gaze, y + 3.6, 3, 1.7, '#965036');
            oval(gaze - 1.5, y - 2.4, 1.8, 2, '#fff');
            oval(gaze + 2, y + 1, 0.85, 0.9, '#fff');
        }
    }
    oval(0, 13.5, 12, 8.7, '#ffda99');
    curve('M-4 9 C-4 6 4 6 4 9 Q0 14 -4 9', outline);
    if (fall) {
        oval(0, 16.5, 3.3, 3.9, dark);
    } else {
        curve('M-8 13 Q0 16 8 12 C6 22 -5 23 -8 13Z', dark, dark, 1);
        curve('M-4 18 Q0 14 5 17 Q1 22 -4 18', '#ff7073');
        curve('M-5 14 Q0 15 5 13.6 Q1 18 -5 14', '#fffaf0');
    }
    ctx.restore();
}
