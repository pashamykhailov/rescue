import Phaser from 'phaser';
import { boardThemeFor, DEPTH, FEEL, LAYOUT, RESCUE, roomThemeFor, SAFE_AREA, STYLE_COLORS, SUPER, TIMING } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { CascadeStep, ColorIndex, LevelData, Pos } from '../../core';
import { applyDifficulty, applyPerks, Board, colorIndexOf, cosyBonus, findCollectMove, HazardDirector, RescueRun, seenTip, SuperMeter, SurpriseDirector } from '../../core';
import type { Challenge, HazardAction, Move, Perks, SurpriseKind } from '../../core';
import { worldOfThreat } from '../../core/chapters';
import { heroTextureKey } from '../assets/textureKeys';
import { getLevel } from '../levelRegistry';
import { heroLook } from '../look';
import { LOST_TIP } from '../tours';
import { cascadeEscalation } from '../audio/tuning';
import type { RunUsage } from '../analytics';
import { emptyUsage, runSummary } from '../analytics';
import { analytics, audio, haptics, player, progress, settings } from '../services';
import { BoardInput } from '../view/BoardInput';
import { BoardView } from '../view/BoardView';
import { waitAsync } from '../view/async';
import { SurpriseTiles } from '../view/bonus/SurpriseTiles';
import { BURST } from '../view/ComicBurst';
import { HazardView } from '../view/hazards/HazardView';
import { RescueView } from '../view/RescueView';
import { SuperTargetView } from '../view/SuperTargetView';
import type { TourStep } from '../view/tour/TourView';
import { TourView } from '../view/tour/TourView';
import { renderZoom } from '../view/renderScale';
import { fitCameraToSafeArea } from '../view/safeArea';
import { CREAM_CSS, fadeIn, fadeTo, makeJellyButton, makeJellyPill, makeSettingsToggles, makeToyPanel, makeToyText } from '../view/ui';
import type { LevelSceneData, ResultSceneData } from './keys';
import { SceneKeys } from './keys';

type LevelState = 'playing' | 'won' | 'lost';

/** Супер-приём: обычная игра, выбор цвета (время стоит), удар молний. */
type SuperMode = 'idle' | 'targeting' | 'striking';

/** Угроза начинает расти не сразу, а после короткого вступления. */
const INTRO_GRACE_MS = 1200;

/** Панель паузы (лицевая часть, без толщины рамки). */
const PAUSE_PANEL = { width: 560, height: 782 } as const;

/** Ниже этого угроза не падает, пока идёт урок первого уровня. */
const LESSON_MIN_THREAT = 0.1;

/** Сцена уровня: сверху спасение мишки, снизу поле match-3. */
export class Level extends Phaser.Scene
{
    private level!: LevelData;
    /** Правила забега с учётом талантов и одежды. */
    private perks!: Perks;
    private challenge: Challenge | undefined;
    /** Звёзды домика за этот забег. */
    private houseStars = 0;
    /** Какой кнопкой паузы ушли из уровня (для статистики). */
    private leftBy: 'restart' | 'menu' | null = null;
    /** Чем пользовались за забег (для статистики). */
    private usage: RunUsage = emptyUsage();
    private board!: Board;
    private view!: BoardView;
    private rescue!: RescueView;
    private boardInput!: BoardInput;
    /** Правила забега: угроза, ожидание раздумий, мягкая концовка, звёзды. */
    private run!: RescueRun;
    /** Плитки-сюрпризы: расписание и правила (core) и их вид на поле. */
    private surprises!: SurpriseDirector;
    private surpriseTiles!: SurpriseTiles;
    private hazards!: HazardDirector;
    private hazardView!: HazardView;
    /** Про беду этого мира уже подсказали (или подсказка не нужна). */
    private hazardTold = false;
    private targetColor = 0;
    private state: LevelState = 'playing';
    private graceMs = 0;
    private busy = false;
    private paused = false;
    /** Заставка цели на экране: угроза стоит, ходов нет. */
    private intro = false;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private idleMs = 0;
    private hintShown = false;
    private finishing = false;
    /** Замедление на победном ходе: сколько реальных мс ещё идёт. */
    private slowMoMs = 0;
    /** Угроза в начале последнего хода (для «на волоске»). */
    private threatAtMoveStart = 0;
    /** Шкала супер-приёма (логика в core) и режим выбора цвета/удара. */
    private meter!: SuperMeter;
    private superFx!: SuperTargetView;
    private superMode: SuperMode = 'idle';
    /** Нажали полную лапку, пока доигрывался ход: войти в выбор цвета сразу после него. */
    private pendingArm = false;
    /** Урок на уровне: пока он идёт, угроза и подсказки стоят. */
    private tour: { readonly id: 'level' | 'paw'; readonly view: TourView } | null = null;

    constructor ()
    {
        super(SceneKeys.Level);
    }

    init (data: LevelSceneData): void
    {
        // Сложность берётся в начале уровня: сменили в настройках — подействует со следующего забега.
        this.perks = applyPerks(applyDifficulty(getLevel(data?.levelId), settings.difficulty), player.talents, player.worn);
        this.level = this.perks.level;
        this.challenge = data?.challenge;
        this.houseStars = 0;
        this.leftBy = null;
        this.usage = emptyUsage();
        this.targetColor = colorIndexOf(this.level.targetColor);
        this.state = 'playing';
        this.graceMs = INTRO_GRACE_MS;
        this.busy = false;
        this.paused = false;
        this.pauseOverlay = null;
        this.idleMs = 0;
        this.hintShown = false;
        this.finishing = false;
        this.slowMoMs = 0;
        this.threatAtMoveStart = 0;
        this.superMode = 'idle';
        this.pendingArm = false;
        this.tour = null;
    }

