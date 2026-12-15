// Настоящие рисунки игры для макета вкладок (собирает build.mjs; drawItem экспортируется при сборке).
// @ts-expect-error OUTFITS добавляется в экспорт при сборке макета
import { drawHeroFigure, OUTFITS } from '../../src/game/assets/heroArt';
import * as kit from '../../src/game/assets/heroKit';
import * as bonus from '../../src/game/assets/bonusArt';
import { drawTile } from '../../src/game/assets/placeholders';
import { drawPaw, drawPawStamp } from '../../src/game/assets/pawArt';
import { drawTabTile, TAB_IDS } from '../../src/game/assets/tabArt';
// @ts-expect-error drawItem добавляется в экспорт при сборке макета
import { drawItem, MAT } from '../../src/game/view/map/mapArt';
(window as unknown as { G: unknown }).G = { OUTFITS, drawHeroFigure, kit, bonus, drawTile, drawPaw, drawPawStamp, drawTabTile, TAB_IDS, drawItem, MAT };
