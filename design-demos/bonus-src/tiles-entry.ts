// Настоящие плитки игры для макета (src/game/assets/placeholders.ts).
import { drawTile } from '../../src/game/assets/placeholders';
(window as unknown as { GameTile: unknown }).GameTile = drawTile;
