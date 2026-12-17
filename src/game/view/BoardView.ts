import Phaser from 'phaser';
import type { BoardTheme } from '../../config/gameConfig';
import { BOARD_THEMES, DEPTH, FEEL, FX, LAYOUT, MOTION, POOL, SAFE_AREA, SUPER, TILE_COLORS, TILE_PALETTE, TIMING } from '../../config/gameConfig';
import type { CascadeStep, ColorStrikeResult, DropOutResult, Grid, Pos, ShuffleResult, SwapResult, Tile } from '../../core';
import type { Pt } from './lightning';
import { boltPoints, strokeFlat } from './lightning';
import { TEX, tileTextureKey } from '../assets/textureKeys';
import { cascadeEscalation } from '../audio/tuning';
import { progressAsync, tweenAsync, waitAsync } from './async';
import { ObjectPool } from './ObjectPool';
import { flashAlpha, hitStopMs } from './comfortFx';
import type { TraumaShake } from './TraumaShake';
import { sceneShaker } from './TraumaShake';

type Image = Phaser.GameObjects.Image;

/** Пружинка приземления фишки: считается в update (без твина на каждую фишку). sprite = null — слот свободен. */
interface Landing
{
    sprite: Image | null;
    elapsed: number;
    baseY: number;
}

/** Кольцо-всплеск из пула: живёт ringMs, считается в update. */
interface Ring
{
    readonly img: Image;
    elapsed: number;
    active: boolean;
}

/** Серый цвет 0xVVVVVV для вспышки (tint2 в режиме MULTIPLY_ADD). */
function gray (v: number): number
{
    const c = Math.round(Phaser.Math.Clamp(v, 0, 1) * 255);

    return (c << 16) | (c << 8) | c;
}

export interface Rect
{
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Молния супер-приёма: опорные точки, текущая ломаная, время жизни. */
interface Bolt
{
    anchors: Pt[];
    pts: number[];
    elapsed: number;
    rejag: number;
    active: boolean;
}

export interface PlaybackHooks
{
    /** Вызывается в начале каждого шага каскада (до анимации исчезновения). */
    onStep?: (step: CascadeStep, index: number) => void;
    /**
     * Фишки шага начинают исчезать (после микропаузы перед спецфишками): момент для звука «чпока»,
     * луча/взрыва и вибрации.
     */
    onClear?: (step: CascadeStep, index: number) => void;
    /** Вызывается перед анимацией перемешивания. */
    onShuffle?: () => void;
}

/**
 * Отрисовка поля: держит по спрайту на каждую фишку и проигрывает
 * результат хода из core/Board шаг за шагом.
 * Спрайты фишек, лучи и частицы берутся из пулов.
 */
export class BoardView
{
    readonly tileSize: number;
    readonly originX: number;
    readonly originY: number;
    readonly cols: number;
    readonly rows: number;

    private readonly scene: Phaser.Scene;
    private readonly baseScale: number;
    /** id фишки в каждой клетке — зеркало модели, которое обновляется по ходу анимации. */
    private readonly cellIds: (number | null)[];
    private readonly sprites = new Map<number, Image>();
    private readonly tilePool: ObjectPool<Image>;
    private readonly beamPool: ObjectPool<Image>;
    private readonly burst: Phaser.GameObjects.Particles.ParticleEmitter;
    private readonly selectRing: Image;
    private burstTint = 0xffffff;
    private hintTweens: Phaser.Tweens.Tween[] = [];
    private hintSprites: Image[] = [];
    private readonly hintRings: Image[] = [];
    private readonly theme: BoardTheme;
    private destroyed = false;
    /** Капсулы сюрпризов: id фишки → текстура поверх обычной. */
    private skins: ReadonlyMap<number, string> = new Map();
    /** Фишки, которые «выскакивают» (превратились в капсулу или отлипли): id → прошло мс. */
    private readonly pops = new Map<number, number>();
    /** Фишка, сдвинутая рывком липучки. */
    private nudgedId: number | null = null;
    /** Высота текстуры фишки: для сплющивания «от пола» (низ фишки стоит на месте). */
    private readonly texH: number;
    private readonly landings: Landing[] = [];
    private readonly rings: Ring[] = [];
    /** Нажатая или выбранная фишка проседает на толщину. */
    private pressed: Image | null = null;
    private pressedY = 0;
    private pressAmount = 0;
    private pressTarget = 0;
    /** Блеск в простое: один спрайт на всё поле. */
    private readonly gloss: Image;
    private glossTarget: Image | null = null;
    private glossElapsed = 0;
    private glossWait: number = MOTION.glossMaxMs;
    /** Идёт проигрывание хода — блеск не запускаем. */
    private playing = false;
    /** Вспышка лотка (луч линии, бомба). */
    private readonly trayFlash: Phaser.GameObjects.Graphics;
    /** Затухание тряски камеры: базовая сила по x / y. */
    /** Плавная тряска по «травме» (game-feel) вместо дребезжащей cam.shake. */
    private readonly shaker: TraumaShake;
    /** Режим выбора цвета супер-приёма: фишки покачиваются и светятся; выделенный цвет — ярче. */
    private targeting = false;
    private targetClock = 0;
    private preview: Image[] = [];
    /** Молнии супер-приёма (рисуются поверх комнаты и HUD). */
    private readonly bolts: Bolt[] = [];
    private readonly boltG: Phaser.GameObjects.Graphics;

