import Phaser from 'phaser';
import { INPUT } from '../../config/gameConfig';
import type { Pos } from '../../core';
import { areAdjacent, samePos } from '../../core';
import type { BoardView } from './BoardView';

/**
 * Ввод на поле: свайп по фишке или два тапа (по фишке, затем по соседней).
 * Работает одинаково для касания и мыши — Phaser сводит их к Pointer.
 */
export class BoardInput
{
    /** Пока поле разрешается, ввод выключен. */
    enabled = true;
    /**
     * Режим выбора цвета (супер-приём): обменов нет, тап по фишке — выбор (onPick),
     * палец на фишке — предпросмотр её цвета (onPreview; null — палец убран). null — обычная игра.
     */
    picker: { onPick: (pos: Pos) => void; onPreview: (pos: Pos | null) => void } | null = null;

    /** Урок: отвечают только эти клетки (пусто — ни одна). null — обычная игра. */
    only: readonly Pos[] | null = null;

    private readonly view: BoardView;
    private readonly onSwap: (a: Pos, b: Pos) => void;
    private readonly onActivity: () => void;
    private readonly onSelect: () => void;
    private pressCell: Pos | null = null;
    private pressX = 0;
    private pressY = 0;
    private selected: Pos | null = null;

    constructor (
        scene: Phaser.Scene,
        view: BoardView,
        onSwap: (a: Pos, b: Pos) => void,
        onActivity: () => void = () => undefined,
        onSelect: () => void = () => undefined
    )
    {
        this.view = view;
        this.onSwap = onSwap;
        this.onActivity = onActivity;
        this.onSelect = onSelect;

        const input = scene.input;
        input.on(Phaser.Input.Events.POINTER_DOWN, this.handleDown, this);
        input.on(Phaser.Input.Events.POINTER_MOVE, this.handleMove, this);
        input.on(Phaser.Input.Events.POINTER_UP, this.handleUp, this);

        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            input.off(Phaser.Input.Events.POINTER_DOWN, this.handleDown, this);
            input.off(Phaser.Input.Events.POINTER_MOVE, this.handleMove, this);
            input.off(Phaser.Input.Events.POINTER_UP, this.handleUp, this);
        });
    }

    clearSelection (): void
    {
        this.selected = null;
        this.pressCell = null;
        this.view.setSelected(null);
        this.view.setPressed(null);
    }

    private allows (cell: Pos | null): boolean
    {
        return this.only === null || (cell !== null && this.only.some((p) => samePos(p, cell)));
    }

    private handleDown (pointer: Phaser.Input.Pointer): void
    {
        if (!this.enabled)
        {
            return;
        }

        this.onActivity();

        const cell = this.view.cellAt(pointer.worldX, pointer.worldY);

        if (!this.allows(cell))
        {
            return;
        }

        this.pressCell = cell;
        this.pressX = pointer.worldX;
        this.pressY = pointer.worldY;

        if (this.picker)
        {
            this.picker.onPreview(cell);

            return;
        }

        if (!cell)
        {
            this.clearSelection();
        }
        else
        {
            // Нажатая фишка проседает на свою толщину, пока палец на ней.
            this.view.setPressed(cell);
        }
    }

    private handleMove (pointer: Phaser.Input.Pointer): void
    {
        // Выбор цвета: палец ведёт предпросмотр по фишкам, обменов нет.
        if (this.picker)
        {
            if (!this.enabled || !pointer.isDown)
            {
                return;
            }

            const over = this.view.cellAt(pointer.worldX, pointer.worldY);
            this.pressCell = over;
            this.picker.onPreview(over);

            return;
        }

        if (!this.enabled || !this.pressCell || !pointer.isDown)
        {
            return;
        }

        const dx = pointer.worldX - this.pressX;
        const dy = pointer.worldY - this.pressY;
        const threshold = this.view.tileSize * INPUT.swipeThreshold;

        if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold)
        {
            return;
        }

        const from = this.pressCell;
        const to: Pos = Math.abs(dx) > Math.abs(dy)
            ? { row: from.row, col: from.col + Math.sign(dx) }
            : { row: from.row + Math.sign(dy), col: from.col };

        this.clearSelection();

        if (this.allows(to) && to.row >= 0 && to.row < this.view.rows && to.col >= 0 && to.col < this.view.cols)
        {
            this.onSwap(from, to);
        }
    }

    private handleUp (pointer: Phaser.Input.Pointer): void
    {
        const cell = this.pressCell;
        this.pressCell = null;

        if (this.picker)
        {
            const picker = this.picker;
            picker.onPreview(null);
            const upCell = this.view.cellAt(pointer.worldX, pointer.worldY);

            if (this.enabled && cell && upCell && samePos(upCell, cell))
            {
                picker.onPick(cell);
            }

            return;
        }

        if (!this.enabled || !cell)
        {
            this.view.setPressed(this.selected);

            return;
        }

        // Отпустили в той же клетке — это тап.
        const upCell = this.view.cellAt(pointer.worldX, pointer.worldY);

        if (upCell && samePos(upCell, cell))
        {
            this.tap(cell);
        }

        // Отпустили: просевшей остаётся только выбранная фишка.
        this.view.setPressed(this.selected);
    }

    private tap (cell: Pos): void
    {
        const sel = this.selected;

        if (!sel)
        {
            this.select(cell);
        }
        else if (samePos(sel, cell))
        {
            this.clearSelection();
        }
        else if (areAdjacent(sel, cell))
        {
            this.clearSelection();
            this.onSwap(sel, cell);
        }
        else
        {
            this.select(cell);
        }
    }

    private select (cell: Pos): void
    {
        this.selected = cell;
        this.view.setSelected(cell);
        this.onSelect();
    }
}
