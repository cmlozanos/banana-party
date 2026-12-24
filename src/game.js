/**
 * Banana Party - Videojuego 2D de ascensión vertical para niños
 * Motor: Phaser 3 con Arcade Physics
 */

import { addJungle, paintLedge, paintTexture } from './art.js';
import { LessonGame, advanceWorld, expedition } from './expedition.js';
import { Player } from './player.js';
import { UIManager } from './ui.js';
import { LevelSelectMenu } from './menu.js';
import { clearControls, showControls } from './controls.js';
import { 
    PLAYER,
    PLATFORM, 
    BANANA, 
    WORLD, 
    CAMERA, 
    ASSETS, 
    PHYSICS, 
    GAME,
    LEVELS
} from './constants.js';

class BananaPartyGame extends Phaser.Scene {
    constructor() {
        super({ key: 'BananaPartyGame' });
        this.bananasCollected = 0;
        this.maxHeight = 0;
        this.platforms = [];
        this.bananas = null; // Se inicializará como grupo de física en create()
        this.currentLevel = 1; // Nivel actual (se establecerá desde el menú)
        this.goal = null; // Objeto meta
        this.levelHeight = 0; // Altura objetivo del nivel actual
    }
    
    init(data) {
        // Obtener el nivel seleccionado del registro o de los datos de la escena
        const selectedLevel = this.registry.get('selectedLevel') || data?.level || 1;
        this.currentLevel = selectedLevel;
    }

    createSprites() {
        const colors = LEVELS.LEVEL_COLORS[(this.currentLevel - 1) % LEVELS.LEVEL_COLORS.length];
        PLATFORM.WIDTHS.forEach((width, i) => {
            paintTexture(this, PLATFORM.TEXTURE_PLATFORM_PREFIX + (i + 1), width,
                PLATFORM.GRASS_HEIGHT + PLATFORM.DIRT_HEIGHT, ctx => paintLedge(ctx, width, colors));
        });
        const width = WORLD.WIDTH;
        paintTexture(this, ASSETS.TEXTURE_GROUND, width, WORLD.GROUND_HEIGHT, ctx => paintLedge(ctx, width, colors));
    }

    createGoal() {
        const { width } = this.scale.gameSize;
        const worldHeight = WORLD.HEIGHT;
        const groundY = worldHeight - WORLD.GROUND_Y_OFFSET;
        
        // Obtener el preset del nivel actual para usar su goalHeight
        const levelIndex = Math.min(this.currentLevel - 1, LEVELS.PRESETS.length - 1);
        const levelPreset = LEVELS.PRESETS[levelIndex];
        const goalHeight = levelPreset.goalHeight || 3000; // Fallback a 3000 si no existe
        
        // Calcular posición de la meta (altura objetivo desde el suelo)
        const goalY = groundY - goalHeight;
        this.levelHeight = goalY;
        
        // Crear meta como sprite estático
        this.goal = this.add.sprite(width / 2, goalY, 'goal');
        this.physics.add.existing(this.goal, true);
        
        this.fitGoal();

        this.goal.setDepth(LEVELS.GOAL_DEPTH);
        this.goal.setOrigin(0.5, 0.5);
        this.goal.setScale(1.0);
        
        // Hacer la meta más visible con un efecto de brillo
        this.goal.setTint(LEVELS.GOAL_TINT);
        
        // Configurar colisión con el jugador
        this.physics.add.overlap(this.player.sprite, this.goal, this.reachGoal, null, this);
        
        console.log(`🎯 Meta creada en Y: ${goalY}, Altura del nivel: ${goalHeight}`);
    }
    
    fitGoal() {
        const body = this.goal.body;
        body.setOffset(0, 0);
        body.updateFromGameObject();
        body.setSize(LEVELS.GOAL_COLLISION_SIZE, LEVELS.GOAL_COLLISION_SIZE);
    }

