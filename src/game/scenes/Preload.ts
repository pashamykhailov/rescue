import Phaser from 'phaser';
import { SAFE_AREA, STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { generateManifestTextures, generateTextureEntries, queueManifestFiles } from '../assets/loadTextures';
import { BRAND_TEXTURES } from '../assets/manifest';
import { BRAND_WORD_TEX } from '../assets/pawArt';
import { setSkin } from '../assets/skin';
import { TEX } from '../assets/textureKeys';
import { makePawStamp } from '../view/brand';
import { readInvite } from '../invite';
import { analytics, player, progress, settings } from '../services';
import { fitCameraToSafeArea, visibleRect } from '../view/safeArea';
import { makeHeavyText } from '../view/ui';
import { SceneKeys } from './keys';

/**
 * Раскладка экрана загрузки (макет paw-logo.html, вариант А), от центра безопасной области:
 * крупная печать-лапка, «Лапкинс» + «Minty Rescue», желейная полоска с маленькой печатью-бегунком.
 */
const LOAD = {
    stampY: -230,
    stampR: 180,
    wordY: 135,
    /** Надпись логотипа: ширина слова «Лапкинс» в пикселях. */
    wordW: 450,
    barY: 345,
    barW: 480,
    barH: 34,
    /** Бегунок — маленькая печать: радиус края. */
    runnerR: 34,
    textY: 425
} as const;
/** Доля полосы на загрузку файлов (остальное — рисование текстур). */
const FILES_SHARE = 0.15;
/** Мятное свечение за печатью и бледные кольца. */
const GLOW = 0xa8f3dc;

/**
 * Загружает файлы из манифеста, рисует текстуры (порциями, полоса успевает расти) и загружает прогресс игрока.
 * Знак Лапкинса (печать, надпись, фон) рисуется первым — остальных текстур манифеста ещё нет.
 */
export class Preload extends Phaser.Scene
{
    private fill!: Phaser.GameObjects.Graphics;
    private runner!: Phaser.GameObjects.Image;
    private label!: Phaser.GameObjects.Text;
    private barX = 0;
    private barTop = 0;
    private shown = -1;

    constructor ()
    {
        super(SceneKeys.Preload);
    }

    preload (): void
    {
        fitCameraToSafeArea(this);
        this.shown = -1;
        generateTextureEntries(this, BRAND_TEXTURES);

        const vis = visibleRect(this);
        const cx = SAFE_AREA.width / 2;
        const cy = SAFE_AREA.height / 2;

        this.add.image(vis.centerX, vis.centerY, TEX.loadBg).setDisplaySize(vis.width + 4, vis.height + 4);
        this.drawSparkles(vis);
        this.drawGlow(cx, cy + LOAD.stampY);

        // Печать «дышит» и раз в пару секунд пружинит, будто штампует.
        const stamp = makePawStamp(this, cx, cy + LOAD.stampY, LOAD.stampR).setAngle(-6);
        const base = stamp.scale;
        this.tweens.chain({
            targets: stamp,
            loop: -1,
            loopDelay: 1100,
            tweens: [
                { scaleX: base * 0.9, scaleY: base * 1.08, duration: 180, ease: 'Sine.easeInOut' },
                { scaleX: base * 1.06, scaleY: base * 0.95, duration: 180, ease: 'Sine.easeInOut' },
                { scaleX: base, scaleY: base, duration: 260, ease: 'Back.easeOut' }
            ]
        });

        this.add.image(cx, cy + LOAD.wordY, TEX.brandWordDark).setScale(LOAD.wordW / (252 * BRAND_WORD_TEX.scale));

        this.drawBar(cx, cy + LOAD.barY);
        this.label = makeHeavyText(this, cx, cy + LOAD.textY, STRINGS.loading, 32, '#CFE3DF');

        this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => this.setBar(value * FILES_SHARE));
        this.setBar(0);
        queueManifestFiles(this);
    }

    async create (): Promise<void>
    {
        // Сохранения — раньше картинок: вид фишек и печатей выбирает игрок.
        await Promise.all([ progress.load(), settings.load(), player.load() ]);
        setSkin(player);
        await generateManifestTextures(this, (done) => this.setBar(FILES_SHARE + done * (1 - FILES_SHARE)));

        const invited = readInvite() !== null;
        analytics.track('game_opened', { level: progress.currentLevel(), difficulty: settings.difficulty, balance: player.balance, invited });
        this.scene.start(SceneKeys.Menu, { invite: invited });
    }

    /** Редкие мятные искорки по фону (одни и те же при каждом запуске). */
    private drawSparkles (vis: Phaser.Geom.Rectangle): void
    {
        const g = this.add.graphics();
        const rnd = new Phaser.Math.RandomDataGenerator([ 'paw' ]);

        for (let i = 0; i < 46; i++)
        {
            g.fillStyle(GLOW, rnd.realInRange(0.2, 0.7));
            g.fillCircle(vis.x + rnd.frac() * vis.width, vis.y + rnd.frac() * vis.height, rnd.realInRange(2, 5));
        }
    }

    private drawGlow (x: number, y: number): void
    {
        const g = this.add.graphics();

        for (let i = 0; i < 10; i++)
        {
            g.fillStyle(0x3bddb0, 0.035);
            g.fillCircle(x, y + 10, 280 - i * 20);
        }

        g.lineStyle(5, GLOW, 0.25);
        g.strokeCircle(x, y + 10, 236);
        g.lineStyle(3, GLOW, 0.12);
        g.strokeCircle(x, y + 10, 276);
        g.fillStyle(0x04171a, 0.35);
        g.fillEllipse(x, y + LOAD.stampR + 38, 330, 52);
    }

    /** Тёмная желейная дорожка полосы; заливка и бегунок — в setBar. */
    private drawBar (cx: number, y: number): void
    {
        const { barW: w, barH: h } = LOAD;
        const g = this.add.graphics();
        g.fillStyle(0x04171a, 0.55);
        g.fillRoundedRect(cx - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16, (h + 16) / 2);

        this.barX = cx - w / 2;
        this.barTop = y - h / 2;
        this.fill = this.add.graphics();
        this.runner = makePawStamp(this, this.barX, y, LOAD.runnerR, true).setAngle(-10);
    }

    /** Мятная заливка до доли value и печать-бегунок на её конце; перерисовка — только при заметном изменении. */
    private setBar (value: number): void
    {
        const v = Phaser.Math.Clamp(value, 0, 1);

        if (!this.fill || Math.abs(v - this.shown) < 0.01)
        {
            return;
        }

        this.shown = v;
        const { barW: w, barH: h } = LOAD;
        const lw = Math.max(h, w * v);
        const g = this.fill;

        g.clear();
        g.fillStyle(STYLE_COLORS.mintDark, 1);
        g.fillRoundedRect(this.barX, this.barTop, lw, h, h / 2);
        g.fillStyle(STYLE_COLORS.mint, 1);
        g.fillRoundedRect(this.barX, this.barTop, lw, h - 6, (h - 6) / 2);
        g.fillStyle(0xffffff, 0.55);
        g.fillRoundedRect(this.barX + 12, this.barTop + 5, Math.max(0, lw - 28), 8, 4);

        this.runner.setX(this.barX + lw);
        this.label.setText(`${STRINGS.loading} ${Math.round(v * 100)}%`);
    }
}
