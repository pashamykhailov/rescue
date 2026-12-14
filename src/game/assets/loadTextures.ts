import type Phaser from 'phaser';
import type { TextureEntry } from './manifest';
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

/** Сколько миллисекунд подряд рисовать текстуры, прежде чем отдать кадр (полоса загрузки успевает обновиться). */
const FRAME_BUDGET_MS = 60;

const nextTick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Рисует и запекает все текстуры-заглушки из манифеста. Вызывать в create(), после загрузки файлов.
 * Рисует порциями между кадрами и сообщает долю готового (0..1) — для полосы на экране загрузки.
 */
export async function generateManifestTextures (scene: Phaser.Scene, onProgress?: (done: number) => void): Promise<void>
{
    const g = scene.make.graphics({}, false);
    const total = TEXTURE_MANIFEST.length;
    let sliceStart = performance.now();

    for (let i = 0; i < total; i++)
    {
        generateEntry(scene, g, TEXTURE_MANIFEST[i]);

        if (performance.now() - sliceStart > FRAME_BUDGET_MS)
        {
            onProgress?.((i + 1) / total);
            await nextTick();
            sliceStart = performance.now();
        }
    }

    onProgress?.(1);
    g.destroy();
}

function generateEntry (scene: Phaser.Scene, g: Phaser.GameObjects.Graphics, entry: TextureEntry): void
{
    const src = entry.source;

    if (scene.textures.exists(entry.key))
    {
        return;
    }

    if (src.kind === 'canvas')
    {
        // Рисуем один раз в отдельный холст и отдаём его Phaser как обычную текстуру.
        const el = document.createElement('canvas');
        el.width = src.width;
        el.height = src.height;
        const ctx = el.getContext('2d');

        if (ctx)
        {
            src.draw(ctx);
            scene.textures.addCanvas(entry.key, el);
        }

        return;
    }

    if (src.kind !== 'generated')
    {
        return;
    }

    g.clear();
    src.draw(g);
    g.generateTexture(entry.key, src.width, src.height);
}
