// ─── GameScene ─────────────────────────────────────────────────────────────────

import {
    GAME_WIDTH, GAME_HEIGHT,
    PLAYER_SPEED,
    APPLES_TO_WIN,
    INITIAL_TIME, TIME_REDUCTION, MIN_TIME,
    WALK_FOLDERS, WALK_FRAMES,
} from '../constants.js';

import { getWalkableTiles, applyWalkableCollision, tileCenterWorld } from '../utils/MapUtils.js';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    // ── Asset Loading ──────────────────────────────────────────────────────────

    preload() {
        this.load.image('bg-win',  'assets/bg-win.png');
        this.load.image('bg-lost', 'assets/bg-lost.png');
        this.load.image('target',  'assets/target.png');
        this.load.image('tiles',   'assets/Top_Down_Adventure_Pack_v.1.0/Overworld_Tileset.png');

        this.load.tilemapTiledJSON('map', 'assets/exam.json');

        this.load.audio('music',  'assets/music.mp3');
        this.load.audio('pickup', 'assets/pickup.mp3');

        this._loadWalkFrames();
    }

    /** Loads every walk-animation frame image. */
    _loadWalkFrames() {
        for (const folder of WALK_FOLDERS) {
            for (let i = 1; i <= WALK_FRAMES; i++) {
                this.load.image(
                    `Freya_${folder}${i}`,
                    `assets/Walk/Freya_Walk_${folder}/Freya_Walk_${folder}${i}.png`,
                );
            }
        }
    }

    // ── Scene Creation ─────────────────────────────────────────────────────────

    create() {
        this.gameOver = false;

        this._buildMap();
        this._buildPlayer();
        this._buildTarget();
        this._buildHUD();
        this._buildInput();
        this._startTimer();

        this.music = this.sound.add('music', { loop: true, volume: 0.3 });
        this.music.play();
    }

    // ── Map ────────────────────────────────────────────────────────────────────

    _buildMap() {
        const map      = this.make.tilemap({ key: 'map' });
        const tileset  = map.addTilesetImage('Overworld_Tileset', 'tiles');

        const ground = map.createLayer('Ground', tileset, 0, 0);
        const walls  = map.createLayer('Walls',  tileset, 0, 0);

        applyWalkableCollision(ground);
        walls.setCollisionBetween(1, 999);

        this.groundLayer = ground;
        this.wallLayer   = walls;
        this.map         = map;

        this.walkableTiles = getWalkableTiles(ground);

        // World / camera bounds
        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

        this.spawnPoint = map.findObject('Objects', obj => obj.name === 'spawn');
    }

    // ── Player ─────────────────────────────────────────────────────────────────

    _buildPlayer() {
        this.player = this.physics.add.sprite(
            this.spawnPoint.x,
            this.spawnPoint.y,
            'Freya_Down_Left1',
        );
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1);
        this.player.body.setSize(1, 1);

        this._createAnimations();

        this.physics.add.collider(this.player, this.groundLayer);
        this.physics.add.collider(this.player, this.wallLayer);
        this.cameras.main.startFollow(this.player);
    }

    _createAnimations() {
        const frames = (folder) =>
            Array.from({ length: WALK_FRAMES }, (_, i) => ({
                key: `Freya_${folder}${i + 1}`,
            }));

        const anims = [
            { key: 'walk-down',  folder: 'Down_Left'  },
            { key: 'walk-up',    folder: 'Up_Left'    },
            { key: 'walk-left',  folder: 'Down_Left'  },
            { key: 'walk-right', folder: 'Down_Right' },
        ];

        for (const { key, folder } of anims) {
            this.anims.create({ key, frames: frames(folder), frameRate: 10, repeat: -1 });
        }
    }

    // ── Target (apple) ─────────────────────────────────────────────────────────

    _buildTarget() {
        this.target = this.add.image(0, 0, 'target');
        this.target.setScale(0.05);
        this.physics.add.existing(this.target, true);

        this.spawnTarget();

        this.physics.add.overlap(
            this.player,
            this.target,
            this._onCatchTarget,
            null,
            this,
        );
    }

    spawnTarget() {
        if (this.walkableTiles.length === 0) return;
        const tile = Phaser.Utils.Array.GetRandom(this.walkableTiles);
        const { x, y } = tileCenterWorld(tile);
        this.target.setPosition(x, y);
        this.target.body.reset(x, y);
        this.target.setVisible(true);
    }

    // ── HUD ────────────────────────────────────────────────────────────────────

    _buildHUD() {
        const depth = { bg: 10, text: 11 };

        this.add.rectangle(GAME_WIDTH / 2, 16, GAME_WIDTH, 32, 0x000000, 0.5)
            .setScrollFactor(0)
            .setDepth(depth.bg);

        this.timerText = this.add.text(16, 8, `Time: ${INITIAL_TIME}`, {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(depth.text);

        this.scoreText = this.add.text(GAME_WIDTH / 2, 8, 'Score: 0', {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(depth.text).setOrigin(0.5, 0);

        this.roundText = this.add.text(GAME_WIDTH - 16, 8, 'Round: 1', {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(depth.text).setOrigin(1, 0);
    }

    _updateHUD() {
        this.scoreText.setText('Score: ' + this.score);
        this.roundText.setText('Round: ' + (this.round + 1));
    }

    // ── Input ──────────────────────────────────────────────────────────────────

    _buildInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd    = this.input.keyboard.addKeys('W,A,S,D');
    }

    // ── Timer ──────────────────────────────────────────────────────────────────

    _startTimer() {
        this.score     = 0;
        this.round     = 0;
        this.timeLimit = INITIAL_TIME;
        this.timeLeft  = this.timeLimit;

        this.roundTimer = this.time.addEvent({
            delay: 1000,
            callback: this._tickTimer,
            callbackScope: this,
            loop: true,
        });
    }

    _tickTimer() {
        this.timeLeft--;
        this.timerText.setText('Time: ' + this.timeLeft);

        if (this.timeLeft <= 5) {
            this.timerText.setFill(this.timeLeft % 2 === 0 ? '#ff4444' : '#ffffff');
        }

        if (this.timeLeft <= 0) {
            this._onGameOver();
        }
    }

    // ── Catch handler ──────────────────────────────────────────────────────────

    _onCatchTarget() {
        if (this.gameOver) return;
        this.sound.play('pickup');

        this.score++;
        this.round++;

        if (this.score >= APPLES_TO_WIN) {
            this._onVictory();
            return;
        }

        // Tighten the timer each round
        this.timeLimit = Math.max(MIN_TIME, INITIAL_TIME - this.round * TIME_REDUCTION);
        this.timeLeft  = this.timeLimit;

        this.timerText.setFill('#ffffff');
        this._updateHUD();
        this.spawnTarget();
        this.cameras.main.flash(200, 0, 255, 0);
    }

    // ── End States ─────────────────────────────────────────────────────────────

    _endGame() {
        this.gameOver = true;
        this.roundTimer.remove();
        this.player.setVelocity(0);
        this.target.setVisible(false);
        this.music.stop();
    }

    _onGameOver() {
        this._endGame();

        this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg-lost')
            .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
            .setScrollFactor(0).setDepth(20);

        this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 300, 100, 0x000000, 0.8)
            .setScrollFactor(0).setDepth(20);

        this.add.text(GAME_WIDTH / 2, 220, 'GAME OVER', {
            fontSize: '28px', fill: '#ff4444', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

        this.add.text(GAME_WIDTH / 2, 255, 'Score: ' + this.score, {
            fontSize: '18px', fill: '#ffffff',
        }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

        this._addRestartButton(GAME_WIDTH / 2, 310, 0xff4444, 'PLAY AGAIN');
    }

    _onVictory() {
        this._endGame();

        this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg-win')
            .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
            .setScrollFactor(0).setDepth(20);

        this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 340, 120, 0x000000, 0.85)
            .setScrollFactor(0).setDepth(20);

        this.add.text(GAME_WIDTH / 2, 215, 'VICTORY!', {
            fontSize: '28px', fill: '#ffdd00', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

        this.add.text(GAME_WIDTH / 2, 255, 'You found all the missing apples!', {
            fontSize: '16px', fill: '#ffffff',
        }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

        this.add.text(GAME_WIDTH / 2, 280, 'Click to play again', {
            fontSize: '13px', fill: '#aaaaaa',
        }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

        this.input.once('pointerdown', () => this.scene.restart());
    }

    /**
     * Helper that creates a coloured button with hover + restart behaviour.
     * @param {number} x
     * @param {number} y
     * @param {number} color  - Phaser hex color
     * @param {string} label
     */
    _addRestartButton(x, y, color, label) {
        const darken = (hex) => Math.max(0, hex - 0x222222);

        const btn = this.add.rectangle(x, y, 200, 44, color)
            .setScrollFactor(0).setDepth(21)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, label, {
            fontSize: '18px', fill: '#ffffff', fontStyle: 'bold',
        }).setScrollFactor(0).setDepth(22).setOrigin(0.5);

        btn.on('pointerover',  () => btn.setFillStyle(darken(color)));
        btn.on('pointerout',   () => btn.setFillStyle(color));
        btn.on('pointerdown',  () => this.scene.restart());
    }

    // ── Update Loop ────────────────────────────────────────────────────────────

    update() {
        if (this.gameOver) return;

        const { left, right, up, down } = this.cursors;
        const { W, A, S, D }            = this.wasd;

        this.player.setVelocity(0);

        if (left.isDown || A.isDown) {
            this.player.setVelocityX(-PLAYER_SPEED);
            this.player.anims.play('walk-left', true);
        } else if (right.isDown || D.isDown) {
            this.player.setVelocityX(PLAYER_SPEED);
            this.player.anims.play('walk-right', true);
        } else if (up.isDown || W.isDown) {
            this.player.setVelocityY(-PLAYER_SPEED);
            this.player.anims.play('walk-up', true);
        } else if (down.isDown || S.isDown) {
            this.player.setVelocityY(PLAYER_SPEED);
            this.player.anims.play('walk-down', true);
        } else {
            this.player.anims.stop();
            this.player.setFrame(0);
        }

        this.player.body.velocity.normalize().scale(PLAYER_SPEED);
    }
}