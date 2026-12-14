import Phaser from 'phaser';
import type { HudTheme } from '../../config/gameConfig';
import { STYLE_COLORS, SUPER } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { HUD_PILL } from '../assets/placeholders';
import { SUPER_BUTTON_TEX } from '../assets/pawArt';
import { TEX } from '../assets/textureKeys';
import type { Pt } from './lightning';
import { boltPoints, roundedRectPerimeter, strokeFlat } from './lightning';
import { FONT_HEAVY, hudPill } from './ui';

/** Высота лицевой грани капсулы — как у остальных плашек HUD. */
const FACE = 76;
/** «Плюсик» батарейки справа. */
const NUB_W = 12;
/** Ячейки: высота и промежуток. */
const CELL_H = 46;
const CELL_GAP = 6;
/** Цвета «электричества» (макет: жёлто-белый). */
const ELEC = 0xffd23a;
const ELEC_LIGHT = 0xfff2a0;
const ELEC_DEEP = 0xf2a400;
const SPARK = 0xffe14d;
/** Сколько искр заряда может лететь одновременно. */
const ORB_POOL = 5;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const outBack = (k: number, s = 2.2): number => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

/** Искра заряда: летит из поля в ячейку шкалы по дуге. */
interface Orb
{
    readonly glow: Phaser.GameObjects.Image;
    readonly core: Phaser.GameObjects.Arc;
    active: boolean;
    elapsed: number;
    value: number;
    x0: number;
    y0: number;
    cx: number;
    cy: number;
    x1: number;
    y1: number;
}

/**
 * Шкала супер-приёма «Лапка-батарейка» (макет super-meter.html, вариант C) в строке HUD:
 * мятная кнопка-лапка + 5 ячеек, которые зажигаются по одной. Полная — ячейки сливаются в золотую полосу «ЖМИ!»,
 * по корпусу бегает молния, лапка золотая и «штампует». В режиме выбора цвета — состояние «ОТМЕНА».
 * Вся анимация — в update (кадровая): на паузе сцены шкала стоит.
 */
export class SuperMeterView
{
    /** Шкала дошла до полной (после прилёта последней искры) — звук и вибрация у Level. */
    onFull: (() => void) | null = null;

    private readonly x0: number;
    private readonly y: number;
    private readonly bodyW: number;
    private readonly bx: number;
    private readonly xs: number;
    private readonly xe: number;
    private readonly cw: number;
    private readonly halo: Phaser.GameObjects.Graphics;
    private readonly glow: Phaser.GameObjects.Image;
    private readonly nub: Phaser.GameObjects.Graphics;
    private readonly cellsG: Phaser.GameObjects.Graphics;
    private readonly crackle: Phaser.GameObjects.Graphics;
    /** Искорки внутри полосы — под надписью «ЖМИ!». */
    private readonly inner: Phaser.GameObjects.Graphics;
    private readonly label: Phaser.GameObjects.Text;
    private readonly button: Phaser.GameObjects.Image;
    private readonly cancelBadge: Phaser.GameObjects.Container;
    private readonly perimeter: Pt[];
    private readonly orbs: Orb[] = [];
    private readonly hud: HudTheme;
    /** Заряд, который уже «долетел» (0..1), и показанный (догоняет плавно). */
    private landed = 0;
    private shown = 0;
    private fullShown = false;
    private armed = false;
    /** Время в полном состоянии (мс) и общий счётчик. */
    private fullMs = 0;
    private clock = 0;
    private crackleMs = 0;
    /** Подскок ячейки, в которую влетела искра. */
    private bumpMs = -1;
    private bumpCell = 0;
    private pressed = false;
    private reducedSeed = 1;

