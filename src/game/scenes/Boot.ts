import Phaser from 'phaser';
import { UI_COLORS } from '../../config/gameConfig';
import { audio } from '../services';
import { syncRendererCaps } from '../view/renderScale';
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
        // Запасной Canvas-рендерер не умеет текстуры повышенного разрешения — там они как раньше.
        syncRendererCaps(this.game);
        this.cameras.main.setBackgroundColor(UI_COLORS.background);
        // Звук игры — на AudioContext Phaser: автоплей разблокирует Phaser по первому касанию.
        audio.engine.attach(this.sound);
        this.scene.start(SceneKeys.Preload);
    }
}
