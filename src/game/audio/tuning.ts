// Чистая логика звука (без WebAudio): лады, высота тона по шагу каскада, выбор вариаций, темп музыки.
// Покрыта тестами в tests/audio.test.ts.

/** Мажорная пентатоника (полутоны от тоники): любые соседние ноты звучат приятно. */
export const MAJOR_PENTATONIC = [ 0, 2, 4, 7, 9 ] as const;

/** Натуральный минор без II и VI ступеней — минорная пентатоника для мира лавы. */
export const MINOR_PENTATONIC = [ 0, 3, 5, 7, 10 ] as const;

/** Сколько шагов каскада тон ещё растёт (дальше держится на потолке). */
export const CASCADE_PITCH_CAP = 7;

/** Ступень лада (0, 1, 2… через октавы) → полутоны от тоники. */
export function scaleDegreeToSemitones (degree: number, scale: readonly number[] = MAJOR_PENTATONIC): number
{
    const d = Math.max(0, Math.floor(degree));
    const octave = Math.floor(d / scale.length);

    return octave * 12 + scale[d % scale.length];
}

/** Шаг каскада (0 — первый матч хода) → полутоны над базовой нотой: по ступени пентатоники за шаг, с потолком. */
export function cascadeSemitones (step: number, cap: number = CASCADE_PITCH_CAP): number
{
    return scaleDegreeToSemitones(Math.min(Math.max(0, step), cap));
}

/** Множитель частоты для сдвига на semitones полутонов. */
export function semitoneRatio (semitones: number): number
{
    return Math.pow(2, semitones / 12);
}

/** MIDI-нота → частота, Гц (A4 = 69 = 440 Гц). */
export function midiToHz (midi: number): number
{
    return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Сила «нарастания» каскада 0..1: шаг 0 → 0, шаг cap и дальше → 1. */
export function cascadeEscalation (step: number, cap: number): number
{
    if (cap <= 0)
    {
        return 0;
    }

    return Math.min(1, Math.max(0, step) / cap);
}

/**
 * Случайная вариация тембра из count, не повторяя предыдущую подряд (last = -1 — нет предыдущей).
 * rng — функция [0, 1), как Math.random.
 */
export function pickVariant (count: number, last: number, rng: () => number): number
{
    if (count <= 1)
    {
        return 0;
    }

    if (last < 0 || last >= count)
    {
        return Math.min(count - 1, Math.floor(rng() * count));
    }

    // Выбираем из остальных count − 1 вариантов и пропускаем last.
    const k = Math.min(count - 2, Math.floor(rng() * (count - 1)));

    return k >= last ? k + 1 : k;
}

/** Случайная расстройка частоты: множитель в [1 − spread, 1 + spread]. */
export function randomDetune (rng: () => number, spread = 0.035): number
{
    return 1 + (rng() * 2 - 1) * spread;
}

/** Темп музыки: спокойный при низкой угрозе, ускоряется к панике. */
export const MUSIC_TEMPO = { calmBpm: 84, panicBpm: 128 } as const;

/** Угроза 0..1 → интенсивность музыки 0..1 (плавно, заметно растёт ближе к порогу паники). */
export function musicIntensity (threat: number): number
{
    const t = Math.min(1, Math.max(0, threat));

    // smoothstep: в начале уровня почти не меняется, к панике разгоняется.
    return t * t * (3 - 2 * t);
}

/** Угроза 0..1 → темп, удары в минуту (округлено до целого). */
export function musicTempo (threat: number): number
{
    const k = musicIntensity(threat);

    return Math.round(MUSIC_TEMPO.calmBpm + (MUSIC_TEMPO.panicBpm - MUSIC_TEMPO.calmBpm) * k);
}

/** Длительность восьмой ноты при темпе bpm, секунды. */
export function eighthSec (bpm: number): number
{
    return 30 / Math.max(1, bpm);
}

/**
 * Следующая нота мелодии «случайным блужданием» по ступеням лада: шаг −2..+2, в пределах [lo, hi].
 * Возвращает новую ступень.
 */
export function nextMelodyDegree (current: number, rng: () => number, lo = 0, hi = 9): number
{
    const step = Math.floor(rng() * 5) - 2;
    let next = current + step;

    if (next < lo || next > hi)
    {
        next = current - step;
    }

    return Math.min(hi, Math.max(lo, next));
}
