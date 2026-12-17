import type { WorldId } from '../../core/chapters';
import type { HazardKind } from '../../core/hazards';
import type { ThreatType } from '../../core/level';
import type { SurpriseKind } from '../../core/surprises';
import type { AudioEngine } from './AudioEngine';
import { cascadeSemitones, midiToHz, pickVariant, randomDetune, semitoneRatio } from './tuning';

/** Гласные «тарабарщины» мишки: две форманты (Гц). Звучит как речь, но без слов. */
const VOWELS = {
    a: [ 800, 1200 ],
    o: [ 500, 900 ],
    u: [ 340, 720 ],
    i: [ 300, 2300 ],
    e: [ 460, 1850 ]
} as const;

type Vowel = keyof typeof VOWELS;

/** Реплика мишки: «ой-ой» (паника), «фух» (облегчение), «ура»-радость. */
export type HeroVoice = 'panic' | 'phew' | 'cheer';

/** Базовая нота «чпока» матча (MIDI): до второй октавы; каскад поднимает её по пентатонике. */
const MATCH_BASE_MIDI = 72;
const MATCH_VARIANTS = 4;

/**
 * Синтезированные звуковые эффекты. Каждый метод — «рецепт» из осцилляторов, шума, фильтров и огибающих.
 * Громкости (gain) и частоты подбираются на слух; все звуки короткие и негромкие.
 */
export class Sfx
{
    private readonly e: AudioEngine;
    private lastMatchVariant = -1;
    private readonly rng: () => number;

    constructor (engine: AudioEngine, rng: () => number = Math.random)
    {
        this.e = engine;
        this.rng = rng;
    }

    /** Выбор фишки: короткий светлый «тик». */
    select (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.tone({ type: 'sine', freq: 1250, freqEnd: 1500, dur: 0.05, gain: 0.12 });
        this.e.tone({ type: 'triangle', freq: 2500, dur: 0.025, gain: 0.04 });
    }

    /** Обмен: шумовой «вжух» снизу вверх и мягкое скольжение тона. */
    swap (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.noise({ dur: 0.14, gain: 0.16, attack: 0.03, filter: { type: 'bandpass', freq: 500, freqEnd: 2600, q: 1.4 } });
        this.e.tone({ type: 'sine', freq: 330, freqEnd: 520, dur: 0.12, gain: 0.06, attack: 0.02 });
    }

    /** Недопустимый обмен: мягкое двойное «бонк» (второе — ниже); delay — когда фишки встретились, с. */
    invalid (delay = 0): void
    {
        if (!this.ok())
        {
            return;
        }

        for (const [ i, f ] of [ 240, 190 ].entries())
        {
            const at = delay + i * 0.12;
            this.e.tone({ type: 'triangle', freq: f * 1.25, freqEnd: f, at, dur: 0.13, gain: 0.2, filter: { type: 'lowpass', freq: 900 } });
            this.e.tone({ type: 'sine', freq: f / 2, at, dur: 0.1, gain: 0.12 });
        }
    }

    /**
     * Матч: «чпок» с тоном по шагу каскада (по ступени мажорной пентатоники за шаг, с потолком),
     * одна из нескольких вариаций тембра наугад и расстройка ±3.5% — повторы не звучат одинаково.
     * strength 0..1 — громче и ярче на поздних шагах.
     */
    match (step: number, strength = 0): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck();
        const f = midiToHz(MATCH_BASE_MIDI) * semitoneRatio(cascadeSemitones(step)) * randomDetune(this.rng, 0.035);
        const v = pickVariant(MATCH_VARIANTS, this.lastMatchVariant, this.rng);
        const g = 0.2 + 0.08 * strength;
        this.lastMatchVariant = v;

