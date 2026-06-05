// ─── main.js ───────────────────────────────────────────────────────────────────
// Entry point. Imports scenes, builds the Phaser config, and starts the game.

import { GAME_WIDTH, GAME_HEIGHT } from './constants.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';

const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false,          // flip to true to see hitboxes
        },
    },
    scene: [MenuScene, GameScene],
};

new Phaser.Game(config);