import Phaser from 'phaser';
import { DEPTH, LAYOUT, RESCUE, SAFE_AREA, UI_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { LevelData, ThreatType } from '../../core/level';
import { colorIndexOf } from '../../core/level';
import { ROOM_FLOOR_COLOR, ROOM_FLOOR_TOP, ROOM_FLOOR_Y, ROOM_WALL_COLOR } from '../assets/placeholders';
import { TEX, tileTextureKey } from '../assets/textureKeys';
import { KingView } from './KingView';
import { ObjectPool } from './ObjectPool';
import type { ThreatRenderer } from './threats';
import { createThreatRenderer } from './threats';
import { visibleRect } from './safeArea';
import { makeText } from './ui';

/** Цвет шкалы угрозы для каждого типа. */
const GAUGE_COLORS: Record<ThreatType, number> = {
    water: 0x3aa6ff,
    lava: 0xff6a1a,
    fire: 0xff8a1a,
    freeze: 0x9fe3ff,
    crush: 0x8a8f99
};

/**
 * Верхняя треть экрана: комната, король, угроза и HUD (уровень, таймер, цель, шкала угрозы).
 * Фон сцены закрывает всё над полем — новые фишки «выпадают» из-под него.
 */
export class RescueView
{
    readonly king: KingView;
    private readonly scene: Phaser.Scene;
    private readonly threat: ThreatRenderer;
    private readonly timerText: Phaser.GameObjects.Text;
    private readonly gaugeFill: Phaser.GameObjects.Rectangle;
    private readonly gaugeHeight: number;
    private readonly banner: Phaser.GameObjects.Text;
    private readonly floatPool: ObjectPool<Phaser.GameObjects.Text>;
    private readonly gaugeX: number;
    private readonly gaugeBottom: number;
    private shownSeconds = -1;

    constructor (scene: Phaser.Scene, level: LevelData, onPause: () => void)
    {
        this.scene = scene;
        const { x, y, width, height } = LAYOUT.rescue;
        const bottom = LAYOUT.board.y - 2;

        // На широких экранах комната продолжается за края безопасной области.
        const vis = visibleRect(scene);
        const wideLeft = Math.min(x, vis.left);
        const wideWidth = Math.max(x + width, vis.right) - wideLeft;

        // Подложка: закрывает всё выше поля, включая поля по краям на широких/вытянутых экранах.
        scene.add.rectangle(-SAFE_AREA.width, -SAFE_AREA.height * 2, SAFE_AREA.width * 3, SAFE_AREA.height * 2 + bottom, ROOM_WALL_COLOR)
            .setOrigin(0)
            .setDepth(DEPTH.rescue - 1);
        scene.add.rectangle(wideLeft, ROOM_FLOOR_TOP, wideWidth, y + height - ROOM_FLOOR_TOP, ROOM_FLOOR_COLOR)
            .setOrigin(0)
            .setDepth(DEPTH.rescue - 1);

        scene.add.image(x, y, TEX.room).setOrigin(0).setDisplaySize(width, height).setDepth(DEPTH.rescue);

        // Деревянная рамка между комнатой и полем.
        scene.add.rectangle(wideLeft, y + height, wideWidth, bottom - (y + height), 0x5a3a22).setOrigin(0).setDepth(DEPTH.rescue + 4);
        scene.add.rectangle(wideLeft, y + height, wideWidth, 4, 0x8a5a34).setOrigin(0).setDepth(DEPTH.rescue + 4);

        // Король и угроза: задняя волна за ним, передняя — перед ним.
        this.king = new KingView(scene, x + width / 2, ROOM_FLOOR_Y, DEPTH.rescue + 2);
        this.threat = createThreatRenderer(level.threatType, scene, {
            left: wideLeft,
            right: wideLeft + wideWidth,
            bottomY: y + height,
            topY: this.king.chinY,
            depthBack: DEPTH.rescue + 1,
            depthFront: DEPTH.rescue + 3
        });

        // ---------- HUD ----------
        const hudDepth = DEPTH.hud;

        scene.add.rectangle(x + width / 2, 44, width - 24, 64, 0x000000, 0.35).setRounded(22).setDepth(hudDepth);
        makeText(scene, 40, 44, STRINGS.level(level.id), 30).setOrigin(0, 0.5).setDepth(hudDepth);
        this.timerText = makeText(scene, x + width / 2, 44, '0:00', 40, '#ffe9a8').setDepth(hudDepth);

        // Иконка ~51 px игры (~28 pt на телефоне) — мала для пальца. Зона нажатия 120×120 в координатах
        // текстуры (×0.8 = 96 px игры, ~52 pt) — не меньше рекомендованных 44 pt / 48 dp.
        const pause = scene.add.image(x + width - 50, 44, TEX.iconPause).setScale(0.8).setDepth(hudDepth);
        pause.setInteractive({
            hitArea: new Phaser.Geom.Rectangle(32 - 60, 33 - 60, 120, 120),
            hitAreaCallback: Phaser.Geom.Rectangle.Contains,
            useHandCursor: true
        });
        pause.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPause);

        // Цель уровня.
        scene.add.rectangle(110, 118, 184, 62, 0x000000, 0.35).setRounded(20).setDepth(hudDepth);
        makeText(scene, 34, 118, STRINGS.collect, 24).setOrigin(0, 0.5).setDepth(hudDepth);
        scene.add.image(168, 118, tileTextureKey(colorIndexOf(level.targetColor), 'none')).setScale(0.38).setDepth(hudDepth);

        // Шкала угрозы справа: заполняется снизу, черта — порог паники.
        this.gaugeX = x + width - 44;
        this.gaugeBottom = 380;
        this.gaugeHeight = 250;
        const gaugeTop = this.gaugeBottom - this.gaugeHeight;

        scene.add.rectangle(this.gaugeX, gaugeTop - 6, 34, this.gaugeHeight + 12, 0x000000, 0.45).setOrigin(0.5, 0).setRounded(14).setDepth(hudDepth);
        this.gaugeFill = scene.add.rectangle(this.gaugeX, this.gaugeBottom, 22, 0, GAUGE_COLORS[level.threatType])
            .setOrigin(0.5, 1)
            .setDepth(hudDepth);
        const panicY = this.gaugeBottom - this.gaugeHeight * RESCUE.panicThreshold;
        scene.add.rectangle(this.gaugeX, panicY, 34, 4, UI_COLORS.danger).setDepth(hudDepth);
        scene.add.image(this.gaugeX, gaugeTop - 22, TEX.kingCalm).setScale(0.16).setDepth(hudDepth);

        // Баннер — на уровне мантии, чтобы не закрывать лицо короля.
        this.banner = makeText(scene, x + width / 2, 330, '', 40, '#ffffff', {
            backgroundColor: '#1b1530cc',
            padding: { x: 22, y: 10 }
        }).setDepth(DEPTH.hud + 1).setVisible(false);

        this.floatPool = new ObjectPool(
            () => makeText(scene, 0, 0, '', 28, '#9dffb0').setDepth(DEPTH.hud + 1),
            (t) =>
            {
                t.setVisible(false).setActive(false);
            },
            6
        );

        this.setThreat(level.startThreat);
    }

    setThreat (level: number): void
    {
        this.threat.setLevel(level);
        // setSize, а не присваивание height: только так Shape перестраивает геометрию.
        this.gaugeFill.setSize(22, Math.round(this.gaugeHeight * Phaser.Math.Clamp(level, 0, 1)));
    }

    setTimeLeft (seconds: number): void
    {
        const whole = Math.max(0, Math.ceil(seconds));

        if (whole === this.shownSeconds)
        {
            return;
        }

        this.shownSeconds = whole;
        const m = Math.floor(whole / 60);
        const s = whole % 60;
        this.timerText.setText(`${m}:${s.toString().padStart(2, '0')}`);
        this.timerText.setColor(whole <= 10 ? '#ff8a8a' : '#ffe9a8');
    }

    /** Отклик на сбор целевых фишек: рябь угрозы и всплывающий текст у шкалы. */
    pulseRelief (amount: number): void
    {
        this.threat.pulse(amount);

        const pct = Math.round(amount * 100);

        if (pct <= 0)
        {
            return;
        }

        const text = this.floatPool.acquire();
        text.setText(`−${pct}%`).setPosition(this.gaugeX - 48, this.gaugeBottom - this.gaugeFill.height).setAlpha(1).setActive(true).setVisible(true);

        this.scene.tweens.add({
            targets: text,
            y: text.y - 50,
            alpha: 0,
            duration: 800,
            ease: 'Quad.easeOut',
            onComplete: () => this.floatPool.release(text)
        });
    }

    showBanner (message: string, holdMs = 1100): void
    {
        this.scene.tweens.killTweensOf(this.banner);
        this.banner.setText(message).setVisible(true).setAlpha(1).setScale(0.6);

        this.scene.tweens.add({
            targets: this.banner,
            scale: 1,
            duration: 220,
            ease: 'Back.easeOut'
        });
        this.scene.tweens.add({
            targets: this.banner,
            alpha: 0,
            delay: holdMs,
            duration: 300,
            onComplete: () => this.banner.setVisible(false)
        });
    }

    update (time: number, delta: number): void
    {
        this.threat.update(time, delta);
    }
}
