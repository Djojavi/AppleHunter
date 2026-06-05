// ─── Game Constants ────────────────────────────────────────────────────────────

export const GAME_WIDTH  = 640;
export const GAME_HEIGHT = 480;

export const PLAYER_SPEED   = 300;
export const APPLES_TO_WIN  = 5;
export const INITIAL_TIME   = 60;   // seconds
export const TIME_REDUCTION = 5;    // seconds removed per apple caught
export const MIN_TIME       = 5;    // floor for the timer

// Walk-animation folder names (matches your asset filenames)
export const WALK_FOLDERS = ['Down_Left', 'Down_Right', 'Up_Left', 'Up_Right'];
export const WALK_FRAMES  = 10;