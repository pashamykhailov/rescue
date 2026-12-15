import Phaser from 'phaser';
import { STYLE_COLORS } from '../../../config/gameConfig';
import { STRINGS } from '../../../config/strings';
import type { TabId } from '../../assets/tabArt';
import { TAB_IDS, TAB_TEX } from '../../assets/tabArt';
import { tabTextureKey, TEX } from '../../assets/textureKeys';
import type { JellyPill } from '../ui';
import { CREAM_CSS, FONT_HEAVY, makeJellyPill } from '../ui';

/**
 * Нижнее меню «Желейная полка» (макет design-demos/tabbar.html, вариант А; × MAP_K от макета 390):
 * кремовый желейный лоток, в нём цветные кубики-значки вкладок. Активный кубик выпрыгивает над полкой,
 * под ним свечение и тёмная плашка с названием; покачивается.
 */
export const TAB_BAR = {
    /** Высота полосы над нижним вырезом экрана. */
    height: 138,
    /** Отступ снизу, если у экрана нет выреза. */
    minBottom: 10,
    /** Центр лица неактивного кубика и его масштаб (от активного). */
    restY: 64,
    restScale: 0.64,
    /** Центр лица активного кубика (над верхом полосы — отрицательный). */
    activeY: 2,
    /** Плашка с названием. */
    labelY: 110,
    labelH: 42,
    labelFont: 26,
    /** Свечение под активным кубиком: центр и размер. */
    glowY: 8,
    glowSize: 250,
    /** Скругление верхних углов лотка. */
    radius: 50,
    /** Активный кубик не ближе к краю экрана (центр). */
    edge: 84,
    /** Длительность переключения (мс). */
    switchMs: 300
} as const;

const B = TAB_BAR;

export class TabBar
{
    readonly container: Phaser.GameObjects.Container;
    /** Верх полосы (координаты сцены). */
    readonly top: number;
    private active: TabId;
    private readonly holders = new Map<TabId, Phaser.GameObjects.Container>();
    private readonly tiles = new Map<TabId, Phaser.GameObjects.Image>();
    private readonly xs = new Map<TabId, number>();
    private readonly glow: Phaser.GameObjects.Image;
    /** Слой кубиков: активный поднимается поверх соседей. */
    private readonly tilesLayer: Phaser.GameObjects.Container;
    private readonly label: Phaser.GameObjects.Container;
    private readonly labelBg: Phaser.GameObjects.Graphics;
    private readonly labelText: Phaser.GameObjects.Text;
    /** Наклейки «Новое» на кубиках. */
    private readonly badges = new Map<TabId, JellyPill>();
    private readonly sparkles: Phaser.GameObjects.Image[] = [];
    private readonly minX: number;
    private readonly maxX: number;

