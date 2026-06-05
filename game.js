class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    preload() {
        this.load.image('background', 'assets/background.png');
        this.load.audio('music', 'assets/menu-music.mp3');

    }

    create() {
        const cx = 320; // centro horizontal
        const cy = 240; // centro vertical

        this.add.image(cx, cy, 'background'); // ← agrega esto

        this.add.rectangle(cx, cy - 100, 300, 50, 0x000000, 0.6);

        // Título
        this.add.text(cx, cy - 100, 'Apple Hunt', {
            fontSize: '36px', fill: '#ffdd00', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Instrucciones
        this.add.rectangle(cx, cy + 10, 380, 100, 0x000000, 0.6);
        this.add.text(cx, cy - 20, 'FInd the 5 missing apples\nbefore your time runs out', {
            fontSize: '16px', fill: '#ffffff', align: 'center'
        }).setOrigin(0.5);

        this.add.text(cx, cy + 40, 'Use WASD or arrows to move', {
            fontSize: '14px', fill: '#aaaaaa', align: 'center'
        }).setOrigin(0.5);

        // Botón de jugar
        const btn = this.add.rectangle(cx, cy + 110, 200, 48, 0xffdd00)
            .setInteractive({ useHandCursor: true });

        this.add.text(cx, cy + 110, 'PLAY NOW', {
            fontSize: '20px', fill: '#1a1a2e', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Hover effect
        btn.on('pointerover', () => btn.setFillStyle(0xffaa00));
        btn.on('pointerout', () => btn.setFillStyle(0xffdd00));
        btn.on('pointerdown', () => this.scene.start('GameScene'));

        const music = this.sound.add('music', {
            loop: true,
            volume: 0.3
        });
        music.play();
    }
}

class GameScene extends Phaser.Scene {

    constructor() {
        super('GameScene');
    }

    preload() {
        this.load.image('bg-win', 'assets/bg-win.png');
        this.load.image('bg-lost', 'assets/bg-lost.png');
        // Load the Tiled map (JSON file)
        this.load.tilemapTiledJSON('map', 'assets/exam.json');
        this.load.audio('music', 'assets/music.mp3');
        this.load.audio('pickup', 'assets/pickup.mp3');

        // Load the tileset image
        this.load.image('tiles', 'assets/Top_Down_Adventure_Pack_v.1.0/Overworld_Tileset.png');
        this.load.image('target', 'assets/target.png');


        // Carga cada frame individualmente
        const folders = ['Down_Left', 'Down_Right', 'Up_Left', 'Up_Right'];

        for (const folder of folders) {
            for (let i = 1; i <= 10; i++) {
                this.load.image(
                    `Freya_${folder}${i}`,
                    `assets/Walk/Freya_Walk_${folder}/Freya_Walk_${folder}${i}.png`
                );
            }
        }

    }
    create() {
        // 1. Create the tilemap from the loaded JSON
        const map = this.make.tilemap({ key: 'map' });

        // 2. Add the tileset
        //    First arg = name you gave it IN TILED (exact match!)
        //    Second arg = key from load.image above
        const tileset = map.addTilesetImage('Overworld_Tileset', 'tiles');

        // 3. Create the tile layer
        //    First arg = layer name in Tiled (exact match!)
        const layer = map.createLayer('Ground', tileset, 0, 0);
        const wallLayer = map.createLayer('Walls', tileset, 0, 0);


        // 4. Set collision on ALL tiles first
        layer.setCollisionBetween(1, 999);

        // 5. Then REMOVE collision from walkable tiles
        layer.forEachTile(tile => {
            if (tile.properties?.walkable === true) {
                tile.setCollision(false, false, false, false);
            }
        });
        wallLayer.setCollisionBetween(1, 999);


        // 6. Find the spawn point from the Objects layer
        const spawnPoint = map.findObject(
            'Objects',
            obj => obj.name === 'spawn'
        );

        // 7. Create the player at the spawn point
        this.player = this.physics.add.sprite(
            spawnPoint.x,
            spawnPoint.y,
            'Freya_Down_Left1'
        );
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1);
        this.player.body.setSize(1, 1);
        const f = (folder, count) =>
            Array.from({ length: count }, (_, i) => ({ key: `Freya_${folder}${i + 1}` }));

        this.anims.create({ key: 'walk-down', frames: f('Down_Left', 10), frameRate: 10, repeat: -1 });
        this.anims.create({ key: 'walk-up', frames: f('Up_Left', 10), frameRate: 10, repeat: -1 });
        this.anims.create({ key: 'walk-left', frames: f('Down_Left', 10), frameRate: 10, repeat: -1 });
        this.anims.create({ key: 'walk-right', frames: f('Down_Right', 10), frameRate: 10, repeat: -1 });

        // 8. Make the player collide with the tile layer
        this.physics.add.collider(this.player, layer);
        this.physics.add.collider(this.player, wallLayer);


        // 9. Camera follows the player
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setBounds(
            0, 0, map.widthInPixels, map.heightInPixels
        );
        this.physics.world.setBounds(
            0, 0, map.widthInPixels, map.heightInPixels
        );

        // 10. Set up keyboard input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        // --- TARGET OBJECT SETUP ---

        // Store walkable tiles so we can spawn on them
        this.walkableTiles = [];
        layer.forEachTile(tile => {
            if (tile.properties?.walkable === true) {
                this.walkableTiles.push(tile);
            }
        });

        this.target = this.add.image(0, 0, 'target');
        this.target.setScale(0.05);
        this.physics.add.existing(this.target, true);

        // Spawn it on a random walkable tile
        this.spawnTarget();

        // Overlap: touching the target counts as catching it
        this.physics.add.overlap(this.player, this.target, () => {
            this.catchTarget();
        }, null, this);

        // --- TIMER & SCORE SETUP ---
        this.score = 0;
        this.round = 0;
        this.timeLimit = 60;       // starts at 60, shrinks each round
        this.timeLeft = this.timeLimit;

        // Phaser timer: fires every 1000ms (1 second)
        this.roundTimer = this.time.addEvent({
            delay: 1000,
            callback: this.tickTimer,
            callbackScope: this,
            loop: true
        });

        // --- HUD (timer + score text, fixed to camera) ---
        // Dark background bar at the top
        this.add.rectangle(320, 16, 640, 32, 0x000000, 0.5)
            .setScrollFactor(0)   // stays fixed on screen
            .setDepth(10);

        this.timerText = this.add.text(16, 8, 'Time: 60', {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(11);

        this.scoreText = this.add.text(320, 8, 'Score: 0', {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(11).setOrigin(0.5, 0);

        this.roundText = this.add.text(624, 8, 'Round: 1', {
            fontSize: '16px', fill: '#ffffff', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(11).setOrigin(1, 0);

        this.music = this.sound.add('music', {
            loop: true,
            volume: 0.3
        });
        this.music.play();
    }


    spawnTarget() {
        if (this.walkableTiles.length === 0) return;

        // Pick a random walkable tile
        const tile = Phaser.Utils.Array.GetRandom(this.walkableTiles);

        // Convert tile position to world pixels (center of tile)
        const worldX = tile.pixelX + tile.width / 2;
        const worldY = tile.pixelY + tile.height / 2;

        this.target.setPosition(worldX, worldY);
        this.target.body.reset(worldX, worldY); // sync physics body
        this.target.setVisible(true);
    }

    tickTimer() {
        this.timeLeft--;
        this.timerText.setText('Time: ' + this.timeLeft);

        // Flash red when under 5 seconds
        if (this.timeLeft <= 5) {
            this.timerText.setFill(this.timeLeft % 2 === 0 ? '#ff4444' : '#ffffff');
        }

        // Ran out of time — game over
        if (this.timeLeft <= 0) {
            this.roundTimer.remove();
            this.player.setVelocity(0);
            this.target.setVisible(false);
            this.music.stop();

            this.add.image(320, 240, 'bg-lost')
                .setDisplaySize(640, 480)
                .setScrollFactor(0).setDepth(20);

            // Show game over text
            this.add.rectangle(320, 240, 300, 100, 0x000000, 0.8)
                .setScrollFactor(0).setDepth(20);
            this.add.text(320, 220, 'GAME OVER', {
                fontSize: '28px', fill: '#ff4444', fontStyle: 'bold'
            }).setScrollFactor(0).setDepth(21).setOrigin(0.5);
            this.add.text(320, 255, 'Score: ' + this.score, {
                fontSize: '18px', fill: '#ffffff'
            }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

            // Play Again button
            const btn = this.add.rectangle(320, 310, 200, 44, 0xff4444)
                .setScrollFactor(0).setDepth(21)
                .setInteractive({ useHandCursor: true });
            this.add.text(320, 310, 'PLAY AGAIN', {
                fontSize: '18px', fill: '#ffffff', fontStyle: 'bold'
            }).setScrollFactor(0).setDepth(22).setOrigin(0.5);
            btn.on('pointerover', () => btn.setFillStyle(0xcc2222));
            btn.on('pointerout', () => btn.setFillStyle(0xff4444));
            btn.on('pointerdown', () => this.scene.restart());
        }
    }

    catchTarget() {
        if (this.gameOver) return;
        this.sound.play('pickup');
        this.score++;
        this.round++;

        if (this.score >= 5) {
            this.gameOver = true;
            this.roundTimer.remove();
            this.player.setVelocity(0);
            this.target.setVisible(false);

            this.add.image(320, 240, 'bg-win')
                .setDisplaySize(640, 480)
                .setScrollFactor(0).setDepth(20);

            this.add.rectangle(320, 240, 340, 120, 0x000000, 0.85)
                .setScrollFactor(0).setDepth(20);
            this.add.text(320, 215, 'VICTORY!', {
                fontSize: '28px', fill: '#ffdd00', fontStyle: 'bold'
            }).setScrollFactor(0).setDepth(21).setOrigin(0.5);
            this.add.text(320, 255, 'You have found the\nmissing apples and are free', {
                fontSize: '16px', fill: '#ffffff'
            }).setScrollFactor(0).setDepth(21).setOrigin(0.5);
            this.add.text(320, 280, 'Click to play again', {
                fontSize: '13px', fill: '#aaaaaa'
            }).setScrollFactor(0).setDepth(21).setOrigin(0.5);

            this.input.once('pointerdown', () => this.scene.restart());
            return;
        }

        // Reduce time limit by 5 every round, minimum 5 seconds
        this.timeLimit = Math.max(5, 60 - this.round * 5);
        this.timeLeft = this.timeLimit;

        this.scoreText.setText('Score: ' + this.score);
        this.roundText.setText('Round: ' + (this.round + 1));
        this.timerText.setFill('#ffffff'); // reset color

        // Move target to a new random walkable tile
        this.spawnTarget();

        // Flash the screen green briefly
        this.cameras.main.flash(200, 0, 255, 0);
    }

    update() {
        const speed = 300;
        const { left, right, up, down } = this.cursors;
        const { W, A, S, D } = this.wasd;

        this.player.setVelocity(0);

        if (left.isDown || A.isDown) {
            this.player.setVelocityX(-speed);
            this.player.anims.play('walk-left', true);
        } else if (right.isDown || D.isDown) {
            this.player.setVelocityX(speed);
            this.player.anims.play('walk-right', true);
        } else if (up.isDown || W.isDown) {
            this.player.setVelocityY(-speed);
            this.player.anims.play('walk-up', true);
        } else if (down.isDown || S.isDown) {
            this.player.setVelocityY(speed);
            this.player.anims.play('walk-down', true);
        } else {
            // Quieto — para en el primer frame de la dirección actual
            this.player.anims.stop();
            this.player.setFrame(0); // frame parado mirando abajo
        }

        this.player.body.velocity.normalize().scale(speed);
    }
}

// Phaser configuration
const config = {
    type: Phaser.AUTO,       // auto-pick WebGL or Canvas
    width: 640,
    height: 480,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },  // top-down = no gravity
            debug: false        // set true to see hitboxes
        }
    },
    scene: [MenuScene, GameScene]
};

// Start the game
new Phaser.Game(config);