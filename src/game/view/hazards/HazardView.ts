import type Phaser from 'phaser';
import { DEPTH } from '../../../config/gameConfig';
import type { HazardAction, HazardDirector, Pos } from '../../../core';
import type { BoardView } from '../BoardView';
import type { HazardPainter } from './painter';
import { PAINTERS } from './painters';

/**
 * «Беда на поле» на экране — общая рамка для любой беды: два слоя (поверх фишек и над рамкой комнаты),
 * часы, таяние в конце уровня. Сам рисунок — у беды своего вида (painters/), правила — в src/core/hazards.
 */
export class HazardView
{
    private readonly view: BoardView;
    private readonly director: HazardDirector;
    private readonly painter: HazardPainter;
    private readonly g: Phaser.GameObjects.Graphics;
    private readonly top: Phaser.GameObjects.Graphics;
    private clock = 0;
    private version = -1;
    private fade = 1;
    private ending = false;

    constructor (scene: Phaser.Scene, view: BoardView, director: HazardDirector)
    {
        this.view = view;
        this.director = director;
        this.painter = PAINTERS[director.kind]();
        this.g = scene.add.graphics().setDepth(DEPTH.tiles + 0.35);
        this.top = scene.add.graphics().setDepth(DEPTH.hud - 1);
    }

    /** Игрок отбил клетки беды. */
    beaten (cells: readonly Pos[]): void
    {
        this.painter.beaten?.(cells, this.view);
    }

    /** Беда сама что-то сделала с полем. */
    acted (action: HazardAction): void
    {
        this.painter.acted?.(action);
    }

    /** Уровень кончился: беда тает. */
    clear (): void
    {
        this.ending = true;
    }

    update (delta: number): void
    {
        const dt = delta / 1000;
        this.clock += dt;
        this.fade = this.ending ? Math.max(0, this.fade - dt * 1.5) : 1;

        if (this.director.version !== this.version)
        {
            this.version = this.director.version;
            this.painter.sync(this.director.cover);
        }

        this.g.clear();
        this.top.clear();

        if (this.fade > 0)
        {
            this.painter.draw({ g: this.g, top: this.top, view: this.view, clock: this.clock, dt, fade: this.fade });
        }
    }
}
