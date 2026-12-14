import type Phaser from 'phaser';

/** Запускает твин и возвращает промис, который выполнится по его завершении. */
export function tweenAsync (scene: Phaser.Scene, config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void>
{
    return new Promise((resolve) =>
    {
        scene.tweens.add({
            ...config,
            onComplete: (tween, targets) =>
            {
                config.onComplete?.call(scene, tween, targets);
                resolve();
            },
            onStop: () => resolve()
        });
    });
}

/** Пауза по часам сцены (останавливается вместе со сценой и при this.time.paused). */
export function waitAsync (scene: Phaser.Scene, ms: number): Promise<void>
{
    return new Promise((resolve) =>
    {
        if (ms <= 0)
        {
            resolve();

            return;
        }

        scene.time.delayedCall(ms, () => resolve());
    });
}
