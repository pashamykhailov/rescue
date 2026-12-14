import Phaser from 'phaser';
import { boardThemeFor, DEPTH, LAYOUT, RESCUE, roomThemeFor, SAFE_AREA, STYLE_COLORS, TIMING } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { CascadeStep, LevelData, Pos } from '../../core';
import { Board, colorIndexOf, ThreatMeter } from '../../core';
import { getLevel, LEVELS } from '../levelRegistry';
import { progress } from '../services';
import { BoardInput } from '../view/BoardInput';
import { BoardView } from '../view/BoardView';
import { RescueView } from '../view/RescueView';
import { fitCameraToSafeArea } from '../view/safeArea';
import { fadeIn, fadeTo, makeJellyButton, makeJellyPill, makeToyPanel, makeToyText } from '../view/ui';
import type { LevelSceneData, ResultSceneData } from './keys';
import { SceneKeys } from './keys';

type LevelState = 'playing' | 'won' | 'lost';

/** Угроза начинает расти не сразу, а после короткого вступления. */
const INTRO_GRACE_MS = 1200;

/** Панель паузы (лицевая часть, без толщины рамки). */
const PAUSE_PANEL = { width: 560, height: 620 } as const;

/** Сцена уровня: сверху спасение короля, снизу поле match-3. */
export class Level extends Phaser.Scene
{
    private level!: LevelData;
    private board!: Board;
    private view!: BoardView;
    private rescue!: RescueView;
    private boardInput!: BoardInput;
    private threat!: ThreatMeter;
    private targetColor = 0;
    private state: LevelState = 'playing';
    private lossReason: ResultSceneData['reason'];
    private timeLeftSec = 0;
    private graceMs = 0;
    private busy = false;
    private paused = false;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private idleMs = 0;
    private hintShown = false;
    private finishing = false;

    constructor ()
    {
        super(SceneKeys.Level);
    }

    init (data: LevelSceneData): void
    {
        this.level = getLevel(data?.levelId) ?? LEVELS[0];
        this.targetColor = colorIndexOf(this.level.targetColor);
        this.state = 'playing';
        this.lossReason = undefined;
        this.timeLeftSec = this.level.timeLimitSec;
        this.graceMs = INTRO_GRACE_MS;
        this.busy = false;
        this.paused = false;
        this.pauseOverlay = null;
        this.idleMs = 0;
        this.hintShown = false;
        this.finishing = false;
    }

