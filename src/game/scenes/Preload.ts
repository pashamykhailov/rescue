import Phaser from 'phaser';
import { SAFE_AREA, UI_COLORS } from '../../config/gameConfig';
import { generateManifestTextures, queueManifestFiles } from '../assets/loadTextures';
import { progress } from '../services';
import { fitCameraToSafeArea } from '../view/safeArea';
import { makeText } from '../view/ui';
import { SceneKeys } from './keys';

/** Загружает все текстуры из манифеста, рисует заглушки и загружает прогресс игрока. */
export class Preload extends Phaser.Scene
{
    constructor ()
    {
        super(SceneKeys.Preload);
    }

    preload (): void
    {
        this.cameras.main.setBackgroundColor(UI_COLORS.background);
        fitCameraToSafeArea(this);

        const cx = SAFE_AREA.width / 2;
        const cy = SAFE_AREA.height / 2;
        const barWidth = 420;

        makeText(this, cx, cy - 60, 'Загрузка…', 40);
        this.add.rectangle(cx, cy, barWidth + 8, 30).setStrokeStyle(3, 0xffffff);
        const bar = this.add.rectangle(cx - barWidth / 2, cy, 4, 22, UI_COLORS.accent).setOrigin(0, 0.5);

        this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) =>
        {
            bar.setSize(4 + (barWidth - 4) * value, 22);
        });

        queueManifestFiles(this);
    }

    async create (): Promise<void>
    {
        generateManifestTextures(this);
        await progress.load();

        this.scene.start(SceneKeys.Menu);
    }
}
