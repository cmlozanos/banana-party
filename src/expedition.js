import { addJungle } from './art.js';
import { makeLesson } from './lessons.js';
import { showControls } from './controls.js';

const worlds = ['Isla del tesoro','Valle perdido','Castillo encantado','Aventura espacial',
    'Expedición al desierto','Montaña helada','Tierra de lava','Ciudad de robots'];
const activities = [
    ['classic','🍌','Aventura clásica'], ['letters','abc','Atrapa las letras'], ['reading','📖','Aprendo a leer'],
    ['math','±','Saltos matemáticos'], ['count','123','Aprende a contar'], ['syllables','la','Sílabas'],
    ['shapes','◆','Colores y formas'], ['memory','●▲','Memoria'], ['tour','🏆','Gran aventura']
];
const courses = activities.slice(1, -1).map(item => item[0]);
const byId = id => document.getElementById(id);
export const expedition = {mode:'classic', difficulty:0, world:0, medals:new Set()};

function chooseWorld(scene, index) {
    expedition.world = (index + worlds.length) % worlds.length;
    byId('world-name').textContent = worlds[expedition.world];
    scene.registry.set('world', expedition.world);
}

export function setupExpedition(scene) {
    const panel = byId('expedition');
    const modes = byId('modes');
    const options = byId('options');
    const back = byId('back-modes');
    const mode = activities.find(item => item[0] === expedition.mode);
    const page = scene.registry.get('page') || 'modes';
    panel.hidden = false;
    modes.hidden = page !== 'modes';
    options.hidden = page !== 'options';
    back.hidden = page === 'modes';
    byId('mission-name').textContent = mode[2];
    byId('world-name').textContent = worlds[expedition.world];
    byId('difficulty').value = String(expedition.difficulty);
    byId('difficulty-row').hidden = expedition.mode === 'classic';
    byId('medals').hidden = page !== 'modes';
    byId('medals').textContent = `🏅 ${expedition.medals.size}`;
    if (!modes.childElementCount) {
        for (const [id, icon, name] of activities) {
            const button = document.createElement('button');
            button.dataset.mode = id;
            const badge = document.createElement('span');
            badge.setAttribute('aria-hidden','true');
            badge.textContent = icon;
            const label = document.createElement('span');
            label.textContent = name;
            button.append(badge, label);
            modes.append(button);
        }
    }
    const navigate = destination => {
        scene.registry.set('page', destination);
        scene.scene.restart();
    };
    function click(event) {
        if (scene.game.isPaused) return;
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.mode) {
            expedition.mode = button.dataset.mode;
            navigate('options');
        } else if (button === back) navigate('modes');
        else if (button.dataset.shift) chooseWorld(scene, expedition.world + Number(button.dataset.shift));
        else if (button.id === 'pick-level') navigate('levels');
        else if (button.id === 'play-mission') launchMission(scene, 1);
    }
    function change() { expedition.difficulty = Number(byId('difficulty').value); }
    panel.addEventListener('click', click);
    panel.addEventListener('change', change);
    scene.events.once('shutdown', () => {
        panel.hidden = true;
        panel.removeEventListener('click', click);
        panel.removeEventListener('change', change);
    });
    return page === 'levels';
}

export function launchMission(scene, level) {
    FamilyV2.touch();
    scene.registry.set('selectedLevel', level);
    scene.registry.set('page', 'levels');
    scene.scene.start(expedition.mode === 'classic' ? 'BananaPartyGame' : 'LessonGame');
}

export function advanceWorld(scene) {
    chooseWorld(scene, expedition.world + 1);
}

function picture(id) {
    const image = new Image();
    image.alt = window.LearningWords.find(item => item.id === Number(id)).word;
    image.src = `reading-images/${id}.png`;
    image.onerror = () => { if (image.isConnected) image.replaceWith(document.createTextNode(image.alt)); };
    return image;
}

function tile(mode, value) {
    if (mode === 'reading') return picture(value);
    if (mode !== 'shapes') return document.createTextNode(value);
    const [form, hue] = value.split(' ');
    const figure = document.createElement('span');
    figure.className = 'figure ' + form;
    figure.style.backgroundColor = {rojo:'#ce2438', azul:'#1866d9', verde:'#09874b', amarillo:'#ffcb14', morado:'#833dc3'}[hue];
    figure.setAttribute('aria-label', value);
    figure.setAttribute('role', 'img');
    return figure;
}

// Each answer is a landing pad. DOM targets stay at touch resolution, while
// the Phaser clock owns the jump and pauses it for the family and learning gates.
export class LessonGame extends Phaser.Scene {
    constructor() { super({key:'LessonGame'}); }