    constructor (scene: Phaser.Scene, x: number, y: number, pillKey: string, hud: HudTheme, depth: number, onTap: () => void)
    {
        this.hud = hud;
        this.x0 = x;
        this.y = y;
        this.bodyW = SUPER.width - NUB_W + 2;
        const r = SUPER.buttonR;
        this.bx = x + r - 2;
        this.xs = this.bx + r + 10;
        this.xe = x + this.bodyW - 12;
        this.cw = (this.xe - this.xs - CELL_GAP * (SUPER.cells - 1)) / SUPER.cells;
        const top = y - FACE / 2;

        // Сияние полной шкалы (за корпусом) и свечение за лапкой.
        this.halo = scene.add.graphics().setDepth(depth - 0.05).setVisible(false);
        this.halo.fillStyle(SPARK, 1);
        this.halo.fillRoundedRect(x - 7, top - 7, this.bodyW + NUB_W + 12, FACE + HUD_PILL.thickness + 14, 32);
        this.glow = scene.add.image(this.bx, y, TEX.glowDot).setDepth(depth - 0.04).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);

        // Корпус: тёмная плашка мира + «плюсик» батарейки.
        hudPill(scene, pillKey, x, top, this.bodyW, FACE, depth);
        this.nub = scene.add.graphics().setDepth(depth - 0.01);
        this.drawNub(false);

        this.cellsG = scene.add.graphics().setDepth(depth + 0.1);
        this.label = scene.add.text((this.xs + this.xe) / 2, y + 1, STRINGS.super.ready, {
            fontFamily: FONT_HEAVY, fontSize: '32px', fontStyle: '900', color: STYLE_COLORS.inkCss
        }).setOrigin(0.5).setDepth(depth + 0.2).setVisible(false);

        // Кнопка-лапка (текстура в 2× — масштаб 0.5).
        const t = SUPER_BUTTON_TEX;
        this.button = scene.add.image(this.bx, y, TEX.superPaw)
            .setOrigin(t.cx / t.width, t.cy / t.height)
            .setScale(1 / t.scale)
            .setDepth(depth + 0.3);

        // Значок «отмена» на лапке в режиме выбора цвета.
        const badge = scene.add.graphics();
        badge.fillStyle(STYLE_COLORS.ink, 1);
        badge.fillCircle(0, 2, 15);
        badge.fillStyle(STYLE_COLORS.cream, 1);
        badge.fillCircle(0, 0, 15);
        badge.lineStyle(4, STYLE_COLORS.ink, 1);
        badge.lineBetween(-6, -6, 6, 6);
        badge.lineBetween(6, -6, -6, 6);
        this.cancelBadge = scene.add.container(this.bx + r * 0.72, y - r * 0.68, [ badge ]).setDepth(depth + 0.4).setVisible(false);

        this.crackle = scene.add.graphics().setDepth(depth + 0.5);
        this.inner = scene.add.graphics().setDepth(depth + 0.15);
        this.perimeter = roundedRectPerimeter(x - 2, top - 2, this.bodyW + NUB_W, FACE + 4, 30, 6);

