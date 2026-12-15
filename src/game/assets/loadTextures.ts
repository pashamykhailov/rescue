import type Phaser from 'phaser';
import type { WorldId } from '../../core/chapters';
import type { HeroLook } from '../../core/level';
import type { SurpriseKind } from '../../core/surprises';
import { DEFAULT_HERO_OUTFIT, HERO_OUTFITS } from '../../core/level';
import type { TextureEntry } from './manifest';
import { heroTextureEntries, sealEntries, TEXTURE_MANIFEST, tileColorEntries } from './manifest';
import { customLookId } from './heroArt';
import { addHiResCanvas } from '../view/renderScale';
import { drawSurpriseTile } from './bonusArt';
import { TILE_TEXTURE_SIZE } from './placeholders';
import { surpriseTextureKey } from './textureKeys';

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

/** Наряд, который сейчас запечён в текстурах 'custom'. */
let bakedLook = '';

/** Перерисовывает уже готовые текстуры Canvas 2D на месте: картинки, которые их показывают, обновятся сами. */
function redrawEntries (scene: Phaser.Scene, entries: readonly TextureEntry[]): void
{
    for (const { key, source } of entries)
    {
        const tex = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture : null;

        if (!tex || source.kind !== 'canvas')
        {
            continue;
        }

        const c = tex.context;
        c.clearRect(0, 0, source.width, source.height);
        c.save();
        source.draw(c);
        c.restore();
        tex.refresh();
    }
}

/** Игрок выбрал другой вид фишек или печать: перерисовать фишки и пройденные узлы карты. */
export function refreshSkin (scene: Phaser.Scene): void
{
    redrawEntries(scene, [ ...tileColorEntries(), ...sealEntries() ]);
    // Плитки-сюрпризы рисуются при первом появлении — старые просто забываем.
    scene.textures.getTextureKeys().filter((k) => k.startsWith('surprise-')).forEach((k) => scene.textures.remove(k));
}

/**
 * Текстуры мишки в образе outfit: рисуются при первом показе (~десятки мс) и остаются в памяти.
 * Образы других уровней (кроме образа по умолчанию — он в меню) освобождаются: в памяти не больше двух образов.
 */
export function ensureHeroTextures (scene: Phaser.Scene, outfit: HeroLook): void
{
    for (const other of HERO_OUTFITS)
    {
        if (other === outfit || other === DEFAULT_HERO_OUTFIT)
        {
            continue;
        }

        for (const entry of heroTextureEntries(other))
        {
            if (scene.textures.exists(entry.key))
            {
                scene.textures.remove(entry.key);
            }
        }
    }

    const entries = heroTextureEntries(outfit);

    // Своя одежда: игрок переоделся — перерисовываем те же текстуры на месте.
    if (outfit === 'custom' && bakedLook !== customLookId())
    {
        bakedLook = customLookId();
        redrawEntries(scene, entries);
    }

    if (entries.every((e) => scene.textures.exists(e.key)))
    {
        return;
    }

    const g = scene.make.graphics({}, false);
    entries.forEach((e) => generateEntry(scene, g, e));
    g.destroy();
}

/** Плитка-сюрприз: рисуется, когда впервые выпала (одна фишка — пара миллисекунд). Возвращает ключ. */
export function ensureSurpriseTexture (scene: Phaser.Scene, kind: SurpriseKind, color: number, world: WorldId): string
{
    const key = surpriseTextureKey(kind, color, world);

    if (!scene.textures.exists(key))
    {
        addHiResCanvas(scene, key, TILE_TEXTURE_SIZE, TILE_TEXTURE_SIZE, (g) => drawSurpriseTile(g, kind, color, world));
    }

    return key;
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
        // Рисуем один раз в отдельный холст (в разрешении экрана телефона) и отдаём его Phaser как текстуру.
        addHiResCanvas(scene, entry.key, src.width, src.height, src.draw);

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

/** Рисует перечисленные текстуры сразу (уже готовые пропускает) — например, знак для экрана загрузки. */
export function generateTextureEntries (scene: Phaser.Scene, entries: readonly TextureEntry[]): void
{
    const g = scene.make.graphics({}, false);
    entries.forEach((e) => generateEntry(scene, g, e));
    g.destroy();
}

/** Перерисовывает динамическую текстуру Canvas 2D под ключом key (старая, если была, удаляется). */
export function redrawCanvasTexture (scene: Phaser.Scene, key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): void
{
    if (scene.textures.exists(key))
    {
        scene.textures.remove(key);
    }

    addHiResCanvas(scene, key, width, height, draw);
}
