import type Phaser from 'phaser';

/** Фильтр голоса: тип, частота (и куда она «уезжает» к концу), добротность. */
export interface FilterOpts
{
    readonly type: BiquadFilterType;
    readonly freq: number;
    readonly freqEnd?: number;
    readonly q?: number;
}

/** Тоновый голос: осциллятор → (фильтр) → огибающая → шина. */
export interface ToneOpts
{
    readonly type?: OscillatorType;
    readonly freq: number;
    /** Частота в конце (экспоненциальное скольжение). */
    readonly freqEnd?: number;
    /** Сдвиг старта от «сейчас», с. */
    readonly at?: number;
    /** Длительность, с. */
    readonly dur: number;
    readonly gain: number;
    /** Атака огибающей, с (по умолчанию 5 мс). */
    readonly attack?: number;
    readonly filter?: FilterOpts;
    /** Вибрато: частота (Гц) и глубина (Гц). */
    readonly vibrato?: { readonly rate: number; readonly depth: number };
    /** Частотная модуляция (колокольчик): отношение частот и индекс (глубина в долях частоты). */
    readonly fm?: { readonly ratio: number; readonly index: number };
    /** Шина назначения (по умолчанию — шина эффектов). */
    readonly dest?: AudioNode;
}

/** Шумовой голос: общий буфер белого шума → фильтр → огибающая → шина. */
export interface NoiseOpts
{
    readonly at?: number;
    readonly dur: number;
    readonly gain: number;
    readonly attack?: number;
    readonly filter: FilterOpts;
    readonly dest?: AudioNode;
}

/** Громкости шин. Подбирать на слух. */
export const AUDIO_LEVELS = {
    master: 0.9,
    sfx: 0.8,
    music: 0.3,
    /** Насколько приглушать музыку под эффектами (множитель) и как быстро возвращать, с. */
    duck: 0.55,
    duckRelease: 0.35,
    /** Больше одновременных голосов не запускаем (большие каскады не перегружают телефон). */
    maxVoices: 48
} as const;

type Ctor = new () => AudioContext;

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Будит звук после возвращения в игру. true — часы звука идут. */
export async function reviveAudio (ctx: Pick<AudioContext, 'state' | 'currentTime' | 'suspend' | 'resume'>, pauseMs = 250): Promise<boolean>
{
    const ticking = async (): Promise<boolean> =>
    {
        const before = ctx.currentTime;
        await wait(pauseMs);

        return ctx.state === 'running' && ctx.currentTime > before;
    };
    // resume() без касания может не ответить никогда — не ждём его.
    const quietly = (p: Promise<void>): void => void p.catch(() => undefined);

    if (ctx.state !== 'running')
    {
        quietly(ctx.resume());
    }

    if (await ticking())
    {
        return true;
    }

    quietly(ctx.suspend());
    await wait(pauseMs);
    quietly(ctx.resume());
    await wait(pauseMs);

    return ticking();
}

/**
 * Небольшой движок поверх WebAudio: шины master / sfx / music (+ приглушение музыки), общий шумовой буфер,
 * голоса с огибающими, которые сами отключаются по окончании (утечек узлов нет).
 * По возможности берёт AudioContext у Phaser (game.sound) — тогда разблокировку автоплея по первому касанию
 * делает Phaser. Если WebAudio нет — движок молчит, ошибок нет.
 */
export class AudioEngine
{
    private ctxRef: AudioContext | null = null;
    private master: GainNode | null = null;
    private sfxBus: GainNode | null = null;
    private musicBus: GainNode | null = null;
    private duckNode: GainNode | null = null;
    private noiseBuf: AudioBuffer | null = null;
    private voices = 0;
    private sfxOn = true;
    private musicOn = true;
    private pausedFlag = false;

    get ctx (): AudioContext | null
    {
        return this.ctxRef;
    }

    /** Контекст запущен (после первого касания) — можно звучать. */
    get running (): boolean
    {
        return this.ctxRef !== null && this.ctxRef.state === 'running';
    }

    get sfxEnabled (): boolean
    {
        return this.sfxOn;
    }

    get musicEnabled (): boolean
    {
        return this.musicOn;
    }

    get paused (): boolean
    {
        return this.pausedFlag;
    }

    /** Активных голосов сейчас (для отладки и автотестов). */
    get activeVoices (): number
    {
        return this.voices;
    }

    /** Эффекты можно запускать: контекст идёт, эффекты включены, уровень не на паузе. */
    get canPlaySfx (): boolean
    {
        return this.sfxOn && !this.pausedFlag && this.running && this.voices < AUDIO_LEVELS.maxVoices;
    }

    get sfxDest (): AudioNode | null
    {
        return this.sfxBus;
    }

    get musicDest (): AudioNode | null
    {
        return this.musicBus;
    }