    reachGoal(player, goal) {
        expedition.medals.add('classic-' + this.currentLevel);
        if (window.FamilyV2) FamilyV2.award('level-' + this.currentLevel, 10);
        // Avanzar al siguiente nivel
        this.currentLevel++;
        advanceWorld(this);
        
        // Si se completa el último nivel, volver al menú
        if (this.currentLevel > LEVELS.PRESETS.length) {
            this.scene.start('LevelSelectMenu');
            return;
        }
        
        // NO destruir elementos de UI - preservarlos entre niveles
        // Solo destruir elementos del nivel anterior (plataformas, bananas, meta)
        this.platforms.forEach(platform => {
            if (platform && platform.active) {
                platform.destroy();
            }
        });
        this.platforms = [];
        this.bananas.clear(true, true);
        if (this.goal) {
            this.goal.destroy();
            this.goal = null;
        }
        
        // Regenerar sprites con nuevos colores
        this.createSprites();
        
        const { width } = this.scale.gameSize;
        const groundY = WORLD.HEIGHT - WORLD.GROUND_Y_OFFSET;

        // Reposicionar jugador cerca del suelo
        const playerStartY = groundY - WORLD.PLAYER_START_OFFSET;
        const playerStartX = width / 2;
        this.player.sprite.x = playerStartX;
        this.player.sprite.y = playerStartY;
        this.maxHeight = playerStartY;
        
        // Regenerar plataformas según el preset del nuevo nivel
        this.createInitialPlatforms();
        
        // Crear nueva meta
        this.createGoal();
        this.followPlayer(1);
        
        this.uiManager.updateLevel(this.currentLevel);
        this.uiManager.updateBananaCount(this.bananasCollected);
        
        // Resetear altura máxima para el nuevo nivel
        this.uiManager.updateHeight(0);
    }
    
    create() {
        showControls(true);
        this.events.once('shutdown', () => showControls(false));
        this.createSprites();
        addJungle(this);
        
        const { width } = this.scale.gameSize;
        const worldHeight = WORLD.HEIGHT;
        this.physics.world.setBounds(WORLD.PHYSICS_BOUNDS_X, WORLD.PHYSICS_BOUNDS_Y, width, worldHeight);
        
        const groundY = worldHeight - WORLD.GROUND_Y_OFFSET;
        this.ground = this.physics.add.staticGroup();
        
        this.soil = this.add.rectangle(width / 2, groundY + 25, width, 50, 0x492029).setDepth(PLATFORM.DEPTH - 1);
        const groundSprite = this.add.image(width / 2, groundY, ASSETS.TEXTURE_GROUND);
        this.physics.add.existing(groundSprite, true);
        groundSprite.setDepth(PLATFORM.DEPTH);
        this.ground.add(groundSprite);
        this.floor = groundSprite;
        
        const playerStartY = groundY - WORLD.PLAYER_START_OFFSET;
        const playerStartX = width / 2;
        this.player = new Player(this, playerStartX, playerStartY);
        
        // Crear grupo de bananas estático
        this.bananas = this.physics.add.staticGroup();
        this.uiManager = new UIManager(this);
        this.uiManager.updateLevel(this.currentLevel); // Inicializar nivel en UI
        
        this.createInitialPlatforms();
        
        // Crear meta al final del nivel
        this.createGoal();
        
        this.physics.add.collider(this.player.sprite, this.ground);
        this.player.sprite.body.setCollideWorldBounds(true);

        // Usar overlap con el grupo estático de bananas
        this.physics.add.overlap(this.player.sprite, this.bananas, this.collectBanana, null, this);
        
        this.cursors = this.input.keyboard.createCursorKeys();
        // A touch selection after Home can leave keyboard events inside the family bar.
        this.game.canvas.tabIndex = -1;
        this.game.canvas.focus({preventScroll:true});
        
        this.maxHeight = playerStartY;
        this.playWidth = width;
        this.playHeight = 0;
        this.resizePlayfield();
        this.scale.on('resize', this.resizePlayfield, this);
        this.events.once('shutdown', () => this.scale.off('resize', this.resizePlayfield, this));

        // Crear estadísticas de debug solo en localhost
        if (new URLSearchParams(location.search).has('debug')) this.createDebugStats();
    }
    
