import Phaser from 'phaser';
import type { HazardAction, HazardCover, Pos } from '../../../core';
import { posKey } from '../../../core';
import type { BoardView } from '../BoardView';

/** Что есть у рисунка беды в каждом кадре. */
export interface PaintContext
{
    /** Слой поверх фишек. */
    readonly g: Phaser.GameObjects.Graphics;
    /** Слой над рамкой комнаты (змея, брызги над лотком). */
    readonly top: Phaser.GameObjects.Graphics;
    readonly view: BoardView;
    /** Секунды с начала уровня (для покачиваний). */
    readonly clock: number;
    /** Сколько секунд прошло с прошлого кадра. */
    readonly dt: number;
    /** 1 — видно, к 0 — беда тает в конце уровня. */
    readonly fade: number;
}

/**
 * Рисунок одной беды на поле. Правила (что закрыто) приходят в sync, рисунок только плавно догоняет их.
 * Новый рисунок — файл в painters/ + строка в painters/index.ts.
 */
export interface HazardPainter
{
    /** Что видно на поле изменилось. */
    sync (cover: HazardCover): void;
    draw (p: PaintContext): void;
    /** Игрок отбил клетки беды (плюх, лёд разбит, дыра заклеена). */
    beaten? (cells: readonly Pos[], view: BoardView): void;
    /** Беда сама что-то сделала с полем (перекрасила, забрала фишку). */
    acted? (action: HazardAction): void;
}

/** Клетка/столбец беды на экране: появляется (amt 0→1), уходит (amt → 0) и только потом пропадает. */
export interface Fading
{
    readonly pos: Pos;
    amt: number;
    alive: boolean;
}

/** Набор плавно появляющихся и тающих мест (клеток или столбцов). */
export class FadeSet
{
    private readonly items = new Map<string, Fading>();
    private readonly inSec: number;
    private readonly outSec: number;

    constructor (inSec = 0.7, outSec = 0.6)
    {
        this.inSec = inSec;
        this.outSec = outSec;
    }

    /** Сейчас на поле ровно эти места: новые появляются, пропавшие тают. */
    sync (now: readonly Pos[]): void
    {
        const keys = new Set(now.map(posKey));

        for (const [ key, f ] of this.items)
        {
            f.alive = keys.has(key);
        }

        for (const p of now)
        {
            const f = this.items.get(posKey(p));

            if (f)
            {
                f.alive = true;
            }
            else
            {
                this.items.set(posKey(p), { pos: p, amt: 0, alive: true });
            }
        }
    }

    /** Убрать место сразу, без таяния (его заменяют осколки). */
    drop (p: Pos): void
    {
        this.items.delete(posKey(p));
    }

    step (dt: number): void
    {
        for (const [ key, f ] of this.items)
        {
            f.amt = Phaser.Math.Clamp(f.amt + (f.alive ? dt / this.inSec : -dt / this.outSec), 0, 1);

            if (!f.alive && f.amt <= 0)
            {
                this.items.delete(key);
            }
        }
    }

    values (): IterableIterator<Fading>
    {
        return this.items.values();
    }
}

/** Края поля и низ лотка в координатах сцены. */
export function boardFrame (view: BoardView): { left: number; right: number; top: number; bottom: number; ts: number }
{
    const ts = view.tileSize;

    return { left: view.originX - 6, right: view.originX + view.cols * ts + 6, top: view.originY, bottom: view.originY + view.rows * ts + 8, ts };
}

/** Столбец как место (для FadeSet). */
export const colPos = (col: number): Pos => ({ row: 0, col });

/** Пружинка «с перелётом» для появления. */
export function backOut (k: number): number
{
    const c = 1.7;
    const v = k - 1;

    return 1 + (c + 1) * v * v * v + c * v * v;
}