    constructor (scene: Phaser.Scene, grid: Grid, theme: BoardTheme = BOARD_THEMES.water, area: Rect = LAYOUT.board)
    {
        this.scene = scene;
        this.theme = theme;
        this.cols = grid.cols;
        this.rows = grid.rows;
        this.tileSize = Math.floor(Math.min(area.width / this.cols, area.height / this.rows, LAYOUT.maxTileSize));
        this.originX = area.x + (area.width - this.tileSize * this.cols) / 2;
        this.originY = area.y;
        this.baseScale = (this.tileSize * LAYOUT.tileFill) / scene.textures.getFrame(tileTextureKey(0, 'none')).width;
        this.cellIds = new Array<number | null>(this.cols * this.rows).fill(null);
        this.texH = scene.textures.getFrame(tileTextureKey(0, 'none')).height;

        this.drawBackground();

        this.tilePool = new ObjectPool<Image>(
            () => scene.add.image(0, 0, tileTextureKey(0, 'none')).setDepth(DEPTH.tiles),
            (img) =>
            {
                img.setVisible(false).setActive(false);
            },
            this.cols * this.rows + POOL.tileExtra
        );

        this.beamPool = new ObjectPool<Image>(
            () => scene.add.image(0, 0, TEX.fxBeam).setDepth(DEPTH.fx).setBlendMode(Phaser.BlendModes.ADD),
            (img) =>
            {
                img.setVisible(false).setActive(false);
            },
            FX.beamPool * 2
        );

        for (let i = 0; i < this.cols * this.rows + POOL.tileExtra; i++)
        {
            this.landings.push({ sprite: null, elapsed: 0, baseY: 0 });
        }

        for (let i = 0; i < FX.ringPool; i++)
        {
            this.rings.push({
                img: scene.add.image(0, 0, TEX.fxRing).setDepth(DEPTH.fx).setVisible(false),
                elapsed: 0,
                active: false
            });
        }

        // Кадры блеска нарезаются из одной полосы-текстуры (один раз: текстуры переживают перезапуск сцены).
        const glossTex = scene.textures.get(TEX.fxGloss);

        if (!glossTex.has('0'))
        {
            const size = glossTex.source[0].height;

            for (let i = 0; i < MOTION.glossFrames; i++)
            {
                glossTex.add(String(i), 0, i * size, 0, size, size);
            }
        }

        this.gloss = scene.add.image(0, 0, TEX.fxGloss, '0').setDepth(DEPTH.tiles + 0.6).setVisible(false);
        this.boltG = scene.add.graphics().setDepth(DEPTH.overlay - 3);

        this.shaker = sceneShaker(scene);

        // Вспышка лотка: белая плашка по размеру поля, обычно прозрачная.
        const b = this.bounds;
        this.trayFlash = scene.add.graphics().setDepth(DEPTH.fx - 0.1).setAlpha(0);
        this.trayFlash.fillStyle(0xffffff, 1);
        this.trayFlash.fillRoundedRect(b.x - LAYOUT.trayPad, b.y - LAYOUT.trayPad, b.width + LAYOUT.trayPad * 2, b.height + LAYOUT.trayPad * 2, 30);

        // Один эмиттер на все всплески: частицы живут в его внутреннем пуле.
        this.burst = scene.add.particles(0, 0, TEX.particleDot, {
            emitting: false,
            speed: { min: 90, max: 280 },
            angle: { min: 0, max: 360 },
            lifespan: { min: 280, max: 560 },
            scale: { start: 0.9, end: 0 },
            alpha: { start: 1, end: 0.2 },
            gravityY: 420,
            tint: () => this.burstTint,
            reserve: FX.particleReserve
        }).setDepth(DEPTH.particles);

        this.selectRing = scene.add.image(0, 0, TEX.selectRing)
            .setDepth(DEPTH.select)
            .setScale(this.baseScale * 1.08)
            .setVisible(false);

        // Мягкая пульсация рамки: прозрачность и чуть-чуть размер.
        scene.tweens.add({
            targets: this.selectRing,
            alpha: { from: 1, to: 0.55 },
            scale: { from: this.baseScale * 1.08, to: this.baseScale * 1.13 },
            duration: TIMING.selectPulse,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Подсказка: две кремовые рамки поверх фишек (пульсируют вместе с ними).
        for (let i = 0; i < 2; i++)
        {
            this.hintRings.push(scene.add.image(0, 0, TEX.selectRing).setDepth(DEPTH.select).setVisible(false));
        }

        grid.forEach((tile, pos) =>
        {
            if (tile)
            {
                this.placeSprite(tile, this.cellX(pos.col), this.cellY(pos.row));
                this.setCell(pos, tile.id);
            }
        });

        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.destroyed = true;
        });
    }

    // ---------- координаты ----------

    cellX (col: number): number
    {
        return this.originX + col * this.tileSize + this.tileSize / 2;
    }

    cellY (row: number): number
    {
        return this.originY + row * this.tileSize + this.tileSize / 2;
    }

    /** Клетка под точкой (в координатах мира) или null. */
    cellAt (x: number, y: number): Pos | null
    {
        const col = Math.floor((x - this.originX) / this.tileSize);
        const row = Math.floor((y - this.originY) / this.tileSize);

        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows)
        {
            return null;
        }

        return { row, col };
    }

    get bounds (): Rect
    {
        return { x: this.originX, y: this.originY, width: this.tileSize * this.cols, height: this.tileSize * this.rows };
    }

    // ---------- выделение и подсказка ----------

    setSelected (pos: Pos | null): void
    {
        if (!pos)
        {
            this.selectRing.setVisible(false);

            return;
        }

        this.selectRing.setPosition(this.cellX(pos.col), this.cellY(pos.row)).setVisible(true);
    }

    showHint (a: Pos, b: Pos): void
    {
        this.clearHint();

        const sprites = [ this.spriteAt(a), this.spriteAt(b) ].filter((s): s is Image => s !== null);

        if (sprites.length === 0)
        {
            return;
        }

        this.hintSprites = sprites;
        sprites.forEach((s, i) =>
        {
            this.claim(s);
            this.hintRings[i].setPosition(s.x, s.y).setScale(this.baseScale * 1.06).setAlpha(0.15).setVisible(true);
        });
        const rings = this.hintRings.slice(0, sprites.length);

        const pulse = { duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };

        this.hintTweens = [
            this.scene.tweens.add({ targets: [ ...sprites, ...rings ], scale: this.baseScale * 1.12, ...pulse }),
            this.scene.tweens.add({ targets: rings, alpha: 0.9, ...pulse })
        ];
    }

    clearHint (): void
    {
        for (const t of this.hintTweens)
        {
            t.stop();
        }

        this.hintTweens = [];

        for (const s of this.hintSprites)
        {
            s.setScale(this.baseScale);
        }

        for (const r of this.hintRings)
        {
            r.setVisible(false);
        }

        this.hintSprites = [];
    }

    // ---------- нажатие и анимации в кадре ----------

    /** Нажатая или выбранная фишка проседает на свою толщину (null — отпустить). */
    setPressed (pos: Pos | null): void
    {
        const sprite = pos ? this.spriteAt(pos) : null;

        if (sprite && sprite === this.pressed)
        {
            this.pressTarget = 1;

            return;
        }

        // Прежняя фишка возвращается сразу: новая проседает с нуля.
        this.resetPress();

        if (!sprite || !pos)
        {
            return;
        }

        this.cancelLanding(sprite);
        this.pressed = sprite;
        this.pressedY = this.cellY(pos.row);
        this.pressAmount = 0;
        this.pressTarget = 1;
    }

    /** Каждый кадр (не на паузе): пружинки приземления, просадка, кольца, блеск. */
    update (delta: number): void
    {
        if (this.destroyed)
        {
            return;
        }

        this.updateLandings(delta);
        this.updatePops(delta);
        this.updatePress(delta);
        this.updateRings(delta);
        this.updateGloss(delta);
        this.updateTargeting(delta);
        this.updateBolts(delta);
    }

    /** Пауза: частицы замирают (твины и таймеры останавливает сцена, кадровые анимации — Level.update). */
    setPaused (paused: boolean): void
    {
        this.shaker.setPaused(paused);

        if (paused)
        {
            this.burst.pause();
        }
        else
        {
            this.burst.resume();
        }
    }