        for (let i = 0; i < ORB_POOL; i++)
        {
            const glow = scene.add.image(0, 0, TEX.glowDot).setScale(1.6).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 0.6).setVisible(false);
            const core = scene.add.circle(0, 0, 6, 0xffffff).setDepth(depth + 0.61).setVisible(false);
            this.orbs.push({ glow, core, active: false, elapsed: 0, value: 0, x0: 0, y0: 0, cx: 0, cy: 0, x1: 0, y1: 0 });
        }

        // Зона нажатия на всю капсулу: шире кнопки и не ниже SUPER.hitHeight.
        const zone = scene.add.zone(x + SUPER.width / 2, y + 4, SUPER.width + 8, SUPER.hitHeight)
            .setName('btn-super')
            .setDepth(depth + 0.7)
            .setInteractive({ useHandCursor: true });
        zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
        {
            this.pressed = true;
        });
        zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
        {
            this.pressed = false;
        });
        zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
        {
            if (this.pressed)
            {
                this.pressed = false;
                onTap();
            }
        });

        this.redrawCells();
    }

    /** Ширина капсулы (для раскладки HUD). */
    get width (): number
    {
        return SUPER.width;
    }

    /** Центр кнопки-лапки: отсюда бьют молнии. */
    get pawPos (): { x: number; y: number }
    {
        return { x: this.bx, y: this.y };
    }

    /** Шкала показана полной (искры долетели) — можно нажимать. */
    get ready (): boolean
    {
        return this.fullShown;
    }

    /**
     * Новый заряд 0..1. from — откуда в поле летит искра (центр собранных фишек); без from — сразу.
     */
    setCharge (fraction: number, from?: { x: number; y: number }): void
    {
        const value = clamp01(fraction);

        if (!from)
        {
            this.land(value);

            return;
        }

        const orb = this.orbs.find((o) => !o.active);

        if (!orb)
        {
            this.land(value);

            return;
        }

        const cell = Math.min(SUPER.cells - 1, Math.floor(Math.max(0, value - 1e-6) * SUPER.cells));
        orb.active = true;
        orb.elapsed = 0;
        orb.value = value;
        orb.x0 = from.x;
        orb.y0 = from.y;
        orb.x1 = this.cellX(cell) + this.cw / 2;
        orb.y1 = this.y;
        // Дуга через середину экрана, выше старта.
        orb.cx = (from.x + orb.x1) / 2 + 80;
        orb.cy = Math.min(from.y, orb.y1) + (from.y - orb.y1) * 0.25;
        orb.glow.setPosition(from.x, from.y).setVisible(true);
        orb.core.setPosition(from.x, from.y).setVisible(true);
    }

    /** Режим выбора цвета: лапка с «крестиком», на полосе «ОТМЕНА». */
    setArmed (armed: boolean): void
    {
        this.armed = armed;
        this.cancelBadge.setVisible(armed);
        this.label.setText(armed ? STRINGS.super.cancel : STRINGS.super.ready);
        this.redrawCells();
    }

    /** Приём сработал: ячейки разряжаются справа налево, шкала снова пустая. */
    discharge (): void
    {
        this.armed = false;
        this.cancelBadge.setVisible(false);
        this.landed = 0;
        this.fullShown = false;
        this.fullMs = 0;

        for (const o of this.orbs)
        {
            o.active = false;
            o.glow.setVisible(false);
            o.core.setVisible(false);
        }

        this.setFullLook(false);
    }

    update (delta: number): void
    {
        this.clock += delta;
        this.updateOrbs(delta);

        // Показанный заряд догоняет: разряд — быстро, заряд — мягко.
        const target = this.landed;
        const rate = target < this.shown ? 0.006 : 0.012;
        const before = this.shown;
        this.shown += (target - this.shown) * Math.min(1, delta * rate);

        if (Math.abs(target - this.shown) < 0.002)
        {
            this.shown = target;
        }

        if (!this.fullShown && this.landed >= 1 && this.shown >= 0.995)
        {
            this.fullShown = true;
            this.fullMs = 0;
            this.setFullLook(true);
            this.onFull?.();
        }

        if (this.bumpMs >= 0)
        {
            this.bumpMs += delta;

            if (this.bumpMs > 260)
            {
                this.bumpMs = -1;
            }
        }

        if (this.fullShown)
        {
            this.fullMs += delta;
        }

        const animating = before !== this.shown || this.bumpMs >= 0 || this.fullShown;

        if (animating)
        {
            this.redrawCells();
        }

        this.updateButton();
        this.updateCrackle(delta);
    }

    // ---------- внутреннее ----------

    private cellX (i: number): number
    {
        return this.xs + i * (this.cw + CELL_GAP);
    }

    private land (value: number): void
    {
        if (value > this.landed)
        {
            this.bumpCell = Math.min(SUPER.cells - 1, Math.floor(Math.max(0, value - 1e-6) * SUPER.cells));
            this.bumpMs = 0;
        }

        this.landed = Math.max(this.landed, value);
        this.redrawCells();
    }

    private setFullLook (full: boolean): void
    {
        this.button.setTexture(full ? TEX.superPawGold : TEX.superPaw);
        this.halo.setVisible(full);
        this.glow.setVisible(full);
        this.label.setVisible(full);
        this.drawNub(full);

        if (!full)
        {
            this.crackle.clear();
            this.inner.clear();
            this.button.setScale(1 / SUPER_BUTTON_TEX.scale);
        }
    }

    private drawNub (full: boolean): void
    {
        const g = this.nub;
        const x = this.x0 + this.bodyW - 4;
        const h = FACE * 0.42;
        g.clear();
        g.fillStyle(this.hud.pillDark, 1);
        g.fillRoundedRect(x, this.y - h / 2 + 5, NUB_W + 2, h, 4);
        g.fillStyle(full ? ELEC : this.hud.pill, 1);
        g.fillRoundedRect(x, this.y - h / 2, NUB_W + 2, h, 4);
    }

    /** Ячейки: стекло, заливка «электричеством», блик; полная — одна сияющая полоса. */
    private redrawCells (): void
    {
        const g = this.cellsG;
        const n = SUPER.cells;
        const cy0 = this.y - CELL_H / 2;
        g.clear();

        const mergeK = this.fullShown ? clamp01(this.fullMs / SUPER.mergeMs) : 0;

        for (let i = 0; i < n; i++)
        {
            const x = this.cellX(i);
            const f = clamp01(this.shown * n - i);
            // Стекло ячейки.
            g.fillStyle(0x000000, 0.32);
            g.fillRoundedRect(x, cy0, this.cw, CELL_H, 7);

            if (f <= 0.001 || mergeK >= 1)
            {
                continue;
            }

            const bump = this.bumpMs >= 0 && i === this.bumpCell ? 1 + 0.2 * Math.sin((this.bumpMs / 260) * Math.PI) : 1;
            const hh = CELL_H * bump;
            const yy = this.y - hh / 2;
            const w = this.cw * f;

            if (f >= 1)
            {
                g.fillStyle(SPARK, 0.28);
                g.fillRoundedRect(x - 3, yy - 3, this.cw + 6, hh + 6, 9);
            }

            g.fillStyle(ELEC_DEEP, 1);
            g.fillRoundedRect(x, yy, w, hh, Math.min(7, w / 2));
            g.fillStyle(ELEC, 1);
            g.fillRoundedRect(x, yy, w, hh * 0.78, Math.min(7, w / 2));
            g.fillStyle(ELEC_LIGHT, 1);
            g.fillRect(x + 3, yy + hh * 0.18, Math.max(0, w - 6), hh * 0.16);

            // Искорка внутри заполненной ячейки: белая точка «бегает» вверх-вниз.
            if (f >= 1)
            {
                const s = Math.sin(this.clock * 0.006 + i * 1.7);
                g.fillStyle(0xffffff, 0.55 + 0.35 * s);
                g.fillCircle(x + this.cw * (0.3 + 0.4 * ((i * 37) % 10) / 10), yy + hh * (0.55 + 0.15 * s), 2.6);
            }
            else
            {
                // Край заполнения — белая черта.
                g.fillStyle(0xffffff, 1);
                g.fillRect(x + w - 2, yy, 3, hh);
            }
        }

        if (mergeK > 0)
        {
            const w = this.xe - this.xs;
            const pulse = 0.5 + 0.5 * Math.sin(this.clock * 0.008);
            const face = this.armed ? STYLE_COLORS.cream : ELEC;
            g.fillStyle(ELEC_DEEP, mergeK);
            g.fillRoundedRect(this.xs, cy0, w, CELL_H, 9);
            g.fillStyle(face, mergeK);
            g.fillRoundedRect(this.xs, cy0, w, CELL_H * 0.82, 9);
            g.fillStyle(0xffffff, mergeK * (0.12 + 0.22 * pulse));
            g.fillRoundedRect(this.xs + 4, cy0 + 4, w - 8, CELL_H * 0.32, 6);
            this.label.setScale(0.6 + 0.4 * outBack(mergeK));
        }
    }

    /** Лапка: полная — золотая, «штампует» раз в stampEveryMs; нажатие — проседает. */
    private updateButton (): void
    {
        const base = 1 / SUPER_BUTTON_TEX.scale;
        let s = 1;

        if (this.fullShown)
        {
            const p = (this.fullMs % SUPER.stampEveryMs) / SUPER.stampEveryMs;
            s = this.armed
                ? 1 + 0.04 * Math.sin(this.clock * 0.006)
                : p < 0.12 ? 1 + 0.6 * p : p < 0.24 ? 1.072 - 0.9 * (p - 0.12) : 1 - 0.035 * Math.sin(((p - 0.24) / 0.76) * Math.PI);
            const g = 0.6 + 0.2 * Math.sin(this.clock * 0.006);
            this.glow.setScale(5.2 * (0.9 + 0.1 * g)).setAlpha(g);
            this.halo.setAlpha(0.22 + 0.12 * Math.sin(this.clock * 0.009));
        }

        if (this.pressed)
        {
            s *= 0.88;
        }

        this.button.setScale(base * s);
        this.cancelBadge.setScale(this.armed ? 1 + 0.08 * Math.sin(this.clock * 0.01) : 1);
    }

    /** Молния вдоль корпуса полной шкалы и искорки в полосе: изломы обновляются раз в crackleMs. */
    private updateCrackle (delta: number): void
    {
        if (!this.fullShown)
        {
            return;
        }

        this.crackleMs -= delta;

        if (this.crackleMs > 0)
        {
            return;
        }

        this.crackleMs = SUPER.crackleMs;
        const rng = (): number =>
        {
            // Быстрый детерминированный генератор (не трогаем Math.random у логики).
            this.reducedSeed = (this.reducedSeed * 16807) % 2147483647;

            return this.reducedSeed / 2147483647;
        };
        const g = this.crackle;
        g.clear();
        const per = this.perimeter;

        for (let k = 0; k < 3; k++)
        {
            const start = Math.floor(rng() * per.length);
            const len = 9 + Math.floor(rng() * 12);
            const anchors: Pt[] = [];

            for (let i = 0; i <= len; i += 3)
            {
                anchors.push(per[(start + i) % per.length]);
            }

            const pts = boltPoints(anchors, 7, 3.5, rng);
            this.strokeBolt(g, pts, 1);
        }

        // Искорки внутри полосы (под надписью; в режиме «отмена» — нет, полоса кремовая).
        const cy0 = this.y - CELL_H / 2;
        const ig = this.inner;
        ig.clear();

        if (this.armed)
        {
            return;
        }

        for (let k = 0; k < 2; k++)
        {
            const a = this.xs + 6 + rng() * (this.xe - this.xs - 50);
            const b = a + 20 + rng() * 22;
            const pts = boltPoints([ [ a, cy0 + CELL_H * (0.3 + rng() * 0.4) ], [ b, cy0 + CELL_H * (0.3 + rng() * 0.4) ] ], 6, 5, rng);
            ig.lineStyle(2, 0xffffff, 0.75);
            strokeFlat(ig, pts);
        }
    }

    private strokeBolt (g: Phaser.GameObjects.Graphics, flat: number[], alpha: number): void
    {
        g.lineStyle(9, SPARK, 0.28 * alpha);
        strokeFlat(g, flat);
        g.lineStyle(4, ELEC_LIGHT, 0.9 * alpha);
        strokeFlat(g, flat);
        g.lineStyle(1.6, 0xffffff, alpha);
        strokeFlat(g, flat);
    }

    private updateOrbs (delta: number): void
    {
        for (const o of this.orbs)
        {
            if (!o.active)
            {
                continue;
            }

            o.elapsed += delta;
            const k = Math.min(1, o.elapsed / SUPER.chargeFlightMs);
            const e = k * k * (3 - 2 * k);
            const q = 1 - e;
            const x = q * q * o.x0 + 2 * q * e * o.cx + e * e * o.x1;
            const y = q * q * o.y0 + 2 * q * e * o.cy + e * e * o.y1;
            o.glow.setPosition(x, y);
            o.core.setPosition(x, y);

            if (k >= 1)
            {
                o.active = false;
                o.glow.setVisible(false);
                o.core.setVisible(false);
                this.land(o.value);
            }
        }
    }
}