        switch (v)
        {
            case 0:
                // Пузырёк: тон быстро «подпрыгивает» к ноте, обертон октавой выше.
                this.e.tone({ type: 'sine', freq: f * 0.6, freqEnd: f, dur: 0.16, gain: g });
                this.e.tone({ type: 'sine', freq: f * 2, dur: 0.08, gain: g * 0.25 });
                break;
            case 1:
                // Щипок: треугольник через закрывающийся фильтр.
                this.e.tone({ type: 'triangle', freq: f, dur: 0.2, gain: g * 1.1, filter: { type: 'lowpass', freq: f * 6, freqEnd: f * 1.5 } });
                break;
            case 2:
                // Мармеладный «квадрат» с мягким фильтром.
                this.e.tone({ type: 'square', freq: f, freqEnd: f * 1.04, dur: 0.14, gain: g * 0.5, filter: { type: 'lowpass', freq: f * 3, freqEnd: f, q: 4 } });
                break;
            default:
                // Колокольчик (FM).
                this.e.tone({ type: 'sine', freq: f, dur: 0.28, gain: g * 0.9, fm: { ratio: 3.5, index: 1.6 } });
        }

        // Щелчок-«чпок» в начале.
        this.e.noise({ dur: 0.03, gain: 0.07 + 0.05 * strength, filter: { type: 'highpass', freq: 2500 } });