    private updateLandings (delta: number): void
    {
        const bs = this.baseScale;
        const half = this.texH / 2;

        for (const l of this.landings)
        {
            const sprite = l.sprite;

            if (!sprite)
            {
                continue;
            }

            l.elapsed += delta;

            if (l.elapsed >= MOTION.landMs || !sprite.active)
            {
                sprite.setScale(bs).setY(l.baseY);
                l.sprite = null;
                continue;
            }

            const a = l.elapsed / 1000;
            const k = Math.exp(-a * MOTION.landDecay) * Math.cos(a * MOTION.landFreq);
            const sy = bs * (1 - MOTION.landSquashY * k);
            // Низ фишки стоит на месте: при сплющивании центр опускается.
            sprite.setScale(bs * (1 + MOTION.landSquashX * k), sy).setY(l.baseY + (bs - sy) * half);
        }
    }

    // ---------- плитки-сюрпризы ----------

    /** Вид сюрпризов: капсулы на перечисленных фишках, остальные — обычные. */
    setSkins (skins: ReadonlyMap<number, string>, grid: Grid): void
    {
        const before = this.skins;
        this.skins = skins;

        grid.forEach((tile) =>
        {
            const sprite = tile ? this.sprites.get(tile.id) : undefined;

            if (tile && sprite && (skins.has(tile.id) || before.has(tile.id)))
            {
                sprite.setTexture(this.textureOf(tile));

                if (!skins.has(tile.id))
                {
                    sprite.setAngle(0);
                }
            }
        });
    }

    private textureOf (tile: Tile): string
    {
        return this.skins.get(tile.id) ?? tileTextureKey(tile.color, tile.special);
    }

    /** Фишка сейчас (x, y, масштаб) и центр её клетки; null — фишки нет. */
    spritePos (id: number): { x: number; y: number; scale: number; homeX: number; homeY: number } | null
    {
        const sprite = this.sprites.get(id);
        const cell = this.cellIds.indexOf(id);

        if (!sprite || cell < 0)
        {
            return null;
        }

        return { x: sprite.x, y: sprite.y, scale: sprite.scaleX, homeX: this.cellX(cell % this.cols), homeY: this.cellY(Math.floor(cell / this.cols)) };
    }

    /** Наклон фишки-шалости (в режиме выбора цвета фишки качаются сами). */
    tilt (id: number, degrees: number): void
    {
        if (!this.targeting)
        {
            this.sprites.get(id)?.setAngle(degrees);
        }
    }

    /** Сдвиг фишки от её клетки (рывок липучки). Пока проигрывается ход, не мешаем. */
    nudge (id: number, dx: number, dy: number): void
    {
        const sprite = this.sprites.get(id);
        const p = this.spritePos(id);

        if (this.playing || !sprite || !p)
        {
            return;
        }

        this.cancelLanding(sprite);
        sprite.setPosition(p.homeX + dx, p.homeY + dy);
        this.nudgedId = dx === 0 && dy === 0 ? null : id;
    }

    /** Фишка выскакивает пружинкой. */
    popIn (id: number): void
    {
        const sprite = this.sprites.get(id);

        if (sprite)
        {
            this.claim(sprite);
            this.pops.set(id, 0);
        }
    }

    private updatePops (delta: number): void
    {
        for (const [ id, was ] of this.pops)
        {
            const sprite = this.sprites.get(id);
            const k = Math.min(1, (was + delta) / 340);

            if (!sprite || k >= 1)
            {
                sprite?.setScale(this.baseScale);
                this.pops.delete(id);
                continue;
            }

            this.pops.set(id, was + delta);
            const v = k - 1;
            sprite.setScale(this.baseScale * (0.4 + 0.6 * (1 + 3.7 * v * v * v + 2.7 * v * v)));
        }
    }

    /** Хулиган меняется местами с соседом: сам — дугой с переворотом, сосед уступает. */
    async playPrankSwap (a: Pos, b: Pos): Promise<void>
    {
        const sa = this.spriteAt(a);
        const sb = this.spriteAt(b);

        if (!sa || !sb)
        {
            return;
        }

        this.startPlaying();
        this.claim(sa);
        this.claim(sb);
        sa.setDepth(DEPTH.tiles + 0.5);
        const [ ax, ay, bx, by ] = [ this.cellX(a.col), this.cellY(a.row), this.cellX(b.col), this.cellY(b.row) ];
        const side = this.tileSize * 0.34;
        const idA = this.idAt(a);
        this.setCell(a, this.idAt(b));
        this.setCell(b, idA);
        await progressAsync(this.scene, TIMING.swap * 2.2, (k) =>
        {
            const e = k * k * (3 - 2 * k);
            const bow = Math.sin(k * Math.PI) * side;
            const across = a.row === b.row;
            sa.setPosition(ax + (bx - ax) * e + (across ? 0 : bow), ay + (by - ay) * e - (across ? bow : 0)).setAngle(360 * e);
            sb.setPosition(bx + (ax - bx) * e - (across ? 0 : bow), by + (ay - by) * e + (across ? bow : 0));
        });
        sa.setPosition(bx, by).setAngle(0).setDepth(DEPTH.tiles);
        sb.setPosition(ax, ay);
        this.playing = false;
    }

    /**
     * Беда на поле забрала фишки: водопад уносит вниз за край лотка (into = null),
     * дыра втягивает по спирали в клетку into. Потом — падение на их место и каскады.
     */
    async playDropOut (result: DropOutResult, into: Pos | null, hooks: PlaybackHooks = {}): Promise<void>
    {
        this.startPlaying();
        const gone: Promise<void>[] = [];

        for (const { tile, pos } of result.lost)
        {
            const sprite = this.sprites.get(tile.id);
            this.setCell(pos, null);

            if (!sprite)
            {
                continue;
            }

            this.claim(sprite);
            sprite.setDepth(DEPTH.tiles + 0.4);
            const x0 = sprite.x;
            const y0 = sprite.y;
            const bs = this.baseScale;
            const tx = into ? this.cellX(into.col) : x0;
            const ty = into ? this.cellY(into.row) : this.originY + this.rows * this.tileSize + this.tileSize * 0.9;
            gone.push(progressAsync(this.scene, into ? 520 : 460, (k) =>
            {
                const e = k * k;

                if (into)
                {
                    // По спирали в дыру: крутится, уменьшается.
                    const swirl = (1 - k) * this.tileSize * 0.35;
                    sprite.setPosition(x0 + (tx - x0) * e + Math.cos(k * 9) * swirl * k, y0 + (ty - y0) * e + Math.sin(k * 9) * swirl * k)
                        .setAngle(540 * e).setScale(bs * (1 - 0.85 * e)).setAlpha(1 - 0.5 * e);
                }
                else
                {
                    // Водопад: соскальзывает вниз и тает в пене.
                    sprite.setPosition(x0, y0 + (ty - y0) * e).setScale(bs * (1 - 0.15 * k), bs * (1 + 0.2 * k)).setAlpha(1 - k);
                }
            }).then(() => this.releaseSprite(tile.id)));
        }

        await Promise.all(gone);

        if (!this.destroyed)
        {
            await this.playSteps(result.steps, result.shuffle, hooks);
        }

        this.playing = false;
    }

