// ─── MapUtils ──────────────────────────────────────────────────────────────────
// Reusable helpers for Tiled map setup.

/**
 * Collects every tile whose custom property `walkable === true`.
 * @param {Phaser.Tilemaps.TilemapLayer} layer
 * @returns {Phaser.Tilemaps.Tile[]}
 */
export function getWalkableTiles(layer) {
    const tiles = [];
    layer.forEachTile(tile => {
        if (tile.properties?.walkable === true) tiles.push(tile);
    });
    return tiles;
}

/**
 * Sets collision on every tile in a layer, then lifts it from walkable ones.
 * @param {Phaser.Tilemaps.TilemapLayer} layer
 */
export function applyWalkableCollision(layer) {
    layer.setCollisionBetween(1, 999);
    layer.forEachTile(tile => {
        if (tile.properties?.walkable === true) {
            tile.setCollision(false, false, false, false);
        }
    });
}

/**
 * Returns the world-pixel center of a tile.
 * @param {Phaser.Tilemaps.Tile} tile
 * @returns {{ x: number, y: number }}
 */
export function tileCenterWorld(tile) {
    return {
        x: tile.pixelX + tile.width  / 2,
        y: tile.pixelY + tile.height / 2,
    };
}