import { AudioEngine } from './AudioEngine';
import { Music } from './Music';
import { Sfx } from './Sfx';

export { AudioEngine } from './AudioEngine';
export type { MusicWorld } from './Music';
export type { KingVoice } from './Sfx';

/** Звук игры: движок, эффекты и музыка (один экземпляр на игру, см. src/game/services.ts). */
export class GameAudio
{
    readonly engine = new AudioEngine();
    readonly sfx = new Sfx(this.engine);
    readonly music = new Music(this.engine);

    setSfxEnabled (on: boolean): void
    {
        this.engine.setSfxEnabled(on);
    }

    setMusicEnabled (on: boolean): void
    {
        this.engine.setMusicEnabled(on);
    }

    /** Пауза уровня: музыка затихает, новые эффекты не звучат. */
    setPaused (paused: boolean): void
    {
        this.engine.setPaused(paused);
    }
}
