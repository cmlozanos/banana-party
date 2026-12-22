// Compose in 800 × 600 coordinates. Counter-scale round details on tall or wide screens.
export function paintJungle(ctx, dark) {
    const color = (day, night) => dark ? night : day;
    const aspect = ctx.canvas.width / ctx.canvas.height / (800 / 600);
    const tau = Math.PI * 2;
    // Local seed keeps the landscape stable and never consumes gameplay randomness.
    let seed = 8317;
    function random() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    function stops(g, colors) {
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
        return g;
    }
    function vertical(y, bottom, ...colors) {
        return stops(ctx.createLinearGradient(0, y, 0, bottom), colors);
    }
    function path(d, fill, stroke, width = 1) {
        const p = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(p);
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke(p);
        }
    }
    function oval(x, y, w, h, fill) {
        const p = new Path2D();
        p.ellipse(x, y, w, h, 0, 0, tau);
        ctx.fillStyle = fill;
        ctx.fill(p);
    }
    function glow(x, y, r, tint) {
        oval(x, y, r, r, stops(ctx.createRadialGradient(x, y, 0, x, y, r), [tint, tint.slice(0, 7) + '00']));
    }
    function place(x, y, angle, sx, sy = sx) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(sx, sy);
    }
    function sparkle(x, y, r) {
        place(x, y, 0, r);
        path('M0 -1 Q.05 0 .8 0 Q.05 0 0 1 Q-.05 0 -.8 0 Q-.05 0 0 -1', '#fffce0');
        ctx.restore();
    }

    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = dark ? vertical(0, 440, '#101337', '#27376e', '#476ca0', '#96c3c6')
        : vertical(0, 410, '#1dbacf', '#74e5de', '#dcf8cf', '#fff0af');
    ctx.fillRect(0, 0, 800, 600);
    glow(584, 108, 280, color('#fff9a9ee', '#a3cfff55'));
    if (dark) {
        for (let i = 0; i < 154; i++) {
            const x = random() * 800, y = random() * 234;
            if (i % 13 === 0) sparkle(x, y, 3 + random() * 4);
            else oval(x, y, .4 + random(), .85, '#d5f8ffad');
        }
    }
    ctx.save();
    ctx.translate(584, 108);
    ctx.scale(1 / Math.sqrt(aspect), Math.sqrt(aspect));
    ctx.translate(-584, -108);
    glow(584, 108, 85, color('#fff8b9', '#c5e8ff99'));
    oval(584, 108, 37, 37, vertical(71, 145, '#ffffeb', color('#ffe994', '#b7ddff')));
    if (dark) {
        for (const [x,y,r] of [[568,100,8],[590,129,5],[574,114,3],[604,91,4]]) {
            oval(x, y, r, r, '#93bdeb45');
        }
    }
    ctx.restore();
    function cloud(x, y, scale) {
        place(x, y, 0, scale);
        path('M-131 3 Q-116 -4 -79 -5 Q-74 -21 -56 -17 Q-37 -61 -5 -32 Q6 -26 7 -15 Q28 -24 40 -7 Q85 -8 107 1 Q52 7 -131 3',
            vertical(-40, 6, color('#fffde5e0', '#8299d048'), color('#ffffea55', '#8795cd0c')));
        oval(39, 10, 49, 2, color('#fffdd999', '#adc4ff23'));
        ctx.restore();
    }
    cloud(228, 136, 1.1);
    cloud(671, 150, .93);
    cloud(379, 197, .7);

    // Limestone towers: warm mist between successive, increasingly saturated planes.
    seed = 9421;
    function peak(x, y, w, h, base, light, haze) {
        place(x, y, 0, w / 100, h / 200);
        path('M-103 200 Q-66 161 -59 106 L-46 91 Q-40 78 -34 38 L-26 30 L-20 11 Q-10 -5 5 1 Q24 2 31 36 L43 43 L57 117 Q74 175 108 200Z',
            vertical(0, 200, base, haze));
        path('M-7 2 Q24 -4 31 36 L43 43 L57 117 L72 161 L35 117 L23 65 L19 96 L9 28 L1 51Z',
            vertical(0, 145, light, light + '00'));
        // Small tree crowns sit on the rock ledges, fading into the valley fog.
        for (const [u,v] of [[-20,12],[-31,40],[28,37],[-47,92],[51,109]]) {
            for (let i = 0; i < 7; i++) {
                const offset = i * 2.8 - 8;
                oval(u+offset, v+Math.abs(offset)*.32, 3+random()*3, 2+random()*4, base+'88');
            }
        }
        ctx.restore();
    }
    const mist = color('#d6f4cc', '#688eb0');
    for (const [x,y,w] of [[310,172,108],[469,142,103],[399,215,76],[537,204,112]]) {
        peak(x, y, w, 395-y, color('#84cebf','#405d93'), color('#bcf0cb','#7190be'), mist);
    }
    peak(234, 104, 135, 319, color('#52afab','#283e77'), color('#9ae3bc','#5478a5'), mist);
    peak(646, 170, 156, 265, color('#42a8a3','#263d76'), color('#9adfbb','#4e76a4'), mist);
    peak(332, 260, 150, 176, color('#66bb9b','#37628c'), color('#99deb0','#46749c'), mist);
    peak(514, 239, 115, 182, color('#58b49d','#305780'), color('#afedb2','#5284a4'), mist);
    ctx.fillStyle = vertical(263, 430, mist+'00', mist+'ee');
    ctx.fillRect(0, 263, 800, 167);
    if (!dark) {
        path('M551 116 L595 119 L350 426 L192 426Z M621 134 L650 132 L526 385 L471 391Z',
            vertical(120, 407, '#fffbd53d', '#fffbd500'));
    }
    const water = color('#a0ead1','#448ca4');
    ctx.fillStyle = vertical(421, 590, mist, water, color('#24b4ac','#19547c'), color('#107c7f','#102d59'));
    ctx.fillRect(0, 421, 800, 179);
    for (let i = 0; i < 120; i++) {
        const x = random()*800, y = 432 + random()*158;
        oval(x, y, random()*33+3, .4+random(), color('#f4fff64a','#acf3ff27'));
    }

    function bushes(x, y, reach, slope, r, fill, rim) {
        for (let i = 0; i <= reach; i += r * .65) {
            const top = y + i*slope + random()*r*.65;
            const radius = r*(.55+random()*.68);
            oval(x+i, top, radius, radius*.86, fill);
            oval(x+i+radius*.18, top-radius*.54, radius*.62, radius*.33, rim);
        }
    }
    function falls(x, y, w, h) {
        place(x, y, 0, w/40, h/170);
        path('M-2 0 Q17 -4 38 0 C52 18 33 91 55 170 H-5 C13 98 9 13 -2 0',
            vertical(0,170,color('#eefff1','#9adbff'),color('#73deda','#418dbc'),color('#e9fff1','#a8e4ff')));
        for (let i = 0; i < 12; i++) {
            const u = 1+i*3, length = 48+random()*118;
            path(`M${u} 0 Q${u+10} 5 ${u+6} ${length}`, null, color('#ffffff97','#d4fcff8c'), i%4 ? 1 : 3);
        }
        ctx.restore();
        oval(x+w/2,y+h+4,w*1.7,7,color('#dffff1','#7ed3e2'));
        for (let i=0; i<24; i++) {
            const u = x+w/2+(random()-.5)*w*2.6, v = y+h-random()*10;
            oval(u,v,random()*11+3,random()*9+3,color('#f4ffef99','#c3faff80'));
            oval(u,v-random()*20,1.4,1.6,'#dcffff9c');
        }
        glow(x+w/2, y+h-7, 72, color('#e8ffecb0','#96e6ff85'));
    }
    function bluff(x, y, scale, side) {
        place(x, y, 0, scale*side, scale);
        const rock = color('#297f7b','#223965');
        path('M-40 0 L105 -65 L174 -14 L248 0 L259 43 L249 77 L269 89 L278 143 L325 181 L-40 181Z',
            vertical(0,181,rock,color('#79c3a2','#40799a')));
        path('M221 0 L246 4 L257 42 L248 76 L266 91 L277 143 L257 132 L246 99 L236 111 L233 51 L215 69Z M124 0 L158 0 L145 121 L129 89Z', color('#aff1ad45','#8aaff336'));
        const canopy = color('#217b60','#153761');
        bushes(-5,-77,177,.34,27,canopy,color('#58af61','#236174'));
        bushes(140,-16,105,.12,14,canopy,color('#7ccf62','#329488'));
        bushes(230,81,35,.12,10,canopy,color('#60af5c','#278079'));
        falls(173,0,39,177);
        falls(150,2,10,175);
        bushes(-20,111,142,.42,26,color('#258461','#154460'),color('#60bb62','#297b80'));
        bushes(235,156,84,.24,15,color('#459d7f','#2f6680'),color('#84c589','#448699'));
        ctx.restore();
    }
    bluff(0,270,1,1);
    bluff(800,328,.78,-1);
    ctx.fillStyle = vertical(397,473, mist+'00', mist+'7a', mist+'00');
    ctx.fillRect(0,397,800,76);
    for (let i=0; i<32; i++) {
        const y = 438 + random()*119;
        oval(552-(y-438)*.49+random()*46, y, 3+random()*16, .9, color('#fffac882','#bdf3ff54'));
    }
    // Near banks curve away from the open water in the middle.
    for (const side of [1,-1]) {
        place(side===1 ? 0 : 800,0,0,side,1);
        path('M0 364 Q133 408 168 463 Q229 478 315 481 C243 491 127 486 0 536Z',
            vertical(389,510,color('#075951','#0b2646'),color('#18916c','#145170')));
        bushes(-5,360,147,.58,32,color('#08634f','#0e3350'),color('#26975b','#106071'));
        bushes(119,437,130,.29,16,color('#188061','#114460'),color('#52ad59','#218278'));
        path('M0 493 Q206 473 300 482 Q187 486 0 517Z',color('#075952','#102d4d'));
        ctx.restore();
    }

    // Split banana blades. Local x follows the midrib; the two faces catch different light.
    const leaves = dark ? [
        ['#0b1837','#114563','#177883','#54babb'],
        ['#091935','#154458','#268e86','#89ddbe'],
        ['#071432','#112e57','#345886','#6290c2']
    ] : [
        ['#043c40','#087462','#3aa744','#c3e846'],
        ['#063e39','#258233','#7eca32','#e4fa72'],
        ['#032e3b','#065655','#109079','#62dc94']
    ];
    function blade(x,y,angle,length,spread,tone) {
        place(x,y,angle,length/160,spread);
        const [deep,base,light,edge] = leaves[tone];
        const outline = 'M0 0 Q9 -33 40 -41 L49 -25 L45 -42 Q76 -49 102 -34 L92 -25 L107 -32 Q146 -14 160 21 Q141 10 124 14 L112 6 L117 15 Q99 20 79 22 L66 3 L72 23 Q18 34 0 0Z';
        const p = new Path2D(outline);
        path(outline,vertical(-46,26,edge,light,base,deep),deep,1.7);
        ctx.save();
        ctx.clip(p);
        path('M0 0 Q76 -37 160 21 L135 48 H0Z',vertical(-13,27,base,deep));
        for(let i=15;i<140;i+=10) {
            const v = i*(.00371*i-.4625);
            path(`M${i} ${v} q-1 -13 18 -40 M${i} ${v} q4 14 29 36`,null,edge+'40',1.5);
        }
        path('M-7 4 Q74 -40 156 19 Q74 -33 -7 9Z',edge);
        path('M2 -9 Q34 -57 92 -36 Q38 -43 2 -9',edge+'9c');
        ctx.restore();
        ctx.restore();
    }
    function vine(x,depth,bend) {
        const d=`M${x} -14 C${x+bend} 75 ${x-bend} ${depth-62} ${x} ${depth} q15 31 28 7 q8 -17 -6 -16 q-9 1 -5 9`;
        path(d,null,color('#28442a','#081b3a'),7);
        path(d,null,color('#839e32','#226379'),3);
        for(let i=1;i<=5;i++) {
            const t=i/6, a=1-t;
            const u=x+3*t*a*(1-2*t)*bend;
            const v=-14*a*a*a+225*a*a*t+3*a*t*t*(depth-62)+depth*t*t*t;
            place(u,v,i%2 ? .83 : 2.36, .68+random()*.52);
            path('M0 0 Q0 -21 33 1 Q8 15 0 0Z',vertical(-10,8,leaves[1][3],leaves[0][1]),leaves[0][0],1.4);
            path('M0 0 Q9 -4 24 0',null,leaves[1][3],1.3);
            ctx.restore();
        }
    }
    function hibiscus(x,y,scale,angle,warm) {
        place(x,y,0,scale / Math.sqrt(aspect),scale * Math.sqrt(aspect));
        ctx.rotate(angle);
        for(let i=0;i<5;i++) {
            ctx.rotate(tau/5);
            const petal = warm ? vertical(-35,0,'#fff694','#ffab25','#df392b')
                : vertical(-35,0,color('#ffb783','#ffa0bb'),'#ff405e','#a10f53');
            path('M0 2 C-9 -3 -27 -23 -15 -31 Q-9 -38 -2 -34 Q8 -40 14 -30 Q24 -17 0 2',petal,'#97174c70',1);
            path('M-1 -4 Q-11 -16 -9 -28 M1 -4 L5 -24',null,'#ffedd95e',1.6);
            path('M-14 -29 Q-11 -34 -5 -32',null,'#fff7cebd',2);
        }
        oval(0,0,7,7,'#93133e');
        path('M0 0 Q17 -4 22 -19',null,'#ffca45',3);
        for (const [u,v] of [[21,-14],[17,-18],[24,-21],[27,-15],[23,-10]]) oval(u,v,2.6,2.6,'#fff398');
        ctx.restore();
    }

    // Frame the vista without placing high-contrast silhouettes in the jump lane.
    for (const side of [1,-1]) {
        place(side===1 ? 0 : 800,0,0,side,1);
        path('M-23 -20 H224 Q139 33 93 89 C23 178 43 293 87 379 L52 359 L109 518 L0 587Z',
            vertical(0,540,color('#143e36','#09152e'),leaves[2][0]));
        path('M33 350 Q-15 147 109 51 Q3 177 33 350',leaves[2][1]);
        path('M-18 43 Q69 258 178 -23 M43 -10 Q132 135 272 -19',null,leaves[0][0],5);
        vine(82,side===1 ? 317 : 262,47);
        vine(side===1 ? 143 : 158,side===1 ? 168 : 204,-56);
        blade(3,119,-.73,179,.93,2);
        blade(24,42,.23,111,.85,0);
        blade(47,-21,.52,167,.89,1);
        blade(114,-28,.23,side===1 ? 185 : 122,.93,0);
        blade(-12,18,1.14,155,1.04,0);
        blade(-14,237,.74,133,.76,2);
        blade(-11,393,-1.16,130,1.1,0);
        blade(-8,473,-.87,188,1,1);
        blade(7,504,-.38,175,1.12,0);
        blade(42,562,-1.11,162,.97,2);
        path('M-5 441 Q98 540 279 562 Q327 587 417 591 V610 H-5Z',leaves[2][0]);
        blade(122,589,-.32,183,.82,0);
        blade(36,618,-.74,197,1.08,1);
        blade(-10,516,.14,146,1.1,2);
        blade(167,616,-.17,184,.69,2);
        blade(15,610,-.26,165,.91,0);
        blade(305,616,-.21,120,.54,0);
        if (side===1) {
            hibiscus(48,465,1.04,-.5,false);
            hibiscus(91,490,.63,.23,true);
            hibiscus(93,56,.56,.12,true);
        } else {
            hibiscus(121,534,1.15,.31,false);
            hibiscus(70,557,.68,-.42,true);
            hibiscus(54,356,.76,-.24,true);
        }
        for(let i=0;i<23;i++) {
            const x=12+random()*186, y=265+random()*326;
            if (dark) glow(x,y,10,'#abff9f77');
            oval(x,y,1.6,1.6,color('#fffcabbe','#eaff9b'));
        }
        ctx.restore();
    }
    ctx.restore();
}
