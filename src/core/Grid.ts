import type { ColorIndex, Pos, SpecialKind, Tile } from './types';

/** Выдаёт фишкам уникальные id. Один экземпляр на поле. */
export class TileFactory
{
    private nextId: number;

    constructor (startId = 1)
    {
        this.nextId = startId;
    }

    create (color: ColorIndex, special: SpecialKind = 'none'): Tile
    {
        return { id: this.nextId++, color, special };
    }
}

/**
 * Модель сетки: rows × cols ячеек, каждая хранит фишку или null
 * (null бывает только в момент разрешения хода, между удалением и досыпанием).
 */
export class Grid
{
    readonly cols: number;
    readonly rows: number;
    private readonly cells: (Tile | null)[];

    constructor (cols: number, rows: number, cells?: (Tile | null)[])
    {
        if (cols < 3 || rows < 3)
        {
            throw new Error(`Grid must be at least 3x3, got ${cols}x${rows}`);
        }

        this.cols = cols;
        this.rows = rows;
        this.cells = cells ? cells.slice() : new Array<Tile | null>(cols * rows).fill(null);

        if (this.cells.length !== cols * rows)
        {
            throw new Error('Grid cells length does not match its size');
        }
    }

    inBounds (p: Pos): boolean
    {
        return p.row >= 0 && p.row < this.rows && p.col >= 0 && p.col < this.cols;
    }

    get (p: Pos): Tile | null
    {
        return this.inBounds(p) ? this.cells[p.row * this.cols + p.col] : null;
    }

    getAt (row: number, col: number): Tile | null
    {
        return this.get({ row, col });
    }

    set (p: Pos, tile: Tile | null): void
    {
        if (!this.inBounds(p))
        {
            throw new Error(`Position out of bounds: ${p.row},${p.col}`);
        }

        this.cells[p.row * this.cols + p.col] = tile;
    }

    swap (a: Pos, b: Pos): void
    {
        const ta = this.get(a);
        this.set(a, this.get(b));
        this.set(b, ta);
    }

    clone (): Grid
    {
        return new Grid(this.cols, this.rows, this.cells);
    }

    /** Обходит все ячейки построчно сверху вниз. */
    forEach (fn: (tile: Tile | null, pos: Pos) => void): void
    {
        for (let row = 0; row < this.rows; row++)
        {
            for (let col = 0; col < this.cols; col++)
            {
                fn(this.cells[row * this.cols + col], { row, col });
            }
        }
    }

    /** Цвет фишки для поиска совпадений: у пустых ячеек и бомб цвета нет. */
    matchColorAt (row: number, col: number): ColorIndex | null
    {
        const tile = this.getAt(row, col);

        if (!tile || tile.special === 'colorBomb')
        {
            return null;
        }

        return tile.color;
    }

    /**
     * Создаёт сетку из массива строк цветов (удобно в тестах).
     * Число — цвет обычной фишки, 'B' — цветная бомба, 'R<n>'/'C<n>' — линейные спецфишки цвета n.
     */
    static fromLayout (layout: (number | string)[][], factory = new TileFactory()): Grid
    {
        const rows = layout.length;
        const cols = layout[0].length;
        const grid = new Grid(cols, rows);

        layout.forEach((line, row) =>
        {
            if (line.length !== cols)
            {
                throw new Error('All layout rows must have the same length');
            }

            line.forEach((cell, col) =>
            {
                grid.set({ row, col }, parseLayoutCell(cell, factory));
            });
        });

        return grid;
    }

    /** Обратная к fromLayout запись: для отладки и снимков в тестах. */
    toLayout (): (number | string)[][]
    {
        const out: (number | string)[][] = [];

        for (let row = 0; row < this.rows; row++)
        {
            const line: (number | string)[] = [];

            for (let col = 0; col < this.cols; col++)
            {
                const t = this.getAt(row, col);

                if (!t)
                {
                    line.push('.');
                }
                else if (t.special === 'colorBomb')
                {
                    line.push('B');
                }
                else if (t.special === 'row')
                {
                    line.push(`R${t.color}`);
                }
                else if (t.special === 'col')
                {
                    line.push(`C${t.color}`);
                }
                else
                {
                    line.push(t.color);
                }
            }

            out.push(line);
        }

        return out;
    }
}

function parseLayoutCell (cell: number | string, factory: TileFactory): Tile | null
{
    if (typeof cell === 'number')
    {
        return factory.create(cell);
    }

    if (cell === '.')
    {
        return null;
    }

    if (cell === 'B')
    {
        return factory.create(-1, 'colorBomb');
    }

    const kind = cell[0];
    const color = Number(cell.slice(1));

    if ((kind === 'R' || kind === 'C') && Number.isInteger(color))
    {
        return factory.create(color, kind === 'R' ? 'row' : 'col');
    }

    throw new Error(`Unknown layout cell: ${cell}`);
}