    /** Лава переплавила цвета: фишки вздрагивают и меняют вид на середине рывка. */
    recolor (cells: readonly Pos[], grid: Grid): void
    {
        for (const pos of cells)
        {
            const tile = grid.get(pos);
            const sprite = this.spriteAt(pos);

            if (!tile || !sprite)
            {
                continue;
            }

            this.claim(sprite);
            const bs = this.baseScale;
            let swapped = false;
            void progressAsync(this.scene, 360, (k) =>
            {
                if (!swapped && k >= 0.5)
                {
                    swapped = true;
                    sprite.setTexture(this.textureOf(tile));
                }

                const squash = Math.sin(k * Math.PI);
                sprite.setScale(bs * (1 + 0.18 * squash), bs * (1 - 0.22 * squash));
            }).then(() =>
            {
                if (this.sprites.get(tile.id) === sprite)
                {
                    sprite.setScale(bs).setTexture(this.textureOf(tile));
                }
            });
        }
    }

    /** Начинается проигрывание: сдвинутая рывком фишка возвращается в клетку. */
    private startPlaying (): void
    {
        if (this.nudgedId !== null)
        {
            this.nudge(this.nudgedId, 0, 0);
        }

        this.playing = true;
    }

    private updatePress (delta: number): void
    {
        const sprite = this.pressed;

        if (!sprite)
        {
            return;
        }

        this.pressAmount += (this.pressTarget - this.pressAmount) * Math.min(1, delta / MOTION.pressMs);

        if (this.pressTarget === 0 && this.pressAmount < 0.02)
        {
            this.resetPress();

            return;
        }

        const bs = this.baseScale;
        const sy = bs * (1 - MOTION.pressDip * this.pressAmount);
        // Верх грани опускается на толщину, низ остаётся на месте.
        sprite.setScale(bs, sy).setY(this.pressedY + (bs - sy) * (this.texH / 2));
    }

    private resetPress (): void
    {
        const sprite = this.pressed;

        if (sprite)
        {
            sprite.setScale(this.baseScale).setY(this.pressedY);
        }

        this.pressed = null;
        this.pressAmount = 0;
        this.pressTarget = 0;
    }

    private updateRings (delta: number): void
    {
        for (const r of this.rings)
        {
            if (!r.active)
            {
                continue;
            }

            r.elapsed += delta;
            const k = r.elapsed / FX.ringMs;

            if (k >= 1)
            {
                r.active = false;
                r.img.setVisible(false);
                continue;
            }

            const out = 1 - (1 - k) * (1 - k) * (1 - k);
            r.img.setScale(this.ringScale * (0.25 + 0.85 * out)).setAlpha(1 - k);
        }
    }

    private get ringScale (): number
    {
        return this.tileSize / 96;
    }

    /** Блеск: раз в несколько секунд полоса пробегает по случайной фишке (кадры одной текстуры). */
    private updateGloss (delta: number): void
    {
        const target = this.glossTarget;

        if (target)
        {
            this.glossElapsed += delta;

            if (this.glossElapsed >= MOTION.glossMs || !target.active || !target.visible)
            {
                this.glossTarget = null;
                this.gloss.setVisible(false);

                return;
            }

            const frame = Math.min(MOTION.glossFrames - 1, Math.floor((this.glossElapsed / MOTION.glossMs) * MOTION.glossFrames));
            this.gloss.setFrame(String(frame), false, false)
                .setPosition(target.x, target.y)
                .setScale(target.scaleX, target.scaleY);

            return;
        }

        this.glossWait -= delta;

        if (this.glossWait > 0 || this.playing || this.targeting)
        {
            return;
        }

        this.glossWait = Phaser.Math.Between(MOTION.glossMinMs, MOTION.glossMaxMs);
        const id = this.cellIds[Phaser.Math.Between(0, this.cellIds.length - 1)];
        const sprite = id === null || id === undefined ? null : this.sprites.get(id);

        if (!sprite || sprite === this.pressed || this.hintSprites.includes(sprite))
        {
            return;
        }

        this.glossTarget = sprite;
        this.glossElapsed = 0;
        this.gloss.setFrame('0', false, false).setPosition(sprite.x, sprite.y).setScale(sprite.scaleX, sprite.scaleY).setVisible(true);
    }

    /** Пружинка приземления: фишка сплющивается и покачивается, затухая. */
    private startLanding (sprite: Image, baseY: number): void
    {
        this.cancelLanding(sprite);

        for (const l of this.landings)
        {
            if (!l.sprite)
            {
                l.sprite = sprite;
                l.elapsed = 0;
                l.baseY = baseY;

                return;
            }
        }
    }

    /** Снять пружинку (перед любым твином масштаба/позиции этой фишки). */
    private cancelLanding (sprite: Image): void
    {
        for (const l of this.landings)
        {
            if (l.sprite === sprite)
            {
                sprite.setScale(this.baseScale).setY(l.baseY);
                l.sprite = null;
            }
        }
    }

    /** Фишка начинает новую анимацию: снять пружинку, просадку и блеск. */
    private claim (sprite: Image): void
    {
        this.cancelLanding(sprite);

        for (const id of this.pops.keys())
        {
            if (this.sprites.get(id) === sprite)
            {
                this.pops.delete(id);
                sprite.setScale(this.baseScale);
            }
        }

        if (sprite === this.pressed)
        {
            this.resetPress();
        }

        if (sprite === this.glossTarget)
        {
            this.glossTarget = null;
            this.gloss.setVisible(false);
        }
    }

    // ---------- проигрывание ходов ----------

    /** Недопустимый обмен: фишки съезжаются и возвращаются обратно. */
    async playInvalidSwap (a: Pos, b: Pos): Promise<void>
    {
        const sa = this.spriteAt(a);
        const sb = this.spriteAt(b);

        if (!sa || !sb)
        {
            return;
        }

        this.claim(sa);
        this.claim(sb);

        const config = (target: Image, to: Pos): Phaser.Types.Tweens.TweenBuilderConfig => ({
            targets: target,
            x: this.cellX(to.col),
            y: this.cellY(to.row),
            duration: TIMING.swap,
            yoyo: true,
            ease: 'Sine.easeInOut'
        });

        this.startPlaying();
        await Promise.all([ tweenAsync(this.scene, config(sa, b)), tweenAsync(this.scene, config(sb, a)) ]);
        this.playing = false;
    }

    /** Допустимый обмен и весь каскад после него. */
    async playSwap (result: Extract<SwapResult, { valid: true }>, hooks: PlaybackHooks = {}): Promise<void>
    {
        const { a, b } = result;
        const idA = this.idAt(a);
        const idB = this.idAt(b);
        const sa = this.spriteAt(a);
        const sb = this.spriteAt(b);

        this.startPlaying();

        if (sa && sb)
        {
            this.claim(sa);
            this.claim(sb);
            sa.setDepth(DEPTH.tiles + 0.5);
            const bs = this.baseScale;

            // Ведущая фишка чуть подрастает на середине пути (макет dir-1).
            await Promise.all([
                tweenAsync(this.scene, {
                    targets: sa,
                    x: this.cellX(b.col),
                    y: this.cellY(b.row),
                    duration: TIMING.swap,
                    ease: 'Quad.easeOut',
                    onUpdate: (tween) => sa.setScale(bs * (1 + MOTION.swapLeadGrow * Math.sin(tween.progress * Math.PI)))
                }),
                tweenAsync(this.scene, { targets: sb, x: this.cellX(a.col), y: this.cellY(a.row), duration: TIMING.swap, ease: 'Quad.easeOut' })
            ]);

            sa.setScale(bs).setDepth(DEPTH.tiles);
        }

        this.setCell(a, idB);
        this.setCell(b, idA);

        await this.playSteps(result.steps, result.shuffle, hooks);
        this.playing = false;
    }