    create() {
        showControls(false);
        addJungle(this);
        this.level = this.registry.get('selectedLevel');
        this.pads = byId('pads');
        this.panel = byId('lesson');
        this.panel.hidden = false;
        this.panel.dataset.state = 'play';
        this.actor = this.add.image(0, 0, 'mono-idle').setOrigin(0.5,1);
        this.island = this.add.image(0, 0, 'lesson-ledge').setOrigin(0.5,0);
        this.positionActor();
        this.scale.on('resize', this.positionActor, this);
        const click = event => {
            if (this.game.isPaused) return;
            const button = event.target.closest('button');
            if (!button) return;
            if (button.id === 'leave-lesson') { this.scene.start('LevelSelectMenu'); return; }
            if (this.jumping) return;
            if (button.dataset.pad !== undefined) this.jump(Number(button.dataset.pad));
            if (button.id === 'check-count') {
                if (this.index === this.lesson.steps.length) this.finishMission();
                else byId('feedback').textContent = this.index < this.lesson.steps.length ? 'Faltan bananas' : 'Quita una banana';
            }
            if (button.id === 'remove-count' && this.index > 0) {
                this.index--;
                this.renderStep();
                byId('feedback').textContent = '';
            }
            if (button.id === 'recall') {
                if (this.preview) { this.renderStep(); byId('feedback').textContent = ''; }
                else this.showSequence();
            }
            if (button.id === 'continue-lesson') this.next();
        };
        this.panel.addEventListener('click', click);
        this.events.once('shutdown', () => {
            this.panel.removeEventListener('click', click);
            this.scale.off('resize', this.positionActor, this);
            this.panel.hidden = true;
        });
        this.begin();
    }

    begin() {
        this.jumping = false;
        this.completed = false;
        this.index = this.misses = 0;
        this.mode = expedition.mode === 'tour' ? courses[(this.level-1) % courses.length] : expedition.mode;
        const previous = this.lesson;
        this.lesson = makeLesson(this.mode, expedition.difficulty, this.level, window.LearningWords,
            Math.random, previous?.picture ? previous : null);
        byId('lesson-stage').textContent = `Nivel ${this.level} · ${this.lesson.vowels ? 'Busca las vocales' : activities.find(a => a[0] === this.mode)[2]}`;
        byId('continue-lesson').hidden = true;
        byId('recall').hidden = !this.lesson.sequence;
        byId('feedback').textContent = '';
        this.renderStep();
        if (this.lesson.sequence) this.showSequence();
    }

    showSequence() {
        this.preview = true;
        this.pads.hidden = true;
        byId('question').textContent = this.lesson.sequence.join('  ');
        byId('feedback').textContent = 'Recuerda el orden';
        byId('recall').textContent = '¡Listo!';
        this.panel.dataset.state = 'preview';
    }

    renderStep() {
        this.preview = false;
        this.panel.dataset.state = 'play';
        const {prompt, picture: id, steps} = this.lesson;
        const step = steps[this.index];
        byId('basket').hidden = this.mode !== 'count';
        byId('remove-count').disabled = !this.index;
        byId('bunch').hidden = this.mode !== 'count';
        if (this.mode === 'count') byId('bunch').textContent = '🍌'.repeat(this.index);
        byId('credit').hidden = !id && this.mode !== 'reading';
        this.pads.hidden = false;
        const question = byId('question');
        question.replaceChildren();
        if (id) question.append(picture(id));
        const title = this.lesson.vowels ? `Vocales: ${prompt}` : prompt;
        question.append(this.mode === 'memory' ? step.prompt : this.mode === 'math' ? prompt + ' = ?' : title);
        byId('progress').textContent = id ? step.prompt : `${this.index} / ${steps.length}`;
        if (this.mode === 'count') byId('progress').textContent = `Cesta: ${this.index}`;
        const choices = this.mode === 'count' ? ['🍌'] : step.choices;
        this.pads.dataset.mode = this.mode;
        this.pads.style.justifyContent = this.mode === 'count' ? ['center','flex-start','flex-end'][this.index % 3] : 'space-around';
        this.pads.replaceChildren(...choices.map((value, i) => {
            const btn = document.createElement('button');
            btn.dataset.pad = i;
            btn.append(tile(this.mode, value));
            if (this.mode === 'count') btn.setAttribute('aria-label', 'Recoger banana');
            return btn;
        }));
        byId('recall').textContent = 'Ver serie';
        this.positionActor();
    }

    positionActor() {
        const {width, height} = this.scale.gameSize;
        const size = Math.min(height * 0.17, width * 0.21);
        const x = width / 2, y = height * 0.87;
        this.island.setPosition(x,y).setDisplaySize(size * 2.3, size * 0.36);
        this.actor.setPosition(x,y).setScale(size / 100);
    }

