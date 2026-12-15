import Phaser from 'phaser';
import { STYLE_COLORS } from '../../../config/gameConfig';
import { STRINGS } from '../../../config/strings';
import { WORLD_CYCLE } from '../../../core/chapters';
import type { WorldId } from '../../../core/chapters';
import type { HeroOutfit } from '../../../core/level';
import { WORLD_OUTFITS } from '../../../core/levelGen';
import { firstLevelsOf, isOutfitUnlocked } from '../../../core/wardrobe';
import type { TabId } from '../../assets/tabArt';
import { drawWardrobeBear, drawWardrobeRow, WARDROBE_BEAR, WARDROBE_ROW } from '../../assets/tabArt';
import { tabTextureKey, TEX } from '../../assets/textureKeys';
import { getLevel } from '../../levelRegistry';
import { audio, haptics } from '../../services';
import { addHiResCanvas, createHiResCanvasTexture } from '../renderScale';
import { CREAM_CSS, FONT_FAMILY, JellyPill, makeHeavyText, makeJellyPill, makeToyText, uiPressFeedback } from '../ui';

/**
 * Экраны вкладок нижнего меню (кроме «Мир» — это карта): мятный фон с лучами, поверх карты.
 * «Персонаж» — гардероб образов Лапкинса, «Магазин», «Таланты», «Общение» — заглушки «Скоро».
 */

const SCREEN = {
    bg: 0xc4f3e3,
    bgLow: 0x9ee8d2,
    raysAlpha: 0.38,
    depth: 20
} as const;

/** Раскладка гардероба (от верха области под верхней строкой HUD). */
const WR = {
    titleY: 36,
    titleSize: 62,
    countY: 92,
    pedestalY: 410,
    nameY: 470,
    subY: 528,
    chipsY: 604,
    chipW: 104,
    chipGap: 7,
    chipH: 50,
    gridY: 668,
    height: 820
} as const;

/** Карточка «Скоро». */
const SOON = { width: 588, maxHeight: 700, titleSize: 64, icon: 1.7 } as const;

/** Первые уровни образов — считаются один раз (сотни уровней, детерминированно). */
let firstLevels: ReadonlyMap<HeroOutfit, number> | null = null;

function outfitFirstLevels (): ReadonlyMap<HeroOutfit, number>
{
    firstLevels ??= firstLevelsOf((n) => getLevel(n).hero);

    return firstLevels;
}

export interface TabScreenArea
{
    readonly vis: Phaser.Geom.Rectangle;
    /** Верх свободной области (под верхней строкой HUD). */
    readonly top: number;
    /** Низ свободной области (верх нижнего меню). */
    readonly bottom: number;
    readonly centerX: number;
}

/** Общая основа экрана вкладки: фон, лучи, блокировка прокрутки карты. */
abstract class TabScreen
{
    readonly container: Phaser.GameObjects.Container;
    private readonly rays: Phaser.GameObjects.Image;

    constructor (protected readonly scene: Phaser.Scene, protected readonly area: TabScreenArea, raysY: number)
    {
        const { vis } = area;
        const bg = scene.add.rectangle(vis.centerX, vis.centerY, vis.width + 4, vis.height + 4, SCREEN.bg)
            .setInteractive();
        const low = scene.add.rectangle(vis.centerX, vis.bottom, vis.width + 4, vis.height * 0.45, SCREEN.bgLow).setOrigin(0.5, 1).setAlpha(0.6);
        this.rays = scene.add.image(area.centerX, raysY, TEX.tabRays).setDisplaySize(1900, 1900).setAlpha(SCREEN.raysAlpha);
        this.container = scene.add.container(0, 0, [ bg, low, this.rays ]).setDepth(SCREEN.depth);
    }

    update (delta: number): void
    {
        this.rays.rotation += delta * 0.00006;
    }

    destroy (): void
    {
        this.container.destroy();
    }
}

/** Заглушка вкладки: карточка-желе, буквы-игрушки, большой кубик-значок, «Скоро». */
export class SoonScreen extends TabScreen
{
    private readonly icon: Phaser.GameObjects.Image;
    private readonly iconY: number;

