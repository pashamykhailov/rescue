import type Phaser from 'phaser';
import { BRAND_WORD_TEX, PAW_STAMP_TEX } from '../assets/pawArt';
import { TEX } from '../assets/textureKeys';

/** Радиус волнистого края печати в единицах рисунка (pawArt). */
const STAMP_R = 58;

/**
 * Печать-лапка (текстура pawStamp или pawStampSmall) с центром в (x, y);
 * radius — радиус волнистого края в пикселях.
 */
export function makePawStamp (scene: Phaser.Scene, x: number, y: number, radius: number, small = false): Phaser.GameObjects.Image
{
    const t = small ? PAW_STAMP_TEX.small : PAW_STAMP_TEX.big;

    return scene.add.image(x, y, small ? TEX.pawStampSmall : TEX.pawStamp)
        .setOrigin(t.cx / t.width, t.cy / t.height)
        .setScale(radius / (STAMP_R * t.scale));
}

/**
 * Логотип в строку (макет paw-logo.html, вариант А): печать-лапка слева, справа «Лапкинс» и «Minty Rescue».
 * unit — пикселей на единицу макета логотипа (макет 440 × 190); центр контейнера — середина логотипа.
 */
export function makeLogoRow (scene: Phaser.Scene, x: number, y: number, unit: number): Phaser.GameObjects.Container
{
    const stamp = makePawStamp(scene, (94 - 220) * unit, (104 - 106) * unit, 1.16 * STAMP_R * unit).setAngle(-8);
    const word = scene.add.image((296 - 220) * unit, 0, TEX.brandWord).setScale(unit / BRAND_WORD_TEX.scale);

    return scene.add.container(x, y, [ stamp, word ]).setName('logo');
}
