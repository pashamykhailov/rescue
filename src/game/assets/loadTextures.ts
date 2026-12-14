import type Phaser from 'phaser';
import { TEXTURE_MANIFEST } from './manifest';

/** Ставит в очередь загрузчика все текстуры-файлы из манифеста. Вызывать в preload(). */
export function queueManifestFiles (scene: Phaser.Scene): void
{
    for (const entry of TEXTURE_MANIFEST)
    {
        const src = entry.source;

        if (src.kind === 'image')
        {
            scene.load.image(entry.key, src.url);
        }
        else if (src.kind === 'svg')
        {
            scene.load.svg(entry.key, src.url, { width: src.width, height: src.height });
        }
    }
}

/** Рисует и запекает все текстуры-заглушки из манифеста. Вызывать в create(), после загрузки файлов. */
export function generateManifestTextures (scene: Phaser.Scene): void
{
    const g = scene.make.graphics({}, false);

    for (const entry of TEXTURE_MANIFEST)
    {
        const src = entry.source;

        if (src.kind !== 'generated' || scene.textures.exists(entry.key))
        {
            continue;
        }

        g.clear();
        src.draw(g);
        g.generateTexture(entry.key, src.width, src.height);
    }

    g.destroy();
}