    constructor (scene: Phaser.Scene, area: TabScreenArea, id: Exclude<TabId, 'world' | 'hero'>)
    {
        const avail = area.bottom - area.top;
        const h = Math.min(SOON.maxHeight, avail - 80);
        const cy = area.top + avail / 2;
        super(scene, area, cy - h * 0.06);
        const cx = area.centerX;
        const top = cy - h / 2;

        const card = makeJellyPill(scene, cx, cy, '', { kind: 'cream', width: SOON.width, faceHeight: h });
        const title = makeToyText(scene, cx, top + 90, STRINGS.tabs[id], { size: SOON.titleSize });
        this.iconY = top + h * 0.44;
        const glow = scene.add.image(cx, this.iconY, TEX.tabGlow).setDisplaySize(330, 330);
        this.icon = scene.add.image(cx, this.iconY, tabTextureKey(id)).setScale(SOON.icon);
        const [ l1, l2 ] = STRINGS.tabs.soonText[id];
        const lines = scene.add.text(cx, top + h * 0.72, `${l1}\n${l2}`, {
            fontFamily: FONT_FAMILY, fontSize: '31px', fontStyle: 'bold', color: STYLE_COLORS.inkCss, align: 'center', lineSpacing: 8
        }).setOrigin(0.5);

        const soonText = makeHeavyText(scene, 0, 1, STRINGS.tabs.soon, 30, CREAM_CSS);
        const pw = soonText.width + 80;
        const ph = 56;
        const pillBg = scene.add.graphics();
        pillBg.fillStyle(0x06191c, 1);
        pillBg.fillRoundedRect(-pw / 2, -ph / 2 + 5, pw, ph, ph / 2);
        pillBg.fillStyle(STYLE_COLORS.ink, 1);
        pillBg.fillRoundedRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
        const pill = scene.add.container(cx, top + h - 74, [ pillBg, soonText ]);

        this.container.add([ card, title, glow, this.icon, lines, pill ]);
        this.container.setName(`screen-${id}`);
    }

    override update (delta: number): void
    {
        super.update(delta);
        const t = this.scene.time.now;
        this.icon.setY(this.iconY + Math.sin(t / 600) * 8).setAngle(Math.sin(t / 900) * 3);
    }
}

/** «Персонаж»: гардероб образов Лапкинса — крупный мишка на подставке, миры-вкладки, 5 образов мира. */
export class WardrobeScreen extends TabScreen
{
    private readonly first = outfitFirstLevels();
    private world: WorldId;
    private selected: HeroOutfit;
    private readonly y0: number;
    private readonly bear: Phaser.GameObjects.Image;
    private readonly bearTex: Phaser.Textures.CanvasTexture | null;
    private readonly namePill: JellyPill;
    private readonly sub: Phaser.GameObjects.Text;
    /** Кубики миров: [обычный, выбранный]. */
    private readonly chips: (readonly [ JellyPill, JellyPill ])[] = [];
    private readonly rowLayer: Phaser.GameObjects.Container;
    private readonly ring: Phaser.GameObjects.Graphics;

    constructor (scene: Phaser.Scene, area: TabScreenArea, private readonly reached: number, outfit: HeroOutfit)
    {
        const y0 = area.top + Math.max(0, (area.bottom - area.top - WR.height) / 2);
        super(scene, area, y0 + WR.pedestalY - 150);
        this.y0 = y0;
        this.selected = outfit;
        this.world = WORLD_CYCLE.find((w) => WORLD_OUTFITS[w].includes(outfit)) ?? 'water';
        const cx = area.centerX;

        const title = makeToyText(scene, cx, y0 + WR.titleY, STRINGS.heroName, { size: WR.titleSize });
        const open = [ ...WORLD_CYCLE ].reduce((n, w) => n + WORLD_OUTFITS[w].filter((o) => isOutfitUnlocked(this.first, o, reached)).length, 0);
        const total = WORLD_CYCLE.length * 5;
        const count = makeHeavyText(scene, cx, y0 + WR.countY, STRINGS.tabs.wardrobeCount(open, total), 24, STYLE_COLORS.inkCss).setAlpha(0.6);

        // Подставка — желейная шайба.
        const ped = scene.add.graphics();
        const py = y0 + WR.pedestalY;
        ped.fillStyle(STYLE_COLORS.ink, 1);
        ped.fillEllipse(cx, py + 14, 360, 100);
        ped.fillStyle(0x1ba584, 1);
        ped.fillEllipse(cx, py + 10, 352, 90);
        ped.fillStyle(0x3bddb0, 1);
        ped.fillEllipse(cx, py - 4, 352, 78);
        ped.fillStyle(0xffffff, 0.3);
        ped.fillEllipse(cx - 40, py - 18, 200, 22);

        this.bearTex = scene.textures.exists('wardrobe-bear')
            ? scene.textures.get('wardrobe-bear') as Phaser.Textures.CanvasTexture
            : createHiResCanvasTexture(scene, 'wardrobe-bear', WARDROBE_BEAR.width, WARDROBE_BEAR.height);
        this.bear = scene.add.image(cx, py + 4, 'wardrobe-bear').setOrigin(0.5, WARDROBE_BEAR.footY / WARDROBE_BEAR.height);

        this.namePill = makeJellyPill(scene, cx, y0 + WR.nameY, '', { kind: 'cream', width: 380, faceHeight: 62, fontSize: 32 });
        this.sub = scene.add.text(cx, y0 + WR.subY, '', {
            fontFamily: FONT_FAMILY, fontSize: '25px', fontStyle: 'bold', color: STYLE_COLORS.inkCss
        }).setOrigin(0.5).setAlpha(0.75);

        this.container.add([ title, count, ped, this.bear, this.namePill, this.sub ]);

        // Миры.
        const chipsW = WORLD_CYCLE.length * WR.chipW + (WORLD_CYCLE.length - 1) * WR.chipGap;
        WORLD_CYCLE.forEach((w, i) =>
        {
            const x = cx - chipsW / 2 + WR.chipW / 2 + i * (WR.chipW + WR.chipGap);
            const make = (kind: 'cream' | 'mint') => makeJellyPill(scene, x, y0 + WR.chipsY, STRINGS.world[w], {
                kind, width: WR.chipW, faceHeight: WR.chipH, fontSize: 18, name: kind === 'cream' ? `world-${w}` : undefined
            });
            const off = make('cream');
            const on = make('mint');
            off.setInteractive({ useHandCursor: true });
            off.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
            {
                if (w !== this.world)
                {
                    uiPressFeedback();
                    this.world = w;
                    this.drawRow();
                }
            });
            this.chips.push([ off, on ]);
            this.container.add([ off, on ]);
        });

