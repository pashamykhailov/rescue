import Phaser from 'phaser';
import { STYLE_COLORS } from '../../config/gameConfig';
import { FONT_FAMILY, FONT_HEAVY } from './ui';

/** Цвета вспышки: обводка — тёмная чернильная, середина светлее края. */
export interface BurstLook
{
    readonly edge: number;
    readonly fill: number;
    readonly core: number;
}

export const BURST_GOLD: BurstLook = { edge: 0xe08a10, fill: 0xffc23a, core: 0xfff3b0 };

/** Сколько лучей у звезды-вспышки и насколько глубоко они вырезаны. */
const SPIKES = 10;
const DEPTH_K = 0.72;
const IN_MS = 380;
const OUT_MS = 320;

/**
 * Комиксная вспышка-звезда с надписью («ЛАПКА ГОТОВА!»): выскакивает с пружинкой, держится и улетает.
 * Хвостик-стрелка (по желанию) показывает, куда смотреть. Одна на сцену, повторный show — заново.
 */
export class ComicBurst
{
    private readonly scene: Phaser.Scene;
    private readonly box: Phaser.GameObjects.Container;
    private readonly shape: Phaser.GameObjects.Graphics;
    private readonly title: Phaser.GameObjects.Text;
    private readonly sub: Phaser.GameObjects.Text;
    private tween: Phaser.Tweens.TweenChain | null = null;

    constructor (scene: Phaser.Scene, depth: number)
    {
        this.scene = scene;
        this.shape = scene.add.graphics();
        this.title = scene.add.text(0, -12, '', { fontFamily: FONT_HEAVY, fontSize: '36px', fontStyle: '900', color: STYLE_COLORS.inkCss }).setOrigin(0.5);
        this.sub = scene.add.text(0, 24, '', { fontFamily: FONT_FAMILY, fontSize: '23px', fontStyle: 'bold', color: STYLE_COLORS.inkCss }).setOrigin(0.5);
        this.box = scene.add.container(0, 0, [ this.shape, this.title, this.sub ]).setDepth(depth).setVisible(false);
    }

    get visible (): boolean
    {
        return this.box.visible;
    }

    /**
     * Показать вспышку с центром (x, y) размером w×h на holdMs. tailTo — точка, куда смотрит хвостик-стрелка.
     */
    show (x: number, y: number, w: number, h: number, title: string, sub: string, look: BurstLook, holdMs: number, tailTo?: { x: number; y: number }): void
    {
        this.tween?.stop();
        this.draw(w, h, look, tailTo && { x: tailTo.x - x, y: tailTo.y - y });
        this.title.setText(title);
        this.sub.setText(sub).setVisible(sub !== '');
        this.title.setY(sub ? -12 : 0);
        this.box.setPosition(x, y).setScale(0.2).setAngle(-5).setAlpha(1).setVisible(true);
        this.tween = this.scene.tweens.chain({
            targets: this.box,
            tweens: [
                { scale: 1, duration: IN_MS, ease: 'Back.easeOut' },
                { scale: 0.96, duration: holdMs, ease: 'Sine.easeInOut', yoyo: false },
                { scale: 0.6, alpha: 0, angle: 6, duration: OUT_MS, ease: 'Quad.easeIn' }
            ],
            onComplete: () => this.box.setVisible(false)
        });
    }

    hide (): void
    {
        this.tween?.stop();
        this.tween = null;
        this.box.setVisible(false);
    }

    private draw (w: number, h: number, look: BurstLook, tail?: { x: number; y: number }): void
    {
        const g = this.shape;
        g.clear();
        const star = (rx: number, ry: number): Phaser.Math.Vector2[] => Array.from({ length: SPIKES * 2 }, (_, i) =>
        {
            const a = (i / (SPIKES * 2)) * Math.PI * 2 - Math.PI / 2;
            const k = i % 2 === 0 ? 1 : DEPTH_K;

            return new Phaser.Math.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
        });

        // Хвостик-стрелка — треугольник от края к цели (под звездой).
        if (tail)
        {
            const len = Math.hypot(tail.x, tail.y) || 1;
            const ux = tail.x / len;
            const uy = tail.y / len;
            const edge = Math.min(w, h) * 0.36;
            const tipX = ux * (len - 12);
            const tipY = uy * (len - 12);
            const bx = ux * edge;
            const by = uy * edge;
            g.fillStyle(STYLE_COLORS.ink, 1);
            g.fillTriangle(bx - uy * 30, by + ux * 30, bx + uy * 30, by - ux * 30, tipX, tipY);
            g.fillStyle(look.fill, 1);
            g.fillTriangle(bx - uy * 19, by + ux * 19, bx + uy * 19, by - ux * 19, tipX - ux * 12, tipY - uy * 12);
        }

        // Тень, обводка, заливка, светлая середина.
        g.fillStyle(STYLE_COLORS.ink, 0.35);
        g.fillPoints(star(w / 2, h / 2).map((p) => p.add(new Phaser.Math.Vector2(0, 8))), true);
        g.fillStyle(STYLE_COLORS.ink, 1);
        g.fillPoints(star(w / 2, h / 2), true);
        g.fillStyle(look.edge, 1);
        g.fillPoints(star(w / 2 - 8, h / 2 - 8), true);
        g.fillStyle(look.fill, 1);
        g.fillPoints(star(w / 2 - 16, h / 2 - 16), true);
        g.fillStyle(look.core, 0.9);
        g.fillEllipse(0, 0, w * 0.5, h * 0.42);
    }
}
