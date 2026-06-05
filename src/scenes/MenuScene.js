// ─── MenuScene ─────────────────────────────────────────────────────────────────

export default class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    preload() {
        this.load.image('background', 'assets/background.png');
        this.load.audio('music', 'assets/menu-music.mp3');
    }

    create() {
        const cx = 320;
        const cy = 240;

        this.add.image(cx, cy, 'background');

        // ── Title ──────────────────────────────────────────────────────────────
        this.add.rectangle(cx, cy - 100, 300, 50, 0x000000, 0.6);
        this.add.text(cx, cy - 100, 'Apple Hunt', {
            fontSize: '36px',
            fill: '#ffdd00',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        // ── Instructions ───────────────────────────────────────────────────────
        this.add.rectangle(cx, cy + 10, 380, 100, 0x000000, 0.6);
        this.add.text(cx, cy - 20, 'Find the 5 missing apples\nbefore your time runs out', {
            fontSize: '16px',
            fill: '#ffffff',
            align: 'center',
        }).setOrigin(0.5);

        this.add.text(cx, cy + 40, 'Use WASD or arrow keys to move', {
            fontSize: '14px',
            fill: '#aaaaaa',
            align: 'center',
        }).setOrigin(0.5);

        // ── Play button ────────────────────────────────────────────────────────
        const btn = this.add.rectangle(cx, cy + 110, 200, 48, 0xffdd00)
            .setInteractive({ useHandCursor: true });

        this.add.text(cx, cy + 110, 'PLAY NOW', {
            fontSize: '20px',
            fill: '#1a1a2e',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        btn.on('pointerover',  () => btn.setFillStyle(0xffaa00));
        btn.on('pointerout',   () => btn.setFillStyle(0xffdd00));
        btn.on('pointerdown',  () => this.scene.start('GameScene'));

        // ── Music ──────────────────────────────────────────────────────────────
        this.sound.add('music', { loop: true, volume: 0.3 }).play();
    }
}