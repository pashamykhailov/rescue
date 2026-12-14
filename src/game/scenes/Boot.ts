import Phaser from 'phaser';
import { UI_COLORS } from '../../config/gameConfig';
import { SceneKeys } from './keys';

/** Первая сцена: базовая настройка, затем переход к загрузке. */
export class Boot extends Phaser.Scene
{
    constructor ()
    {
        super(SceneKeys.Boot);
    }

    create (): void
    {
        this.cameras.main.setBackgroundColor(UI_COLORS.background);
        this.scene.start(SceneKeys.Preload);
    }
}
