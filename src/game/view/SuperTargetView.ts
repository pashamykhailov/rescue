import Phaser from 'phaser';
import { DEPTH, LAYOUT, STYLE_COLORS, SUPER } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { Rect } from './BoardView';
import { visibleRect } from './safeArea';
import { FONT_HEAVY, makeText } from './ui';
import { flashAlpha } from './comfortFx';

/**
 * Режим выбора цвета супер-приёма и «большие» эффекты удара:
 * - затемнение комнаты и HUD (поле остаётся ярким — выбирать нужно там);
 * - подсказка-облачко «Выбери цвет — молния уберёт все такие камушки» со стрелкой вниз на поле;
 * - вспышка экрана и надпись «СУПЕРХОД!» при ударе.
 */
export class SuperTargetView
{
    private readonly scene: Phaser.Scene;
    private readonly dim: Phaser.GameObjects.Rectangle;
    private readonly tip: Phaser.GameObjects.Container;
    private readonly tipText: Phaser.GameObjects.Text;
    private readonly tipY: number;
    private readonly flash: Phaser.GameObjects.Rectangle;
    private readonly title: Phaser.GameObjects.Text;
    private readonly boardCenter: { x: number; y: number };
    private clock = 0;
    private shown = false;

    constructor (scene: Phaser.Scene, board: Rect)
    {
        this.scene = scene;
        const vis = visibleRect(scene);
        const trayTop = board.y - LAYOUT.trayPad;

        // Затемнение всего, что выше лотка (комната, HUD). Шкала, снежинка и подсказка — выше него.
        this.dim = scene.add.rectangle(vis.x, vis.y - 200, vis.width, trayTop - vis.y + 200, STYLE_COLORS.ink, 1)
            .setOrigin(0)
            .setDepth(DEPTH.hud + 0.9)
            .setAlpha(0)
            .setVisible(false);

        // Подсказка: кремовая плашка с толщиной и хвостиком вниз — на поле.
        this.tipText = scene.add.text(0, -4, STRINGS.super.tip, {
            fontFamily: FONT_HEAVY, fontSize: '30px', fontStyle: '900', color: STYLE_COLORS.inkCss, align: 'center', lineSpacing: 2
        }).setOrigin(0.5);
        const w = Math.min(680, Math.ceil(this.tipText.width) + 100);
        const h = Math.ceil(this.tipText.height) + 30;
        const g = scene.add.graphics();
        g.fillStyle(STYLE_COLORS.ink, 0.35);
        g.fillRoundedRect(-w / 2 + 2, -h / 2 + 10, w, h, 26);
        g.fillStyle(STYLE_COLORS.creamDark, 1);
        g.fillRoundedRect(-w / 2, -h / 2 + 7, w, h, 26);
        g.fillTriangle(-22, h / 2 + 2, 22, h / 2 + 2, 0, h / 2 + 30);
        g.fillStyle(STYLE_COLORS.cream, 1);
        g.fillRoundedRect(-w / 2, -h / 2, w, h, 26);
        g.fillTriangle(-20, h / 2 - 4, 20, h / 2 - 4, 0, h / 2 + 22);
        // Молния-значок слева от текста.
        g.fillStyle(0xffd23a, 1);
        g.lineStyle(3, STYLE_COLORS.ink, 1);
        const bolt = [ { x: 4, y: -24 }, { x: -12, y: 2 }, { x: -1, y: 2 }, { x: -6, y: 24 }, { x: 12, y: -4 }, { x: 1, y: -4 } ];
        const bx = -w / 2 + 38;
        const shifted = bolt.map((p) => ({ x: p.x + bx, y: p.y - 3 }));
        g.fillPoints(shifted as Phaser.Math.Vector2[], true);
        g.strokePoints(shifted as Phaser.Math.Vector2[], true);
        this.tipText.setX(22);
        this.tipY = trayTop - h / 2 - 34;
        this.tip = scene.add.container(board.x + board.width / 2, this.tipY, [ g, this.tipText ])
            .setDepth(DEPTH.hud + 1.5)
            .setVisible(false);

        // Вспышка на весь экран при ударе.
        this.flash = scene.add.rectangle(vis.x, vis.y, vis.width, vis.height, 0xfffbe0, 1)
            .setOrigin(0)
            .setDepth(DEPTH.overlay - 2)
            .setAlpha(0)
            .setVisible(false);

        this.boardCenter = { x: board.x + board.width / 2, y: board.y + board.height * 0.3 };
        this.title = makeText(scene, this.boardCenter.x, this.boardCenter.y, STRINGS.super.title, 84, '#FFD23A', {
            fontFamily: FONT_HEAVY, fontStyle: '900', strokeThickness: 16
        }).setDepth(DEPTH.overlay - 1).setVisible(false);
    }

    /** Включить/выключить режим выбора цвета. */
    setTargeting (on: boolean): void
    {
        if (on === this.shown)
        {
            return;
        }

        this.shown = on;
        this.scene.tweens.killTweensOf([ this.dim, this.tip ]);

        if (on)
        {
            this.dim.setVisible(true);
            this.tip.setVisible(true).setScale(0.6).setAlpha(0);
            this.scene.tweens.add({ targets: this.dim, alpha: SUPER.dimAlpha, duration: 200 });
            this.scene.tweens.add({ targets: this.tip, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' });
        }
        else
        {
            this.scene.tweens.add({ targets: this.dim, alpha: 0, duration: 180, onComplete: () => this.dim.setVisible(false) });
            this.scene.tweens.add({ targets: this.tip, alpha: 0, scale: 0.85, duration: 160, onComplete: () => this.tip.setVisible(false) });
        }
    }

    /** Короткое «встряхивание» подсказки (нажали на бомбу без цвета). */
    nudgeTip (): void
    {
        this.scene.tweens.add({ targets: this.tip, angle: { from: -4, to: 4 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => this.tip.setAngle(0) });
    }

    /** Вспышка экрана и «СУПЕРХОД!» в центре поля. */
    playStrike (): void
    {
        this.scene.tweens.killTweensOf([ this.flash, this.title ]);
        this.flash.setVisible(true).setAlpha(flashAlpha(SUPER.flashAlpha));
        this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: SUPER.flashMs, ease: 'Quad.easeOut', onComplete: () => this.flash.setVisible(false) });

        this.title.setVisible(true).setAlpha(1).setScale(0.3).setAngle(-4);
        this.scene.tweens.add({ targets: this.title, scale: 1, angle: 0, duration: 280, ease: 'Back.easeOut' });
        this.scene.tweens.add({
            targets: this.title,
            alpha: 0,
            scale: 0.9,
            delay: SUPER.titleMs,
            duration: 260,
            onComplete: () => this.title.setVisible(false)
        });
    }

    /** Кадровая анимация: подсказка мягко покачивается вверх-вниз. */
    update (delta: number): void
    {
        if (!this.shown)
        {
            return;
        }

        this.clock += delta;
        this.tip.setY(this.tipY + Math.sin(this.clock * 0.006) * 5);
    }
}