    constructor (
        private readonly scene: Phaser.Scene,
        vis: Phaser.Geom.Rectangle,
        centerX: number,
        width: number,
        insetBottom: number,
        active: TabId,
        private readonly onSelect: (id: TabId) => void
    )
    {
        this.active = active;
        this.minX = vis.x;
        this.maxX = vis.right;
        const bottomPad = Math.max(insetBottom, B.minBottom);
        this.top = vis.bottom - bottomPad - B.height;
        const top = this.top;
        this.container = scene.add.container(0, 0).setDepth(30);

        // Лоток: контур, кремовое лицо, блик по верху.
        const tray = scene.add.graphics();
        const x0 = vis.x - 8;
        const w0 = vis.width + 16;
        const h0 = vis.bottom - top + 20;
        const R = { tl: B.radius, tr: B.radius, bl: 0, br: 0 };
        tray.fillStyle(STYLE_COLORS.ink, 0.12);
        tray.fillRoundedRect(x0, top - 12, w0, h0, R);
        tray.fillStyle(STYLE_COLORS.ink, 1);
        tray.fillRoundedRect(x0, top - 5, w0, h0, { tl: B.radius + 3, tr: B.radius + 3, bl: 0, br: 0 });
        tray.fillStyle(STYLE_COLORS.cream, 1);
        tray.fillRoundedRect(x0 + 2, top, w0 - 4, h0, R);
        tray.fillStyle(0xffffff, 0.7);
        tray.fillRoundedRect(vis.x + 56, top + 9, vis.width - 112, 9, 4.5);
        // Блокирует прокрутку карты, начатую на полосе.
        tray.setInteractive(new Phaser.Geom.Rectangle(x0, top - 10, w0, h0 + 10), Phaser.Geom.Rectangle.Contains);
        this.container.add(tray);

        this.glow = scene.add.image(0, top + B.glowY, TEX.tabGlow).setDisplaySize(B.glowSize, B.glowSize).setAlpha(0.95);
        this.container.add(this.glow);

        this.tilesLayer = scene.add.container(0, 0);
        this.container.add(this.tilesLayer);
        const cw = width / TAB_IDS.length;
        const originY = TAB_TEX.cy / TAB_TEX.size;

        TAB_IDS.forEach((id, i) =>
        {
            const x = centerX - width / 2 + cw * (i + 0.5);
            this.xs.set(id, x);
            const tile = scene.add.image(0, 0, tabTextureKey(id)).setOrigin(0.5, originY);
            const holder = scene.add.container(x, top + B.restY, [ tile ]).setScale(B.restScale);
            this.holders.set(id, holder);
            this.tiles.set(id, tile);
            this.tilesLayer.add(holder);
        });

        // Плашка с названием активной вкладки.
        this.labelBg = scene.add.graphics();
        this.labelText = scene.add.text(0, 0, '', {
            fontFamily: FONT_HEAVY, fontSize: `${B.labelFont}px`, fontStyle: '900', color: CREAM_CSS
        }).setOrigin(0.5, 0.5);
        this.label = scene.add.container(0, top + B.labelY, [ this.labelBg, this.labelText ]);
        this.container.add(this.label);

        // Искорки у активного кубика.
        for (const [ dx, dy, s ] of [ [ -74, -48, 0.42 ], [ 70, -36, 0.32 ], [ 56, -70, 0.26 ] ] as const)
        {
            const star = scene.add.image(dx, top + dy, TEX.particleStar).setScale(s).setData('dx', dx);
            this.sparkles.push(star);
            this.container.add(star);
        }

        // Зоны нажатия — поверх всего, по одной на вкладку (имя — для автопроверки).
        TAB_IDS.forEach((id) =>
        {
            const x = this.xs.get(id) ?? 0;
            const zone = scene.add.zone(x, top + B.height / 2 - 20, cw, B.height + 40).setName(`tab-${id}`)
                .setInteractive({ useHandCursor: true });
            const holder = this.holders.get(id);
            let down = false;
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
            {
                down = true;
                this.tiles.get(id)?.setScale(0.92);
            });
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
            {
                down = false;
                this.tiles.get(id)?.setScale(1);
            });
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
            {
                this.tiles.get(id)?.setScale(1);

                if (down && holder)
                {
                    down = false;
                    this.select(id);
                }
            });
            this.container.add(zone);
        });

        this.applyActive(false);
    }

    get current (): TabId
    {
        return this.active;
    }

    /** Нажатие на вкладку: переключение (на ту же — лёгкий подскок). */
    select (id: TabId): void
    {
        if (id === this.active)
        {
            const holder = this.holders.get(id);

            if (holder)
            {
                this.scene.tweens.add({ targets: holder, scaleX: 1.08, scaleY: 0.94, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
            }

            return;
        }

        this.active = id;
        this.applyActive(true);
        this.onSelect(id);
    }

    /** На каких вкладках висит наклейка «Новое». */
    setNew (ids: readonly string[]): void
    {
        for (const id of TAB_IDS)
        {
            const on = ids.includes(id);
            const badge = this.badges.get(id);

            if (on && !badge)
            {
                const pill = makeJellyPill(this.scene, 26, -70, STRINGS.tour.badge, { kind: 'hot', faceHeight: 50, fontSize: 32, name: `new-${id}` });
                this.holders.get(id)?.add(pill);
                this.badges.set(id, pill);
            }
            else if (!on && badge)
            {
                badge.destroy();
                this.badges.delete(id);
            }
        }
    }

    private applyActive (animate: boolean): void
    {
        const top = this.top;
        const ms = animate ? B.switchMs : 0;

        for (const id of TAB_IDS)
        {
            const holder = this.holders.get(id);

            if (!holder)
            {
                continue;
            }

            const on = id === this.active;
            this.scene.tweens.killTweensOf(holder);

            if (on)
            {
                this.tilesLayer.bringToTop(holder);
            }

            const y = top + (on ? B.activeY : B.restY);
            const scale = on ? 1 : B.restScale;
            // Крупный активный кубик у края экрана чуть сдвинут внутрь.
            const bx = this.xs.get(id) ?? 0;
            const x = on ? Phaser.Math.Clamp(bx, this.minX + B.edge, this.maxX - B.edge) : bx;

            if (ms > 0)
            {
                this.scene.tweens.add({ targets: holder, x, y, scaleX: scale, scaleY: scale, duration: on ? ms : ms * 0.7, ease: on ? 'Back.easeOut' : 'Quad.easeOut' });
            }
            else
            {
                holder.setPosition(x, y).setScale(scale);
            }
        }

        const x = Phaser.Math.Clamp(this.xs.get(this.active) ?? 0, this.minX + B.edge, this.maxX - B.edge);
        const name = STRINGS.tabs[this.active];
        this.labelText.setText(name);
        const w = Math.ceil(this.labelText.width) + 36;
        const h = B.labelH;
        this.labelBg.clear();
        this.labelBg.fillStyle(0x06191c, 1);
        this.labelBg.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
        this.labelBg.fillStyle(STYLE_COLORS.ink, 1);
        this.labelBg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
        this.labelText.setY(1);

        // У крайних вкладок плашка не вылезает за край экрана.
        const lx = Phaser.Math.Clamp(x, this.minX + w / 2 + 10, this.maxX - w / 2 - 10);
        this.scene.tweens.killTweensOf([ this.glow, this.label ]);

        if (ms > 0)
        {
            this.scene.tweens.add({ targets: this.glow, x, duration: ms * 0.8, ease: 'Quad.easeOut' });
            this.label.setX(lx).setScale(0.6).setAlpha(0);
            this.scene.tweens.add({ targets: this.label, scale: 1, alpha: 1, duration: ms * 0.8, delay: ms * 0.3, ease: 'Back.easeOut' });
        }
        else
        {
            this.glow.setX(x);
            this.label.setX(lx).setScale(1).setAlpha(1);
        }

        this.sparkles.forEach((s) => s.setX(x + (s.getData('dx') as number)));
    }

    /** Покачивание активного кубика и мерцание искорок. */
    update (time: number): void
    {
        const tile = this.tiles.get(this.active);

        if (tile)
        {
            tile.setY(Math.sin(time / 520) * 4);
            tile.setAngle(Math.sin(time / 900) * 2);
        }

        // Наклейка «Новое» спокойно висит и раз в пару секунд подпрыгивает.
        const beat = Math.max(0, Math.sin((time % 2200) / 2200 * Math.PI * 5)) * (time % 2200 < 880 ? 1 : 0);
        this.badges.forEach((b) => b.setAngle(-7 + beat * 9).setScale(1 + beat * 0.12));

        this.sparkles.forEach((s, i) => s.setAlpha(0.55 + 0.45 * Math.sin(time / 300 + i * 2.1)));

        for (const id of TAB_IDS)
        {
            if (id !== this.active)
            {
                this.tiles.get(id)?.setY(0).setAngle(0);
            }
        }
    }
}
