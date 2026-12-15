import type { WorldId } from '../../core/chapters';
import type { AudioEngine } from './AudioEngine';
import { eighthSec, MAJOR_PENTATONIC, midiToHz, MINOR_PENTATONIC, musicIntensity, musicTempo, nextMelodyDegree, scaleDegreeToSemitones } from './tuning';

/** Мир для музыки: вода — светлый мажор, лава — тёплый минор. */
export type MusicWorld = WorldId;

interface WorldFlavor
{
    /** Аккорды по тактам: корень (MIDI) и ступени аккорда в полутонах. */
    readonly chords: readonly { readonly root: number; readonly notes: readonly number[] }[];
    /** Тоника мелодии (MIDI) и её лад. */
    readonly melodyRoot: number;
    readonly scale: readonly number[];
    /** Тембр щипка и яркость пэда. */
    readonly pluck: OscillatorType;
    readonly padCutoff: number;
}

const MAJOR = [ 0, 4, 7 ];
const MINOR = [ 0, 3, 7 ];

const FLAVORS: Record<MusicWorld, WorldFlavor> = {
    // C — Am — F — G.
    water: {
        chords: [ { root: 60, notes: MAJOR }, { root: 57, notes: MINOR }, { root: 53, notes: MAJOR }, { root: 55, notes: MAJOR } ],
        melodyRoot: 72,
        scale: MAJOR_PENTATONIC,
        pluck: 'triangle',
        padCutoff: 1400
    },
    // Am — F — C — G (ниже и темнее).
    lava: {
        chords: [ { root: 57, notes: MINOR }, { root: 53, notes: MAJOR }, { root: 48, notes: MAJOR }, { root: 55, notes: MAJOR } ],
        melodyRoot: 69,
        scale: MINOR_PENTATONIC,
        pluck: 'sawtooth',
        padCutoff: 900
    },
    // Пустыня: Dm — C — Bb — C, тёплый щипок, минорная пентатоника.
    sand: {
        chords: [ { root: 62, notes: MINOR }, { root: 60, notes: MAJOR }, { root: 58, notes: MAJOR }, { root: 60, notes: MAJOR } ],
        melodyRoot: 74,
        scale: MINOR_PENTATONIC,
        pluck: 'triangle',
        padCutoff: 1200
    },
    // Мороз: F — C — Dm — Bb, высоко и звонко (как колокольчики).
    snow: {
        chords: [ { root: 65, notes: MAJOR }, { root: 60, notes: MAJOR }, { root: 62, notes: MINOR }, { root: 58, notes: MAJOR } ],
        melodyRoot: 77,
        scale: MAJOR_PENTATONIC,
        pluck: 'sine',
        padCutoff: 1800
    },
    // Джунгли: G — Em — C — D, мягко и бодро.
    vines: {
        chords: [ { root: 55, notes: MAJOR }, { root: 52, notes: MINOR }, { root: 48, notes: MAJOR }, { root: 50, notes: MAJOR } ],
        melodyRoot: 67,
        scale: MAJOR_PENTATONIC,
        pluck: 'triangle',
        padCutoff: 1100
    },
    // Космос: Em — C — G — D, светлый пэд, чистый синус.
    air: {
        chords: [ { root: 64, notes: MINOR }, { root: 60, notes: MAJOR }, { root: 55, notes: MAJOR }, { root: 62, notes: MAJOR } ],
        melodyRoot: 76,
        scale: MINOR_PENTATONIC,
        pluck: 'sine',
        padCutoff: 2200
    }
};

/** Насколько вперёд планировать ноты (с) и как часто просыпаться планировщику (мс). */
const LOOKAHEAD_SEC = 0.25;
const SCHEDULER_MS = 60;

/**
 * Генеративная фоновая музыка: тихий пэд-аккорд на такт, бас и лёгкая «щипковая» мелодия
 * случайным блужданием по пентатонике. С ростом угрозы темп и плотность нот растут, появляются хэт и бочка.
 * Планировщик опережает время на LOOKAHEAD_SEC (ноты ставятся в расписание WebAudio, без рывков).
 */