        this.rowLayer = scene.add.container(0, 0);
        this.ring = scene.add.graphics();
        this.container.add([ this.rowLayer, this.ring ]);
        this.container.setName('screen-hero');

        this.drawRow();
        this.showOutfit(outfit, false);
    }

    /** Кубики-миры (активный — мятный) и пять образов выбранного мира. */
    private drawRow (): void
    {
        const scene = this.scene;
        WORLD_CYCLE.forEach((w, i) =>
        {
            const [ off, on ] = this.chips[i];
            off.setVisible(w !== this.world);
            on.setVisible(w === this.world);
        });

        this.rowLayer.removeAll(true);
        const R = WARDROBE_ROW;
        const outfits = WORLD_OUTFITS[this.world];
        const unlocked = outfits.map((o) => isOutfitUnlocked(this.first, o, this.reached));
        const cx = this.area.centerX;
        const rowW = R.step * outfits.length;
        const top = this.y0 + WR.gridY;

        outfits.forEach((outfit, i) =>
        {
            const x = cx - rowW / 2 + R.step * (i + 0.5);
            const cell = makeJellyPill(scene, x, top + R.cellH / 2, '', {
                kind: unlocked[i] ? 'cream' : 'muted', width: R.cellW, faceHeight: R.cellH, name: `outfit-${outfit}`
            });
            cell.setInteractive({ useHandCursor: true });
            cell.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.onCell(outfit, cell, unlocked[i]));
            this.rowLayer.add(cell);
        });

        const key = `wardrobe-row-${this.world}-${unlocked.map((u) => (u ? 1 : 0)).join('')}`;

        if (!scene.textures.exists(key))
        {
            addHiResCanvas(scene, key, rowW, R.cellH, (c) => drawWardrobeRow(c, outfits, unlocked));
        }

        this.rowLayer.add(scene.add.image(cx - rowW / 2, top, key).setOrigin(0, 0));
        this.drawRing();
    }

    private onCell (outfit: HeroOutfit, cell: JellyPill, open: boolean): void
    {
        if (!open)
        {
            audio.sfx.invalid();
            haptics.invalid();
            this.scene.tweens.add({ targets: cell, x: cell.x + 8, duration: 50, yoyo: true, repeat: 2 });
            const n = this.first.get(outfit);
            this.sub.setText(n !== undefined ? STRINGS.tabs.wardrobeLocked(n) : STRINGS.tabs.soon);

            return;
        }

        uiPressFeedback();
        this.showOutfit(outfit, true);
    }

    /** Крупный мишка в образе, название и откуда образ. */
    private showOutfit (outfit: HeroOutfit, animate: boolean): void
    {
        this.selected = outfit;
        const tex = this.bearTex;

        if (tex)
        {
            drawWardrobeBear(tex.context, outfit);
            tex.refresh();
        }

        this.namePill.setLabel(STRINGS.outfit[outfit]);
        const n = this.first.get(outfit);
        this.sub.setText(n !== undefined ? STRINGS.tabs.wardrobeOpen(n) : '');
        this.drawRing();

        if (animate)
        {
            this.scene.tweens.killTweensOf(this.bear);
            this.bear.setScale(0.86, 1.12);
            this.scene.tweens.add({ targets: this.bear, scaleX: 1, scaleY: 1, duration: 360, ease: 'Back.easeOut' });
        }
    }

    /** Мятная рамка вокруг выбранного образа (если он в показанном мире). */
    private drawRing (): void
    {
        const R = WARDROBE_ROW;
        const outfits = WORLD_OUTFITS[this.world];
        const i = outfits.indexOf(this.selected);
        this.ring.clear();

        if (i < 0)
        {
            return;
        }

        const x = this.area.centerX - (R.step * outfits.length) / 2 + R.step * (i + 0.5);
        const top = this.y0 + WR.gridY;
        this.ring.lineStyle(7, 0x1ba584, 1);
        this.ring.strokeRoundedRect(x - R.cellW / 2 - 7, top - 7, R.cellW + 14, R.cellH + 24, 34);
        this.ring.fillStyle(0x1ba584, 1);
        this.ring.fillCircle(x + R.cellW / 2 - 4, top + 2, 15);
        this.ring.fillStyle(0xffffff, 1);
        this.ring.fillCircle(x + R.cellW / 2 - 4, top + 2, 6);
    }
}

export type AnyTabScreen = SoonScreen | WardrobeScreen;