    /** Подключение к звуку Phaser (вызывается один раз, из Boot). */
    attach (sound: Phaser.Sound.BaseSoundManager | null): void
    {
        if (this.ctxRef)
        {
            return;
        }

        try
        {
            const web = sound as unknown as { context?: AudioContext; masterVolumeNode?: GainNode } | null;

            if (web?.context && typeof web.context.createGain === 'function')
            {
                this.build(web.context, web.masterVolumeNode ?? web.context.destination);

                return;
            }

            // Phaser без WebAudio (HTML5 Audio / NoAudio): пробуем свой контекст и разблокируем его сами.
            const w = globalThis as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
            const Ctx = w.AudioContext ?? w.webkitAudioContext;

            if (!Ctx)
            {
                return;
            }

            const ctx = new Ctx();
            this.build(ctx, ctx.destination);
            const unlock = () =>
            {
                void ctx.resume().catch(() => undefined);

                if (ctx.state === 'running')
                {
                    events.forEach((e) => window.removeEventListener(e, unlock, true));
                }
            };
            const events = [ 'pointerdown', 'touchend', 'mousedown', 'keydown' ];
            events.forEach((e) => window.addEventListener(e, unlock, true));
        }
        catch (err)
        {
            console.warn('Audio is unavailable:', err);
            this.ctxRef = null;
        }
    }

    setSfxEnabled (on: boolean): void
    {
        this.sfxOn = on;
        this.ramp(this.sfxBus, on ? AUDIO_LEVELS.sfx : 0, 0.05);
    }

    setMusicEnabled (on: boolean): void
    {
        this.musicOn = on;
        this.applyMusicLevel(0.25);
    }

    /** Пауза уровня: новые эффекты не звучат, музыка плавно затихает. */
    setPaused (paused: boolean): void
    {
        this.pausedFlag = paused;
        this.applyMusicLevel(0.2);
    }

    /** Приглушить музыку под эффектом (быстро вниз, плавно обратно). */
    duck (amount: number = AUDIO_LEVELS.duck): void
    {
        const ctx = this.ctxRef;
        const node = this.duckNode;

        if (!ctx || !node)
        {
            return;
        }

        const t = ctx.currentTime;
        node.gain.cancelScheduledValues(t);
        node.gain.setTargetAtTime(amount, t, 0.015);
        node.gain.setTargetAtTime(1, t + 0.12, AUDIO_LEVELS.duckRelease);
    }