    /** Шаги каскада по очереди и перемешивание в конце (если нужно). */
    private async playSteps (steps: CascadeStep[], shuffle: ShuffleResult | null, hooks: PlaybackHooks): Promise<void>
    {
        for (let i = 0; i < steps.length; i++)
        {
            if (this.destroyed)
            {
                return;
            }

            hooks.onStep?.(steps[i], i);
            await this.playStep(steps[i], i, hooks);
        }

        if (shuffle && !this.destroyed)
        {
            hooks.onShuffle?.();
            await this.playShuffle(shuffle);
        }
    }

    // ---------- супер-приём «молния по цвету» ----------

    /** Режим выбора цвета: все фишки мягко покачиваются и светятся (выключение возвращает их в покой). */
    setTargeting (on: boolean): void
    {
        if (on === this.targeting)
        {
            return;
        }

        this.targeting = on;
        this.targetClock = 0;
        this.preview = [];

        if (on)
        {
            this.clearHint();
            this.gloss.setVisible(false);
            this.glossTarget = null;
        }

        for (const id of this.cellIds)
        {
            const sprite = id === null ? undefined : this.sprites.get(id);

            if (!sprite)
            {
                continue;
            }

            this.claim(sprite);

            if (on)
            {
                sprite.setTintMode(Phaser.TintModes.MULTIPLY_ADD).setTint(0xffffff).setTint2(0);
            }
            else
            {
                sprite.setAngle(0).setAlpha(1).setScale(this.baseScale).clearTint();
            }
        }
    }

    /** Палец на фишке в режиме выбора: этот цвет ярче и крупнее, остальные бледнее (null — снять). */
    setTargetPreview (cells: Pos[] | null): void
    {
        this.preview = (cells ?? []).map((p) => this.spriteAt(p)).filter((s): s is Image => s !== null);
    }

    private updateTargeting (delta: number): void
    {
        if (!this.targeting)
        {
            return;
        }

        this.targetClock += delta;
        const t = this.targetClock * SUPER.wiggleRate;
        const any = this.preview.length > 0;

        for (let i = 0; i < this.cellIds.length; i++)
        {
            const id = this.cellIds[i];
            const sprite = id === null ? undefined : this.sprites.get(id);

            if (!sprite)
            {
                continue;
            }

            const row = Math.floor(i / this.cols);
            const col = i % this.cols;
            const phase = row * 0.9 + col * 1.3;
            const lit = any && this.preview.includes(sprite);
            // Покачивание с нарастанием (первые 250 мс), лёгкое свечение «дыханием».
            const ramp = Math.min(1, this.targetClock / 250);
            sprite.setAngle(Math.sin(t + phase) * SUPER.wiggleDeg * ramp * (lit ? 1.6 : 1));
            sprite.setTint2(gray(lit ? 0.32 + 0.1 * Math.sin(t * 2) : 0.06 + 0.07 * Math.sin(t * 0.8 + phase)));
            sprite.setScale(this.baseScale * (lit ? 1.1 : 1));
            sprite.setAlpha(any && !lit ? 0.55 : 1);
        }
    }

    /**
     * Удар молний: из точки source (кнопка-лапка) в каждую фишку выбранного цвета по очереди,
     * затем обычное проигрывание шагов (исчезновение, срабатывание линий, падение, каскады).
     * onImpact — когда ударила последняя молния (вспышка экрана, гром, тряска — у Level).
     */
    async playColorStrike (result: ColorStrikeResult, source: { x: number; y: number }, hooks: PlaybackHooks & { onBolt?: (i: number) => void; onImpact?: () => void } = {}): Promise<void>
    {
        this.setTargeting(false);
        this.startPlaying();

        // Волна слева направо, в столбце — сверху вниз.
        const order = [ ...result.struck ].sort((a, b) => a.col - b.col || a.row - b.row);
        const top = this.originY - LAYOUT.trayPad - 8;

        order.forEach((pos, i) =>
        {
            this.scene.time.delayedCall(i * SUPER.boltStaggerMs, () =>
            {
                if (!this.destroyed)
                {
                    this.strikeTile(pos, source, top);
                    hooks.onBolt?.(i);
                }
            });
        });

        await waitAsync(this.scene, Math.max(0, order.length - 1) * SUPER.boltStaggerMs + SUPER.boltMs * 0.55);

        if (this.destroyed)
        {
            return;
        }

        hooks.onImpact?.();
        this.shake(SUPER.shake.duration, SUPER.shake.x, SUPER.shake.y);
        this.flashTray(FX.bombFlash, FX.bombFlashMs);
        await this.playSteps(result.steps, result.shuffle, hooks);
        this.playing = false;
    }

    /** Одна молния: ломаная из source через верх лотка над столбцом в фишку; фишка вспыхивает белым. */
    private strikeTile (pos: Pos, source: { x: number; y: number }, top: number): void
    {
        const tx = this.cellX(pos.col);
        const ty = this.cellY(pos.row);
        const midX = source.x + (tx - source.x) * 0.55 + (Math.random() - 0.5) * 60;
        const midY = source.y + (top - source.y) * 0.5;
        const anchors: Pt[] = [ [ source.x, source.y + 30 ], [ midX, midY ], [ tx, top ], [ tx, ty ] ];
        const bolt = this.bolts.find((b) => !b.active) ?? { anchors, pts: [], elapsed: 0, rejag: 0, active: false };

        if (!this.bolts.includes(bolt))
        {
            this.bolts.push(bolt);
        }

        bolt.anchors = anchors;
        bolt.elapsed = 0;
        bolt.rejag = 0;
        bolt.active = true;
        bolt.pts = this.jag(anchors);

        const sprite = this.spriteAt(pos);

        if (sprite)
        {
            this.claim(sprite);
            sprite.setAngle(0).setAlpha(1).setDepth(DEPTH.tiles + 0.5)
                .setTintMode(Phaser.TintModes.MULTIPLY_ADD).setTint(0xffffff).setTint2(gray(0.7))
                .setScale(this.baseScale * 1.18);
        }

        this.burstTint = 0xfff6b8;
        this.burst.explode(5, tx, ty);
        const ring = this.rings.find((r) => !r.active);

        if (ring)
        {
            ring.active = true;
            ring.elapsed = 0;
            ring.img.setPosition(tx, ty).setTint(0xfff2a0).setAlpha(1).setScale(this.ringScale * 0.25).setVisible(true);
        }
    }

