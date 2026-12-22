// Compose in 800 × 600 coordinates. Counter-scale round details on tall or wide screens.
export function paintJungle(ctx, dark, world = 0) {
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

    function rect(x,y,w,h,fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(x,y,w,h);
    }
    function line(d,stroke,width=2) {
        path(d,null,stroke,width);
    }
    // Keep focal props inside the side margins even on narrow portrait canvases.
    function prop(x,y,angle,scale) {
        const width = Math.min(1.06, 1 / Math.sqrt(aspect));
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(scale * width, scale * Math.min(1.1, aspect * width));
        ctx.rotate(angle);
    }
    function stars(count) {
        for (let i=0; i<count; i++) {
            const x=random()*800, y=random()*(world===3 ? 600 : 310);
            if (i%13===0) sparkle(x,y,3+random()*4);
            else oval(x,y,random()+.35,.9,'#e5fdff99');
        }
    }
    function sky(day,night,x,y,r) {
        const tones = color(day,night);
        rect(0,0,800,600,vertical(0,465,...tones));
        if (dark) stars(129);
        seed = 9241;
        if (!r) return;
        const root = Math.sqrt(aspect);
        place(x,y,0,1/root,root);
        glow(0,0,r*4,color('#fffbc0c9','#b4eaff63'));
        glow(0,0,r*1.6,color('#fffcd8b5','#b4eaff84'));
        oval(0,0,r,r,vertical(-r,r,'#fffdea',color('#ffe181','#b0ddff')));
        if (dark) {
            oval(-r*.4,-r*.3,r*.19,r*.19,'#7aa5e848');
            oval(r*.3,r*.46,r*.13,r*.13,'#7aa5e848');
        }
        ctx.restore();
    }
    function clouds(y) {
        for (const [x,dy,s] of [[89,0,1],[315,52,.56],[600,19,.7],[767,84,1.2]]) {
            place(x,y+dy,0,s);
            path('M-146 3 Q-119 -7 -71 -8 Q-61 -32 -42 -24 C-29 -64 21 -60 25 -23 Q54 -32 68 -9 Q109 -9 139 0 Q25 12 -146 3',
                vertical(-51,7,color('#fffff3d4','#c0cdff45'),color('#fffde84a','#aba7ff0a')));
            oval(25,14,57,2,color('#fffce572','#eeeeff21'));
            ctx.restore();
        }
    }
    function water(y,top,bottom) {
        rect(0,y,800,600-y,vertical(y,600,top,bottom));
        for (let i=0; i<158; i++) {
            const v=random();
            oval(random()*800,y+v*(600-y),4+random()*35, .5+v*1.6, i%3 ? '#ffffff35' : '#18235919');
        }
    }
    function palm(x,y,s) {
        place(x,y,0,s,Math.abs(s));
        path('M-14 0 Q-1 -72 -25 -158 L-15 -162 Q11 -94 15 0Z',vertical(-155,0,color('#9d592c','#423657'),color('#643123','#171a39')));
        for(let i=0;i<8;i++) line(`M${-8-i*i*.22} ${-i*17-12} l18 -6`, '#ffda754e',4);
        for(const [a,l] of [[-2.92,87],[-2.38,90],[-.73,95],[-.2,111],[.6,92],[2.31,85]]) {
            blade(-20,-152,a,l,.56,a>0 ? 0 : 1);
        }
        for(const [u,v] of [[-27,-145],[-14,-144],[-21,-134]]) oval(u,v,9,10,vertical(v-9,v+8,'#bd8140','#4a2730'));
        ctx.restore();
    }
    function eye(x,y,r) {
        oval(x,y,r,r*1.19,'#172442');
        oval(x-r*.29,y-r*.45,r*.37,r*.37,'#ffffff');
    }
    function pirate() {
        sky(['#18afcf','#78e0e0','#fff6bc'],['#151244','#343c86','#d98a89'],608,119,45);
        clouds(148);
        path('M0 371 L0 279 Q64 207 125 270 T213 297 Q268 277 316 359 L441 370 Q540 350 567 292 Q610 240 658 289 Q725 178 800 236 V390Z',
            vertical(226,372,color('#43a6a6','#393d7b'),color('#adeac9','#9a7598')));
        water(363,color('#65dbda','#5372aa'),color('#066b86','#122d5b'));
        for(let i=0;i<35;i++) oval(608+random()*72-36,364+random()*124,random()*28,1.4,'#ffface71');
        for(const [x,y] of [[214,90],[249,111],[146,103]]) line(`M${x} ${y} q10 -3 17 6 q5 -10 16 -11`,color('#236379','#a1b4d5'),3);
        // Two-masted little corsair with a striped foresail and a crossed-oars pennant.
        prop(143,390,-.045,1);
        const wood=color('#743624','#341e37'), sail=color('#fff7d2','#b5bee7');
        oval(0,17,137,10,'#11365755');
        line('M-95 -38 L-30 -216 L91 -28 L52 -156 L-97 -42',wood,2);
        line('M-30 -218 V-35 M52 -164 V-31 M62 -33 L138 -80',wood,7);
        path('M-30 -217 Q-57 -234 -95 -214 L-85 -199 L-96 -182 Q-53 -200 -30 -185Z','#382741');
        line('M-69 -213 l21 15 M-68 -198 l20 -16','#fffad3',4);
        path('M-29 -180 Q-108 -152 -103 -83 Q-58 -104 -18 -85 Q-51 -133 -29 -180Z',sail,wood,3);
        path('M-30 -177 Q17 -136 24 -91 Q3 -102 -17 -90 Q-32 -122 -30 -177Z','#e45240');
        path('M50 -147 Q28 -91 14 -54 Q62 -74 105 -53 Q100 -104 50 -147Z',sail,wood,3);
        path('M41 -120 Q63 -126 82 -106 L94 -85 Q64 -106 34 -100Z M28 -82 Q66 -93 99 -74 L104 -56 Q55 -74 18 -56Z','#e34e3c');
        path('M-109 -59 L-61 -55 L-48 -37 L118 -49 Q99 -7 68 7 Q13 22 -79 4Z',vertical(-54,14,'#d18a3a',wood),wood,4);
        line('M-104 -49 L-67 -47 L-54 -29 L110 -41 M-85 -5 Q5 13 86 -8','#ffbd47',5);
        for(let x=-68;x<86;x+=29) {
            oval(x,-17,8,8,'#ffca56');
            oval(x,-17,5,5,'#243752');
        }
        ctx.restore();
        palm(759,489,-1.16);
        palm(649,479,.49);
        path('M444 600 Q509 482 643 466 Q729 441 800 465 V600Z',vertical(461,600,color('#fff1a1','#b58f9a'),color('#e19136','#54436c')));
        oval(669,550,109,18,'#602e4245');
        prop(663,515,.08,1);
        path('M-67 -21 V-54 Q-64 -94 -28 -92 H38 Q70 -92 70 -54 V-19Z',vertical(-91,-20,'#dd8d3b','#6e2b20'),'#452138',5);
        const trim=vertical(-91,37,'#ffec81','#ef9720','#ffcf45');
        path('M-67 -22 H70 L62 32 H-58Z','#8e4125','#452138',5);
        line('M-47 0 H53 M-44 16 H51','#592338',4);
        line('M-40 -88 L-33 29 M39 -88 L34 29 M-65 -24 H69 M-57 31 H60',trim,10);
        rect(-13,-31,26,29,'#ffd454');
        oval(0,-19,5,6,'#442232');
        rect(-2,-18,4,10,'#442232');
        for(let i=0;i<13;i++) oval(-107+random()*153,39+random()*17,10,4,'#ffe464');
        sparkle(-55,-73,12);
        sparkle(41,-22,10);
        ctx.restore();
        blade(-10,599,-1.16,168,.99,0);
        blade(-9,590,-.48,193,1.14,1);
        blade(21,614,-.24,189,.9,2);
        blade(811,594,-2.06,133,.68,2);
    }

    function dinosaurs() {
        sky(['#68c2b5','#d6ec99','#ffdb89'],['#1b224f','#346278','#7bb68f'],191,111,46);
        clouds(127);
        path('M0 438 V234 L88 165 L157 271 L210 232 L358 392 Q486 367 582 174 L661 174 Q727 304 800 318 V438Z',
            vertical(169,438,color('#68a18a','#30446e'),color('#c7d997','#56878c')));
        path('M582 174 H661 L690 219 L646 191 L623 230 L612 201 L561 223Z',color('#fb9951','#ff7853'));
        for(let i=0;i<7;i++) oval(622+i*11,152-22*i,17+i*6,14+i*4,color('#fff9daa1','#ab9ac74d'));
        for(const [x,y,k] of [[279,148,.9],[357,116,.53],[481,174,.66]]) {
            place(x,y,0,k);
            path('M-58 -20 Q-14 -24 0 -4 L13 -13 L25 -10 L13 -7 L8 -2 Q25 -6 51 -31 Q40 -7 22 1 L32 7 L4 5 L-15 15 L-9 3 Q-25 -6 -42 3Z',color('#397468','#233958'));
            ctx.restore();
        }
        water(415,color('#92cf88','#498783'),color('#267153','#133856'));
        // A long-necked parent peeks over the fern bank.
        const skin=vertical(185,501,color('#b9de52','#58b59a'),color('#369d65','#246282'),color('#156360','#182b56'));
        path('M-10 385 Q38 361 89 389 C128 334 48 197 126 183 Q154 176 166 193 C218 182 215 241 168 236 L137 233 C122 286 201 394 165 480 H-10Z',skin,'#145256',4);
        path('M138 226 Q170 240 198 222 Q188 244 141 235 C140 297 210 419 155 487 L127 473 C172 400 99 246 138 226',color('#f1e584','#96d6b0'));
        for(const [x,y] of [[125,183],[109,192],[99,208]]) {
            path(`M${x} ${y} l-12 -14 21 8Z`, '#ffab41','#145256',2);
        }
        eye(144,201,7);
        oval(191,207,3,3,'#265343');
        line('M166 216 Q176 229 199 217','#295141',3);
        for(let i=0;i<7;i++) oval(96+Math.sin(i*.8)*9,235+30*i,7,10,'#134f5766');
        const egg=vertical(-58,43,'#fff7c9','#efb674');
        for (const [x,y] of [[629,476],[726,447],[698,488]]) {
            place(x,y,.2,1);
            path('M0 -58 C34 -58 72 41 0 43 C-72 41 -34 -58 0 -58Z',egg,'#80504d',3);
            for(const [u,v,r] of [[0,-28,10],[-18,13,8],[21,6,6],[7,26,5]]) oval(u,v,r,r,'#5a9982');
            ctx.restore();
        }
        for(const side of [1,-1]) {
            place(side===1?0:800,0,0,side,1);
            blade(-15,12,.08,199,1,0);
            blade(-10,1,1.13,158,1,2);
            blade(-16,509,-1.2,165,.9,1);
            blade(-8,546,-.42,side===1 ? 184 : 96,1.1,2);
            blade(0,568,-.07,224,1.2,0);
            blade(121,619,-.26,192,.85,1);
            ctx.restore();
        }
    }

    function castle() {
        sky(['#887ae1','#f5b7d9','#fff3bb'],['#191642','#4d3981','#d9749a'],564,126,60);
        clouds(181);
        for(let j=0;j<3;j++) {
            const y=370+j*80;
            path(`M0 ${y} q140 -125 302 -21 t276 0 t240 -41 V600 H0Z`,
                vertical(y-93,y+128,color(['#ae86bd','#896db3','#544989'][j],['#613f83','#392e69','#231e51'][j]),color('#f2c3cc','#996ca0')));
        }
        const stone=vertical(138,494,color('#fff6e7','#bdacd6'),color('#ab8dba','#594e94'),color('#665385','#332b66'));
        function tower(x,y,w) {
            place(x,y,0,w);
            rect(-36,0,72,318,stone);
            rect(8,0,28,318,'#41255c3d');
            rect(-40,1,80,18,'#55316468');
            path('M-49 0 Q-17 -35 0 -100 Q17 -36 49 0 Q0 12 -49 0',vertical(-100,5,'#f97ba5','#993a88','#49226b'),'#4a255f',3);
            path('M0 -90 L-5 -7 L-34 -5Z','#ffb3ac4d');
            line('M-49 1 Q0 12 49 1 M0 -95 V-130','#ffd66e',4);
            path('M1 -130 Q24 -146 50 -124 Q35 -128 1 -108Z','#ff5365');
            for(let i=0;i<3;i++) {
                const v=45+i*74;
                path(`M-18 ${v} q9 -25 18 0 v26 h-18Z`,'#45235b','#ffe3ac',3);
                rect(-14,v,10,23,'#ffcc57');
                glow(-9,v+9,31,'#ffba517a');
                rect(9,v+33,17,7,'#fde6e554');
            }
            ctx.restore();
        }
        tower(130,217,1.13);
        tower(48,301,.87);
        tower(215,318,.72);
        rect(16,380,200,128,stone);
        for(let i=0;i<7;i++) rect(16+i*30,357,20,26,color('#c3a4c1','#8272ae'));
        path('M90 505 V449 Q124 393 157 449 V505Z','#472055','#ffd38a',6);
        path('M0 486 H225 L300 540 L332 600 H0Z M800 396 L724 421 L672 517 L545 600 H800Z',vertical(411,600,'#644689','#191940'));
        // Curled tail, bat-like wings and a little fire puff.
        prop(674,246,-.15,.98);
        const emerald=vertical(-86,91,'#8af5da','#1eaca7','#21477b');
        path('M-5 8 Q-31 -77 16 -116 Q15 -81 49 -63 L25 -59 L35 -25Z M11 12 Q51 -91 122 -78 Q83 -54 104 -9 Q68 -31 55 9Z', '#3565a3','#273163',5);
        line('M25 1 Q60 -48 102 -69 L59 -4 M-1 -5 Q-6 -61 11 -101 L22 -54','#66dccc',4);
        path('M-39 4 Q-38 40 10 19 Q67 -5 72 60 Q77 110 106 73 Q110 139 53 102 Q36 63 18 76 Q-64 115 -67 2Z',emerald,'#213566',4);
        path('M-58 16 Q-39 67 12 49 Q43 43 49 78 Q32 65 10 80 Q-47 100 -58 16','#ffe695');
        path('M-79 -32 L-85 -67 L-60 -43 L-33 -48 L-7 -74 L-16 -34 Q14 4 -36 18 Q-117 32 -111 -9 Q-107 -21 -87 -17Z',emerald,'#213566',4);
        eye(-65,-17,7);
        oval(-101,-5,3,3,'#102f59');
        line('M-106 6 Q-82 15 -73 4','#15335f',3);
        path('M-113 7 Q-136 -19 -163 -5 L-151 2 L-183 13 Q-153 35 -113 7','#ff6d38');
        path('M-114 7 L-151 4 L-140 11 L-165 13 Q-140 23 -114 7','#fff195');
        ctx.restore();
        for(let i=0;i<36;i++) sparkle(random()*800,492+random()*108,1+random()*5);
    }

    function space() {
        sky(['#262777','#6752b7','#cc77b2'],['#080e2f','#231c61','#513983']);
        stars(208);
        glow(50,44,343,'#38def486');
        glow(745,389,295,'#ff589950');
        function planet(x,y,r,ring,colors) {
            place(x,y,0,1/Math.sqrt(aspect),Math.sqrt(aspect));
            ctx.rotate(-.31);
            ctx.scale(r/100,r/100);
            glow(0,0,145,colors[0]+'80');
            if(ring) oval(0,0,163,26,'#f4cafa99');
            ctx.save();
            const sphere=new Path2D();
            sphere.arc(0,0,100,0,tau);
            ctx.clip(sphere);
            rect(-100,-100,200,200,vertical(-100,100,...colors));
            for(let i=-86;i<99;i+=24) line(`M-110 ${i} q110 31 220 -2`,i%3 ? '#ffe8a96e':'#54258451',5+random()*10);
            oval(0,0,100,100,stops(ctx.createRadialGradient(-43,-54,23,-43,-54,160),['#fff5d654','#67418600','#161344ed']));
            ctx.restore();
            if(ring) {
                line('M-155 -2 C-141 39 141 39 155 -2','#ffe0ae',13);
                line('M-169 -2 C-146 54 148 54 169 -3','#fffbcd',3);
            }
            ctx.restore();
        }
        planet(135,163,89,true,['#fff3a7','#fb865e','#a34ca2']);
        planet(665,340,62,false,['#b2ffef','#31c4f5','#3941ae']);
        planet(90,481,25,false,['#ffc5fb','#d64bad','#602d9b']);
        for(const [x,y] of [[451,81],[756,202],[312,365]]) {
            line(`M${x} ${y} l80 -36`,'#b3efff64',2);
            sparkle(x,y,7);
        }
        prop(658,139,.64,.84);
        path('M-19 42 Q-36 77 0 132 Q34 72 19 42Z','#ff8235');
        path('M-11 43 L0 104 L13 42Z','#fff58d');
        path('M-22 -4 Q-58 17 -48 73 L-14 45 H14 L49 73 Q58 17 22 -4','#f94862','#592667',4);
        path('M0 -98 Q-51 -41 -23 46 H23 Q52 -41 0 -98',vertical(-94,48,'#fffdeb','#c6efff','#849bd5'),'#463467',4);
        path('M0 -98 Q-17 -81 -25 -54 Q0 -47 25 -54 Q17 -81 0 -98','#ff4c59');
        oval(0,-14,21,21,'#544893');
        oval(0,-14,15,15,vertical(-29,1,'#74feff','#2c65cd'));
        oval(-6,-20,5,4,'#fff');
        ctx.restore();
        path('M-10 492 Q217 677 810 453 V610 H-10Z',vertical(462,600,'#c7aceb','#524c96','#29265f'),'#efd6ff',5);
        for(const [x,y,r] of [[59,554,32],[190,586,38],[669,552,56],[771,501,22],[512,588,17]]) {
            oval(x,y,r,r*.27,'#a493d8');
            oval(x,y-3,r*.9,r*.23,'#352b74');
        }
    }

    function desert() {
        sky(['#33badd','#ffde90','#ffab50'],['#101739','#553771','#f08068'],316,136,55);
        clouds(170);
        for(let i=0;i<4;i++) {
            const y=333+i*49;
            path(`M0 ${y} q165 -104 354 0 t446 -13 V600 H0Z`,vertical(y-64,y+90,color('#f3b957','#ad5980'),color('#d97830','#583263')));
        }
        function pyramid(x,y,s) {
            place(x,y,0,s);
            path('M-176 0 L0 -224 L148 -4 L-20 16Z',vertical(-224,12,color('#fff3a3','#ffa979'),color('#e5913c','#c3635d')));
            path('M0 -224 L148 -4 L-20 16Z',vertical(-224,0,color('#d47937','#753761'),color('#99412d','#41214e')));
            for(let i=1;i<=13;i++) {
                const v=-224+i*17;
                line(`M${-i*12.8} ${v} l${i*11.4} ${i} l${i*12.6} ${-i*1.3}`,'#6d273339',2);
                line(`M${-i*(i%2?8:5)} ${v} l5 -15`,'#7322333a');
            }
            path('M0 -224 L-29 -187 L-2 -183 L26 -185Z','#ffda60');
            sparkle(-5,-214,13);
            ctx.restore();
        }
        pyramid(248,351,.59);
        pyramid(112,415,1.13);
        pyramid(714,341,.75);
        path('M0 447 Q292 348 545 454 Q662 505 800 437 V600 H0Z',vertical(394,596,color('#ffe282','#e58765'),color('#ba4927','#67345a')));
        water(491,color('#41d1c4','#4789a3'),color('#118997','#272b61'));
        palm(731,505,-1.3);
        palm(616,495,-.69);
        path('M800 463 Q588 479 502 514 Q630 547 800 528Z M0 436 Q208 444 405 531 Q285 578 0 605Z',
            vertical(439,603,color('#ffe688','#ee926a'),color('#dc612f','#773560')));
        // Painted sandstone obelisk and eye motif.
        place(89,557,-.055,1);
        const stone=vertical(-202,0,color('#ffce6f','#c57474'),color('#b8552f','#5e304e'));
        path('M-42 0 L-28 -183 L0 -220 L30 -181 L45 0Z',stone,'#79353a',4);
        path('M0 -220 L30 -181 L45 0 H14Z','#5d22365e');
        path('M-29 -181 L0 -220 L30 -181Z','#ffd95e');
        for(let i=0;i<3;i++) {
            rect(-34-i*3,-161+i*58,68+i*6,9,'#19617a');
            rect(-34-i*3,-152+i*58,68+i*6,4,'#ffdd59');
        }
        path('M-26 -125 Q0 -150 26 -125 Q0 -102 -26 -125 M0 -85 L20 -68 L0 -53 L-20 -68Z','#ffdc64','#513052',3);
        oval(0,-126,10,10,'#127987');
        eye(0,-126,5);
        ctx.restore();
        for(let i=0;i<9;i++) oval(186+21*i,575-i*7+(i%2)*10,9-i*.46,4,'#672a3e55');
    }

    function ice() {
        sky(['#418cdd','#9be7ff','#ffefec'],['#11193f','#0e5684','#a197df'],580,139,36);
        for(let i=0;i<4;i++) {
            place(0,i*15,0,1);
            path('M0 0 Q220 208 371 88 T800 101 V246 Q550 58 374 169 T0 59Z',
                vertical(27,223,'#58ffd500',color('#ffffff36','#63ffc951'),'#cfffee00'));
            ctx.restore();
        }
        for(const [x,y,s] of [[297,216,.78],[563,253,.65],[127,117,1.18],[733,146,1.09]]) {
            place(x,y,0,s);
            path('M-200 286 L-91 116 L-68 105 L0 0 L53 99 L77 109 L170 285Z',
                vertical(0,283,color('#669ed7','#374d9e'),color('#d8f8ff','#7497d1')));
            path('M0 0 L53 99 L77 109 L170 285 L32 187 L12 115 L-18 141Z','#29398360');
            path('M-107 141 L-91 116 L-68 105 L0 0 L53 99 L77 109 L98 148 L43 111 L38 136 L-6 63 L-21 112 L-32 89Z',color('#f7ffff','#b8eaff'));
            ctx.restore();
        }
        water(397,color('#bcf6ff','#6397ce'),color('#328acf','#172c69'));
        for(const [x,y,s] of [[93,486,1.2],[706,533,1.04],[541,441,.31],[261,423,.37]]) {
            place(x,y,0,s);
            path('M-155 0 L-79 -35 L109 -27 L158 6 L125 41 L-53 61 L-147 40Z',vertical(0,60,'#61c8f3','#3560b7'));
            path('M-155 0 L-79 -35 L109 -27 L158 6 L39 32 L-86 22Z',color('#f5feff','#bddafd'));
            ctx.restore();
        }
        place(112,469,0,1);
        oval(0,0,100,18,'#4271b6');
        path('M-93 0 A93 93 0 0 1 93 0Z',vertical(-95,4,'#ffffff','#9adeff'));
        for(let i=1;i<4;i++) {
            const y=-i*22, w=Math.sqrt(93*93-y*y);
            line(`M${-w} ${y} H${w} M0 ${y} v21 M-43 ${y} v21 M43 ${y} v21`,'#609fd4',3);
        }
        path('M-11 6 V-17 A37 37 0 0 1 63 -17 V6Z','#eaffff','#6faddf',3);
        path('M2 6 V-16 A24 24 0 0 1 50 -16 V6Z',vertical(-40,6,'#733965','#ffac4a'));
        glow(24,0,50,'#ffca6caa');
        ctx.restore();
        for(const [x,y,a,s] of [[685,526,-.48,.73],[724,528,.13,1.17],[752,533,.64,.66],[34,615,.43,.7],[19,612,-.16,.89]]) {
            place(x,y,a,s);
            path('M-26 0 L-36 -129 L0 -195 L32 -134 L25 0Z',vertical(-193,0,'#e8ffff','#50d8ff','#6358cd'),'#c4fdff',3);
            path('M0 -195 L-7 -122 L25 0 L32 -134Z','#5532b35e');
            line('M-36 -129 L-7 -122 L32 -134 M-7 -122 L-3 0','#e3ffff',3);
            sparkle(-20,-135,11);
            ctx.restore();
        }
        for(let i=0;i<115;i++) oval(random()*800,random()*600,2,2,'#ffffff95');
    }

    function lava() {
        sky(['#6b365e','#ed6050','#ffb445'],['#120e31','#592045','#e44a33'],626,138,48);
        for(let i=0;i<19;i++) {
            const x=145+Math.sin(i*.43)*37-i*3, y=163-i*10;
            oval(x,y,38+i*3,25+i*2,vertical(y-40,y+30,color('#713858','#281738'),color('#f58258','#962b42')));
        }
        path('M0 371 L170 245 L295 359 L382 280 L496 373 L646 226 L693 230 L800 310 V525 H0Z',
            vertical(231,465,color('#ac4150','#66213e'),color('#ffa456','#f3492b')));
        glow(130,193,173,'#ff9a00');
        path('M-20 267 L93 169 L178 172 Q227 299 360 410 H-20Z',vertical(172,409,'#bf4242','#452142','#291633'));
        path('M-5 283 L93 169 L178 172 L226 264 L165 217 L180 307 L130 226 L99 250 L94 203Z','#ff6321');
        line('M55 218 L94 175 L172 175 L193 218 M135 189 L161 240 L146 276 L199 330 L173 352 L245 430','#ffce3d',12);
        line('M135 185 L161 240 L146 276 L199 330 L173 352 L245 430','#fff6a1',4);
        for(let i=0;i<15;i++) {
            const x=49+random()*185, y=77+random()*82;
            glow(x,y,13,'#ff7318');
            oval(x,y,3,5,'#fff57c');
        }
        water(407,'#ffad2c','#cd1e2e');
        path('M0 433 Q245 513 470 468 Q641 433 800 436 L800 600 H0Z','#47203b');
        path('M141 600 L257 557 L145 508 L320 537 L433 488 L378 551 L496 600Z M591 600 L617 533 L751 493 L677 541 L708 600Z','#ff6d13');
        for (const side of [1,-1]) {
            place(side===1?0:800,0,0,side,1);
            for(let i=0;i<5;i++) {
                const x=i*42, y=(side===1?371:264)+i*43+random()*39;
                rect(x-21,y,53,600-y,vertical(y,600,'#612544','#20162f'));
                rect(x+8,y,24,600-y,'#190d2c94');
                path(`M${x-21} ${y} l21 -12 32 8 -22 14Z`,'#ad4441','#fc8633',2);
                line(`M${x+5} ${y+9} l-15 30 14 11 -9 27`,'#ff6325',3);
            }
            ctx.restore();
        }
        for(let i=0;i<65;i++) {
            const x=random()*800, y=355+random()*245;
            glow(x,y,8,'#ff911b99');
            oval(x,y,1.5,2.8,'#ffec81');
        }
    }

    function robots() {
        sky(['#4978ce','#66dae7','#ffebbb'],['#171747','#40347b','#ff7290'],528,156,62);
        clouds(127);
        for(let j=0;j<2;j++) {
            for(let x=-8;x<800;x+=48) {
                const top=208+random()*115+Math.sin(x/800*Math.PI)*108+j*86;
                const wall=j ? color('#4875a2','#292960') : color('#69a8c6','#644889');
                rect(x,top,42,600-top,wall);
                rect(x+9,top-14,27,17,wall);
                rect(x+30,top,12,600-top,'#241d611f');
                for(let k=0;k<5;k++) rect(x+6,top+11+k*19,16,5,color('#b3edf6','#fca6bd'));
            }
        }
        line('M-10 352 Q112 294 221 422 T545 488 Q703 432 826 465',color('#36638c','#231c53'),22);
        line('M-10 352 Q112 294 221 422 T545 488 Q703 432 826 465','#66ffff',3);
        const metal=vertical(294,582,color('#9de8f2','#71a9da'),'#40558d','#24204b');
        for(const side of [1,-1]) {
            place(side===1?0:800,0,0,side,1);
            path('M0 600 V450 L103 551 L281 575 L393 600Z',metal);
            line('M-19 58 H58 Q90 58 90 90 V145 H36 V429 Q36 568 188 586', '#282659',46);
            line('M-19 58 H58 Q90 58 90 90 V145 H36 V429 Q36 568 188 586',metal,33);
            line('M-19 53 H58 Q84 53 84 90 V139 H29 V429 Q29 568 188 592','#82edff',5);
            for(let j=0;j<4;j++) rect(11,197+j*68,50,14,'#2c275b');
            ctx.restore();
        }
        function bot(x,y,s,angle,body) {
            prop(x,y,angle,s);
            const outline='#21204e';
            const shell=vertical(-73,64,body[0],body[1],body[2]);
            path('M-21 68 L-5 117 L4 99 L11 110 L22 68Z','#64ffff');
            glow(0,87,49,'#62fafa9f');
            line('M0 -48 V-89',outline,7);
            oval(0,-90,11,11,outline);
            oval(0,-90,8,8,'#ff4569');
            oval(-3,-93,3,3,'#fff');
            for(const side of [-1,1]) {
                place(0,0,0,side,1);
                line('M24 42 Q63 66 80 24',outline,17);
                line('M24 42 Q63 66 80 24','#8f9ecc',8);
                path('M62 15 L70 1 L77 19 L94 6 Q104 43 73 33Z',shell,outline,4);
                oval(64,-16,13,20,outline);
                oval(66,-16,8,15,body[1]);
                ctx.restore();
            }
            path('M-39 15 H39 L29 72 H-29Z',shell,outline,5);
            path('M-65 -33 Q-65 -61 -34 -61 H35 Q65 -61 65 -31 V4 Q65 27 40 27 H-37 Q-65 27 -65 2Z',shell,outline,5);
            path('M-53 -18 Q-53 -40 -30 -40 H31 Q54 -40 54 -18 V-9 Q54 13 34 13 H-31 Q-53 13 -53 -8Z','#192452');
            line('M-48 -48 H10','#ffffffad',5);
            for(const u of [-24,24]) oval(u,-16,7,11,'#78ffff');
            line('M-8 -7 Q0 1 8 -7','#78fff7',3);
            path('M0 57 L-13 45 Q-15 33 0 39 Q15 33 13 45Z','#eb325b',outline,2);
            ctx.restore();
        }
        bot(132,249,1.09,-.17,['#fff393','#ffb029','#e65421']);
        bot(674,188,.78,.22,['#eefffe','#71e2fd','#268bc5']);
        for(const [x,y,r] of [[723,544,68],[624,586,41],[65,588,53]]) {
            place(x,y,.1,r/68);
            for(let i=0;i<10;i++) {
                ctx.rotate(tau/10);
                rect(-11,-70,22,29,'#364078');
            }
            oval(0,0,55,55,'#222451');
            oval(0,0,46,46,'#558db3');
            oval(0,0,31,31,'#242959');
            oval(0,0,18,18,'#5bffff');
            ctx.restore();
        }
    }

    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    const scenes = [pirate, dinosaurs, castle, space, desert, ice, lava, robots];
    scenes[world]();
    ctx.restore();
}