    create (): void
    {
        this.cameras.main.setBackgroundColor(boardThemeFor(this.level.threatType).bg);
        // Под полем остаётся место (низ безопасной области ниже лотка): если полоса «домой» больше — поле поднимается.
        fitCameraToSafeArea(this, undefined, LAYOUT.tallTopShare, SAFE_AREA.height - LAYOUT.board.y - LAYOUT.board.height);

        // После перезапуска из меню паузы часы и твины сцены не должны остаться на паузе.
        this.time.paused = false;
        this.tweens.resumeAll();
        this.setTimeScale(1);
        audio.setPaused(false);

        const { cols, rows, colors } = this.level;
        this.run = new RescueRun(this.level, this.perks.run);
        // Шкала супер-приёма — новая на каждый уровень (с нуля или с «Заряда на старте»).
        this.meter = new SuperMeter(this.perks.meter);
        this.meter.add(this.perks.startCharge);
        this.board = new Board({ cols, rows, colors, rng: Math.random });
        // Самый первый уровень: на поле обязательно есть ход, который собирает нужный цвет, — на нём учим.
        const lesson = progress.completedCount() === 0 && !settings.hasTip(seenTip('level'));

        for (let i = 0; lesson && i < 60 && !findCollectMove(this.board.grid, this.targetColor); i++)
        {
            this.board = new Board({ cols, rows, colors, rng: Math.random });
        }

        this.view = new BoardView(this, this.board.grid, boardThemeFor(this.level.threatType));
        this.rescue = new RescueView(this, this.level, this.perks.surprises.helperSec, () => this.setPaused(true), () => this.onSuperTap());
        this.rescue.setStars(this.run.stars);
        this.rescue.superMeter.onFull = () =>
        {
            audio.sfx.superReady();
            haptics.superReady();

            // Первый раз про лапку рассказывает урок — вспышку не показываем, чтобы не накладывались.
            if (settings.hasTip(seenTip('paw')))
            {
                this.rescue.showPawReady();

                // Пока вспышка посреди экрана, угроза ждёт (помощник её и так держит).
                if (this.surprises.frozen <= 0)
                {
                    this.graceMs = Math.max(this.graceMs, BURST.centerMs);
                }
            }
        };

        if (this.meter.charge > 0)
        {
            this.rescue.superMeter.setCharge(this.meter.fraction);
        }

        this.superFx = new SuperTargetView(this, this.view.bounds);
        this.surprises = new SurpriseDirector(this.level.id, Math.random, this.perks.surprises);
        this.surpriseTiles = new SurpriseTiles(this, this.view, this.board, this.surprises, worldOfThreat(this.level.threatType));
        this.hazards = new HazardDirector(worldOfThreat(this.level.threatType), this.level.id, Math.random);
        this.hazardView = new HazardView(this, this.view, this.hazards);
        this.hazardTold = false;
        this.boardInput = new BoardInput(this, this.view, (a, b) => void this.handleSwap(a, b), () => this.resetIdle(), () =>
        {
            audio.sfx.select();
            haptics.select();
        });

        // Номер уровня (его плашку в HUD заняла шкала супер-приёма) и цель — в стартовой карточке; номер — ещё и в паузе.
        // Пока заставка на экране, угроза стоит, поле не принимает ходы.
        this.intro = true;
        this.boardInput.enabled = false;
        this.rescue.showGoalIntro(() =>
        {
            this.intro = false;
            this.boardInput.enabled = this.state === 'playing' && !this.paused && !this.busy;

            if (lesson)
            {
                this.startLevelLesson();
            }
        });

        // Мишка заговорил: тарабарщина «ой-ой» / «фух», при входе в панику — ещё и смешная сирена.
        this.rescue.onSay = (hot) =>
        {
            audio.sfx.hero(hot ? 'panic' : 'phew');

            if (hot)
            {
                audio.sfx.panicAlarm();
            }
        };

        // Музыка мира: темп и плотность растут вместе с угрозой.
        audio.music.play(roomThemeFor(this.level.threatType).music, this.level.startThreat);

        // Мобильные прерывания (звонок, сворачивание, шторка уведомлений): ставим уровень на паузу,
        // чтобы игрок вернулся к меню паузы, а не к уже идущей угрозе.
        const autoPause = () => this.setPaused(true);
        this.game.events.on(Phaser.Core.Events.HIDDEN, autoPause);
        this.game.events.on(Phaser.Core.Events.BLUR, autoPause);
        analytics.track('level_started', this.runProps());
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            if (this.state === 'playing' && this.leftBy)
            {
                analytics.track('level_left', { ...this.runProps(), ...this.runEnd(), by: this.leftBy });
            }

            this.game.events.off(Phaser.Core.Events.HIDDEN, autoPause);
            this.game.events.off(Phaser.Core.Events.BLUR, autoPause);
            // Выход из уровня (в т.ч. из меню паузы): звук снова «не на паузе», время — обычное.
            audio.setPaused(false);
            this.setTimeScale(1);
        });

        fadeIn(this);

        // Только в dev-сборке: доступ к сцене из консоли браузера и автотестов.
        if (import.meta.env.DEV)
        {
            (window as unknown as { __level?: Level }).__level = this;
        }
    }

    /** Что за забег — для статистики. */
    private runProps ()
    {
        return { level: this.level.id, world: worldOfThreat(this.level.threatType), difficulty: settings.difficulty, challenge: this.challenge !== undefined };
    }

    private runEnd ()
    {
        return { ...runSummary(this.run.seconds, this.run.moves, this.threat.level), ...this.usage };
    }

    override update (time: number, delta: number): void
    {
        if (this.paused)
        {
            return;
        }

        // Замедление победного хода: считается по реальному времени, кадровые анимации тоже замедляются.
        let scaled = delta;

        if (this.slowMoMs > 0)
        {
            this.slowMoMs -= delta;
            scaled = delta * FEEL.slowMoScale;

            if (this.slowMoMs <= 0)
            {
                this.setTimeScale(1);
            }
        }

        this.rescue.update(time, scaled);
        this.view.update(scaled);
        this.surpriseTiles.update(scaled);
        this.hazardView.update(scaled);
        this.superFx.update(scaled);
        this.updateTour(delta);

        if (this.state === 'playing')
        {
            // Пока игрок выбирает цвет для молнии или висит заставка цели, угроза стоит, подсказок нет.
            if (this.superMode !== 'targeting' && !this.intro && !this.tour)
            {
                this.tickThreat(delta);
            }

            if (this.superMode === 'idle' && !this.intro && !this.tour)
            {
                this.updateHint(delta);
            }
        }
        else if (!this.busy && !this.finishing)
        {
            // Игра окончена: ждём, пока доиграет каскад, затем показываем результат.
            this.finishing = true;
            this.time.delayedCall(TIMING.resultDelay, () => this.goToResult());
        }
    }

    /** Счётчик угрозы (автотесты меняют его напрямую). */
    private get threat (): RescueRun['threat']
    {
        return this.run.threat;
    }

    // ---------- угроза ----------

    private tickThreat (delta: number): void
    {
        if (this.graceMs > 0)
        {
            this.graceMs -= delta;

            return;
        }

        // Помощник держит угрозу: она растёт только в оставшуюся часть кадра.
        const { live, event } = this.surprises.tick(delta / 1000, this.busy);

        if (this.run.tick(live))
        {
            // «Второй шанс»: угроза дошла до верха и один раз отступила.
            this.usage.second_chance = true;
            this.rescue.showBanner(STRINGS.secondChance, 1400);
            audio.sfx.helper(worldOfThreat(this.level.threatType));
            haptics.superReady();
        }

        this.syncFrozen();

        if (event?.type === 'spill')
        {
            this.onSpill(event.id);
        }
        else if (event?.type === 'bully')
        {
            void this.onBully(event.id);
        }

        // После хулигана: если он уже двигает фишки, беда ждёт — иначе оба сдвинут поле в одном кадре.
        this.tickHazards(live);

        this.rescue.setThreat(this.threat.level);
        this.rescue.setStars(this.run.stars);
        this.updateHeroMood();
        audio.music.setThreat(this.threat.level);

        if (this.threat.reachedTop)
        {
            this.finish('lost');
        }
    }

    // ---------- беда на поле ----------

    /** Беда на поле растёт и уходит вместе с угрозой; сама трогает поле, только когда ход не идёт. */
    private tickHazards (live: number): void
    {
        const free = !this.busy && this.superMode === 'idle';
        const action = this.hazards.tick(live, this.threat.level, this.board, !free, this.isSurprise);

        if (this.hazards.shown && !this.hazardTold)
        {
            // Первая встреча с бедой мира — подсказка (один раз на устройстве), потом — просто беда.
            this.hazardTold = true;

            if (settings.takeTip(`hazard:${this.hazards.kind}`))
            {
                const b = this.view.bounds;
                this.surpriseTiles.say(b.x + b.width / 2, b.y + b.height * 0.42, STRINGS.hazard.tip[this.hazards.kind], 'bad', 3600);
            }
        }

        if (action)
        {
            void this.playHazard(action);
        }
    }

    /** Фишка с сюрпризом: беда её не уносит и не перекрашивает. */
    private readonly isSurprise = (id: number): boolean => id === this.surprises.bonus?.id || id === this.surprises.prank?.id;

    /** Беда сама что-то сделала с полем: перекрасила фишки или забрала их (водопад, дыра). */
    private async playHazard (action: HazardAction): Promise<void>
    {
        const kind = this.hazards.kind;
        this.hazardView.acted(action);
        this.dropHint();

        if (action.type === 'recolor')
        {
            this.view.recolor(action.cells, this.board.grid);
            audio.sfx.hazard('recolor', kind);

            return;
        }

        this.busy = true;
        this.boardInput.enabled = false;
        this.boardInput.clearSelection();
        this.usage.hazard_taken += action.lost.length;
        audio.sfx.hazard('take', kind);
        this.threatAtMoveStart = this.threat.level;
        // Забрало фишку цвета цели — угроза чуть подскакивает (сама не добивает).
        const percent = this.raiseThreat(this.hazards.lossFor(action, this.targetColor));
        const said = STRINGS.hazard.take[kind];

        if (said || percent > 0)
        {
            this.sayAt(action.lost[0].pos, percent > 0 ? `${said} +${percent}%`.trim() : said, percent > 0 ? 'bad' : 'plain', percent > 0 ? 900 : 600);
        }

        await this.view.playDropOut(action, action.into, {
            onStep: (step, index) => this.onCascadeStep(step, index, true),
            // Первый шаг — просто падение; дальше — ряды, которые сложил водопад.
            onClear: (step, index) =>
            {
                if (step.cleared.length > 0)
                {
                    this.onClearStep(step, index - 1);
                }
            },
            onShuffle: () => this.rescue.showBanner(STRINGS.shuffle, 900)
        });
        this.view.recolor(action.recolored, this.board.grid);
        this.settleHazards(action.steps);
        this.settleSurprises(action.steps, action.shuffle !== null);
        this.releaseInput();
    }

    /** После хода (или каскада беды): какие клетки беды игрок отбил — подпись, звук, рисунок. */
    private settleHazards (steps: readonly CascadeStep[]): void
    {
        if (this.state !== 'playing' || !this.hazards.enabled)
        {
            return;
        }

        const beaten = this.hazards.settle(this.board, steps);

        if (beaten.length === 0)
        {
            return;
        }

        const kind = this.hazards.kind;
        this.usage.hazard_beaten++;
        this.hazardView.beaten(beaten);
        audio.sfx.hazard('beaten', kind);
        haptics.match(1);

        if (STRINGS.hazard.beaten[kind])
        {
            this.sayAt(beaten[0], STRINGS.hazard.beaten[kind], 'good', 700);
        }
    }

    /** Беда подняла угрозу (не выше своего потолка). Возвращает, на сколько процентов. */
    private raiseThreat (amount: number): number
    {
        if (amount <= 0)
        {
            return 0;
        }

        const before = this.threat.level;
        this.threat.raise(amount, this.hazards.ceiling);
        this.rescue.setThreat(this.threat.level);

        return Math.round((this.threat.level - before) * 100);
    }

    /** Подпись над клеткой поля. */
    private sayAt (pos: Pos, text: string, tone: 'good' | 'bad' | 'plain', holdMs: number): void
    {
        this.surpriseTiles.say(this.view.cellX(pos.col), this.view.cellY(pos.row) - this.view.tileSize * 0.7, text, tone, holdMs);
    }

    /** Поле поменялось само: показанная подсказка устарела. */
    private dropHint (): void
    {
        this.hintShown = false;
        this.view.clearHint();
    }

    // ---------- плитки-сюрпризы ----------

    /** Снежинка «угроза стоит»: игрок выбирает цвет для молнии или в сцене помощник. */
    private syncFrozen (): void
    {
        const targeting = this.superMode === 'targeting';
        this.rescue.setTimeFrozen(targeting || this.surprises.frozen > 0);
        this.rescue.bonus.hold = targeting;
    }

    /** Собрали сюрприз: бонус — сценка с мишкой, шалость — похвала. */
    private collectSurprises (step: CascadeStep): void
    {
        for (const s of this.surprises.collect(step))
        {
            const pos = step.cleared.find((c) => c.tile.id === s.id)?.pos;
            this.surpriseTiles.dismiss(s.id);

            if (s.kind === 'helper')
            {
                this.usage.helper_used++;
                // Звук помощника — когда он выходит, а не когда появилась вспышка.
                this.rescue.showHelper(() =>
                {
                    audio.sfx.helper(worldOfThreat(this.level.threatType));
                    haptics.superReady();
                });
                this.syncFrozen();
                audio.sfx.surprise('helper');
            }
            else if (s.kind === 'rainbow')
            {
                this.usage.rainbow_used++;
                this.rescue.bonus.startGem(this.level.colors);
                this.chargeFromRainbow(pos);
                audio.sfx.gem();
                haptics.superReady();
            }
            else
            {
                this.usage[`${s.kind}_caught`]++;

                if (pos)
                {
                    this.surpriseTiles.caught(s, pos);
                }
            }
        }
    }

    /** Ход доигран: липучка могла отлипнуть, могли выпасть новые сюрпризы. */
    private settleSurprises (steps: readonly CascadeStep[], shuffled: boolean): void
    {
        if (this.state !== 'playing')
        {
            return;
        }

        const freed = this.surprises.release(this.board, steps, shuffled);
        const dropped = this.surprises.drop(this.board);
        this.surpriseTiles.sync();

        if (freed)
        {
            this.usage.sticky_caught++;
            this.surpriseTiles.freed(freed);
            audio.sfx.sticky(true);
        }

        for (const s of dropped)
        {
            this.usage[`${s.kind}_seen`]++;
            this.surpriseTiles.appear(s, settings.takeTip(s.kind));
            audio.sfx.surprise(s.kind);
        }
    }

    /** Протечку не собрали вовремя: угроза подскакивает (но сама не добивает). */
    private onSpill (id: number): void
    {
        const before = this.threat.level;
        this.threat.raise(this.perks.surprises.leakThreat, this.perks.surprises.leakCeiling);
        this.surpriseTiles.spill(id, Math.round((this.threat.level - before) * 100));
        this.surpriseTiles.sync();
        audio.sfx.leakSpill();
        haptics.invalid();
    }

    /** Хулиган меняется местами с соседом. Палец игрока отпускаем, подсказку пересчитаем. */
    private async onBully (id: number): Promise<void>
    {
        const swap = this.superMode === 'idle' ? this.surprises.bullySwap(this.board) : null;

        if (!swap)
        {
            return;
        }

        this.busy = true;
        this.boardInput.enabled = false;
        this.boardInput.clearSelection();
        this.hintShown = false;
        this.view.clearHint();
        audio.sfx.bully();
        await this.view.playPrankSwap(swap.a, swap.b);
        this.surpriseTiles.giggle(id);
        this.releaseInput();
    }

    /** Ход закончен: поле снова принимает касания; лапку нажали во время хода — сразу выбор цвета. */
    private releaseInput (): void
    {
        this.busy = false;
        this.boardInput.enabled = this.state === 'playing' && !this.paused && !this.intro;

        if (this.pendingArm)
        {
            this.pendingArm = false;

            if (this.state === 'playing' && this.meter.full)
            {
                this.enterTargeting();
            }
        }
    }

    /** Ход не трогает прилипшую фишку. */
    private readonly notStuck = (m: Move): boolean => !this.surprises.isStuck(this.board, m.a) && !this.surprises.isStuck(this.board, m.b) && this.hazards.allows(m);

    /** Фишки шага начали исчезать: звук «чпока» с тоном по каскаду, луч/взрыв спецфишек, вибрация. */
    private onClearStep (step: CascadeStep, index: number): void
    {
        let line = false;
        let bomb = false;

        for (const act of step.activated)
        {
            if (act.tile.special === 'colorBomb')
            {
                bomb = true;
            }
            else if (act.tile.special === 'row' || act.tile.special === 'col')
            {
                line = true;
            }
        }

        audio.sfx.match(index, cascadeEscalation(index, FEEL.cascadeCap));

        if (line)
        {
            audio.sfx.lineZap();
        }

        if (bomb)
        {
            audio.sfx.bomb();
        }

        // Спецфишка важнее обычного матча (ограничитель частоты пропустит только первую вибрацию).
        if (line || bomb)
        {
            haptics.special();
        }
        else
        {
            haptics.match(index);
        }
    }

    /** charge — копит ли шаг шкалу супер-приёма (сам супер-приём шкалу не заряжает). */
    private onCascadeStep (step: CascadeStep, index: number, charge: boolean): void
    {
        if (this.state !== 'playing')
        {
            return;
        }

        for (const { tile } of step.created)
        {
            this.usage[tile.special === 'colorBomb' ? 'bombs_made' : 'lines_made']++;
        }

        if (charge)
        {
            this.chargeSuper(step, index);
        }

        this.collectSurprises(step);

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
        // Урок первого уровня: удачный каскад не должен выиграть уровень раньше, чем Лапкинс всё объяснит.
        const spare = this.tour?.id === 'level' ? Math.max(0, (before - LESSON_MIN_THREAT) / this.level.reliefPerTile) : collected;
        this.run.relieve(Math.min(collected, spare));
        audio.sfx.relief(this.level.threatType);
        this.rescue.setThreat(this.threat.level);
        // Плашка «−N%» вылетает из центра собранных фишек.
        this.rescue.pulseRelief(before - this.threat.level, { x: sx / collected, y: sy / collected });
        this.updateHeroMood();

        if (this.threat.cleared)
        {
            this.finish('won');
        }
    }

    /** Заряд шкалы за шаг хода: искра летит в батарейку из центра исчезнувших фишок. */
    private chargeSuper (step: CascadeStep, index: number): void
    {
        const before = this.meter.charge;
        this.countCharged(this.meter.addStep(step, index, this.targetColor));

        if (this.meter.charge === before || step.cleared.length === 0)
        {
            return;
        }

        let sx = 0;
        let sy = 0;

        for (const c of step.cleared)
        {
            sx += this.view.cellX(c.pos.col);
            sy += this.view.cellY(c.pos.row);
        }

        this.rescue.superMeter.setCharge(this.meter.fraction, { x: sx / step.cleared.length, y: sy / step.cleared.length });
    }

    /** Лапка только что зарядилась до конца — для статистики. */
    private countCharged (filled: boolean): void
    {
        if (filled)
        {
            this.usage.paw_charged++;
        }
    }

    /** Талант «Радуга заряжает»: радужная фишка сразу добавляет заряд лапке. */
    private chargeFromRainbow (pos: Pos | undefined): void
    {
        const before = this.meter.charge;
        this.countCharged(this.meter.add(this.perks.rainbowCharge));

        if (this.meter.charge > before)
        {
            this.rescue.superMeter.setCharge(this.meter.fraction, pos && { x: this.view.cellX(pos.col), y: this.view.cellY(pos.row) });
        }
    }

    private updateHeroMood (): void
    {
        if (this.state === 'playing')
        {
            this.rescue.hero.setState(this.threat.level > RESCUE.panicThreshold ? 'panic' : 'calm');
        }
    }

    private finish (state: 'won' | 'lost'): void
    {
        if (this.state !== 'playing')
        {
            return;
        }

        if (this.superMode === 'targeting')
        {
            this.exitTargeting(false);
        }

        this.state = state;
        this.closeTour();
        this.rescue.bonus.stop();
        this.rescue.setTimeFrozen(false);
        this.surpriseTiles.clear();
        this.hazardView.clear();
        this.rescue.hideBursts();
        this.boardInput.enabled = false;
        this.boardInput.clearSelection();
        this.view.clearHint();

        audio.music.stop();

        if (state === 'won')
        {
            this.rescue.hero.setState('saved');
            analytics.track('level_won', { ...this.runProps(), ...this.runEnd(), stars: this.run.stars, first_time: !progress.isCompleted(this.level.id) });
            this.saveWin();

            // Победный ход доигрывается замедленно — «камера» задерживается на спасении.
            this.slowMoMs = FEEL.slowMoMs;
            this.setTimeScale(FEEL.slowMoScale);
            audio.sfx.winJingle();
            haptics.win();
            this.time.delayedCall(260, () => audio.sfx.hero('cheer'));

            // «На волоске»: победили, когда угроза почти дошла до мишки.
            if (this.threatAtMoveStart >= FEEL.closeCallThreat)
            {
                this.rescue.showBanner(STRINGS.closeCall, 500);
                this.time.delayedCall(420, () => this.rescue.showBanner(STRINGS.won, 2000));
            }
            else
            {
                this.rescue.showBanner(STRINGS.won, 2000);
            }
        }
        else
        {
            this.rescue.hero.setState('panic');
            settings.takeTip(LOST_TIP);
            analytics.track('level_lost', { ...this.runProps(), ...this.runEnd() });
            this.rescue.showBanner(STRINGS.lostThreat, 2000);
            audio.sfx.loseWah();
            haptics.lose();
        }
    }

    /** Победа в копилку. Уровень из вызова друга, до которого игрок ещё не дошёл, карту не меняет. */
    private saveWin (): void
    {
        const { id } = this.level;

        if (this.challenge && !progress.isUnlocked(id))
        {
            return;
        }

        // Домик благодарит за каждый новый уровень (не за повтор старых).
        this.houseStars = progress.isCompleted(id) ? 0 : cosyBonus(player.house.length);
        void progress.markCompleted(id, this.run.stars);
        player.addBonus(this.houseStars);
    }

    private goToResult (): void
    {
        const data: ResultSceneData = {
            levelId: this.level.id,
            won: this.state === 'won',
            stars: this.run.stars,
            bonus: this.houseStars,
            challenge: this.challenge
        };

        fadeTo(this, () => this.scene.start(SceneKeys.Result, data), 250);
    }

    // ---------- ход ----------

    private async handleSwap (a: Pos, b: Pos): Promise<void>
    {
        if (this.busy || this.state !== 'playing' || this.paused || this.superMode !== 'idle')
        {
            return;
        }

        // Фишку под водой, песком, во льду или в дыре не сдвинуть: ход не тратится.
        if (!this.hazards.allows({ a, b }))
        {
            this.resetIdle();
            this.usage.hazard_blocked++;
            const text = STRINGS.hazard.blocked[this.hazards.kind];
            audio.sfx.invalid();
            haptics.invalid();

            if (text)
            {
                this.sayAt(this.hazards.isLocked(a) ? a : b, text, 'bad', 700);
            }

            this.busy = true;
            this.boardInput.enabled = false;
            await this.view.playInvalidSwap(a, b);
            this.releaseInput();

            return;
        }

        // Прилипшую фишку не сдвинуть: она тянется и отпружинивает, ход не тратится.
        if (!this.notStuck({ a, b }))
        {
            this.resetIdle();
            this.surpriseTiles.stuck(a, b);
            audio.sfx.sticky();
            haptics.invalid();

            return;
        }

        this.busy = true;
        this.boardInput.enabled = false;
        this.tour?.view.hide();
        this.resetIdle();
        this.threatAtMoveStart = this.threat.level;

        // Лава: трогать можно, но каждое касание обжигает.
        const burn = this.raiseThreat(this.hazards.touchCost(a, b));

        if (burn > 0)
        {
            this.usage.hazard_burns++;
            audio.sfx.hazard('burn', this.hazards.kind);
            haptics.invalid();
            this.sayAt(a, STRINGS.hazard.burn(burn), 'bad', 700);
        }

        const result = this.board.trySwap(a, b);

        if (!result.valid)
        {
            // «Бонк» и двойной толчок — в момент, когда фишки встретились и поехали обратно.
            audio.sfx.swap();
            audio.sfx.invalid(TIMING.swap / 1000);
            this.time.delayedCall(TIMING.swap, () => haptics.invalid());
            await this.view.playInvalidSwap(a, b);
        }
        else
        {
            this.run.moved();
            audio.sfx.swap();
            haptics.select();
            await this.view.playSwap(result, {
                onStep: (step, index) => this.onCascadeStep(step, index, true),
                onClear: (step, index) => this.onClearStep(step, index),
                onShuffle: () => this.rescue.showBanner(STRINGS.shuffle, 900)
            });
            this.settleHazards(result.steps);
            this.settleSurprises(result.steps, result.shuffle !== null);
        }

        this.releaseInput();
        this.tour?.view.next();
    }

    // ---------- уроки ----------

    /** Первый уровень в жизни: первый ход, шкала угрозы, цель и звёзды. Номер уровня любой — друг мог прислать вызов. */
    private startLevelLesson (): void
    {
        const move = findCollectMove(this.board.grid, this.targetColor);

        if (!move)
        {
            return;
        }

        const cell = (p: Pos): Phaser.Math.Vector2 => new Phaser.Math.Vector2(this.view.cellX(p.col), this.view.cellY(p.row));
        const xs = move.cells.map((p) => cell(p).x);
        const ys = move.cells.map((p) => cell(p).y);
        const half = this.view.tileSize / 2 - 8;
        const line = new Phaser.Geom.Rectangle(Math.min(...xs) - half, Math.min(...ys) - half,
            Math.max(...xs) - Math.min(...xs) + half * 2, Math.max(...ys) - Math.min(...ys) + half * 2);
        this.boardInput.only = [ move.from, move.to ];
        this.openTour('level', [
            { target: () => line, act: 'swipe', swipe: { from: cell(move.from), to: cell(move.to) }, text: STRINGS.tour.swap },
            { target: () => this.rescue.tourSpot('gauge'), act: 'look', text: STRINGS.tour.gauge },
            { target: () => this.rescue.tourSpot('goal'), act: 'look', text: STRINGS.tour.goal }
        ], (step) =>
        {
            // После хода поле ждёт, пока игрок дочитает.
            this.boardInput.only = step === 0 ? [ move.from, move.to ] : [];
        });
    }

    /** Лапка зарядилась впервые: нажать на неё, потом выбрать цвет (здесь подсказывает уже само поле). */
    private startPawLesson (): void
    {
        settings.takeTip(seenTip('paw'));
        this.boardInput.clearSelection();
        this.boardInput.only = [];
        this.openTour('paw', [
            { target: 'btn-super', act: 'tap', size: { w: 308, h: 88, dy: 0 }, text: STRINGS.tour.paw },
            { target: () => this.nearestTarget(), act: 'point' }
        ], (step) =>
        {
            if (step === 1)
            {
                this.boardInput.only = null;
            }
        });
    }

    /** Фишка нужного цвета ближе к середине поля — на неё указывает лапка. */
    private nearestTarget (): Phaser.Geom.Rectangle | null
    {
        const { rows, cols } = this.level;
        const far = (p: Pos): number => Math.abs(p.row - (rows - 1) / 2) + Math.abs(p.col - (cols - 1) / 2);
        const pos = [ ...this.board.cellsOfColor(this.targetColor) ].sort((a, b) => far(a) - far(b))[0];
        const s = this.view.tileSize - 16;

        return pos ? new Phaser.Geom.Rectangle(this.view.cellX(pos.col) - s / 2, this.view.cellY(pos.row) - s / 2, s, s) : null;
    }

    private openTour (id: 'level' | 'paw', steps: readonly TourStep[], onStep: (step: number) => void): void
    {
        this.resetIdle();
        this.tour = {
            id,
            view: new TourView(this, {
                steps,
                depth: DEPTH.overlay - 0.5,
                portrait: heroTextureKey(heroLook(this.level.hero), 'saved'),
                speaker: () => this.rescue.tourSpot('hero'),
                lastLabel: STRINGS.tour.play,
                onStep,
                onEnd: (how, step) =>
                {
                    settings.takeTip(seenTip(id));
                    analytics.track('tour_finished', { tour: id, how, step });
                    this.closeTour();
                }
            })
        };
    }

    private closeTour (): void
    {
        this.tour?.view.destroy();
        this.tour = null;
        this.boardInput.only = null;
        this.resetIdle();
    }

    private updateTour (delta: number): void
    {
        const { tour } = this;

        if (!tour)
        {
            if (this.state === 'playing' && !this.intro && !this.busy && this.superMode === 'idle' && this.meter.full
                && this.rescue.superMeter.ready && !settings.hasTip(seenTip('paw')))
            {
                this.startPawLesson();
            }

            return;
        }

        // Выбрал цвет или передумал — урок про лапку пройден.
        if (tour.id === 'paw' && tour.view.step === 1 && this.superMode !== 'targeting')
        {
            tour.view.next();

            return;
        }

        tour.view.update(delta);
    }

    // ---------- супер-приём «Лапка-батарейка» ----------

    /** Нажатие на шкалу: полная — режим выбора цвета; в режиме выбора — отмена (заряд остаётся). */
    private onSuperTap (): void
    {
        if (this.state !== 'playing' || this.paused)
        {
            return;
        }

        if (this.superMode === 'targeting')
        {
            this.exitTargeting(true);

            return;
        }

        if (this.superMode !== 'idle' || !this.meter.full || !this.rescue.superMeter.ready)
        {
            return;
        }

        if (this.busy)
        {
            this.pendingArm = true;

            return;
        }

        this.enterTargeting();
    }

    private enterTargeting (): void
    {
        this.superMode = 'targeting';
        this.rescue.hideBursts();
        this.resetIdle();
        this.boardInput.clearSelection();
        this.boardInput.picker = {
            onPick: (pos) => this.onSuperPick(pos),
            onPreview: (pos) => this.onSuperPreview(pos)
        };
        this.view.setTargeting(true);
        this.superFx.setTargeting(true);
        this.rescue.superMeter.setArmed(true);
        this.syncFrozen();
        audio.sfx.superArm();
        haptics.select();
    }

    private exitTargeting (cancelled: boolean): void
    {
        this.superMode = 'idle';
        this.boardInput.picker = null;
        this.view.setTargeting(false);
        this.superFx.setTargeting(false);
        this.rescue.superMeter.setArmed(false);
        this.syncFrozen();
        this.resetIdle();

        if (cancelled)
        {
            audio.sfx.superArm(true);
            haptics.select();
        }
    }

    /** Палец на фишке в режиме выбора: подсветить все фишки её цвета. */
    private onSuperPreview (pos: Pos | null): void
    {
        const tile = pos ? this.board.grid.get(pos) : null;
        this.view.setTargetPreview(tile && tile.color >= 0 ? this.board.cellsOfColor(tile.color) : null);
    }

    private onSuperPick (pos: Pos): void
    {
        if (this.superMode !== 'targeting' || this.busy || this.paused || this.state !== 'playing')
        {
            return;
        }

        const tile = this.board.grid.get(pos);

        if (!tile)
        {
            return;
        }

        // У цветной бомбы и радужной цвета нет — подсказка вздрагивает, выбор продолжается.
        if (tile.color < 0)
        {
            this.superFx.nudgeTip();
            audio.sfx.invalid();
            haptics.invalid();

            return;
        }

        void this.strike(tile.color);
    }

    /**
     * Удар: шкала тратится, из лапки бьют молнии во все фишки цвета, дальше — обычные падение и каскады.
     * Целевой цвет понижает угрозу как обычно (по фишке); шкалу удар не заряжает. Ввод на время удара выключен.
     */
    private async strike (color: ColorIndex): Promise<void>
    {
        this.superMode = 'striking';
        this.busy = true;
        this.boardInput.enabled = false;
        this.boardInput.picker = null;
        this.meter.consume();
        this.usage.paw_used++;
        this.run.moved();
        // Фишки замирают сразу (хит-стоп), подсказка и затемнение уходят.
        this.view.setTargeting(false);
        this.superFx.setTargeting(false);
        this.syncFrozen();
        this.rescue.superMeter.discharge();
        this.threatAtMoveStart = this.threat.level;
        audio.sfx.superArm();
        haptics.special();

        // Хит-стоп: на миг всё замирает перед ударом.
        await waitAsync(this, SUPER.hitStopMs);

        const result = this.board.clearColor(color);
        await this.view.playColorStrike(result, this.rescue.superMeter.pawPos, {
            onBolt: (i) =>
            {
                if (i % 2 === 0)
                {
                    audio.sfx.superBolt(i);
                }

                haptics.tick();
            },
            onImpact: () =>
            {
                audio.sfx.superThunder();
                haptics.superStrike();
                this.superFx.playStrike();
            },
            onStep: (step, index) => this.onCascadeStep(step, index, false),
            onClear: (step, index) => this.onClearStep(step, index),
            onShuffle: () => this.rescue.showBanner(STRINGS.shuffle, 900)
        });

        this.superMode = 'idle';
        this.settleHazards(result.steps);
        this.settleSurprises(result.steps, result.shuffle !== null);
        this.busy = false;
        this.boardInput.enabled = this.state === 'playing' && !this.paused && !this.intro;
        this.resetIdle();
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
        if (this.busy || this.hintShown || this.superMode !== 'idle')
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
        const move = this.board.findHint((m) => grid.get(m.a)?.color === this.targetColor || grid.get(m.b)?.color === this.targetColor, this.notStuck);

        if (move)
        {
            this.usage.hints_shown++;
            this.view.showHint(move.a, move.b);
            this.hintShown = true;
        }
    }

    // ---------- пауза ----------

    /** «Назад» на телефоне: пауза, ещё раз — продолжить. */
    onBack (): boolean
    {
        this.setPaused(!this.paused);

        return true;
    }

    private setPaused (paused: boolean): void
    {
        if (paused === this.paused || this.state !== 'playing')
        {
            return;
        }

        this.paused = paused;
        this.time.paused = paused;
        audio.setPaused(paused);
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
            this.boardInput.enabled = !this.busy && !this.intro;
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
        const restart = makeJellyButton(this, 0, top + 386, STRINGS.restart, () =>
        {
            this.leftBy = 'restart';
            this.scene.restart({ levelId: this.level.id, challenge: this.challenge });
        }, { kind: 'cream', width: 400, name: 'btn-restart' });
        const menu = makeJellyButton(this, 0, top + 510, STRINGS.menu, () =>
        {
            this.leftBy = 'menu';
            this.scene.start(SceneKeys.Menu, {});
        }, { kind: theme.id, width: 400, name: 'btn-menu' });
        // Выключатели звуков, музыки, вибрации, тряски и вспышек — срабатывают сразу.
        const toggles = makeSettingsToggles(this, 0, top + 640, { size: 80, gap: 124, captions: theme.dark ? CREAM_CSS : STYLE_COLORS.inkCss });
        const box = this.add.container(cx, cy, [ panel.container, title, tag, resume, restart, menu, toggles ]);

        // Коробка «выпрыгивает» (новый твин идёт, хотя остальные твины сцены на паузе).
        box.setScale(0.9);
        this.tweens.add({ targets: box, scale: 1, duration: 220, ease: 'Back.easeOut' });

        return this.add.container(0, 0, [ dim, box ]).setDepth(DEPTH.overlay);
    }

    /** Масштаб времени сцены (твины и таймеры): замедление победного хода. */
    private setTimeScale (scale: number): void
    {
        this.tweens.timeScale = scale;
        this.time.timeScale = scale;
    }

    // ---------- отладка ----------

    /** Только для dev: посадить сюрприз на поле сейчас (скриншоты и автотесты). Возвращает его клетку. */
    debugSurprise (kind: SurpriseKind): Pos | null
    {
        const s = this.surprises.place(this.board, kind);

        if (!s)
        {
            return null;
        }

        if (kind === 'helper' || kind === 'rainbow')
        {
            this.surprises.bonus = s;
        }
        else
        {
            this.surprises.prank = s;
        }

        this.surpriseTiles.sync();
        this.surpriseTiles.appear(s, settings.takeTip(kind));

        return this.board.find(s.id);
    }

    /** Только для dev: сыграть сбор сюрприза, который сейчас на поле. */
    debugCollect (): void
    {
        const ids = [ this.surprises.bonus?.id, this.surprises.prank?.id ];
        const cleared = ids.flatMap((id) =>
        {
            const pos = id === undefined ? null : this.board.find(id);
            const tile = pos ? this.board.grid.get(pos) : null;

            return pos && tile ? [ { tile, pos } ] : [];
        });
        this.collectSurprises({ cleared, activated: [], created: [], falls: [], spawns: [] });
        this.surpriseTiles.sync();
    }

    /** Только для dev: зарядить шкалу супер-приёма до доли fraction (0..1) — для скриншотов и автотестов. */
    debugSetCharge (fraction: number): void
    {
        this.meter.add(Math.round(this.meter.rule.capacity * fraction) - this.meter.charge);
        this.rescue.superMeter.setCharge(this.meter.fraction);
    }

    /** Только для dev: экранные координаты клетки и подсказка хода (используется автотестами). */
    debugInfo (): { hint: { a: Pos; b: Pos } | null; cellToScreen: (p: Pos) => { x: number; y: number }; busy: boolean; threat: number; state: LevelState; superMode: SuperMode; charge: number }
    {
        const cam = this.cameras.main;
        const scale = this.scale.displayScale;
        const canvas = this.game.canvas.getBoundingClientRect();

        return {
            hint: this.board.findHint(undefined, this.notStuck),
            busy: this.busy,
            threat: this.threat.level,
            state: this.state,
            superMode: this.superMode,
            charge: this.meter.fraction,
            cellToScreen: (p: Pos) => ({
                x: canvas.left + (this.view.cellX(p.col) - cam.scrollX) * renderZoom() / scale.x,
                y: canvas.top + (this.view.cellY(p.row) - cam.scrollY) * renderZoom() / scale.y
            })
        };
    }
}
