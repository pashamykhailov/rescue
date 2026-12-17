import Phaser from 'phaser';
import { STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { TEX } from '../assets/textureKeys';
import { getLevel } from '../levelRegistry';
import { currentInvite } from '../invite';
import { heroLook } from '../look';
import { analytics, audio, haptics, player, progress, settings } from '../services';
import type { MapWorld } from '../view/map/layout';
import { levelY, MAP_K, MAP_WIDTH, worldOfChapter } from '../view/map/layout';
import { chapterLabel, MAT } from '../view/map/mapArt';
import { MapView } from '../view/map/MapView';
import { makeLogoRow } from '../view/brand';
import { askStatsConsent, backFromDialog, openAbout } from '../view/dialogs';
import { fitCameraToSafeArea, safeInsets, visibleRect } from '../view/safeArea';
import { CREAM_CSS, fadeIn, fadeTo, FONT_FAMILY, FONT_HEAVY, JellyPill, makeHeavyText, makeJellyPill, makeSettingsToggles, settingKeys, uiPressFeedback } from '../view/ui';
import type { TabId } from '../assets/tabArt';
import { DifficultySwitch, SWITCH } from '../view/DifficultySwitch';
import { TabBar } from '../view/tabbar/TabBar';
import type { TabHost, TabScreen, TabScreenArea } from '../view/tabbar/TabScreens';
import { HeroScreen, ShopScreen, SocialScreen, TalentsScreen } from '../view/tabbar/TabScreens';
import type { Challenge } from '../../core/challenge';
import type { HeroLook } from '../../core/level';
import type { FeatureId } from '../../core/tour';
import { ledTip, newPlaces, nextLead, seenTip, tourOnOpen } from '../../core/tour';
import { featureSteps, tourFacts } from '../tours';
import { ensureHeroTextures } from '../assets/loadTextures';
import { heroTextureKey } from '../assets/textureKeys';
import { boundsOf, TourView } from '../view/tour/TourView';
import type { LevelSceneData } from './keys';
import { SceneKeys } from './keys';

const K = MAP_K;
/** Обучение — поверх нижнего меню и подсказок. */
const TOUR_DEPTH = 40;

/** Раскладка HUD карты (пиксели игры; макет map-a.html × MAP_K). */
const HUD = {
    /** Отступ от краёв карты и от «чёлки». */
    side: 26,
    top: 26,
    /** Плашка звёзд и выключатели: высота лица, шаг выключателей. */
    barH: 80,
    toggleGap: 94,
    /** Плашка главы под верхней строкой. */
    chapterGap: 24,
    chapterH: 60,
    /** Кнопка «Об игре»: сторона. */
    aboutSize: 80,
    /** «Играть»: размер и отступ от нижнего меню. */
    playW: 484,
    playH: 128,
    playBottom: 84,
    /** Просвет между переключателем сложности и «Играть». */
    modeGap: 34,
    /** Верхняя строка (звёзды, выключатели) — поверх экранов вкладок. */
    topDepth: 25,
    /** Карта видна чуть ниже верха нижнего меню (под его скруглёнными углами). */
    underBar: 40,
    /** «К текущему»: размер и высота над низом. */
    toCurSize: 96,
    toCurAbovePlay: 30,
    /** Затемнения у краёв экрана: высота. */
    topFadeH: 300,
    bottomFadeH: 440,
    /** Ниже/выше этой полосы (от краёв экрана) текущий узел считается ушедшим с экрана. */
    offscreen: 150 * K,
    /** Логотип, «Спаси Лапкинса!» под «Стартом» (от уровня 1 вниз); logoUnit — px на единицу макета логотипа. */
    logoY: 380,
    logoUnit: 0.8 * K,
    tagY: 540
} as const;

/** Цвета затемнений и плашки главы по миру. */
const WORLD_HUD: Readonly<Record<MapWorld, { fade: number; fadeAlpha: number; chip: number; chipDark: number; dot: number }>> = {
    water: { fade: 0xffd3a8, fadeAlpha: 1, chip: 0x0f4a50, chipDark: 0x08292d, dot: 0x46c8ea },
    lava: { fade: 0x2e0d1f, fadeAlpha: 0.97, chip: 0x5a2140, chipDark: 0x2e0d1f, dot: 0xff8a3a },
    sand: { fade: 0xffdfa0, fadeAlpha: 1, chip: 0x7a4a22, chipDark: 0x4a2a10, dot: 0xffc24a },
    snow: { fade: 0xd6eeff, fadeAlpha: 1, chip: 0x1f4e8c, chipDark: 0x0f2c56, dot: 0x7fc8ff },
    vines: { fade: 0xcdefb0, fadeAlpha: 1, chip: 0x1f6b3a, chipDark: 0x0e3d1e, dot: 0x7ed957 },
    air: { fade: 0xdcd2ff, fadeAlpha: 1, chip: 0x3b2f8a, chipDark: 0x1e1650, dot: 0x9c7bff }
};

interface MenuData
{
    /** Прокрутка карты (при пересоздании сцены после смены размера экрана). */
    readonly scroll?: number;
    /** Открытая вкладка нижнего меню (только при пересоздании сцены из-за смены размера экрана). */
    readonly tab?: TabId;
    /** Сцена пересоздана (сменился размер экрана или вид карты), а не открыта из игры. */
    readonly resized?: boolean;
    /** Игру открыли по вызову друга: сразу показать вкладку «Общение». */
    readonly invite?: boolean;
    /** Обучение, которое шло до смены размера экрана: продолжить с того же шага. */
    readonly tour?: ActiveTour;
}

interface ActiveTour { readonly id: FeatureId; readonly step: number }

/** Карта успевает появиться, потом Лапкинс начинает рассказ (мс). */
const TOUR_DELAY = 650;

/**
 * Стартовый экран — бесконечная карта уровней «Игровой коврик»: коврик-пазл, мятная дорожка, игрушки по краям,
 * главы вода/лава. Сверху — звёзды, выключатели и плашка главы; снизу — «Играть» и «к текущему».
 */
export class Menu extends Phaser.Scene
{
    private map: MapView | null = null;
    private current = 1;
    private readonly stars = new Map<number, number>();
    private shownChapter = -1;
    private viewTop = 0;
    private viewH = 1280;

    // HUD.
    private bg!: Phaser.GameObjects.Rectangle;
    private topFade!: Phaser.GameObjects.Image;
    private bottomFade!: Phaser.GameObjects.Image;
    private chip!: Phaser.GameObjects.Graphics;
    private chipTitle!: Phaser.GameObjects.Text;
    private chipWorld!: Phaser.GameObjects.Text;
    private chipY = 0;
    private toCur!: JellyPill;
    private toCurArrow!: Phaser.GameObjects.Image;
    private toCurShown = false;
    private toast!: Phaser.GameObjects.Container;
    private toastText!: Phaser.GameObjects.Text;
    private toastBg!: Phaser.GameObjects.Graphics;
    private toastTween: Phaser.Tweens.TweenChain | Phaser.Tweens.Tween | null = null;
    private playButton!: JellyPill;
    private modeSwitch!: DifficultySwitch;

    // Нижнее меню и экран открытой вкладки (кроме «Мир» — это сама карта).
    private tabBar: TabBar | null = null;
    private tab: TabId = 'world';
    private screen: TabScreen | null = null;
    /** Плашка звёзд: сколько можно потратить. */
    private wallet!: JellyPill;
    private toggles!: Phaser.GameObjects.Container;
    /** Шестерёнка: «Об игре» (язык, статистика, документы). */
    private about!: JellyPill;
    /** Номер запуска экрана: ответ на вопрос о статистике может прийти уже другому запуску. */
    private visit = 0;
    /** Каким был вид карты (наряд, печать, игрушки), когда её рисовали. */
    private mapLook = '';
    private vis!: Phaser.Geom.Rectangle;
    private insetTop = 0;
    /** Обучение «за ручку» про новинку. */
    private tour: { readonly id: FeatureId; readonly view: TourView } | null = null;

    constructor ()
    {
        super(SceneKeys.Menu);
    }

    create (data: MenuData = {}): void
    {
        fitCameraToSafeArea(this);
        fadeIn(this);

        this.stars.clear();
        this.shownChapter = -1;
        this.toCurShown = false;
        this.current = this.findCurrentLevel();

        const vis = visibleRect(this);
        const insets = safeInsets(this);
        this.viewTop = vis.y;
        this.viewH = vis.height;
        const level = getLevel(this.current);
        this.vis = vis;
        this.insetTop = insets.top;
        this.screen = null;
        // Phaser помнит данные прошлого запуска сцены, поэтому вкладку берём только при пересоздании из-за
        // смены размера экрана; из игры и с загрузки всегда открывается «Мир» (карта).
        this.tab = data.resized === true ? (data.tab ?? 'world') : data.invite === true && currentInvite() ? 'social' : 'world';
        this.mapLook = this.currentMapLook();
        const look = heroLook(level.hero);

        // Нижнее меню: Магазин · Персонаж · Мир · Таланты · Общение.
        this.tabBar = new TabBar(this, vis, vis.centerX, Math.min(vis.width, MAP_WIDTH), insets.bottom, this.tab, (id) => this.onTab(id));
        this.viewH = this.tabBar.top + HUD.underBar - vis.y;

        // Фон за картой (на широких экранах коврик уже экрана).
        this.bg = this.add.rectangle(vis.centerX, vis.centerY, vis.width + 4, vis.height + 4, 0xffd3a8).setDepth(-20);

        const map = new MapView(this, {
            current: this.current,
            outfit: look,
            toys: player.toys,
            starsOf: (n) => this.starsOf(n),
            onTapLevel: (n) => this.onTapLevel(n)
        });
        this.map = map;
        map.setViewport(vis.y, this.viewH);
        this.createMapFooter(map);

        if (data.resized === true && data.scroll !== undefined)
        {
            map.setScroll(data.scroll);
        }
        else if (levelY(this.current) - map.layout.scrollBounds(this.viewH).max > this.viewH * 0.22)
        {
            // Начало карты: текущий узел и так хорошо виден у самого низа — показываем и название игры.
            map.setScroll(map.layout.scrollBounds(this.viewH).max);
        }
        else
        {
            map.jumpToLevel(this.current);
        }

        this.createHud(vis, insets.top, look);
        this.tour = null;
        this.tabBar.setNew(newPlaces(tourFacts(), this.hasTip));

        if (this.tab !== 'world')
        {
            this.onTab(this.tab, data.resized === true);
        }

        const visit = ++this.visit;

        if (settings.statsConsent === null)
        {
            // Сначала вопрос о статистике, потом рассказ о новинках.
            void askStatsConsent().then(() =>
            {
                if (visit === this.visit && this.scene.isActive())
                {
                    this.planTour(data);
                }
            });
        }
        else
        {
            this.planTour(data);
        }

        // Музыка мира текущего уровня (зазвучит после первого касания — так требует браузер).
        audio.music.play(map.worldOfLevel(this.current), 0);

        // Смена размера экрана (поворот, окно браузера) — пересобрать экран на том же месте карты.
        let resizeTimer: Phaser.Time.TimerEvent | null = null;
        const onResize = () =>
        {
            resizeTimer?.remove();
            resizeTimer = this.time.delayedCall(150, () => this.scene.restart({
                scroll: this.map?.scrollPos, tab: this.tab, resized: true, tour: this.tour ? { id: this.tour.id, step: this.tour.view.step } : undefined
            }));
        };
        this.scale.on(Phaser.Scale.Events.RESIZE, onResize);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
            this.map?.destroy();
            this.map = null;
            this.toastTween = null;
            this.tabBar = null;
            this.screen = null;
            this.tour = null;
        });

        if (import.meta.env.DEV)
        {
            Object.assign(window as unknown as Record<string, unknown>, { __map: { view: map, current: this.current, scene: this } });
        }

        this.updateHud();
    }

    override update (time: number, delta: number): void
    {
        if (!this.map)
        {
            return;
        }

        this.tabBar?.update(time);
        this.tour?.view.update(delta);

        if (this.screen)
        {
            this.screen.update(delta);

            return;
        }

        this.map.update(delta);
        this.updateHud();
    }

    // ---------- нижнее меню ----------

    /** «Назад» на телефоне: с вкладки — на карту; с карты идти некуда. */
    onBack (): boolean
    {
        if (backFromDialog())
        {
            return true;
        }

        if (this.tab === 'world')
        {
            return false;
        }

        this.tabBar?.select('world');

        return true;
    }

    /** Переключение вкладки: карта («Мир») или экран вкладки поверх неё. */
    private onTab (id: TabId, reopened = false): void
    {
        uiPressFeedback();
        this.tab = id;
        // Пришли по подсказке или сами — рассказ с карты закончен, дальше говорит сам экран.
        this.tour?.view.destroy();
        this.tour = null;
        this.screen?.destroy();
        this.screen = null;

        if (id === 'world' && this.mapLook !== this.currentMapLook())
        {
            // Мишку переодели или поставили игрушку — карта рисуется заново на том же месте.
            this.scene.restart({ scroll: this.map?.scrollPos, tab: 'world', resized: true });

            return;
        }

        this.screen = this.openScreen(id);

        if (this.screen)
        {
            const c = this.screen.container;
            c.setAlpha(0).setY(24);
            this.tweens.add({ targets: c, alpha: 1, y: 0, duration: 200, ease: 'Quad.easeOut' });
        }

        const onMap = id === 'world';
        [ this.chip, this.chipTitle, this.chipWorld, this.playButton, this.modeSwitch, this.toggles, this.about ].forEach((o) => o.setVisible(onMap));
        this.toastTween?.stop();
        this.toast.setAlpha(0);
        this.toCur.setVisible(onMap && this.toCurShown);

        if (id !== 'world' && !reopened)
        {
            analytics.track('tab_opened', { tab: id });
        }

        if (id !== 'world' && !reopened && !currentInvite())
        {
            const feature = tourOnOpen(id, tourFacts(), this.hasTip);

            if (feature)
            {
                settings.takeTip(seenTip(feature));
                this.startTour(feature, 1);
            }
        }

        this.tabBar?.setNew(newPlaces(tourFacts(), this.hasTip));
    }

    // ---------- обучение и новинки ----------

    private readonly hasTip = (tip: string): boolean => settings.hasTip(tip);

    /** Пришли на карту: если пора рассказать о новинке — ведём к ней (не больше одной за раз). */
    private planTour (data: MenuData): void
    {
        if (data.resized === true)
        {
            if (data.tour)
            {
                this.startTour(data.tour.id, data.tour.step);
            }

            return;
        }

        const lead = this.tab === 'world' ? nextLead(tourFacts(), this.hasTip) : null;

        if (lead)
        {
            this.time.delayedCall(TOUR_DELAY, () =>
            {
                // За это время игрок мог сам открыть вкладку или нажать «Играть».
                if (this.tab === 'world' && this.input.enabled)
                {
                    settings.takeTip(ledTip(lead));
                    this.startTour(lead, 0);
                }
            });
        }
    }

    private startTour (id: FeatureId, index: number): void
    {
        const steps = featureSteps(id);

        if (index >= steps.length)
        {
            return;
        }

        const look = heroLook(getLevel(this.current).hero);
        ensureHeroTextures(this, look);
        const bear = (): Phaser.Geom.Rectangle | null =>
        {
            // На экране «Персонаж» говорит сам мишка с экрана.
            const art = this.tab === 'hero' ? this.screen?.find('hero-bear') : null;

            return art ? Phaser.Geom.Rectangle.Inflate(boundsOf(art), -18, -60) : null;
        };
        this.tour = {
            id,
            view: new TourView(this, {
                steps,
                index,
                depth: TOUR_DEPTH,
                portrait: heroTextureKey(look, 'saved'),
                speaker: bear,
                onEnd: (how, step) =>
                {
                    this.tour = null;

                    // Вкладку пропустили с карты — наклейка «Новое» остаётся, рассказ ждёт внутри.
                    if (how === 'done' || step > 0)
                    {
                        settings.takeTip(seenTip(id));
                    }

                    analytics.track('tour_finished', { tour: id, how, step });
                }
            })
        };
    }

    private openScreen (id: TabId): TabScreen | null
    {
        const barY = this.vis.y + this.insetTop + HUD.top + HUD.barH / 2;
        const area: TabScreenArea = { vis: this.vis, barY, top: barY + HUD.barH / 2 + 24, bottom: this.tabBar?.top ?? this.vis.bottom, centerX: this.vis.centerX };
        const host: TabHost = { toast: (message) => this.showToast(message), refresh: () => this.refreshWallet() };

        switch (id)
        {
            case 'shop':
                return new ShopScreen(this, area, host);
            case 'hero':
                return new HeroScreen(this, area, host);
            case 'talents':
                return new TalentsScreen(this, area, host, this.current);
            case 'social':
                return new SocialScreen(this, area, host, (challenge) => this.startLevel(challenge.level, challenge));
            case 'world':
                return null;
        }
    }

    private currentMapLook (): string
    {
        return JSON.stringify([ player.worn, player.toys ]);
    }

    private refreshWallet (): void
    {
        this.wallet.setLabel(String(player.balance));
        this.tweens.killTweensOf(this.wallet);
        this.wallet.setScale(1.12);
        this.tweens.add({ targets: this.wallet, scale: 1, duration: 260, ease: 'Back.easeOut' });
    }

    // ---------- прогресс ----------

    /** Текущий уровень — первый непройденный открытый (ProgressStore). */
    private findCurrentLevel (): number
    {
        return Math.max(1, progress.currentLevel());
    }

    /** Звёзды уровня (0 — не пройден); считаются один раз. */
    private starsOf (n: number): number
    {
        let s = this.stars.get(n);

        if (s === undefined)
        {
            s = progress.starsOf(n, getLevel(n).timeLimitSec);
            this.stars.set(n, s);
        }

        return s;
    }

    private isUnlocked (n: number): boolean
    {
        return progress.isCompleted(n) || progress.isUnlocked(n);
    }

    // ---------- действия ----------

    private onTapLevel (n: number): void
    {
        if (this.isUnlocked(n))
        {
            uiPressFeedback();
            this.startLevel(n);

            return;
        }

        audio.sfx.invalid();
        haptics.invalid();
        this.map?.shakeNode(n);
        this.showToast(STRINGS.map.locked(n));
    }

    private startLevel (levelId: number, challenge?: Challenge): void
    {
        this.input.enabled = false;
        const data: LevelSceneData = { levelId, challenge };
        fadeTo(this, () => this.scene.start(SceneKeys.Level, data));
    }

    // ---------- низ карты: название ----------

    private createMapFooter (map: MapView): void
    {
        const cx = MAP_WIDTH / 2;
        const y1 = levelY(1);
        // Логотип: печать-лапка + «Лапкинс» + «Pawkins» (макет paw-logo.html, вариант А).
        const logo = makeLogoRow(this, cx, y1 + HUD.logoY, HUD.logoUnit);
        const tag = makeJellyPill(this, cx, y1 + HUD.tagY, STRINGS.title, {
            kind: 'water', faceHeight: 46, fontSize: 24
        });

        map.overlay.add([ logo, tag ]);
    }

    // ---------- HUD ----------

    private createHud (vis: Phaser.Geom.Rectangle, insetTop: number, outfit: HeroLook): void
    {
        const left = HUD.side;
        const right = MAP_WIDTH - HUD.side;
        const barY = vis.y + insetTop + HUD.top + HUD.barH / 2;

        // Затемнения у краёв: карта мягко уходит под HUD.
        this.topFade = this.add.image(vis.centerX, vis.y, TEX.mapFade).setOrigin(0.5, 0).setFlipY(true)
            .setDisplaySize(vis.width + 4, insetTop + HUD.topFadeH).setDepth(5);
        const barTop = this.tabBar?.top ?? vis.bottom;
        this.bottomFade = this.add.image(vis.centerX, barTop + HUD.underBar, TEX.mapFade).setOrigin(0.5, 1)
            .setDisplaySize(vis.width + 4, HUD.underBar + HUD.bottomFadeH).setDepth(5);

        // Кошелёк: звёзды, которые можно потратить (заработанные на уровнях при этом остаются на карте).
        const digits = String(player.balance).length;
        const pill = makeJellyPill(this, 0, barY, String(player.balance), { kind: 'cream', faceHeight: HUD.barH, fontSize: 40, width: Math.max(150, 88 + digits * 24) });
        pill.setX(left + pill.pillWidth / 2).setDepth(HUD.topDepth).setName('stars-total');
        const star = this.add.image(-pill.pillWidth / 2 + 32, 0, TEX.mapStar).setScale(0.95);
        pill.label.setX(21);
        pill.add(star);
        this.wallet = pill;

        // Выключатели (звук, музыка, вибрация, тряска и вспышки), правый — у края.
        this.toggles = makeSettingsToggles(this, right - HUD.barH / 2 - HUD.toggleGap * (settingKeys().length - 1) / 2, barY, {
            size: HUD.barH, gap: HUD.toggleGap, onKind: 'cream', offKind: 'muted'
        }).setDepth(HUD.topDepth);

        // Плашка главы (меняется при прокрутке).
        this.chipY = barY + HUD.barH / 2 + 14 + HUD.chapterGap + HUD.chapterH / 2;
        this.chip = this.add.graphics().setDepth(10);
        this.chipTitle = this.add.text(left + 62, this.chipY, '', {
            fontFamily: FONT_HEAVY, fontSize: '28px', fontStyle: '900', color: CREAM_CSS
        }).setOrigin(0, 0.5).setDepth(10);
        this.chipWorld = this.add.text(0, this.chipY + 1, '', {
            fontFamily: FONT_FAMILY, fontSize: '25px', fontStyle: 'bold', color: CREAM_CSS
        }).setOrigin(0, 0.5).setAlpha(0.8).setDepth(10);

        // Шестерёнка — под выключателями, у правого края.
        this.about = new JellyPill(this, right - HUD.aboutSize / 2, this.chipY, '', {
            kind: 'cream', width: HUD.aboutSize, faceHeight: HUD.aboutSize, name: 'btn-about'
        }).setDepth(10);
        const gear = this.drawGear();
        this.about.add(gear);
        this.bindPress(this.about, [ gear ], () =>
        {
            uiPressFeedback();
            openAbout();
        });

        // «Играть»: номер уровня и образ Лапкинса.
        const playY = barTop - HUD.playBottom - HUD.playH / 2 - 14;
        this.createPlayButton(MAP_WIDTH / 2, playY, STRINGS.map.playSub(this.current, STRINGS.outfit[outfit]));

        // Сложность: три режима всегда на виду; при выборе — короткое пояснение.
        const modeY = playY - HUD.playH / 2 - HUD.modeGap - SWITCH.height / 2;
        this.modeSwitch = new DifficultySwitch(this, MAP_WIDTH / 2, modeY, (mode) => this.showToast(STRINGS.mode[mode].hint)).setDepth(10);

        // «К текущему»: появляется, когда текущий узел ушёл с экрана.
        const toCurY = modeY - SWITCH.height / 2 - HUD.toCurAbovePlay - HUD.toCurSize / 2;
        this.toCur = new JellyPill(this, right - HUD.toCurSize / 2, toCurY, '', {
            kind: 'cream', width: HUD.toCurSize, faceHeight: HUD.toCurSize, name: 'btn-to-current'
        }).setDepth(10);
        this.toCurArrow = this.add.image(0, 0, TEX.mapArrow).setScale(1.05);
        this.toCur.add(this.toCurArrow);
        this.toCur.setVisible(false).setScale(0.6).setAlpha(0);
        this.bindPress(this.toCur, [ this.toCurArrow ], () =>
        {
            uiPressFeedback();
            this.map?.glideToLevel(this.current);
        });

        // Всплывающая подсказка («Уровень N пока закрыт»).
        this.toastBg = this.add.graphics();
        this.toastText = this.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontSize: '28px', fontStyle: 'bold', color: CREAM_CSS }).setOrigin(0.5);
        this.toast = this.add.container(MAP_WIDTH / 2, this.chipY + 110, [ this.toastBg, this.toastText ]).setDepth(HUD.topDepth + 1).setAlpha(0);
    }

    private drawGear (): Phaser.GameObjects.Graphics
    {
        const g = this.add.graphics();
        g.fillStyle(STYLE_COLORS.ink, 1);

        for (let i = 0; i < 8; i++)
        {
            const a = i * Math.PI / 4;
            g.fillCircle(Math.cos(a) * 19, Math.sin(a) * 19, 6);
        }

        g.lineStyle(10, STYLE_COLORS.ink, 1);
        g.strokeCircle(0, 0, 13);

        return g;
    }

    private createPlayButton (x: number, y: number, sub: string): void
    {
        const button = new JellyPill(this, x, y, STRINGS.play, {
            kind: 'mint', width: HUD.playW, faceHeight: HUD.playH, fontSize: 60, name: 'btn-play'
        }).setDepth(10);
        this.playButton = button;
        button.label.setY(-14);
        const subText = makeHeavyText(this, 0, 38, sub, 26, STYLE_COLORS.inkCss).setAlpha(0.85);
        button.add(subText);
        this.bindPress(button, [ subText ], () =>
        {
            uiPressFeedback();
            this.startLevel(this.current);
        }, -14);
    }

    /** Кнопка-желе с дополнительными подписями: просадка лица вместе с ними, срабатывает на отпускание. */
    private bindPress (button: JellyPill, extra: Phaser.GameObjects.Components.Transform[], onClick: () => void, labelY = 1): void
    {
        const rest = extra.map((o) => o.y);
        const press = (on: boolean) =>
        {
            button.press(on ? 1 : 0);
            button.label.setY(labelY + (on ? button.thickness * 0.8 : 0));
            extra.forEach((o, i) => o.setY(rest[i] + (on ? button.thickness * 0.8 : 0)));
        };
        let down = false;

        button.setInteractive({
            hitArea: new Phaser.Geom.Rectangle(0, button.thickness / 2, button.pillWidth, button.faceHeight + button.thickness),
            hitAreaCallback: Phaser.Geom.Rectangle.Contains,
            useHandCursor: true
        });
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
        {
            down = true;
            press(true);
        });
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
        {
            down = false;
            press(false);
        });
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
        {
            press(false);

            if (down)
            {
                down = false;
                onClick();
            }
        });
    }

    /** Плашка главы, затемнения и фон — по главе посередине экрана; «к текущему» — по месту текущего узла. */
    private updateHud (): void
    {
        const map = this.map;

        if (!map)
        {
            return;
        }

        const ch = map.chapterAtView(0.55);

        if (ch !== this.shownChapter)
        {
            this.shownChapter = ch;
            this.drawChip(ch);
        }

        // Верхнее затемнение — по главе у верха экрана, нижнее — у низа.
        const topWorld = worldOfChapter(map.chapterAtView(0.1));
        const bottomWorld = worldOfChapter(map.chapterAtView(0.9));
        this.tintFade(this.topFade, topWorld, 0.85);
        this.tintFade(this.bottomFade, bottomWorld, 1);
        const bgColor = Phaser.Display.Color.HexStringToColor(MAT[worldOfChapter(ch)].a).color;

        if (this.bg.fillColor !== bgColor)
        {
            this.bg.setFillStyle(bgColor);
        }

        const cy = map.screenY(levelY(this.current)) - this.viewTop;
        const off = cy < HUD.offscreen || cy > this.viewH - HUD.offscreen * 1.6;

        if (off !== this.toCurShown)
        {
            this.toCurShown = off;
            this.tweens.killTweensOf(this.toCur);

            if (off)
            {
                this.toCur.setVisible(true);
            }

            this.tweens.add({
                targets: this.toCur,
                alpha: off ? 1 : 0,
                scale: off ? 1 : 0.6,
                duration: 200,
                ease: off ? 'Back.easeOut' : 'Quad.easeIn',
                onComplete: () => this.toCur.setVisible(off)
            });
        }

        this.toCurArrow.setAngle(cy > this.viewH / 2 ? 180 : 0);
    }

    private tintFade (img: Phaser.GameObjects.Image, world: MapWorld, alpha: number): void
    {
        const c = WORLD_HUD[world];

        if (img.tintTopLeft !== c.fade)
        {
            img.setTint(c.fade);
        }

        img.setAlpha(alpha * c.fadeAlpha);
    }

    private drawChip (ch: number): void
    {
        const info = chapterLabel(ch);
        const c = WORLD_HUD[info.worldId];
        this.chipTitle.setText(info.title);
        this.chipWorld.setText(info.world).setX(this.chipTitle.x + this.chipTitle.width + 14);
        const x = HUD.side;
        const w = this.chipWorld.x + this.chipWorld.width + 24 - x;
        const h = HUD.chapterH;
        const y = this.chipY - h / 2;
        const g = this.chip;
        g.clear();
        g.fillStyle(c.chipDark, 1);
        g.fillRoundedRect(x, y + 7, w, h, 22);
        g.fillStyle(c.chip, 1);
        g.fillRoundedRect(x, y, w, h, 22);
        g.fillStyle(0xffffff, 0.18);
        g.fillCircle(x + 32, this.chipY, 17);
        g.fillStyle(c.dot, 1);
        g.fillCircle(x + 32, this.chipY, 12);
    }

    private showToast (message: string): void
    {
        this.toastText.setText(message);
        const w = this.toastText.width + 56;
        const h = 64;
        this.toastBg.clear();
        this.toastBg.fillStyle(STYLE_COLORS.ink, 0.94);
        this.toastBg.fillRoundedRect(-w / 2, -h / 2, w, h, 24);
        this.toastTween?.stop();
        this.toast.setAlpha(0).setY(this.chipY + 96);
        this.toastTween = this.tweens.chain({
            targets: this.toast,
            tweens: [
                { alpha: 1, y: this.chipY + 110, duration: 200, ease: 'Quad.easeOut' },
                { alpha: 0, duration: 250, delay: 1300 }
            ]
        });
    }
}