export class Music
{
    private readonly e: AudioEngine;
    private readonly rng: () => number;
    private timer: ReturnType<typeof setInterval> | null = null;
    private world: MusicWorld = 'water';
    private threat = 0;
    private nextTime = 0;
    private step = 0;
    private degree = 4;

    constructor (engine: AudioEngine, rng: () => number = Math.random)
    {
        this.e = engine;
        this.rng = rng;
    }

    get playing (): boolean
    {
        return this.timer !== null;
    }

    /** Запустить (или сменить мир). Повторный вызов с тем же миром музыку не перезапускает. */
    play (world: MusicWorld, threat = 0): void
    {
        if (this.timer !== null && world === this.world)
        {
            this.threat = threat;

            return;
        }

        this.world = world;
        this.threat = threat;
        this.step = 0;
        this.nextTime = 0;

        if (this.timer === null)
        {
            this.timer = setInterval(() => this.schedule(), SCHEDULER_MS);
        }
    }

    /** Угроза 0..1: темп и плотность меняются с ближайшей ноты. */
    setThreat (threat: number): void
    {
        this.threat = threat;
    }

    /** Остановить планировщик (уже поставленные ноты доиграют и сами отключатся). */
    stop (): void
    {
        if (this.timer !== null)
        {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    private schedule (): void
    {
        const ctx = this.e.ctx;

        // Нет звука, музыка выключена или пауза — ничего не планируем (и не копим «догоняющие» ноты).
        if (!ctx || !this.e.running || !this.e.musicEnabled || this.e.paused)
        {
            this.nextTime = 0;

            return;
        }

        const now = ctx.currentTime;

        if (this.nextTime < now)
        {
            this.nextTime = now + 0.05;
        }

        while (this.nextTime < now + LOOKAHEAD_SEC)
        {
            this.playStep(this.step, this.nextTime - now);
            this.nextTime += eighthSec(musicTempo(this.threat));
            this.step++;
        }
    }

    private playStep (i: number, at: number): void
    {
        const fl = FLAVORS[this.world];
        const dest = this.e.musicDest ?? undefined;
        const k = musicIntensity(this.threat);
        const eighth = eighthSec(musicTempo(this.threat));
        const beat = i % 8;
        const chord = fl.chords[Math.floor(i / 8) % fl.chords.length];

        if (beat === 0)
        {
            const bar = eighth * 8;

            // Пэд: мягкий аккорд на весь такт.
            for (const n of chord.notes)
            {
                this.e.tone({ type: 'triangle', freq: midiToHz(chord.root + n), at, dur: bar * 1.05, gain: 0.05, attack: 0.35, dest, filter: { type: 'lowpass', freq: fl.padCutoff } });
            }

            this.e.tone({ type: 'sine', freq: midiToHz(chord.root - 24), at, dur: bar * 0.9, gain: 0.14, attack: 0.03, dest });
        }

        // Мелодия: чем выше угроза, тем гуще ноты.
        const chance = (beat % 2 === 0 ? 0.45 : 0.18) + 0.4 * k;

        if (this.rng() < chance)
        {
            this.degree = nextMelodyDegree(this.degree, this.rng, 0, 9);
            const f = midiToHz(fl.melodyRoot + scaleDegreeToSemitones(this.degree, fl.scale));
            this.e.tone({ type: fl.pluck, freq: f, at, dur: 0.28, gain: 0.06, dest, filter: { type: 'lowpass', freq: f * 4, freqEnd: f * 1.2 } });
        }

        // Напряжение: хэт на слабые доли, потом бочка.
        if (k > 0.45 && beat % 2 === 1)
        {
            this.e.noise({ at, dur: 0.035, gain: 0.035 * k, dest, filter: { type: 'highpass', freq: 7000 } });
        }

        if (k > 0.7 && beat % 4 === 0)
        {
            this.e.tone({ type: 'sine', freq: 120, freqEnd: 45, at, dur: 0.16, gain: 0.18 * k, dest });
        }
    }
}