    createDebugStats() {
        // Verificar si estamos en localhost
        const isLocalhost = window.location.hostname === 'localhost' || 
                           window.location.hostname === '127.0.0.1' ||
                           window.location.hostname === '';
        
        if (!isLocalhost) {
            return; // No crear estadísticas si no estamos en localhost
        }
        
        this.debugText = this.add.text(20, 120, '', {
            fontSize: '16px',
            fontFamily: window.FamilyV2.fontFamily,
            fill: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 2,
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 }
        });
        this.debugText.setScrollFactor(0); // Fijo en pantalla
        this.debugText.setDepth(200); // Por encima de todo
        this.debugText.setVisible(true);
    }
    
    updateDebugStats() {
        if (!this.debugText || !this.debugText.visible) {
            return;
        }
        
        const player = this.player;
        if (!player || !player.sprite) {
            return;
        }
        
        // Obtener estado del personaje
        const isGrounded = player.isGrounded;
        const velocityX = player.sprite.body.velocity.x;
        const touchingDown = player.sprite.body.touching.down;
        const blockedDown = player.sprite.body.blocked.down;
        
        // Determinar estado vertical
        let estadoVertical = 'AIRE';
        if (isGrounded || touchingDown || blockedDown) {
            estadoVertical = 'SUELO';
        }
        
        // Determinar dirección horizontal
        let direccionHorizontal = 'NINGUNA';
        if (Math.abs(velocityX) > PLAYER.IDLE_VELOCITY_THRESHOLD) {
            if (velocityX < 0) {
                direccionHorizontal = 'IZQUIERDA';
            } else {
                direccionHorizontal = 'DERECHA';
            }
        }
        
        // Actualizar texto
        const debugInfo = [
            `Estado: ${estadoVertical}`,
            `Dirección: ${direccionHorizontal}`,
            `Velocidad X: ${velocityX.toFixed(1)}`,
            `Touching Down: ${touchingDown}`,
            `Blocked Down: ${blockedDown}`
        ].join('\n');
        
        this.debugText.setText(debugInfo);
    }

    // Scale horizontal travel, platforms and input together. The jump arc and
    // level heights stay in world units even during a mid-air rotation.
    resizePlayfield() {
        const { width, height } = this.scale.gameSize;
        if (width === this.playWidth && height === this.playHeight) return;
        const ratio = width / this.playWidth;
        const factor = width / WORLD.WIDTH;
        this.playWidth = width;
        this.playHeight = height;
        this.physics.world.setBounds(0, 0, width, WORLD.HEIGHT);
        const sprite = this.player.sprite;
        this.player.speed = PLAYER.SPEED * factor;
        sprite.body.setMaxVelocity(PLAYER.MAX_VELOCITY_X * factor, PLAYER.MAX_VELOCITY_Y);
        sprite.body.velocity.x *= ratio;
        sprite.x = Phaser.Math.Clamp(sprite.x * ratio, PLAYER.BODY_WIDTH / 2, width - PLAYER.BODY_WIDTH / 2);
        sprite.body.updateFromGameObject();
        this.floor.setX(width / 2).setDisplaySize(width, WORLD.GROUND_HEIGHT);
        this.floor.body.updateFromGameObject();
        this.soil.setX(width / 2).setDisplaySize(width, 50);
        for (const platform of this.platforms) {
            platform.setX(platform.getData('fraction') * width).setScale(PLATFORM.SCALE * factor, PLATFORM.SCALE);
            platform.body.updateFromGameObject();
        }
        for (const fruit of this.bananas.getChildren()) {
            fruit.setX(fruit.getData('fraction') * width);
            this.fitFruit(fruit);
        }
        this.goal.setX(width / 2);
        this.fitGoal();
        this.cameras.main.setSize(width, height).setBounds(0, 0, width, WORLD.HEIGHT).setRoundPixels(true);
        this.followPlayer(1);
    }

    followPlayer(blend) {
        const camera = this.cameras.main;
        const target = this.player.sprite.y - camera.height * CAMERA.PLAYER_LINE;
        const gap = target - camera.scrollY;
        camera.scrollY = Math.abs(gap) < 1 ? target : camera.scrollY + gap * blend;
    }

    // Callback de proceso para collider: solo permite colisión cuando el jugador viene desde arriba
    processPlatformCollision(body1, body2) {
        // Phaser collider process callbacks receive GameObjects, not Arcade bodies.
        body1 = body1 && (body1.body || body1);
        body2 = body2 && (body2.body || body2);
        // Necesitamos determinar cuál es el cuerpo del jugador
        if (!this.player || !this.player.sprite) {
            return true; // Si el jugador no existe, permitir colisión
        }
        
        const playerSprite = this.player.sprite;
        let playerBody = null;
        
        // Verificar si body1 pertenece al jugador
        if (body1 && body1.gameObject === playerSprite) {
            playerBody = body1;
        }
        // Verificar si body2 pertenece al jugador
        else if (body2 && body2.gameObject === playerSprite) {
            playerBody = body2;
        }
        // Si no encontramos el jugador, asumir que body1 es el jugador (fallback)
        else if (body1 && body1.velocity) {
            playerBody = body1;
        }
        
        // Si no podemos determinar el cuerpo del jugador, permitir colisión por defecto
        if (!playerBody || !playerBody.velocity) {
            return true;
        }
        
        // Permitir pasar desde abajo (jugador subiendo)
        if (playerBody.velocity.y < 0) {
            return false; // No colisionar
        }
        // Solo colisionar si el jugador está cayendo o estático
        return playerBody.velocity.y >= 0;
    }

    createInitialPlatforms() {
        const { width } = this.scale.gameSize;
        const worldHeight = WORLD.HEIGHT;
        const groundY = worldHeight - WORLD.GROUND_Y_OFFSET;
        
        // Obtener el preset del nivel actual
        const levelIndex = Math.min(this.currentLevel - 1, LEVELS.PRESETS.length - 1);
        const levelPreset = LEVELS.PRESETS[levelIndex];
        
        // Limpiar plataformas existentes
        this.platforms.forEach(platform => {
            if (platform && platform.active) {
                platform.destroy();
            }
        });
        this.platforms = [];
        
        // Crear plataformas según el preset del nivel (ahora levelPreset.platforms)
        levelPreset.platforms.forEach((platformData, index) => {
            // x es un factor (0.0 a 1.0) que representa la posición horizontal relativa
            const x = platformData.x * width;
            // y es la distancia desde el suelo hacia arriba
            const y = groundY - platformData.y;
            
            // platformData.type es el índice del array (0-5), pero las texturas son 1-6
            const platformType = `${PLATFORM.TEXTURE_PLATFORM_PREFIX}${platformData.type + 1}`;
            
            const platformSprite = this.add.sprite(x, y, platformType);
            platformSprite.setScale(PLATFORM.SCALE * width / WORLD.WIDTH, PLATFORM.SCALE);
            this.physics.add.existing(platformSprite, true);
            platformSprite.setDepth(PLATFORM.DEPTH);
            platformSprite.setData('fraction', platformData.x);
            platformSprite.body.updateFromGameObject();
            platformSprite.setData('isPlatform', true);
            this.platforms.push(platformSprite);
            
            // Usar collider con callback de proceso para plataformas unidireccionales
            this.physics.add.collider(
                this.player.sprite,
                platformSprite,
                null,
                this.processPlatformCollision,
                this
            );
            
            // Crear banana si está especificado en el preset
            if (platformData.hasBanana) {
                const platformTop = y - ((PLATFORM.GRASS_HEIGHT + PLATFORM.DIRT_HEIGHT) * PLATFORM.SCALE / 2);
                const bananaY = platformTop - BANANA.OFFSET_FROM_PLATFORM;
                this.createBanana(x, bananaY);
            }
            
            // Actualizar lastPlatformY para referencia
            if (index === 0) {
                this.lastPlatformY = y;
            } else {
                this.lastPlatformY = Math.min(this.lastPlatformY, y);
            }
        });
        
        console.log(`📐 Nivel ${this.currentLevel}: ${levelPreset.platforms.length} plataformas creadas según preset`);
    }

    createBanana(x, y) {
        // Crear sprite de banana directamente en el grupo estático
        // Esto asegura que sea completamente estático desde el inicio
        const banana = this.bananas.create(x, y, ASSETS.TEXTURE_BANANA);
        banana.setScale(BANANA.SCALE);
        banana.setDepth(BANANA.DEPTH);
        banana.setOrigin(0.5, 0.5);
        
        banana.setData('fraction', x / this.scale.width);
        this.fitFruit(banana);
    }

    fitFruit(banana) {
        banana.body.setOffset(0, 0);
        banana.body.updateFromGameObject();
        banana.body.setSize(banana.width * BANANA.COLLISION_WIDTH_FACTOR,
            banana.height * BANANA.COLLISION_HEIGHT_FACTOR);
    }

    collectBanana(player, banana) {
        if (banana && banana.active) {
            if (FamilyV2.motionAllowed()) {
                const reward = this.add.image(banana.x, banana.y, ASSETS.TEXTURE_BANANA).setDepth(12);
                this.tweens.add({targets: reward, y: banana.y - 72, angle: 32, alpha: 0,
                    duration: 300, onComplete: () => reward.destroy()});
            }
            banana.destroy();
            this.bananasCollected++;
            FamilyV2.touch();
            this.uiManager.updateBananaCount(this.bananasCollected);
        }
    }

    update(time, delta) {
        // Actualizar jugador
        this.player.update(this.cursors);
        
        this.followPlayer(1 - Math.exp(-delta / 85));

        // Obtener posición del jugador una sola vez
        const playerY = this.player.sprite.y;
        
        // Actualizar altura máxima (el jugador sube cuando Y disminuye)
        if (playerY < this.maxHeight) {
            this.maxHeight = playerY;
            // Calcular altura desde el suelo (groundY es la referencia)
            const worldHeight = WORLD.HEIGHT;
            const groundY = worldHeight - WORLD.GROUND_Y_OFFSET;
            const heightFromGround = groundY - playerY;
            this.uiManager.updateHeight(heightFromGround);
        }
        
        // Actualizar estadísticas de debug
        this.updateDebugStats();
        
        // Con niveles predefinidos, no necesitamos generar plataformas dinámicamente
        // Las plataformas ya están todas creadas según el preset del nivel
    }
    
    // Ya no necesitamos esta función porque Phaser maneja las colisiones automáticamente con collider

    // Función eliminada: generateNewPlatforms() ya no se usa con niveles predefinidos
}

