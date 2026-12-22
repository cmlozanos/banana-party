/**
 * Banana Party - Videojuego 2D de ascensión vertical para niños
 * Motor: Phaser 3 con Arcade Physics
 */

import { addJungle, paintLedge, paintTexture } from './art.js';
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
        const width = this.cameras.main.width;
        paintTexture(this, ASSETS.TEXTURE_GROUND, width, WORLD.GROUND_HEIGHT, ctx => paintLedge(ctx, width, colors));
    }

    createGoal() {
        const { width } = this.cameras.main;
        const worldHeight = this.cameras.main.height * WORLD.HEIGHT_MULTIPLIER;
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
        
        // Configurar cuerpo de colisión más grande para facilitar el contacto
        this.goal.body.setSize(LEVELS.GOAL_COLLISION_SIZE, LEVELS.GOAL_COLLISION_SIZE);
        this.goal.body.setOffset(
            (LEVELS.GOAL_SIZE - LEVELS.GOAL_COLLISION_SIZE) / 2,
            (LEVELS.GOAL_SIZE - LEVELS.GOAL_COLLISION_SIZE) / 2
        );
        
        this.goal.setDepth(LEVELS.GOAL_DEPTH);
        this.goal.setOrigin(0.5, 0.5);
        this.goal.setScale(1.0);
        
        // Hacer la meta más visible con un efecto de brillo
        this.goal.setTint(LEVELS.GOAL_TINT);
        
        // Configurar colisión con el jugador
        this.physics.add.overlap(this.player.sprite, this.goal, this.reachGoal, null, this);
        
        console.log(`🎯 Meta creada en Y: ${goalY}, Altura del nivel: ${goalHeight}`);
    }
    
    reachGoal(player, goal) {
        if (window.FamilyV2) FamilyV2.award('level-' + this.currentLevel, 10);
        // Avanzar al siguiente nivel
        this.currentLevel++;
        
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
        
        const { width, height } = this.cameras.main;
        const groundY = height * WORLD.HEIGHT_MULTIPLIER - WORLD.GROUND_Y_OFFSET;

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
        
        const { width, height } = this.cameras.main;
        const worldHeight = height * WORLD.HEIGHT_MULTIPLIER;
        this.physics.world.setBounds(WORLD.PHYSICS_BOUNDS_X, WORLD.PHYSICS_BOUNDS_Y, width, worldHeight);
        
        this.cameras.main.setBounds(0, 0, width, worldHeight);
        // Deadzone más grande en Y para mantener al jugador en la parte inferior de la pantalla
        // Esto permite ver las siguientes 3 plataformas arriba
        this.cameras.main.setDeadzone(CAMERA.DEADZONE_X, CAMERA.DEADZONE_Y);
        
        const groundY = worldHeight - WORLD.GROUND_Y_OFFSET;
        this.ground = this.physics.add.staticGroup();
        
        this.add.rectangle(width / 2, groundY + 25, width, 50, 0x492029).setDepth(PLATFORM.DEPTH - 1);
        const groundSprite = this.add.image(width / 2, groundY, ASSETS.TEXTURE_GROUND);
        this.physics.add.existing(groundSprite, true);
        groundSprite.setDepth(PLATFORM.DEPTH);
        this.ground.add(groundSprite);
        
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
        this.player.sprite.body.setBoundsRectangle(new Phaser.Geom.Rectangle(0, 0, width, worldHeight));
        // Usar overlap con el grupo estático de bananas
        this.physics.add.overlap(this.player.sprite, this.bananas, this.collectBanana, null, this);
        
        this.cursors = this.input.keyboard.createCursorKeys();
        
        // Configurar cámara para mantener al jugador en la parte inferior de la pantalla
        // Posicionar cámara inicialmente para que el jugador esté en la parte inferior
        const cameraY = Math.max(0, playerStartY - height * 0.75);
        this.cameras.main.setScroll(0, cameraY);
        this.maxHeight = playerStartY;
        
        // Configurar seguimiento con deadzone grande en Y para mantener jugador abajo
        this.cameras.main.startFollow(this.player.sprite, false, CAMERA.FOLLOW_LERP_X, CAMERA.FOLLOW_LERP_Y);
        
        // Offset para mantener al jugador en la parte inferior
        // Offset positivo mueve la cámara hacia abajo relativo al jugador (jugador se ve más arriba)
        // Offset negativo mueve la cámara hacia arriba relativo al jugador (jugador se ve más abajo)
        // Queremos offset negativo pequeño para mantener jugador abajo en pantalla
        this.cameras.main.setFollowOffset(0, -height * 0.2);
        
        // Redondear píxeles para evitar desenfoque al moverse
        this.cameras.main.setRoundPixels(true);
        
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

    // Función auxiliar para configurar el cuerpo de colisión de una plataforma
    setupPlatformCollision(platformSprite) {
        platformSprite.setOrigin(0.5, 0.5);
        
        // Calcular dimensiones esperadas basadas en las constantes
        const totalVisualHeight = (PLATFORM.GRASS_HEIGHT + PLATFORM.DIRT_HEIGHT) * PLATFORM.SCALE;
        const totalVisualWidth = platformSprite.width || (PLATFORM.BASE_WIDTH * PLATFORM.SCALE);
        const grassVisualHeight = PLATFORM.GRASS_HEIGHT * PLATFORM.SCALE;
        const collisionWidth = totalVisualWidth * PLATFORM.COLLISION_WIDTH_FACTOR;
        
        // Configurar el cuerpo de colisión inmediatamente
        platformSprite.body.setSize(collisionWidth, grassVisualHeight);
        platformSprite.body.setOffset(0, -totalVisualHeight / 2);
        
        // Asegurar que el cuerpo se actualice después de que el sprite tenga sus dimensiones reales
        this.time.delayedCall(10, () => {
            const actualHeight = platformSprite.height;
            const actualWidth = platformSprite.width;
            const actualGrassHeight = PLATFORM.GRASS_HEIGHT * PLATFORM.SCALE;
            const actualCollisionWidth = actualWidth * PLATFORM.COLLISION_WIDTH_FACTOR;
            
            platformSprite.body.setSize(actualCollisionWidth, actualGrassHeight);
            platformSprite.body.setOffset(0, -actualHeight / 2);
            platformSprite.body.updateFromGameObject();
        });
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

    checkPlayerOnPlatforms() {
        // Función de estabilización adicional para asegurar que el jugador se mantenga sobre las plataformas
        // Esto es un respaldo en caso de que haya problemas menores con la física
        const playerSprite = this.player.sprite;
        const playerVelocityY = playerSprite.body.velocity.y;
        
        // Solo verificar si el jugador está cayendo muy lentamente o estático
        if (playerVelocityY > 0 && playerVelocityY < 10) {
            for (const platform of this.platforms) {
                if (!platform.body) continue;
                
                const platformTop = platform.y - (platform.height / 2);
                const playerBottom = playerSprite.y + (playerSprite.body.height / 2);
                const playerLeft = playerSprite.x - (playerSprite.body.width / 2);
                const playerRight = playerSprite.x + (playerSprite.body.width / 2);
                const platformBodyWidth = platform.body.width || platform.width * PLATFORM.COLLISION_WIDTH_FACTOR;
                const platformLeft = platform.x - (platformBodyWidth / 2);
                const platformRight = platform.x + (platformBodyWidth / 2);
                
                const isHorizontallyOverPlatform = playerRight > platformLeft && playerLeft < platformRight;
                const isVeryCloseToPlatformTop = playerBottom >= platformTop - 2 && playerBottom <= platformTop + 5;
                
                // Solo ajustar si está muy cerca y horizontalmente sobre la plataforma
                if (isHorizontallyOverPlatform && isVeryCloseToPlatformTop) {
                    playerSprite.body.setVelocityY(0);
                    playerSprite.y = platformTop - (playerSprite.body.height / 2) - 0.5;
                    playerSprite.body.touching.down = true;
                    playerSprite.body.blocked.down = true;
                    this.player.isGrounded = true;
                    break;
                }
            }
        }
    }

    createInitialPlatforms() {
        const { width, height } = this.cameras.main;
        const worldHeight = height * WORLD.HEIGHT_MULTIPLIER;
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
            platformSprite.setScale(PLATFORM.SCALE);
            this.physics.add.existing(platformSprite, true);
            platformSprite.setDepth(PLATFORM.DEPTH);
            this.setupPlatformCollision(platformSprite);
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
        
        // Configurar cuerpo de colisión después de que el sprite tenga dimensiones correctas
        this.time.delayedCall(10, () => {
            if (banana && banana.active && banana.body) {
                banana.body.setSize(
                    banana.width * BANANA.COLLISION_WIDTH_FACTOR, 
                    banana.height * BANANA.COLLISION_HEIGHT_FACTOR
                );
            }
        });
        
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

    update() {
        // Actualizar jugador
        this.player.update(this.cursors);
        
        // Verificar continuamente si el jugador está sobre una plataforma (estabilización)
        this.checkPlayerOnPlatforms();
        
        // Obtener posición del jugador una sola vez
        const playerY = this.player.sprite.y;
        
        // Actualizar altura máxima (el jugador sube cuando Y disminuye)
        if (playerY < this.maxHeight) {
            this.maxHeight = playerY;
            // Calcular altura desde el suelo (groundY es la referencia)
            const worldHeight = this.cameras.main.height * WORLD.HEIGHT_MULTIPLIER;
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

// Configuración de Phaser - Pantalla completa
const config = {
    // Canvas is reliable on old Android GPUs; no effects require WebGL.
    type: Phaser.CANVAS,
    width: 800,
    height: 600,
    parent: 'game-container',
    audio: { noAudio: true },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: PHYSICS.GRAVITY_Y },
            debug: GAME.PHYSICS_DEBUG
        }
    },
    scene: [LevelSelectMenu, BananaPartyGame], // Menú primero, luego el juego
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: GAME.SCALE_AUTO_CENTER,
        width: 800,
        height: 600
    },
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
        } else { resetInput(); if (!previouslyPaused) game.resume(); }
    }
    FamilyV2.register({
        home() {
            resetInput();
            const level = game.scene.getScene('BananaPartyGame');
            if (level && level.scene.isActive()) level.scene.start('LevelSelectMenu');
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