        // Поздние шаги каскада: искорка октавой выше.
        if (strength > 0.3)
        {
            this.e.tone({ type: 'sine', freq: f * 2, at: 0.05, dur: 0.12, gain: 0.06 * strength, fm: { ratio: 2, index: 0.8 } });
        }
    }

    /** Луч линии: «вжиу» с пилой через фильтр и шипение. */
    lineZap (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.4);
        this.e.tone({ type: 'sawtooth', freq: 260, freqEnd: 2200, dur: 0.26, gain: 0.13, filter: { type: 'lowpass', freq: 1200, freqEnd: 5000, q: 6 } });
        this.e.tone({ type: 'sine', freq: 1800, freqEnd: 600, at: 0.12, dur: 0.22, gain: 0.07 });
        this.e.noise({ dur: 0.35, gain: 0.12, attack: 0.02, filter: { type: 'highpass', freq: 3000, freqEnd: 6000 } });
    }

    /** Бомба цвета: глухой «бум», шумовой взрыв и звёздочки сверху. */
    bomb (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.3);
        this.e.tone({ type: 'sine', freq: 150, freqEnd: 38, dur: 0.5, gain: 0.5 });
        this.e.tone({ type: 'triangle', freq: 90, freqEnd: 45, dur: 0.3, gain: 0.25 });
        this.e.noise({ dur: 0.6, gain: 0.3, filter: { type: 'lowpass', freq: 2400, freqEnd: 200 } });

        [ 0, 4, 7, 12 ].forEach((s, i) =>
        {
            this.e.tone({ type: 'sine', freq: midiToHz(84 + s), at: 0.08 + i * 0.05, dur: 0.2, gain: 0.06, fm: { ratio: 3, index: 1 } });
        });
    }

    /**
     * Ответ мишки на сбор фишек — свой звук у каждой сцены выживания (синхронно с анимацией, ACTION_MS 900):
     * вода — насос «пшшш-пшшш», лава — плеск ведра и пар, космос — скотч «тррр-шлёп», пустыня — лопата
     * «шурх», джунгли — свист раскачки, мороз — полено в костёр.
     */
    relief (threat: ThreatType): void
    {
        if (!this.ok())
        {
            return;
        }

        const e = this.e;

        switch (threat)
        {
            case 'lava':
            case 'fire':
                // Плеск ведра (≈0.27 с — вода долетает) и долгое шипение пара.
                e.noise({ at: 0.27, dur: 0.16, gain: 0.16, attack: 0.01, filter: { type: 'lowpass', freq: 1800, freqEnd: 300, q: 0.8 } });
                e.tone({ type: 'sine', freq: 300, freqEnd: 110, at: 0.27, dur: 0.12, gain: 0.12 });
                e.noise({ at: 0.35, dur: 0.9, gain: 0.1, attack: 0.06, filter: { type: 'highpass', freq: 3000, freqEnd: 5200, q: 0.7 } });

                return;

            case 'air':
                // Скотч: треск отрываемой ленты, затем «шлёп» лапкой (≈0.45 с).
                for (let i = 0; i < 12; i++)
                {
                    e.noise({ at: i * 0.024, dur: 0.012, gain: 0.12, filter: { type: 'bandpass', freq: 2200 + i * 100, q: 2.5 } });
                }

                e.noise({ at: 0.45, dur: 0.09, gain: 0.2, attack: 0.004, filter: { type: 'lowpass', freq: 900, freqEnd: 200, q: 0.7 } });
                e.tone({ type: 'sine', freq: 160, freqEnd: 70, at: 0.45, dur: 0.1, gain: 0.2 });

                return;

            case 'sand':
                // Лопата: «шурх» штыка в песке, «шшух» — ком летит (≈0.54 с), шорох песчинок.
                e.noise({ dur: 0.16, gain: 0.14, attack: 0.03, filter: { type: 'bandpass', freq: 700, freqEnd: 1300, q: 1.4 } });
                e.tone({ type: 'triangle', freq: 900, freqEnd: 600, at: 0.02, dur: 0.06, gain: 0.04 });
                e.noise({ at: 0.5, dur: 0.34, gain: 0.11, attack: 0.1, filter: { type: 'bandpass', freq: 1600, freqEnd: 700, q: 0.9 } });

                for (let i = 0; i < 5; i++)
                {
                    e.noise({ at: 0.8 + i * 0.04 + this.rng() * 0.02, dur: 0.05, gain: 0.04, filter: { type: 'highpass', freq: 4000, freqEnd: 6000 } });
                }

                return;

            case 'vines':
                // Раскачка: свист воздуха «ууух» и скрип лианы.
                e.noise({ dur: 0.55, gain: 0.13, attack: 0.25, filter: { type: 'bandpass', freq: 350, freqEnd: 1400, q: 1.6 } });
                e.tone({ type: 'sawtooth', freq: 240, freqEnd: 170, dur: 0.18, gain: 0.03, filter: { type: 'lowpass', freq: 1800 } });
                e.tone({ type: 'triangle', freq: 330, freqEnd: 520, at: 0.05, dur: 0.22, gain: 0.07 });

                return;

            case 'snow':
            case 'freeze':
                // Полено падает в костёр (≈0.31 с): глухой «бум», «вуух» пламени и треск угольков.
                e.tone({ type: 'sine', freq: 120, freqEnd: 55, at: 0.31, dur: 0.16, gain: 0.22 });
                e.noise({ at: 0.34, dur: 0.6, gain: 0.11, attack: 0.2, filter: { type: 'lowpass', freq: 300, freqEnd: 2400, q: 0.8 } });

                for (let i = 0; i < 8; i++)
                {
                    e.noise({ at: 0.45 + this.rng() * 0.7, dur: 0.025, gain: 0.09, filter: { type: 'highpass', freq: 2500, freqEnd: 3500 } });
                }

                return;

            default:
                // Вода (и «crush»): два качка насосом «ПШШ-ПШШ» — ручка идёт вниз на 0,02 и 0,47 с (как в
                // анимации), громкое шипение воздуха (как пар у лавы), глухой удар поршня; круг скрипнул.
                for (let i = 0; i < 2; i++)
                {
                    const at = 0.02 + i * 0.45;
                    e.noise({ at, dur: 0.34, gain: 0.2, attack: 0.02, filter: { type: 'highpass', freq: 2200, freqEnd: 4600, q: 0.7 } });
                    e.noise({ at, dur: 0.22, gain: 0.1, attack: 0.02, filter: { type: 'bandpass', freq: 1100, freqEnd: 1800, q: 1 } });
                    e.tone({ type: 'sine', freq: 140, freqEnd: 70, at: at + 0.2, dur: 0.08, gain: 0.14 });
                }

                e.tone({ type: 'triangle', freq: 520, freqEnd: 760, at: 0.8, dur: 0.12, gain: 0.08 });
        }
    }

    /** Вход в панику: короткая смешная «сирена» (два тона попеременно). */
    panicAlarm (): void
    {
        if (!this.ok())
        {
            return;
        }

        for (let i = 0; i < 4; i++)
        {
            this.e.tone({ type: 'square', freq: i % 2 ? 660 : 880, at: i * 0.09, dur: 0.08, gain: 0.06, filter: { type: 'lowpass', freq: 2200 } });
        }
    }

    /** Голос мишки: тарабарщина из слогов-формант, без слов. */
    hero (kind: HeroVoice): void
    {
        if (!this.ok())
        {
            return;
        }

        if (kind === 'panic')
        {
            // «Ой-ой»: два высоких слога, второй выше.
            this.syllable('o', 'i', 300, 360, 0, 0.13, 0.16);
            this.syllable('o', 'i', 360, 430, 0.17, 0.15, 0.16);
        }
        else if (kind === 'phew')
        {
            // «Фух»: выдох шумом, затем низкий опускающийся «у».
            this.e.noise({ dur: 0.16, gain: 0.08, attack: 0.03, filter: { type: 'bandpass', freq: 1500, q: 1.2 } });
            this.syllable('u', 'u', 220, 160, 0.1, 0.3, 0.13);
        }
        else
        {
            // Радость: три восходящих слога.
            this.syllable('u', 'a', 240, 300, 0, 0.1, 0.14);
            this.syllable('a', 'a', 300, 340, 0.12, 0.1, 0.14);
            this.syllable('e', 'i', 360, 460, 0.24, 0.22, 0.15);
        }
    }

    /** Победа: мажорное арпеджио и аккорд-колокольчик. */
    winJingle (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.2);
        const notes = [ 72, 76, 79, 84, 88 ];
        notes.forEach((m, i) =>
        {
            this.e.tone({ type: 'triangle', freq: midiToHz(m), at: i * 0.09, dur: 0.22, gain: 0.16 });
        });
        [ 72, 76, 79, 84 ].forEach((m) =>
        {
            this.e.tone({ type: 'sine', freq: midiToHz(m), at: 0.5, dur: 0.9, gain: 0.08, attack: 0.02, fm: { ratio: 2, index: 0.6 } });
        });
    }

    /** Смешное поражение: «уа-уа-уа-уааа» тромбоном (пила через фильтр, на последней ноте — вибрато). */
    loseWah (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.2);
        const notes = [ 67, 66, 65 ];
        notes.forEach((m, i) =>
        {
            this.e.tone({ type: 'sawtooth', freq: midiToHz(m - 12), at: i * 0.32, dur: 0.28, gain: 0.13, attack: 0.04, filter: { type: 'lowpass', freq: 500, freqEnd: 1400, q: 3 } });
        });
        this.e.tone({
            type: 'sawtooth', freq: midiToHz(64 - 12), freqEnd: midiToHz(62 - 12), at: 0.96, dur: 0.9, gain: 0.14, attack: 0.05,
            filter: { type: 'lowpass', freq: 1300, freqEnd: 350, q: 3 }, vibrato: { rate: 6, depth: 6 }
        });
    }

    /** На поле появился сюрприз: бонус — светлый «динь», шалость — хитрое «ту-дум». */
    surprise (kind: SurpriseKind): void
    {
        if (!this.ok())
        {
            return;
        }

        if (kind === 'helper' || kind === 'rainbow')
        {
            [ 76, 83, 88 ].forEach((m, i) => this.e.tone({ type: 'sine', freq: midiToHz(m), at: i * 0.07, dur: 0.22, gain: 0.08, fm: { ratio: 2, index: 0.6 } }));

            return;
        }

        this.e.tone({ type: 'triangle', freq: 220, freqEnd: 196, dur: 0.14, gain: 0.14 });
        this.e.tone({ type: 'triangle', freq: 165, freqEnd: 185, at: 0.15, dur: 0.2, gain: 0.14, vibrato: { rate: 9, depth: 8 } });
    }

    /** Протечка лопнула: «плюх» и брызги. */
    leakSpill (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.tone({ type: 'sine', freq: 520, freqEnd: 130, dur: 0.22, gain: 0.2 });
        this.e.noise({ at: 0.04, dur: 0.4, gain: 0.16, attack: 0.02, filter: { type: 'bandpass', freq: 1800, freqEnd: 600, q: 1 } });
        [ 0.16, 0.27, 0.4 ].forEach((at, i) => this.e.tone({ type: 'sine', freq: 420 + i * 130, freqEnd: 760 + i * 130, at, dur: 0.07, gain: 0.08 }));
    }

    /**
     * Беда на поле: beaten — игрок отбился («плюх», «пшш», лёд звякнул, скотч на дыру), burn — ожог лавой,
     * take — водопад унёс / дыра втянула фишку, recolor — лава булькнула. Новая беда — свой рецепт в switch.
     */
    hazard (event: 'beaten' | 'burn' | 'take' | 'recolor', kind: HazardKind): void
    {
        if (!this.ok())
        {
            return;
        }

        if (event === 'burn')
        {
            this.e.noise({ dur: 0.18, gain: 0.14, filter: { type: 'highpass', freq: 3200 } });
            this.e.tone({ type: 'triangle', freq: 660, freqEnd: 880, at: 0.02, dur: 0.1, gain: 0.1 });
            this.e.tone({ type: 'triangle', freq: 880, freqEnd: 520, at: 0.12, dur: 0.14, gain: 0.08 });

            return;
        }

        if (event === 'recolor')
        {
            [ 0, 0.12 ].forEach((at, i) => this.e.tone({ type: 'sine', freq: 150 + i * 40, freqEnd: 320 + i * 60, at, dur: 0.09, gain: 0.08 }));

            return;
        }

        if (event === 'take')
        {
            if (kind === 'hole')
            {
                this.e.tone({ type: 'sine', freq: 700, freqEnd: 120, dur: 0.45, gain: 0.12, vibrato: { rate: 14, depth: 30 } });
            }
            else
            {
                this.e.noise({ dur: 0.35, gain: 0.09, filter: { type: 'bandpass', freq: 900, freqEnd: 400, q: 1 } });
                this.e.tone({ type: 'sine', freq: 360, freqEnd: 180, at: 0.12, dur: 0.16, gain: 0.08 });
            }

            return;
        }

        switch (kind)
        {
            case 'lava':
                this.e.noise({ dur: 0.5, gain: 0.16, attack: 0.01, filter: { type: 'highpass', freq: 2600, freqEnd: 5200 } });
                break;
            case 'ice':
                [ 0, 0.05, 0.11 ].forEach((at, i) => this.e.tone({ type: 'triangle', freq: 2200 - i * 260, freqEnd: 1700 - i * 200, at, dur: 0.09, gain: 0.08 }));
                this.e.noise({ dur: 0.12, gain: 0.1, filter: { type: 'highpass', freq: 4000 } });
                break;
            case 'hole':
                this.e.noise({ dur: 0.22, gain: 0.12, filter: { type: 'bandpass', freq: 2400, freqEnd: 1200, q: 3 } });
                this.e.tone({ type: 'sine', freq: 180, freqEnd: 90, at: 0.22, dur: 0.1, gain: 0.2 });
                break;
            default:
                this.e.tone({ type: 'sine', freq: 420, freqEnd: 140, dur: 0.2, gain: 0.18 });
                this.e.noise({ at: 0.03, dur: 0.3, gain: 0.12, filter: { type: 'bandpass', freq: 1500, freqEnd: 500, q: 1 } });
        }
    }

    /** Липучка: free — «чпок» отлипла, иначе резиновый «бдыньк». */
    sticky (free = false): void
    {
        if (!this.ok())
        {
            return;
        }

        if (free)
        {
            this.e.tone({ type: 'sine', freq: 300, freqEnd: 900, dur: 0.1, gain: 0.18 });
            this.e.noise({ at: 0.06, dur: 0.04, gain: 0.12, filter: { type: 'highpass', freq: 2200 } });

            return;
        }

        this.e.tone({ type: 'triangle', freq: 180, freqEnd: 320, dur: 0.12, gain: 0.16 });
        this.e.tone({ type: 'triangle', freq: 300, freqEnd: 170, at: 0.12, dur: 0.26, gain: 0.14, vibrato: { rate: 18, depth: 26 } });
    }

    /** Хулиган хихикает: два коротких «хи». */
    bully (): void
    {
        if (!this.ok())
        {
            return;
        }

        [ 0, 0.13, 0.24 ].forEach((at, i) => this.e.tone({
            type: 'sawtooth', freq: 620 - i * 50, freqEnd: 760 - i * 50, at, dur: 0.08, gain: 0.07, filter: { type: 'bandpass', freq: 2100, q: 2 }
        }));
    }

    /** Помощник мира: смерч и гудок подлодки, пёсик, пылесос, иглу, вертолётик, пришелец. */
    helper (world: WorldId): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.6);
        const tone = (at: number, dur: number, type: OscillatorType, freq: number, freqEnd: number, gain: number): boolean => this.e.tone({ at, dur, type, freq, freqEnd, gain });

        if (world === 'water' || world === 'snow')
        {
            // Смерч-волчок.
            this.e.noise({ dur: 0.85, gain: 0.3, attack: 0.35, filter: { type: 'bandpass', freq: 300, freqEnd: 1900, q: 2.2 } });

            for (let i = 0; i < 6; i++)
            {
                tone(i * 0.12, 0.12, 'triangle', 330 + i * 90, 520 + i * 110, 0.06);
            }
        }

        switch (world)
        {
            case 'water':
                [ 0.95, 1.6 ].forEach((at) => tone(at, 0.5, 'sine', 940, 900, 0.12));

                for (let i = 0; i < 8; i++)
                {
                    tone(1.1 + i * 0.16, 0.07, 'sine', 300 + (i % 3) * 120, 640 + (i % 3) * 120, 0.07);
                }
                break;
            case 'snow':
                for (let i = 0; i < 5; i++)
                {
                    this.e.noise({ at: 0.5 + i * 0.09, dur: 0.06, gain: 0.3, filter: { type: 'lowpass', freq: 1400, freqEnd: 500 } });
                }

                [ 1047, 1319, 1568 ].forEach((f, i) => tone(1.05 + i * 0.1, 0.6, 'sine', f, f, 0.06));
                break;
            case 'vines':
                for (let i = 0; i < 20; i++)
                {
                    this.e.noise({ at: i * 0.11, dur: 0.07, gain: 0.3 * Math.min(1, i / 5, (20 - i) / 6), attack: 0.01, filter: { type: 'lowpass', freq: 420, freqEnd: 160 } });
                }
                break;
            case 'sand':
                this.e.noise({ at: 0.6, dur: 3.6, gain: 0.16, attack: 0.5, filter: { type: 'bandpass', freq: 700, freqEnd: 1250, q: 1.4 } });
                tone(0.6, 3.4, 'sawtooth', 120, 190, 0.025);
                break;
            case 'air':
                tone(0, 0.8, 'sine', 420, 1100, 0.08);
                tone(0.9, 0.5, 'sine', 2400, 500, 0.1);
                this.e.noise({ at: 0.9, dur: 0.08, gain: 0.2, filter: { type: 'highpass', freq: 4000, freqEnd: 6000 } });
                break;
            case 'lava':
                [ 0.35, 0.6 ].forEach((at) =>
                {
                    tone(at, 0.1, 'sawtooth', 520, 260, 0.09);
                    this.e.noise({ at, dur: 0.07, gain: 0.18, attack: 0.01, filter: { type: 'bandpass', freq: 1200, freqEnd: 700 } });
                });
                this.e.noise({ at: 1.05, dur: 3.3, gain: 0.12, attack: 0.3, filter: { type: 'highpass', freq: 3200, freqEnd: 5200 } });
                break;
        }
    }

    /** Радужный бриллиант: сияющая гамма вверх и россыпь. */
    gem (): void
    {
        if (!this.ok())
        {
            return;
        }

        [ 523, 659, 784, 988, 1175, 1568 ].forEach((f, i) => this.e.tone({ type: 'triangle', freq: f, at: 0.25 + i * 0.09, dur: 0.5, gain: 0.08 }));

        for (let i = 0; i < 10; i++)
        {
            this.e.tone({ type: 'sine', freq: 1200 + i * 90, at: 0.8 + i * 0.1, dur: 0.12, gain: 0.03 });
        }
    }

    /** Шкала супер-приёма заполнилась: мягкий «дзынь» вверх с электрическим потрескиванием. */
    superReady (): void
    {
        if (!this.ok())
        {
            return;
        }

        [ 79, 84, 88, 91 ].forEach((m, i) =>
        {
            this.e.tone({ type: 'sine', freq: midiToHz(m), at: i * 0.06, dur: 0.26, gain: 0.07, fm: { ratio: 2, index: 0.5 } });
        });
        this.e.noise({ at: 0.05, dur: 0.22, gain: 0.04, attack: 0.02, filter: { type: 'highpass', freq: 5000, freqEnd: 8000 } });
    }

    /** Нажали полную лапку: режим выбора цвета — «заряжающийся» гул вверх (cancel — вниз). */
    superArm (cancel = false): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.tone({ type: 'sawtooth', freq: cancel ? 900 : 300, freqEnd: cancel ? 300 : 900, dur: 0.18, gain: 0.05, filter: { type: 'lowpass', freq: 1800, q: 4 } });
        this.e.tone({ type: 'sine', freq: cancel ? 880 : 660, freqEnd: cancel ? 520 : 1320, dur: 0.14, gain: 0.08 });
    }

    /** Одна молния: короткий сухой треск (i — номер, тон чуть гуляет). */
    superBolt (i: number): void
    {
        if (!this.ok())
        {
            return;
        }

        const f = 2400 + ((i * 523) % 1600);
        this.e.noise({ dur: 0.07, gain: 0.09, filter: { type: 'bandpass', freq: f, freqEnd: f * 0.6, q: 2 } });
        this.e.tone({ type: 'square', freq: 1600 + (i % 4) * 180, freqEnd: 300, dur: 0.05, gain: 0.025 });
    }

    /** Удар всех молний: хлёсткий разряд и раскат грома (низкий гул шумом), музыка приглушается. */
    superThunder (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.duck(0.25);
        this.e.noise({ dur: 0.18, gain: 0.22, filter: { type: 'highpass', freq: 2500, freqEnd: 900 } });
        this.e.tone({ type: 'sawtooth', freq: 1800, freqEnd: 90, dur: 0.3, gain: 0.08, filter: { type: 'lowpass', freq: 4000, freqEnd: 400, q: 2 } });
        this.e.tone({ type: 'sine', freq: 90, freqEnd: 34, at: 0.04, dur: 1.1, gain: 0.42, attack: 0.02 });
        this.e.noise({ at: 0.05, dur: 1.3, gain: 0.26, attack: 0.08, filter: { type: 'lowpass', freq: 700, freqEnd: 120 } });
    }

    /** Кнопка интерфейса: мягкий «чпок». */
    click (): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.tone({ type: 'sine', freq: 720, freqEnd: 380, dur: 0.06, gain: 0.16 });
        this.e.noise({ dur: 0.02, gain: 0.04, filter: { type: 'highpass', freq: 3000 } });
    }

    /** Подсчёт оставшегося времени на экране результата: лёгкий счётчик с растущим тоном (k 0..1). */
    countTick (k: number): void
    {
        if (!this.ok())
        {
            return;
        }

        this.e.tone({ type: 'triangle', freq: 900 + 700 * k, dur: 0.035, gain: 0.07 });
    }

    // ---------- служебное ----------

    private ok (): boolean
    {
        return this.e.canPlaySfx;
    }

    /**
     * Слог: «голосовая» пила (тон from → to) через две полосовые форманты, гласная v1 переходит в v2.
     */
    private syllable (v1: Vowel, v2: Vowel, from: number, to: number, at: number, dur: number, gain: number): void
    {
        const [ a1, b1 ] = VOWELS[v1];
        const [ a2, b2 ] = VOWELS[v2];
        const opts = { type: 'sawtooth' as const, freq: from, freqEnd: to, at, dur, attack: 0.02, vibrato: { rate: 9, depth: 5 } };
        this.e.tone({ ...opts, gain, filter: { type: 'bandpass', freq: a1, freqEnd: a2, q: 5 } });
        this.e.tone({ ...opts, gain: gain * 0.6, filter: { type: 'bandpass', freq: b1, freqEnd: b2, q: 7 } });
    }
}