// One logical canvas matching the visible aspect, independent of device DPR.
const container = document.getElementById('game-container');
function viewport() {
    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    const width = Math.max(CAMERA.MIN_WIDTH, Math.round(CAMERA.VIEW_HEIGHT * aspect));
    return { width, height: Math.round(width / aspect) };
}
const config = {
    type: Phaser.CANVAS,
    ...viewport(),
    parent: 'game-container',
    audio: { noAudio: true },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: PHYSICS.GRAVITY_Y },
            debug: GAME.PHYSICS_DEBUG
        }
    },
    scene: [LevelSelectMenu, BananaPartyGame, LessonGame], // Menú primero, luego el juego
    scale: { mode: Phaser.Scale.NONE },
    render: {
        antialias: true, // Suavizar el escalado de las ilustraciones en Canvas.
        pixelArt: false,
        roundPixels: true // Redondear píxeles globalmente
    }
};

// Inicializar juego
if (!window.LearningGate || !window.Phaser) {
    document.getElementById('load-error').hidden = false;
} else {
    FamilyV2.fontReady.then(() => {
    let previouslyPaused = false;
    let familyPaused = false;
    let gatePaused = false;
    const game = new Phaser.Game(config);
    const observer = new ResizeObserver(() => {
        if (!game.isBooted || !container.clientWidth || !container.clientHeight) return;
        const { width, height } = viewport();
        if (width !== game.scale.width || height !== game.scale.height) {
            resetInput();
            game.scale.resize(width, height);
        } else game.scale.refresh();
    });
    observer.observe(container);
    game.events.once('destroy', () => observer.disconnect());
    FamilyV2.fontReady.then(() => {
        const menu = game.scene.getScene('LevelSelectMenu');
        if (menu && menu.scene.isActive()) menu.scene.restart();
    });
    function resetInput() {
        clearControls();
        game.scene.scenes.forEach(scene => {
            if (scene.input && scene.input.keyboard) scene.input.keyboard.resetKeys();
        });
        if (game.input) game.input.pointers.forEach(pointer => pointer.reset());
    }
    function syncPause() {
        const locked = familyPaused || gatePaused;
        if (locked) {
            if (!game.isPaused) game.pause();
            resetInput();
        } else {
            resetInput();
            if (!previouslyPaused) {
                game.resume();
                if (game.scene.isActive('BananaPartyGame')) game.canvas.focus({preventScroll:true});
            }
        }
    }
    FamilyV2.register({
        home() {
            resetInput();
            game.registry.set('page', 'modes');
            const scene = game.scene.getScenes(true)[0];
            if (scene instanceof LevelSelectMenu) scene.scene.restart();
            else if (scene) scene.scene.start('LevelSelectMenu');
        },
        pause() { if (!familyPaused && !gatePaused) previouslyPaused = game.isPaused; familyPaused = true; syncPause(); },
        resume() { familyPaused = false; syncPause(); }
    });
    const gate = LearningGate.mount({
        gameId: 'banana-party',
        onLock() { if (!familyPaused && !gatePaused) previouslyPaused = game.isPaused; gatePaused = true; syncPause(); },
        onUnlock() { gatePaused = false; syncPause(); }
    });
    // Gate checks also run before scene updates, including returning from sleep.
    game.events.on('prestep', () => gate.check());
    game.events.once('ready', () => { if (gate.isLocked() || familyPaused) game.pause(); });
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', resetInput);
    });
}