    /** Тоновый голос. Возвращает false, если не прозвучал (нет контекста, лимит голосов и т.п.). */
    tone (o: ToneOpts): boolean
    {
        const ctx = this.ctxRef;
        const dest = o.dest ?? this.sfxBus;

        if (!ctx || !dest || this.voices >= AUDIO_LEVELS.maxVoices)
        {
            return false;
        }

        const t0 = ctx.currentTime + 0.005 + (o.at ?? 0);
        const t1 = t0 + o.dur;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const nodes: AudioNode[] = [ osc, env ];
        const extra: OscillatorNode[] = [];

        osc.type = o.type ?? 'sine';
        osc.frequency.setValueAtTime(o.freq, t0);

        if (o.freqEnd !== undefined)
        {
            osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), t1);
        }

        if (o.vibrato)
        {
            const lfo = ctx.createOscillator();
            const depth = ctx.createGain();
            lfo.frequency.value = o.vibrato.rate;
            depth.gain.value = o.vibrato.depth;
            lfo.connect(depth).connect(osc.frequency);
            nodes.push(lfo, depth);
            extra.push(lfo);
        }

        if (o.fm)
        {
            const mod = ctx.createOscillator();
            const depth = ctx.createGain();
            mod.frequency.setValueAtTime(o.freq * o.fm.ratio, t0);
            depth.gain.setValueAtTime(o.freq * o.fm.index, t0);
            depth.gain.exponentialRampToValueAtTime(Math.max(0.01, o.freq * o.fm.index * 0.05), t1);
            mod.connect(depth).connect(osc.frequency);
            nodes.push(mod, depth);
            extra.push(mod);
        }

        let tail: AudioNode = osc;

        if (o.filter)
        {
            const f = this.filter(ctx, o.filter, t0, t1);
            tail.connect(f);
            tail = f;
            nodes.push(f);
        }

        this.envelope(env.gain, t0, t1, o.gain, o.attack ?? 0.005);
        tail.connect(env).connect(dest);

        this.voices++;
        osc.onended = () =>
        {
            this.voices--;
            nodes.forEach((n) => n.disconnect());
        };

        for (const e of extra)
        {
            e.start(t0);
            e.stop(t1 + 0.03);
        }

        osc.start(t0);
        osc.stop(t1 + 0.03);

        return true;
    }

    /** Шумовой голос (всплеск, шипение, «вжух»). */
    noise (o: NoiseOpts): boolean
    {
        const ctx = this.ctxRef;
        const dest = o.dest ?? this.sfxBus;
        const buf = this.noiseBuf;

        if (!ctx || !dest || !buf || this.voices >= AUDIO_LEVELS.maxVoices)
        {
            return false;
        }

        const t0 = ctx.currentTime + 0.005 + (o.at ?? 0);
        const t1 = t0 + o.dur;
        const src = ctx.createBufferSource();
        const f = this.filter(ctx, o.filter, t0, t1);
        const env = ctx.createGain();

        src.buffer = buf;
        src.loop = true;
        this.envelope(env.gain, t0, t1, o.gain, o.attack ?? 0.004);
        src.connect(f).connect(env).connect(dest);

        this.voices++;
        src.onended = () =>
        {
            this.voices--;
            src.disconnect();
            f.disconnect();
            env.disconnect();
        };

        // Случайное место буфера — каждый всплеск звучит чуть иначе.
        src.start(t0, Math.random() * (buf.duration - 0.05));
        src.stop(t1 + 0.03);

        return true;
    }

    // ---------- служебное ----------

    private build (ctx: AudioContext, out: AudioNode): void
    {
        this.ctxRef = ctx;

        // Мягкий компрессор на выходе: громкие каскады не «хрипят».
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.2;

        this.master = ctx.createGain();
        this.master.gain.value = AUDIO_LEVELS.master;
        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = this.sfxOn ? AUDIO_LEVELS.sfx : 0;
        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 0;
        this.duckNode = ctx.createGain();

        this.sfxBus.connect(this.master);
        this.musicBus.connect(this.duckNode).connect(this.master);
        this.master.connect(comp).connect(out);

        // Белый шум на 1 с — создаётся один раз и переиспользуется всеми шумовыми голосами.
        const len = Math.floor(ctx.sampleRate);
        this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);

        for (let i = 0; i < len; i++)
        {
            data[i] = Math.random() * 2 - 1;
        }

        this.applyMusicLevel(0.01);
        this.watchInterruptions(ctx);
    }

    /**
     * iPhone после звонка, блокировки или сворачивания может оставить звук немым, хотя пишет «running» (ошибка WebKit 263627).
     * Вернулись в игру — проверяем, идут ли часы звука; стоят — выключаем и включаем. Не вышло — ещё раз по касанию.
     */
    private watchInterruptions (ctx: AudioContext): void
    {
        let suspect = false;
        let busy = false;
        // До первого касания браузер и сам держит звук выключенным — будить нечего.
        let started = ctx.state === 'running';
        const check = async (): Promise<void> =>
        {
            if (!suspect || busy || document.hidden)
            {
                return;
            }

            busy = true;

            try
            {
                suspect = !(await reviveAudio(ctx));
            }
            finally
            {
                busy = false;
            }
        };
        const returned = (): void =>
        {
            suspect = suspect || started;
            void check();
        };

        ctx.addEventListener('statechange', () =>
        {
            // Звук остановился не по нашей воле (звонок, будильник) — проверим при ближайшем касании.
            suspect = suspect || (started && ctx.state !== 'running');
            started = started || ctx.state === 'running';
        });
        document.addEventListener('visibilitychange', returned);
        window.addEventListener('focus', returned);
        window.addEventListener('pointerdown', () => void check(), true);
    }

    private applyMusicLevel (time: number): void
    {
        this.ramp(this.musicBus, this.musicOn && !this.pausedFlag ? AUDIO_LEVELS.music : 0, time);
    }

    private ramp (node: GainNode | null, value: number, time: number): void
    {
        const ctx = this.ctxRef;

        if (!ctx || !node)
        {
            return;
        }

        const t = ctx.currentTime;
        node.gain.cancelScheduledValues(t);
        node.gain.setValueAtTime(node.gain.value, t);
        node.gain.linearRampToValueAtTime(value, t + Math.max(0.005, time));
    }

    private filter (ctx: AudioContext, o: FilterOpts, t0: number, t1: number): BiquadFilterNode
    {
        const f = ctx.createBiquadFilter();
        f.type = o.type;
        f.Q.value = o.q ?? 0.8;
        f.frequency.setValueAtTime(o.freq, t0);

        if (o.freqEnd !== undefined)
        {
            f.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t1);
        }

        return f;
    }

    /** Огибающая: быстрый подъём до peak, экспоненциальный спад к концу. */
    private envelope (p: AudioParam, t0: number, t1: number, peak: number, attack: number): void
    {
        const a = Math.min(attack, (t1 - t0) * 0.5);
        p.setValueAtTime(0.0001, t0);
        p.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
        p.exponentialRampToValueAtTime(0.0001, t1);
    }
}
