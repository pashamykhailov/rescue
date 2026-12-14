import Phaser from 'phaser';
import { DEPTH, FX, LAYOUT, POOL, TILE_COLORS, TIMING, UI_COLORS } from '../../config/gameConfig';
import type { CascadeStep, Grid, Pos, ShuffleResult, SwapResult, Tile } from '../../core';
import { TEX, tileTextureKey } from '../assets/textureKeys';
import { tweenAsync, waitAsync } from './async';
import { ObjectPool } from './ObjectPool';

type Image = Phaser.GameObjects.Image;

export interface Rect
{
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export interface PlaybackHooks
{
    /** Вызывается в начале каждого шага каскада (до анимации исчезновения). */
    onStep?: (step: CascadeStep, index: number) => void;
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
    private hintTween: Phaser.Tweens.Tween | null = null;
    private hintSprites: Image[] = [];
    private destroyed = false;

    constructor (scene: Phaser.Scene, grid: Grid, area: Rect = LAYOUT.board)
    {
        this.scene = scene;
        this.cols = grid.cols;
        this.rows = grid.rows;
        this.tileSize = Math.floor(Math.min(area.width / this.cols, area.height / this.rows, LAYOUT.maxTileSize));
        this.originX = area.x + (area.width - this.tileSize * this.cols) / 2;
        this.originY = area.y;
        this.baseScale = (this.tileSize * LAYOUT.tileFill) / scene.textures.getFrame(tileTextureKey(0, 'none')).width;
        this.cellIds = new Array<number | null>(this.cols * this.rows).fill(null);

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
            FX.beamPool
        );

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

        scene.tweens.add({
            targets: this.selectRing,
            alpha: { from: 1, to: 0.45 },
            duration: TIMING.selectPulse,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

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
        this.hintTween = this.scene.tweens.add({
            targets: sprites,
            scale: this.baseScale * 1.14,
            duration: 360,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    clearHint (): void
    {
        if (this.hintTween)
        {
            this.hintTween.stop();
            this.hintTween = null;
        }

        for (const s of this.hintSprites)
        {
            s.setScale(this.baseScale);
        }

        this.hintSprites = [];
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

        const config = (target: Image, to: Pos): Phaser.Types.Tweens.TweenBuilderConfig => ({
            targets: target,
            x: this.cellX(to.col),
            y: this.cellY(to.row),
            duration: TIMING.swap,
            yoyo: true,
            ease: 'Sine.easeInOut'
        });

        await Promise.all([ tweenAsync(this.scene, config(sa, b)), tweenAsync(this.scene, config(sb, a)) ]);
    }

    /** Допустимый обмен и весь каскад после него. */
    async playSwap (result: Extract<SwapResult, { valid: true }>, hooks: PlaybackHooks = {}): Promise<void>
    {
        const { a, b } = result;
        const idA = this.idAt(a);
        const idB = this.idAt(b);
        const sa = this.spriteAt(a);
        const sb = this.spriteAt(b);

        if (sa && sb)
        {
            sa.setDepth(DEPTH.tiles + 0.5);

            await Promise.all([
                tweenAsync(this.scene, { targets: sa, x: this.cellX(b.col), y: this.cellY(b.row), duration: TIMING.swap, ease: 'Quad.easeOut' }),
                tweenAsync(this.scene, { targets: sb, x: this.cellX(a.col), y: this.cellY(a.row), duration: TIMING.swap, ease: 'Quad.easeOut' })
            ]);

            sa.setDepth(DEPTH.tiles);
        }

        this.setCell(a, idB);
        this.setCell(b, idA);

        for (let i = 0; i < result.steps.length; i++)
        {
            if (this.destroyed)
            {
                return;
            }

            hooks.onStep?.(result.steps[i], i);
            await this.playStep(result.steps[i]);
        }

        if (result.shuffle && !this.destroyed)
        {
            hooks.onShuffle?.();
            await this.playShuffle(result.shuffle);
        }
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

            if (shuffle.recolored)
            {
                sprite.setTexture(tileTextureKey(move.tile.color, move.tile.special));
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

    private async playStep (step: CascadeStep): Promise<void>
    {
        // 1. Эффекты спецфишек.
        let shake: { duration: number; intensity: number } | null = null;

        for (const act of step.activated)
        {
            if (act.tile.special === 'row' || act.tile.special === 'col')
            {
                this.playBeam(act.pos, act.tile.special, TILE_COLORS[act.tile.color] ?? 0xffffff);
                shake = shake ?? FX.shakeLine;
            }
            else if (act.tile.special === 'colorBomb')
            {
                shake = FX.shakeBomb;
            }
        }

        if (shake)
        {
            this.scene.cameras.main.shake(shake.duration, shake.intensity);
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
            this.emitBurst(sprite.x, sprite.y, c.tile);
            clears.push(tweenAsync(this.scene, {
                targets: sprite,
                scale: 0,
                alpha: 0,
                duration: TIMING.clear,
                ease: 'Back.easeIn'
            }));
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
                sprite.setScale(0);

                return tweenAsync(this.scene, { targets: sprite, scale: this.baseScale, duration: TIMING.createSpecial, ease: 'Back.easeOut' });
            });

            await Promise.all(pops);
        }

        // 4. Падение и досыпание.
        const moves: Promise<void>[] = [];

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
                moves.push(this.fallTo(sprite, f.to, f.to.row - f.from.row));
            }
        }

        for (const s of step.spawns)
        {
            const sprite = this.placeSprite(s.tile, this.cellX(s.to.col), this.cellY(s.fromRow));
            this.setCell(s.to, s.tile.id);
            moves.push(this.fallTo(sprite, s.to, s.to.row - s.fromRow));
        }

        await Promise.all(moves);
        await waitAsync(this.scene, TIMING.cascadePause);
    }

    private fallTo (sprite: Image, to: Pos, rows: number): Promise<void>
    {
        const duration = Phaser.Math.Clamp(TIMING.fallMin + rows * TIMING.fallPerRow, TIMING.fallMin, TIMING.fallMax);

        return tweenAsync(this.scene, {
            targets: sprite,
            x: this.cellX(to.col),
            y: this.cellY(to.row),
            duration,
            ease: 'Quad.easeIn'
        });
    }

    // ---------- эффекты ----------

    private emitBurst (x: number, y: number, tile: Tile): void
    {
        this.burstTint = tile.special === 'colorBomb' ? 0xffffff : TILE_COLORS[tile.color] ?? 0xffffff;
        this.burst.explode(FX.particlesPerTile, x, y);
    }

    private playBeam (pos: Pos, kind: 'row' | 'col', color: number): void
    {
        const beam = this.beamPool.acquire();
        const { width, height } = this.bounds;
        const thickness = this.tileSize * 0.9;
        const isRow = kind === 'row';

        beam.setActive(true)
            .setVisible(true)
            .setAlpha(1)
            .setTint(color)
            .setPosition(isRow ? this.originX + width / 2 : this.cellX(pos.col), isRow ? this.cellY(pos.row) : this.originY + height / 2)
            .setAngle(isRow ? 0 : 90)
            .setDisplaySize(isRow ? width : height, thickness);

        this.scene.tweens.add({
            targets: beam,
            alpha: 0,
            scaleY: beam.scaleY * 0.2,
            duration: 360,
            ease: 'Quad.easeOut',
            onComplete: () => this.beamPool.release(beam)
        });
    }

    // ---------- служебное ----------

    private drawBackground (): void
    {
        const { x, y, width, height } = this.bounds;
        const pad = 12;
        const g = this.scene.add.graphics().setDepth(DEPTH.boardBack);

        g.fillStyle(0x000000, 0.3);
        g.fillRoundedRect(x - pad, y - pad + 6, width + pad * 2, height + pad * 2, 26);
        g.fillStyle(UI_COLORS.boardBack, 1);
        g.fillRoundedRect(x - pad, y - pad, width + pad * 2, height + pad * 2, 26);

        const cellScale = this.tileSize / this.scene.textures.getFrame(TEX.boardCell).width;

        for (let row = 0; row < this.rows; row++)
        {
            for (let col = 0; col < this.cols; col++)
            {
                if ((row + col) % 2 === 0)
                {
                    this.scene.add.image(this.cellX(col), this.cellY(row), TEX.boardCell)
                        .setScale(cellScale)
                        .setDepth(DEPTH.boardBack);
                }
            }
        }
    }

    private placeSprite (tile: Tile, x: number, y: number): Image
    {
        const sprite = this.tilePool.acquire();

        sprite.setTexture(tileTextureKey(tile.color, tile.special))
            .setPosition(x, y)
            .setScale(this.baseScale)
            .setAlpha(1)
            .setAngle(0)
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