    private jag (anchors: Pt[]): number[]
    {
        return boltPoints(anchors, SUPER.boltSegment, SUPER.boltJitter, Math.random);
    }

    /** Молнии: изломы «дрожат» каждые 50 мс, к концу жизни молния гаснет и тоньше. */
    private updateBolts (delta: number): void
    {
        const g = this.boltG;
        let any = false;
        g.clear();

        for (const b of this.bolts)
        {
            if (!b.active)
            {
                continue;
            }

            b.elapsed += delta;
            b.rejag += delta;

            if (b.elapsed >= SUPER.boltMs)
            {
                b.active = false;
                continue;
            }

            any = true;

            if (b.rejag >= 50)
            {
                b.rejag = 0;
                b.pts = this.jag(b.anchors);
            }

            const k = b.elapsed / SUPER.boltMs;
            const a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
            g.lineStyle(18, 0xffe14d, 0.22 * a);
            strokeFlat(g, b.pts);
            g.lineStyle(8, 0xfff2a0, 0.85 * a);
            strokeFlat(g, b.pts);
            g.lineStyle(3, 0xffffff, a);
            strokeFlat(g, b.pts);
        }

        g.setVisible(any);
    }

    /** Перемешивание: фишки разлетаются на новые места (и перекрашиваются, если нужно). */
    async playShuffle (shuffle: ShuffleResult): Promise<void>
    {
        const tweens: Promise<void>[] = [];

        this.cellIds.fill(null);

        for (const move of shuffle.moves)
        {
            const sprite = this.sprites.get(move.tile.id);
            this.setCell(move.to, move.tile.id);

            if (!sprite)
            {
                continue;
            }

            this.claim(sprite);

            if (shuffle.recolored)
            {
                sprite.setTexture(this.textureOf(move.tile));
            }

            tweens.push(tweenAsync(this.scene, {
                targets: sprite,
                x: this.cellX(move.to.col),
                y: this.cellY(move.to.row),
                duration: TIMING.shuffle,
                ease: 'Back.easeInOut'
            }));
        }

        await Promise.all(tweens);
    }

    private async playStep (step: CascadeStep, index: number, hooks: PlaybackHooks): Promise<void>
    {
        // Нарастание каскада: каждый следующий шаг чуть сильнее (до потолка).
        const boost = cascadeEscalation(index, FEEL.cascadeCap);

        // 0. Микропауза перед спецфишкой: поле замирает, спецфишка набухает и светлеет.
        if (step.activated.length > 0)
        {
            await this.hitStop(step);

            if (this.destroyed)
            {
                return;
            }
        }

        hooks.onClear?.(step, index);

        // 1. Эффекты спецфишек: луч линии, вспышка бомбы, затухающая тряска.
        let shake: { duration: number; x: number; y: number } | null = null;

        for (const act of step.activated)
        {
            if (act.tile.special === 'row' || act.tile.special === 'col')
            {
                this.playBeam(act.pos, act.tile.special, act.tile.color);
                shake = shake ?? FX.shakeLine;
            }
            else if (act.tile.special === 'colorBomb')
            {
                shake = FX.shakeBomb;
                this.flashTray(FX.bombFlash, FX.bombFlashMs);
            }
        }

        if (shake)
        {
            this.shake(shake.duration, shake.x, shake.y);
        }

        // 2. Исчезновение.
        const clears: Promise<void>[] = [];
        const clearedIds: number[] = [];

        for (const c of step.cleared)
        {
            const sprite = this.sprites.get(c.tile.id);
            this.setCell(c.pos, null);

            if (!sprite)
            {
                continue;
            }

            clearedIds.push(c.tile.id);
            this.claim(sprite);
            this.emitBurst(sprite.x, sprite.y, c.tile, boost);
            clears.push(this.popTile(sprite, boost));
        }

        // Ударная волна от спецфишек: уцелевшие соседи отскакивают и возвращаются (короче исчезновения).
        for (const act of step.activated.slice(0, 3))
        {
            this.shockwave(act.pos);
        }

        await Promise.all(clears);
        clearedIds.forEach((id) => this.releaseSprite(id));

        if (this.destroyed)
        {
            return;
        }

        // 3. Новые спецфишки.
        if (step.created.length > 0)
        {
            const pops = step.created.map((c) =>
            {
                const sprite = this.placeSprite(c.tile, this.cellX(c.pos.col), this.cellY(c.pos.row));
                this.setCell(c.pos, c.tile.id);
                sprite.setScale(0).setTintMode(Phaser.TintModes.MULTIPLY_ADD).setTint2(gray(0.8));

                return tweenAsync(this.scene, {
                    targets: sprite,
                    scale: this.baseScale,
                    duration: TIMING.createSpecial,
                    ease: 'Back.easeOut',
                    onUpdate: (tween) => sprite.setTint2(gray(0.8 * (1 - tween.progress))),
                    onComplete: () => sprite.clearTint()
                });
            });

            await Promise.all(pops);
        }

        // 4. Падение и досыпание. Столбцы стартуют с небольшой задержкой слева направо (с потолком).
        const moves: Promise<void>[] = [];
        let minCol = this.cols;

        for (const f of step.falls)
        {
            minCol = Math.min(minCol, f.to.col);
        }

        for (const sp of step.spawns)
        {
            minCol = Math.min(minCol, sp.to.col);
        }

        const stagger = (col: number) => Math.min((col - minCol) * FEEL.columnStaggerMs, FEEL.columnStaggerMaxMs);

        for (const f of step.falls)
        {
            this.setCell(f.from, null);
        }

        for (const f of step.falls)
        {
            this.setCell(f.to, f.tile.id);
            const sprite = this.sprites.get(f.tile.id);

            if (sprite)
            {
                this.claim(sprite);
                moves.push(this.fallTo(sprite, f.to, f.to.row - f.from.row, stagger(f.to.col)));
            }
        }

        for (const s of step.spawns)
        {
            const sprite = this.placeSprite(s.tile, this.cellX(s.to.col), this.cellY(s.fromRow));
            this.setCell(s.to, s.tile.id);
            moves.push(this.fallTo(sprite, s.to, s.to.row - s.fromRow, stagger(s.to.col)));
        }

        await Promise.all(moves);
        await waitAsync(this.scene, TIMING.cascadePause);
    }

    /**
     * Падение: фишка вытягивается по ходу полёта, у пола сплющивается и пружинит (пружинка идёт уже
     * после выполнения промиса — каскад не замедляется).
     */
    private fallTo (sprite: Image, to: Pos, rows: number, delay = 0): Promise<void>
    {
        const duration = Phaser.Math.Clamp(TIMING.fallMin + rows * TIMING.fallPerRow, TIMING.fallMin, TIMING.fallMax);
        const bs = this.baseScale;
        const y = this.cellY(to.row);

        return tweenAsync(this.scene, {
            targets: sprite,
            x: this.cellX(to.col),
            y,
            duration,
            delay,
            ease: 'Quad.easeIn',
            onUpdate: (tween) =>
            {
                const v = tween.progress;
                sprite.setScale(bs * (1 - MOTION.fallStretchX * v), bs * (1 + MOTION.fallStretchY * v));
            },
            onComplete: () => this.startLanding(sprite, y)
        });
    }