    create (): void
    {
        this.cameras.main.setBackgroundColor(boardThemeFor(this.level.threatType).bg);
        // Под полем остаётся место (низ безопасной области ниже лотка): если полоса «домой» больше — поле поднимается.
        fitCameraToSafeArea(this, undefined, LAYOUT.tallTopShare, SAFE_AREA.height - LAYOUT.board.y - LAYOUT.board.height);

        // После перезапуска из меню паузы часы и твины сцены не должны остаться на паузе.
        this.time.paused = false;
        this.tweens.resumeAll();

        const { cols, rows, colors } = this.level;
        this.threat = new ThreatMeter(this.level);
        this.board = new Board({ cols, rows, colors, rng: Math.random });
        this.view = new BoardView(this, this.board.grid, boardThemeFor(this.level.threatType));
        this.rescue = new RescueView(this, this.level, () => this.setPaused(true));
        this.rescue.setTimeLeft(this.timeLeftSec);
        this.rescue.showBanner(STRINGS.threat[this.level.threatType]);
        this.boardInput = new BoardInput(this, this.view, (a, b) => void this.handleSwap(a, b), () => this.resetIdle());

        // Мобильные прерывания (звонок, сворачивание, шторка уведомлений): ставим уровень на паузу,
        // чтобы игрок вернулся к меню паузы, а не к уже идущей угрозе.
        const autoPause = () => this.setPaused(true);
        this.game.events.on(Phaser.Core.Events.HIDDEN, autoPause);
        this.game.events.on(Phaser.Core.Events.BLUR, autoPause);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.game.events.off(Phaser.Core.Events.HIDDEN, autoPause);
            this.game.events.off(Phaser.Core.Events.BLUR, autoPause);
        });

        fadeIn(this);

        // Только в dev-сборке: доступ к сцене из консоли браузера и автотестов.
        if (import.meta.env.DEV)
        {
            (window as unknown as { __level?: Level }).__level = this;
        }
    }

    override update (time: number, delta: number): void
    {
        if (this.paused)
        {
            return;
        }

        this.rescue.update(time, delta);
        this.view.update(delta);

        if (this.state === 'playing')
        {
            this.tickThreat(delta);
            this.updateHint(delta);
        }
        else if (!this.busy && !this.finishing)
        {
            // Игра окончена: ждём, пока доиграет каскад, затем показываем результат.
            this.finishing = true;
            this.time.delayedCall(TIMING.resultDelay, () => this.goToResult());
        }
    }

    // ---------- угроза и таймер ----------

    private tickThreat (delta: number): void
    {
        if (this.graceMs > 0)
        {
            this.graceMs -= delta;

            return;
        }

        const dt = delta / 1000;
        this.timeLeftSec = Math.max(0, this.timeLeftSec - dt);
        this.threat.tick(dt);

        this.rescue.setThreat(this.threat.level);
        this.rescue.setTimeLeft(this.timeLeftSec);
        this.updateKingMood();

        if (this.threat.reachedTop)
        {
            this.finish('lost', 'threat');
        }
        else if (this.timeLeftSec <= 0)
        {
            this.finish('lost', 'time');
        }
    }

    private onCascadeStep (step: CascadeStep): void
    {
        if (this.state !== 'playing')
        {
            return;
        }

        // Угрозу понижают только фишки целевого цвета (обычные и линейные; у бомбы цвета нет).
        let collected = 0;
        let sx = 0;
        let sy = 0;

        for (const c of step.cleared)
        {
            if (c.tile.special !== 'colorBomb' && c.tile.color === this.targetColor)
            {
                collected++;
                sx += this.view.cellX(c.pos.col);
                sy += this.view.cellY(c.pos.row);
            }
        }

        if (collected === 0)
        {
            return;
        }

        const before = this.threat.level;
        this.threat.relieve(collected);
        this.rescue.setThreat(this.threat.level);
        // Плашка «−N%» вылетает из центра собранных фишек.
        this.rescue.pulseRelief(before - this.threat.level, { x: sx / collected, y: sy / collected });
        this.updateKingMood();

        if (this.threat.cleared)
        {
            this.finish('won');
        }
    }

    private updateKingMood (): void
    {
        if (this.state === 'playing')
        {
            this.rescue.king.setState(this.threat.level > RESCUE.panicThreshold ? 'panic' : 'calm');
        }
    }

    private finish (state: 'won' | 'lost', reason?: ResultSceneData['reason']): void
    {
        if (this.state !== 'playing')
        {
            return;
        }

        this.state = state;
        this.lossReason = reason;
        this.boardInput.enabled = false;
        this.boardInput.clearSelection();
        this.view.clearHint();

        if (state === 'won')
        {
            this.rescue.king.setState('saved');
            this.rescue.showBanner(STRINGS.won, 2000);
            void progress.markCompleted(this.level.id, this.timeLeftSec);
        }
        else
        {
            this.rescue.king.setState('panic');
            this.rescue.showBanner(reason === 'time' ? STRINGS.lostTime : STRINGS.lostThreat, 2000);
        }
    }

    private goToResult (): void
    {
        const data: ResultSceneData = {
            levelId: this.level.id,
            won: this.state === 'won',
            timeLeftSec: Math.floor(this.timeLeftSec),
            reason: this.lossReason
        };

        fadeTo(this, () => this.scene.start(SceneKeys.Result, data), 250);
    }

    // ---------- ход ----------

    private async handleSwap (a: Pos, b: Pos): Promise<void>
    {
        if (this.busy || this.state !== 'playing' || this.paused)
        {
            return;
        }

        this.busy = true;
        this.boardInput.enabled = false;
        this.resetIdle();

        const result = this.board.trySwap(a, b);

        if (!result.valid)
        {
            await this.view.playInvalidSwap(a, b);
        }
        else
        {
            await this.view.playSwap(result, {
                onStep: (step) => this.onCascadeStep(step),
                onShuffle: () => this.rescue.showBanner(STRINGS.shuffle, 900)
            });
        }

        this.busy = false;
        this.boardInput.enabled = this.state === 'playing';
    }

    // ---------- подсказка ----------

    private resetIdle (): void
    {
        this.idleMs = 0;

        if (this.hintShown)
        {
            this.hintShown = false;
            this.view.clearHint();
        }
    }

    private updateHint (delta: number): void
    {
        if (this.busy || this.hintShown)
        {
            return;
        }

        this.idleMs += delta;

        if (this.idleMs < TIMING.hintDelay)
        {
            return;
        }

        // Предпочитаем ход, который двигает фишку целевого цвета.
        const grid = this.board.grid;
        const move = this.board.findHint((m) => grid.get(m.a)?.color === this.targetColor || grid.get(m.b)?.color === this.targetColor);

        if (move)
        {
            this.view.showHint(move.a, move.b);
            this.hintShown = true;
        }
    }

    // ---------- пауза ----------

    private setPaused (paused: boolean): void
    {
        if (paused === this.paused || this.state !== 'playing')
        {
            return;
        }

        this.paused = paused;
        this.time.paused = paused;
        // Кадровые анимации (пружинки, пульс тревоги, реплики) стоят сами: update не идёт на паузе.
        // Частицы и тряску камеры останавливаем отдельно — они живут вне твинов и таймеров сцены.
        this.view.setPaused(paused);
        this.rescue.setPaused(paused);

        if (paused)
        {
            this.cameras.main.shakeEffect.reset();
        }

        if (paused)
        {
            this.tweens.pauseAll();
            this.boardInput.enabled = false;
            this.pauseOverlay = this.createPauseOverlay();
        }
        else
        {
            this.tweens.resumeAll();
            this.boardInput.enabled = !this.busy;
            this.pauseOverlay?.destroy();
            this.pauseOverlay = null;
        }
    }

    /** Пауза: затемнение и панель-коробка мира с кнопками-желе «Продолжить / Заново / Меню». */
    private createPauseOverlay (): Phaser.GameObjects.Container
    {
        const cx = SAFE_AREA.width / 2;
        const cy = SAFE_AREA.height / 2;
        const theme = roomThemeFor(this.level.threatType);

        // Затемнение перехватывает касания, чтобы они не доходили до поля.
        const dim = this.add.rectangle(cx, cy, SAFE_AREA.width * 3, SAFE_AREA.height * 3, STYLE_COLORS.ink, 0.6).setInteractive();
        const panel = makeToyPanel(this, 0, 0, PAUSE_PANEL.width, PAUSE_PANEL.height, theme);
        const top = -PAUSE_PANEL.height / 2;
        const title = makeToyText(this, 0, top + 112, STRINGS.paused, { size: 84 });
        const tag = makeJellyPill(this, 0, top + 4, STRINGS.level(this.level.id), { kind: theme.id, faceHeight: 54, fontSize: 28, minWidth: 220 });
        const resume = makeJellyButton(this, 0, top + 262, STRINGS.resume, () => this.setPaused(false), { kind: 'mint', width: 400, name: 'btn-resume' });
        const restart = makeJellyButton(this, 0, top + 386, STRINGS.restart, () => this.scene.restart({ levelId: this.level.id }), { kind: 'cream', width: 400, name: 'btn-restart' });
        const menu = makeJellyButton(this, 0, top + 510, STRINGS.menu, () => this.scene.start(SceneKeys.Menu), { kind: theme.id, width: 400, name: 'btn-menu' });
        const box = this.add.container(cx, cy, [ panel.container, title, tag, resume, restart, menu ]);

        // Коробка «выпрыгивает» (новый твин идёт, хотя остальные твины сцены на паузе).
        box.setScale(0.9);
        this.tweens.add({ targets: box, scale: 1, duration: 220, ease: 'Back.easeOut' });

        return this.add.container(0, 0, [ dim, box ]).setDepth(DEPTH.overlay);
    }

    // ---------- отладка ----------

    /** Только для dev: экранные координаты клетки и подсказка хода (используется автотестами). */
    debugInfo (): { hint: { a: Pos; b: Pos } | null; cellToScreen: (p: Pos) => { x: number; y: number }; busy: boolean; threat: number; state: LevelState }
    {
        const cam = this.cameras.main;
        const scale = this.scale.displayScale;
        const canvas = this.game.canvas.getBoundingClientRect();

        return {
            hint: this.board.findHint(),
            busy: this.busy,
            threat: this.threat.level,
            state: this.state,
            cellToScreen: (p: Pos) => ({
                x: canvas.left + (this.view.cellX(p.col) - cam.scrollX) / scale.x,
                y: canvas.top + (this.view.cellY(p.row) - cam.scrollY) / scale.y
            })
        };
    }
}
