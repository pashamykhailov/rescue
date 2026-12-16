import { Capacitor } from '@capacitor/core';
import type Phaser from 'phaser';
import { SITE_URL } from '../../../config/app';
import { STRINGS } from '../../../config/strings';
import type { Challenge } from '../../../core/challenge';
import { challengeUrl } from '../../../core/challenge';
import { drawHeroFigure } from '../../assets/heroArt';
import type { Ctx } from '../../assets/heroKit';
import { button, card, drawPortrait, drawPostcard, HEAVY, star, text } from '../../assets/shelfArt';
import { clearInvite, currentInvite } from '../../invite';
import { getLevel } from '../../levelRegistry';
import { heroLook } from '../../look';
import { analytics, progress } from '../../services';
import type { ShareResult } from '../../share';
import { shareLink, sharePicture } from '../../share';
import type { TabHost, TabScreenArea } from './Stage';
import { TabScreen } from './Stage';

const S = STRINGS.social;

const POSTCARDS = [
    { id: 'fine', look: 'pirate', state: 'saved', color: '#A8E6F5' },
    { id: 'help', look: 'firefighter', state: 'panic', color: '#FFC08A' },
    { id: 'hug', look: 'ranger', state: 'saved', color: '#CDEFB0' }
] as const;

/** Ширина открытки-картинки, пикселей. */
const PICTURE_W = 1080;

/** «Общение»: вызов другу ссылкой (без сервера и переписки) и открытки с Лапкинсом. */
export class SocialScreen extends TabScreen
{
    constructor (scene: Phaser.Scene, area: TabScreenArea, host: TabHost, onAccept: (c: Challenge) => void)
    {
        super(scene, area, host, 'social', { bg: 0xffd9dd, low: 0xffbfc7 }, 724);
        this.title(STRINGS.tabs.social, 104);

        const invite = currentInvite();
        // Зовём на последний пройденный уровень: для него уже есть свой результат.
        const last = progress.maxCompleted();
        const mine = last > 0 ? progress.starsOf(last, getLevel(last).timeLimitSec) : 0;
        const look = heroLook(getLevel(invite?.level ?? Math.max(1, last)).hero);

        this.art(16, 142, 358, 358, (c) =>
        {
            card(c, 0, 0, 358, 350, 26);
            text(c, invite ? S.inviteTitle : S.challenge, 179, 27, { size: 22, heavy: true, align: 'center' });
            text(c, S.who, 179, 52, { size: 15, align: 'center' });
            drawPortrait(c, 14, 78, 158, 157, 'mint', (g) => drawHeroFigure(g, look, invite ? 'calm' : 'saved'));
            drawPortrait(c, 186, 78, 158, 157, 'peach', (g) => drawHeroFigure(g, 'cadet', invite ? 'saved' : 'calm'), invite === null);

            if (!invite)
            {
                this.question(c, 265, 157);
            }

            this.result(c, 93, S.you, invite ? 0 : mine, S.yourTurn);
            this.result(c, 265, S.friend, invite?.stars ?? 0, S.friendWaits);
        });

        const label = invite ? S.accept(invite.level) : last > 0 ? S.send(last) : S.sendLocked;
        this.art(40, 424, 310, 54, (c) => button(c, 310, 54, label, invite || last > 0 ? 'go' : 'off'), () =>
        {
            if (invite)
            {
                clearInvite();
                analytics.track('challenge_accepted', { level: invite.level, friend_stars: invite.stars });
                onAccept(invite);
            }
            else if (mine !== 0)
            {
                void this.send({ level: last, stars: mine });
            }
            else
            {
                this.host.toast(S.firstWin);
            }
        }, 'social-action');

        this.art(18, 514, 200, 26, (c) => text(c, S.postcards, 4, 13, { size: 19, heavy: true }));
        POSTCARDS.forEach(({ id, look: who, state, color }, i) =>
        {
            const draw = (c: Ctx, w: number, h: number): void => drawPostcard(c, w, h, color, S.postcard[id], (g) => drawHeroFigure(g, who, state));
            this.art(16 + i * 122, 550, 114, 170, (c) => draw(c, 114, 170), () => void this.sendPostcard(id, draw), `postcard-${id}`).setAngle([ -2, 1, 3 ][i]);
        });
    }

    /** Большой белый знак вопроса: друг ещё не играл. */
    private question (c: Ctx, x: number, y: number): void
    {
        c.font = `900 68px ${HEAVY}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 9;
        c.strokeStyle = '#0B2E33';
        c.strokeText('?', x, y);
        c.fillStyle = '#FFFFFF';
        c.fillText('?', x, y);
    }

    /** Подпись под портретом: имя и звёзды, а если их ещё нет — что впереди. */
    private result (c: Ctx, x: number, who: string, stars: number, empty: string): void
    {
        if (stars === 0)
        {
            text(c, empty, x, 259, { size: 15, align: 'center', max: 156 });

            return;
        }

        c.font = `900 16px ${HEAVY}`;
        const w = c.measureText(who).width;
        const left = x - (w + 6 + stars * 22) / 2;
        text(c, who, left, 259, { size: 16, heavy: true });

        for (let i = 0; i < stars; i++)
        {
            star(c, left + w + 17 + i * 22, 258, 26);
        }
    }

    private async send (challenge: Challenge): Promise<void>
    {
        const base = Capacitor.isNativePlatform() ? SITE_URL : window.location.origin + window.location.pathname;
        const how = await shareLink(S.message(challenge.level, challenge.stars), challengeUrl(base, challenge));

        if (how !== 'cancelled' && how !== 'failed')
        {
            analytics.track('challenge_shared', { ...challenge, how });
        }

        this.report(how);
    }

    private async sendPostcard (id: keyof typeof S.postcard, draw: (c: Ctx, w: number, h: number) => void): Promise<void>
    {
        const canvas = document.createElement('canvas');
        canvas.width = PICTURE_W;
        canvas.height = Math.round((PICTURE_W * 170) / 114);
        const c = canvas.getContext('2d');

        if (c)
        {
            draw(c, canvas.width, canvas.height);
            const how = await sharePicture(canvas, `lapkins-${id}.png`);

            if (how !== 'cancelled' && how !== 'failed')
            {
                analytics.track('postcard_shared', { postcard: id, how });
            }

            this.report(how);
        }
    }

    private report (result: ShareResult): void
    {
        // Пока было открыто меню телефона, игрок мог уйти на другую вкладку.
        if (this.container.active && result !== 'cancelled')
        {
            this.host.toast(S.sent[result]);
        }
    }
}