    /**
     * «Чпок»: фишка раздувается со вспышкой, затем схлопывается и бледнеет; кольцо-всплеск цвета фишки.
     * Длительность прежняя (TIMING.clear).
     */
    private popTile (sprite: Image, boost = 0): Promise<void>
    {
        const bs = this.baseScale;
        // Поздние шаги каскада: фишка раздувается сильнее и вспыхивает ярче.
        const peak = MOTION.popPeak * (1 + FEEL.cascadePopBoost * boost);
        const flash = Math.min(1, MOTION.popFlash + FEEL.cascadeFlashBoost * boost);
        // Над полосой-крышкой лотка: раздувшаяся фишка первого ряда не обрезается сверху.
        sprite.setTintMode(Phaser.TintModes.MULTIPLY_ADD).setTint(0xffffff).setDepth(DEPTH.tiles + 0.5);

        return progressAsync(this.scene, TIMING.clear, (k) =>
        {
            let s: number;
            let alpha = 1;

            if (k < MOTION.popUp)
            {
                s = MOTION.popStart + (peak - MOTION.popStart) * (k / MOTION.popUp);
            }
            else
            {
                const u = (k - MOTION.popUp) / (1 - MOTION.popUp);
                s = peak * (1 - u * u);
                alpha = 1 - u * 0.6;
            }

            sprite.setScale(bs * s).setAlpha(alpha).setTint2(gray(flash * (k < MOTION.popUp ? k / MOTION.popUp : 1)));
        });
    }

    /** Затухающая тряска камеры: сила убывает квадратично к концу. */
    private shake (duration: number, x: number, y: number): void
    {
        // Спокойный режим (настройка «Тряска и вспышки» выкл.) TraumaShake пропускает сам.
        this.shaker.add(duration, x, y);
    }

    /** Вспышка лотка: белая плашка мигает и гаснет. */
    private flashTray (alpha: number, duration: number): void
    {
        this.scene.tweens.killTweensOf(this.trayFlash);
        // Не чаще 3 ярких вспышек в секунду; в спокойном режиме — мягкий оттенок (comfortFx.ts).
        this.trayFlash.setAlpha(flashAlpha(alpha));
        this.scene.tweens.add({ targets: this.trayFlash, alpha: 0, duration, ease: 'Quad.easeOut' });
    }

    // ---------- эффекты ----------

    /** Микропауза (hit-stop) перед срабатыванием спецфишек: они набухают и светлеют, остальное поле стоит. */
    private async hitStop (step: CascadeStep): Promise<void>
    {
        const sprites: Image[] = [];

        for (const act of step.activated)
        {
            const sprite = this.sprites.get(act.tile.id);

            if (sprite)
            {
                this.claim(sprite);
                // Комбо могло превратить фишку в линию — показываем её новый вид.
                sprite.setTexture(tileTextureKey(act.tile.color, act.tile.special));
                sprite.setTintMode(Phaser.TintModes.MULTIPLY_ADD).setTint(0xffffff).setDepth(DEPTH.tiles + 0.5);
                sprites.push(sprite);
            }
        }

        const bs = this.baseScale;
        // Сила по событию (FEEL_TIERS): бомба или комбо из нескольких спецфишек — сильный удар, линия — средний.
        const large = step.activated.length > 1 || step.activated.some((act) => act.tile.special === 'colorBomb');
        // Стоп-кадры подряд (длинный каскад со спецфишками) затухают, чтобы игра не «подвисала».
        const ms = hitStopMs(large ? FEEL.hitStopLargeMs : FEEL.hitStopMs);

        if (ms <= 0)
        {
            return;
        }

        await progressAsync(this.scene, ms, (k) =>
        {
            for (const s of sprites)
            {
                s.setScale(bs * (1 + 0.18 * k)).setTint2(gray(0.55 * k));
            }
        });
    }

    /** Ударная волна: уцелевшие фишки в радиусе отскакивают от центра и возвращаются (yoyo). */
    private shockwave (center: Pos): void
    {
        const cx = this.cellX(center.col);
        const cy = this.cellY(center.row);
        const r = FEEL.shockRadius;
        const reach = Math.ceil(r);

        for (let row = center.row - reach; row <= center.row + reach; row++)
        {
            for (let col = center.col - reach; col <= center.col + reach; col++)
            {
                if (row < 0 || row >= this.rows || col < 0 || col >= this.cols || (row === center.row && col === center.col))
                {
                    continue;
                }

                const dist = Math.hypot(row - center.row, col - center.col);
                const sprite = this.spriteAt({ row, col });

                if (dist > r || !sprite)
                {
                    continue;
                }

                this.claim(sprite);
                const x = this.cellX(col);
                const y = this.cellY(row);
                const push = this.tileSize * FEEL.shockPush * (1 - (dist - 1) / r);
                sprite.setPosition(x, y);
                this.scene.tweens.add({
                    targets: sprite,
                    x: x + ((x - cx) / (dist * this.tileSize)) * push,
                    y: y + ((y - cy) / (dist * this.tileSize)) * push,
                    duration: FEEL.shockOutMs,
                    yoyo: true,
                    ease: 'Quad.easeOut',
                    onComplete: () => sprite.setPosition(x, y),
                    onStop: () => sprite.setPosition(x, y)
                });
            }
        }
    }

    private emitBurst (x: number, y: number, tile: Tile, boost = 0): void
    {
        this.burstTint = tile.special === 'colorBomb' ? 0xffffff : TILE_COLORS[tile.color] ?? 0xffffff;
        this.burst.explode(FX.particlesPerTile + Math.round(FEEL.cascadeParticlesBoost * boost), x, y);

        const ring = this.rings.find((r) => !r.active);

        if (ring)
        {
            const light = tile.special === 'colorBomb' ? 0xfff3da : TILE_PALETTE[tile.color]?.light ?? 0xffffff;
            ring.active = true;
            ring.elapsed = 0;
            ring.img.setPosition(x, y).setTint(light).setAlpha(1).setScale(this.ringScale * 0.25).setVisible(true);
        }
    }

