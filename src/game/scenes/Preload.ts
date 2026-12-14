import Phaser from 'phaser';
import { MENU_THEME, SAFE_AREA, STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { generateManifestTextures, queueManifestFiles } from '../assets/loadTextures';
import { progress, settings } from '../services';
import { fitCameraToSafeArea, visibleRect } from '../view/safeArea';
import { drawWorldBackground, makeHeavyText, makeToyText } from '../view/ui';
import { SceneKeys } from './keys';

/** Колба загрузки: лёжа, кремовый корпус с толщиной и тёмным контуром, внутри — мятная жидкость. */
const FLASK = { width: 460, height: 64, wall: 10, thickness: 10, outline: 4 } as const;
/** Доля полосы на загрузку файлов (остальное — рисование текстур). */
const FILES_SHARE = 0.15;

/**
 * Загружает файлы из манифеста, рисует текстуры-заглушки (порциями, полоса успевает расти)
 * и загружает прогресс игрока. Рисуется только Graphics и текстом — текстур манифеста ещё нет.
 */
export class Preload extends Phaser.Scene
{
    private liquid!: Phaser.GameObjects.Graphics;
    private shown = -1;

    constructor ()
    {
        super(SceneKeys.Preload);
    }

    preload (): void
    {
        fitCameraToSafeArea(this);
        this.shown = -1;

        const cx = SAFE_AREA.width / 2;
        const cy = SAFE_AREA.height / 2;

        // Тот же тёплый фон, что у меню: загрузка плавно переходит в меню.
        drawWorldBackground(this, MENU_THEME, visibleRect(this));
        makeToyText(this, cx, cy - 250, STRINGS.brand[0], { size: 112 });
        makeToyText(this, cx, cy - 150, STRINGS.brand[1], { size: 92 });

        this.drawFlask(cx, cy + 40);
        makeHeavyText(this, cx, cy + 130, STRINGS.loading, 34);

        this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => this.setBar(value * FILES_SHARE));
        queueManifestFiles(this);
    }

    async create (): Promise<void>
    {
        await generateManifestTextures(this, (done) => this.setBar(FILES_SHARE + done * (1 - FILES_SHARE)));
        await Promise.all([ progress.load(), settings.load() ]);

        this.scene.start(SceneKeys.Menu);
    }

    private flaskX = 0;
    private flaskY = 0;

    private drawFlask (cx: number, cy: number): void
    {
        const { width: w, height: h, thickness: th, outline: o } = FLASK;
        const x = cx - w / 2;
        const y = cy - h / 2;
        const g = this.add.graphics();

        g.fillStyle(0x000000, 0.15);
        g.fillRoundedRect(x + 4, y + th + 8, w - 8, h, h / 2);
        g.fillStyle(STYLE_COLORS.ink, 1);
        g.fillRoundedRect(x, y, w, h + th, h / 2);
        g.fillStyle(STYLE_COLORS.creamDark, 1);
        g.fillRoundedRect(x + o, y + th, w - o * 2, h - o, (h - o) / 2);
        g.fillStyle(STYLE_COLORS.cream, 1);
        g.fillRoundedRect(x + o, y + o, w - o * 2, h - o * 2, (h - o * 2) / 2);
        // Пустая «трубка».
        g.fillStyle(0xe8dcc4, 1);
        g.fillRoundedRect(x + FLASK.wall, y + FLASK.wall, w - FLASK.wall * 2, h - FLASK.wall * 2, (h - FLASK.wall * 2) / 2);

        this.flaskX = x + FLASK.wall;
        this.flaskY = y + FLASK.wall;
        this.liquid = this.add.graphics();

        // Блик стекла поверх жидкости.
        const shine = this.add.graphics();
        shine.fillStyle(0xffffff, 0.45);
        shine.fillRoundedRect(x + 26, y + FLASK.wall + 4, w - 52, 7, 3.5);
    }

    /** Жидкость в колбе: перерисовка только при заметном изменении. */
    private setBar (value: number): void
    {
        const v = Phaser.Math.Clamp(value, 0, 1);

        if (!this.liquid || Math.abs(v - this.shown) < 0.01)
        {
            return;
        }

        this.shown = v;
        const tw = FLASK.width - FLASK.wall * 2;
        const thh = FLASK.height - FLASK.wall * 2;
        const lw = Math.max(thh, tw * v);
        const g = this.liquid;

        g.clear();
        g.fillStyle(STYLE_COLORS.mintDark, 1);
        g.fillRoundedRect(this.flaskX, this.flaskY, lw, thh, thh / 2);
        g.fillStyle(STYLE_COLORS.mint, 1);
        g.fillRoundedRect(this.flaskX, this.flaskY, lw, thh - 8, (thh - 8) / 2);
        // Пузырьки в жидкости.
        g.fillStyle(0xffffff, 0.6);

        for (let bx = this.flaskX + 22; bx < this.flaskX + lw - 14; bx += 46)
        {
            g.fillCircle(bx, this.flaskY + thh / 2 + ((bx / 46) % 2 ? -5 : 4), 4);
        }
    }
}
