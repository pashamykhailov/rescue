/* Звуки сцен — синтез WebAudio без файлов (как в игре: шум + фильтры + огибающие). */
(function ()
{
    let ac = null;
    let noiseBuf = null;

    function ctx ()
    {
        if (!ac)
        {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
            const d = noiseBuf.getChannelData(0);

            for (let i = 0; i < d.length; i++)
            {
                d[i] = Math.random() * 2 - 1;
            }
        }

        if (ac.state === 'suspended')
        {
            ac.resume();
        }

        return ac;
    }

    /** Шум через фильтр с огибающей. f0→f1 — сдвиг частоты фильтра, env — точки [время, громкость]. */
    function noise (at, dur, type, f0, f1, q, env, out)
    {
        const a = ctx();
        const src = a.createBufferSource();
        src.buffer = noiseBuf;
        const flt = a.createBiquadFilter();
        flt.type = type;
        flt.Q.value = q;
        flt.frequency.setValueAtTime(f0, at);
        flt.frequency.exponentialRampToValueAtTime(f1, at + dur);
        const g = a.createGain();
        g.gain.setValueAtTime(0.0001, at);
        env.forEach(([ t, v ]) => g.gain.linearRampToValueAtTime(v, at + t));
        g.gain.linearRampToValueAtTime(0.0001, at + dur);
        src.connect(flt).connect(g).connect(out || master());
        src.start(at, Math.random() * 1.5);
        src.stop(at + dur + 0.05);
        return g;
    }

    function tone (at, dur, type, f0, f1, vol, out)
    {
        const a = ctx();
        const o = a.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0, at);
        o.frequency.exponentialRampToValueAtTime(f1, at + dur);
        const g = a.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(vol, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(out || master());
        o.start(at);
        o.stop(at + dur + 0.05);
    }

    let mg = null;

    function master ()
    {
        const a = ctx();

        if (!mg)
        {
            mg = a.createGain();
            mg.gain.value = 0.8;
            const comp = a.createDynamicsCompressor();
            mg.connect(comp).connect(a.destination);
        }

        return mg;
    }

    const now = () => ctx().currentTime + 0.01;

    const SND = {
        /** Насос: два качка «пшшш-пшшш» — шипение воздуха, частота растёт (круг надувается) + щелчок поршня. */
        pump ()
        {
            const t = now();

            for (let i = 0; i < 2; i++)
            {
                const at = t + i * 0.3;
                tone(at, 0.05, 'square', 180, 90, 0.08);
                noise(at + 0.02, 0.24, 'bandpass', 900 + i * 300, 2600 + i * 500, 1.2, [ [ 0.04, 0.5 ], [ 0.16, 0.35 ] ]);
            }

            // Круг «скрипнул», раздувшись.
            tone(t + 0.6, 0.12, 'triangle', 520, 760, 0.12);
        },

        /** Вода на лаву: всплеск «плюх» + долгое шипение пара «пшшш». */
        steam ()
        {
            const t = now();
            noise(t, 0.16, 'lowpass', 1800, 300, 0.8, [ [ 0.01, 0.7 ] ]);
            tone(t, 0.12, 'sine', 300, 110, 0.18);
            noise(t + 0.08, 0.9, 'highpass', 3000, 5200, 0.7, [ [ 0.06, 0.42 ], [ 0.4, 0.22 ] ]);
        },

        /** Скотч: «тррр» — отрыв ленты (треск), затем «шлёп» лапкой. */
        tape ()
        {
            const t = now();
            const g = noise(t, 0.34, 'bandpass', 2200, 3400, 2.5, [ [ 0.02, 0.5 ] ]);

            // Треск: быстрые провалы громкости.
            for (let i = 0; i < 14; i++)
            {
                const at = t + 0.02 + i * 0.022;
                g.gain.setValueAtTime(0.5, at);
                g.gain.setValueAtTime(0.08, at + 0.011);
            }

            g.gain.setValueAtTime(0.0001, t + 0.34);
            noise(t + 0.4, 0.09, 'lowpass', 900, 200, 0.7, [ [ 0.005, 0.9 ] ]);
            tone(t + 0.4, 0.1, 'sine', 160, 70, 0.3);
        },

        /** Лопата: «шурх» — штык входит в песок, «шшух» — ком летит. */
        dig ()
        {
            const t = now();
            noise(t, 0.16, 'bandpass', 700, 1300, 1.4, [ [ 0.03, 0.6 ] ]);
            tone(t + 0.02, 0.06, 'triangle', 900, 600, 0.05);
            noise(t + 0.26, 0.34, 'bandpass', 1600, 700, 0.9, [ [ 0.1, 0.45 ] ]);

            // Песчинки шуршат, падая.
            for (let i = 0; i < 6; i++)
            {
                noise(t + 0.55 + i * 0.04, 0.05, 'highpass', 4000, 6000, 0.7, [ [ 0.005, 0.12 ] ]);
            }
        },

        /** Раскачка на лиане: «ух!» — свист воздуха туда-обратно + скрип лианы. */
        swing ()
        {
            const t = now();
            noise(t, 0.55, 'bandpass', 350, 1400, 1.6, [ [ 0.25, 0.55 ] ]);
            tone(t, 0.18, 'sawtooth', 240, 170, 0.04);
            tone(t + 0.05, 0.22, 'triangle', 330, 520, 0.08);
        },

        /** Полено в костёр: глухой «бум», «вуух» пламени и треск угольков. */
        fire ()
        {
            const t = now();
            tone(t, 0.16, 'sine', 120, 55, 0.35);
            noise(t + 0.05, 0.6, 'lowpass', 300, 2400, 0.8, [ [ 0.2, 0.45 ] ]);

            for (let i = 0; i < 9; i++)
            {
                noise(t + 0.15 + Math.random() * 0.7, 0.025, 'highpass', 2500, 3500, 0.7, [ [ 0.003, 0.35 ] ]);
            }
        },

        /** Лава в макете: тот же пар, что у воды на лаве. */
        unlock ()
        {
            ctx();
        }
    };

    window.SND = SND;
})();