    jump(i) {
        if (this.preview || this.completed || this.jumping) return;
        if (this.mode === 'count' && this.index >= 20) { byId('feedback').textContent = 'Cesta llena'; return; }
        const step = this.lesson.steps[this.index];
        const correct = this.mode === 'count' || i === step.answer;
        this.jumping = true;
        FamilyV2.touch();
        const pad = this.pads.children[i];
        if (this.mode === 'reading' && pad.querySelector('img')?.naturalWidth === 0) {
            this.jumping = false;
            byId('feedback').textContent = 'Espera al dibujo';
            return;
        }
        const total = FamilyV2.motionAllowed() ? 650 : 0;
        const finish = () => {
            this.positionActor();
            this.actor.setTexture('mono-idle');
            this.jumping = false;
            this.resolveStep(correct);
        };
        if (!total) { finish(); return; }
        this.panel.dataset.state = 'jump';
        const x = (this.pads.offsetLeft + pad.offsetLeft + pad.offsetWidth / 2) / this.panel.clientWidth;
        this.actor.setFlipX(x < 0.5);
        this.tweens.addCounter({from:0, to:1, duration:total, onUpdate: tween => {
            const t = tween.getValue();
            const {width, height} = this.scale.gameSize;
            const f = Math.min(1, 2.3 * Math.min(t, 1-t));
            const arc = 0.4 * f * (1-f);
            this.actor.setPosition(width * (0.5 + (x - 0.5) * f), height * (0.87 - 0.38 * f - arc));
            this.actor.setTexture(t < 0.5 ? 'mono-jump' : 'mono-fall');
        }, onComplete:finish});
    }

    resolveStep(correct) {
        const {steps} = this.lesson;
        this.panel.dataset.state = 'play';
        const feedback = byId('feedback');
        if (!correct) {
            this.misses++;
            if (this.mode === 'reading') {
                this.lesson = makeLesson(this.mode, expedition.difficulty, this.level, window.LearningWords, Math.random, this.lesson);
                this.renderStep();
            }
            feedback.textContent = this.misses === 1 ? '¡Inténtalo otra vez!' : 'Pista: ' + this.lesson.steps[this.index].hint;
            if (this.mode === 'math' && this.misses === 1) {
                const amount = Number(steps[0].choices[steps[0].answer]);
                feedback.textContent = amount ? 'Cuenta: ' + '🍌'.repeat(amount) : 'No queda ninguna banana';
            }
            if (this.misses >= 2) this.pads.children[this.lesson.steps[this.index].answer].classList.add('clue');
            return;
        }
        this.misses = 0;
        this.index++;
        if (this.mode === 'count') {
            feedback.textContent = '';
            this.renderStep();
            return;
        }
        feedback.textContent = '¡Muy bien!';
        if (this.index < steps.length) { this.renderStep(); return; }
        this.finishMission();
    }

    finishMission() {
        if (this.completed) return;
        const {steps} = this.lesson;
        const feedback = byId('feedback');
        byId('basket').hidden = true;
        byId('bunch').hidden = true;
        this.completed = true;
        this.panel.dataset.state = 'complete';
        this.pads.hidden = true;
        byId('recall').hidden = true;
        byId('progress').textContent = `${steps.length} / ${steps.length}`;
        const id = `${expedition.mode}-${expedition.difficulty}-${this.level}`;
        expedition.medals.add(id);
        FamilyV2.award(id, 10);
        feedback.textContent = this.level === 50 ? '🏆 ¡Aventura completada!' : '🏅 ¡Misión cumplida!';
        if (FamilyV2.motionAllowed()) {
            this.actor.setTexture('mono-jump');
            this.tweens.add({targets:this.actor, y:this.actor.y - this.scale.height * 0.08,
                duration:220, yoyo:true, ease:'Quad.easeOut', onComplete:() => {
                    this.actor.setTexture('mono-idle');
                    this.positionActor();
                }});
        }
        if (this.mode === 'math') byId('question').textContent = this.lesson.prompt + ' = ' + steps[0].choices[steps[0].answer];
        if (this.mode === 'memory') byId('question').textContent = this.lesson.sequence.join(' ');
        const next = byId('continue-lesson');
        next.hidden = false;
        next.textContent = this.level === 50 ? 'Volver a las pistas' : 'Siguiente misión';
    }

    next() {
        if (!this.completed) return;
        if (this.level === 50) { this.scene.start('LevelSelectMenu'); return; }
        this.tweens.killTweensOf(this.actor);
        this.actor.setTexture('mono-idle');
        this.level++;
        advanceWorld(this);
        this.begin();
    }
}