    /**
     * Луч линии (макет dir-1): от фишки к краям лотка за beamGrowMs, затем сужается и гаснет.
     * Два спрайта из пула — цветной ореол и белая сердцевина; лоток вспыхивает, вдоль луча — искры.
     */
    private playBeam (pos: Pos, kind: 'row' | 'col', color: number): void
    {
        const glow = this.beamPool.acquire();
        const core = this.beamPool.acquire();
        const { width, height } = this.bounds;
        const isRow = kind === 'row';
        const shades = TILE_PALETTE[color] ?? TILE_PALETTE[0];
        // Вдоль луча: от клетки до краёв лотка (с небольшим выходом за край).
        const pad = LAYOUT.trayPad + 10;
        const from = isRow ? this.cellX(pos.col) : this.cellY(pos.row);
        const min = (isRow ? this.originX : this.originY) - pad;
        const max = (isRow ? this.originX + width : this.originY + height) + pad;
        const cross = isRow ? this.cellY(pos.row) : this.cellX(pos.col);
        const thick = this.tileSize * 0.95;

        glow.setTint(shades.light).setAngle(isRow ? 0 : 90).setActive(true).setVisible(true);
        core.setTint(0xffffff).setAngle(isRow ? 0 : 90).setActive(true).setVisible(true);

        const place = (img: Image, center: number, len: number, h: number, alpha: number) =>
        {
            img.setPosition(isRow ? center : cross, isRow ? cross : center).setDisplaySize(len, h).setAlpha(alpha);
        };

        this.flashTray(FX.beamTrayFlash, FX.beamMs);

        // Искры вдоль луча (тот же эмиттер всплесков, белые).
        this.burstTint = 0xffffff;

        for (let i = 0; i < 6; i++)
        {
            const along = min + ((i + 0.5) / 6) * (max - min);
            this.burst.explode(2, isRow ? along : cross, isRow ? cross : along);
        }

        void progressAsync(this.scene, FX.beamMs, (k) =>
        {
            const g = Math.min(1, (k * FX.beamMs) / FX.beamGrowMs);
            const grow = 1 - (1 - g) * (1 - g) * (1 - g);
            const lo = from + (min - from) * grow;
            const hi = from + (max - from) * grow;
            const center = (lo + hi) / 2;
            const len = Math.max(1, hi - lo);
            const h = thick * (1 - 0.9 * k * k);
            const a = 1 - k * k;

            place(glow, center, len, h * 1.5, a * 0.75);
            place(core, center, len, h * 0.5, a);

            if (k >= 1)
            {
                this.beamPool.release(glow);
                this.beamPool.release(core);
            }
        });
    }

    // ---------- служебное ----------

    /** Фон мира вокруг лотка, лоток с толщиной и вдавленные слоты. Рисуется один раз. */
    private drawBackground (): void
    {
        const { x, y, width, height } = this.bounds;
        const th = this.theme;
        const pad = LAYOUT.trayPad;
        const thick = LAYOUT.trayThickness;
        const radius = 34;
        const g = this.scene.add.graphics().setDepth(DEPTH.boardBack);

        // Фон с широкими диагональными полосами (с запасом за края безопасной области).
        const left = -SAFE_AREA.width;
        const right = SAFE_AREA.width * 2;
        const bottom = SAFE_AREA.height * 2;
        const stripe = 46;

        g.fillStyle(th.bg, 1);
        g.fillRect(left, 0, right - left, bottom);
        g.fillStyle(th.bgStripe, 1);

        for (let sx = left - bottom; sx < right; sx += stripe * 2)
        {
            g.fillPoints([
                new Phaser.Math.Vector2(sx, bottom),
                new Phaser.Math.Vector2(sx + stripe, bottom),
                new Phaser.Math.Vector2(sx + stripe + bottom, 0),
                new Phaser.Math.Vector2(sx + bottom, 0)
            ], true);
        }

        // Лоток: мягкая тень, толщина, основа и светлая кромка сверху.
        const tx = x - pad;
        const ty = y - pad;
        const tw = width + pad * 2;
        const tht = height + pad * 2;

        g.fillStyle(0x000000, 0.18);
        g.fillRoundedRect(tx + 4, ty + thick + 10, tw - 8, tht, radius);
        g.fillStyle(th.trayDark, 1);
        g.fillRoundedRect(tx, ty + thick, tw, tht, radius);
        g.fillStyle(th.tray, 1);
        g.fillRoundedRect(tx, ty, tw, tht, radius);
        g.fillStyle(th.trayLight, 1);
        g.fillRoundedRect(tx + radius * 0.6, ty + 3, tw - radius * 1.2, 4, 2);

        // Верх лотка над первым рядом — ещё раз, отдельной полосой поверх фишек: досыпающиеся сверху фишки
        // не торчат в щели между комнатой и полем, а «выныривают» из-под кромки. Дёшево: один Graphics,
        // без масок; ввод не задевает (не интерактивен).
        const cover = this.scene.add.graphics().setDepth(DEPTH.spawnCover);
        // Многоугольник по скруглению верхних углов лотка (fillRoundedRect со скруглением больше высоты полосы
        // вылезает дугами вниз и срезал бы первый ряд).
        const edge = (yy: number) => radius - Math.sqrt(Math.max(0, radius * radius - (ty + radius - yy) ** 2));
        const strip: Phaser.Math.Vector2[] = [];

        for (let i = 0; i <= 8; i++)
        {
            const yy = y - (y - ty) * (i / 8);
            strip.push(new Phaser.Math.Vector2(tx + edge(yy), yy));
        }

        for (let i = 0; i <= 8; i++)
        {
            const yy = ty + (y - ty) * (i / 8);
            strip.push(new Phaser.Math.Vector2(tx + tw - edge(yy), yy));
        }

        cover.fillStyle(th.tray, 1);
        cover.fillPoints(strip, true);
        cover.fillStyle(th.trayLight, 1);
        cover.fillRoundedRect(tx + radius * 0.6, ty + 3, tw - radius * 1.2, 4, 2);

        // Слоты: шахматка двух оттенков, текстура с тёмной полосой сверху красится tint-ом.
        const cellScale = (this.tileSize - 4) / this.scene.textures.getFrame(TEX.boardCell).width;

        for (let row = 0; row < this.rows; row++)
        {
            for (let col = 0; col < this.cols; col++)
            {
                this.scene.add.image(this.cellX(col), this.cellY(row), TEX.boardCell)
                    .setScale(cellScale)
                    .setTint((row + col) % 2 ? th.cellA : th.cellB)
                    .setDepth(DEPTH.boardBack);
            }
        }
    }

    private placeSprite (tile: Tile, x: number, y: number): Image
    {
        const sprite = this.tilePool.acquire();

        sprite.setTexture(this.textureOf(tile))
            .setPosition(x, y)
            .setScale(this.baseScale)
            .setAlpha(1)
            .setAngle(0)
            .clearTint()
            .setDepth(DEPTH.tiles)
            .setActive(true)
            .setVisible(true);

        this.sprites.set(tile.id, sprite);

        return sprite;
    }

    private releaseSprite (id: number): void
    {
        const sprite = this.sprites.get(id);

        if (sprite)
        {
            this.claim(sprite);
            this.sprites.delete(id);
            this.tilePool.release(sprite);
        }
    }

    private setCell (pos: Pos, id: number | null): void
    {
        this.cellIds[pos.row * this.cols + pos.col] = id;
    }

    private idAt (pos: Pos): number | null
    {
        return this.cellIds[pos.row * this.cols + pos.col] ?? null;
    }

    private spriteAt (pos: Pos): Image | null
    {
        const id = this.idAt(pos);

        return id === null ? null : this.sprites.get(id) ?? null;
    }
}
