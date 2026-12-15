import type Phaser from 'phaser';
import posthog from 'posthog-js';
import { STRINGS } from '../../../config/strings';
import { SECOND_CHANCE_LEVEL } from '../../../core/perks';
import type { TalentId } from '../../../core/talents';
import { talentCost, talentValue } from '../../../core/talents';
import type { Ctx } from '../../assets/heroKit';
import { button, card, drawTalentIcon, drawTeam, pips, price, text } from '../../assets/shelfArt';
import { player } from '../../services';
import type { Art, TabHost, TabScreenArea } from './Stage';
import { TabScreen } from './Stage';

const T = STRINGS.talents;
const GREEN = '#14695A';
const GRID = [ 'paw', 'warm', 'slow', 'rain' ] as const;

/** «Таланты»: команда помощников с двумя общими улучшениями, четыре карточки 2×2 и полоска «Второй шанс». */
export class TalentsScreen extends TabScreen
{
    constructor (scene: Phaser.Scene, area: TabScreenArea, host: TabHost, reached: number)
    {
        super(scene, area, host, 'talents', { bg: 0xffe7a8, low: 0xffd57a }, 716);
        this.title(STRINGS.tabs.talents, 96);

        this.art(12, 124, 366, 266, (c) =>
        {
            card(c, 0, 0, 366, 258, 26);
            c.save();
            c.translate(3, 3);
            drawTeam(c, 360, 94);
            c.restore();
            text(c, T.helper, 16, 111, { size: 19, heavy: true });
            text(c, T.helperSub, 16, 132, { size: 15, max: 334 });
        });
        this.row('long', 269);
        this.row('often', 324);
        GRID.forEach((id, i) => this.gridCard(id, 12 + (i % 2) * 187, 402 + Math.floor(i / 2) * 127));

        const open = reached >= SECOND_CHANCE_LEVEL;
        this.art(12, 662, 366, 52, (c) => button(c, 366, 52, open ? T.chanceOpen : T.chanceLocked(SECOND_CHANCE_LEVEL), open ? 'go' : 'off'),
            () => this.host.toast(T.chanceText), 'talent-chance');
    }

    /** Строка в карточке «Помощник». */
    private row (id: TalentId, y: number): void
    {
        const draw = (c: Ctx): void =>
        {
            const lv = player.talents[id];
            c.beginPath();
            c.roundRect(0, 0, 340, 50, 15);
            c.fillStyle = '#FBE7BE';
            c.fill();
            text(c, T.name[id], 12, 16, { size: 15, heavy: true });
            this.change(c, id, lv, 12, 35, false);
            this.cost(c, lv, 331, 16);
            pips(c, 270, 34, lv);
        };
        const a: Art = this.art(25, y, 340, 50, draw, () => this.upgrade(id, a), `talent-${id}`);
    }

    private gridCard (id: typeof GRID[number], x: number, y: number): void
    {
        const draw = (c: Ctx): void =>
        {
            const lv = player.talents[id];
            card(c, 0, 0, 179, 112, 20);
            text(c, T.name[id], 13, 18, { size: 15, heavy: true, max: 156 });
            drawTalentIcon(c, id, 10, 34, 44);
            this.change(c, id, lv, 61, 43, true);
            pips(c, 13, 91, lv);
            this.cost(c, lv, 170, 92);
        };
        const a: Art = this.art(x, y, 179, 120, draw, () => this.upgrade(id, a), `talent-${id}`);
    }

    /** «было → станет»; у самого сильного — только число. */
    private change (c: Ctx, id: TalentId, lv: number, x: number, y: number, stacked: boolean): void
    {
        const now = T.value[id](talentValue(id, lv));
        text(c, now, x, y, { size: 15 });

        if (talentCost(lv) !== null)
        {
            const next = `→ ${T.value[id](talentValue(id, lv + 1))}`;
            text(c, next, stacked ? x : x + c.measureText(now).width + 5, stacked ? y + 19 : y, { size: 15, color: GREEN });
        }
    }

    private cost (c: Ctx, lv: number, right: number, y: number): void
    {
        const next = talentCost(lv);

        if (next === null)
        {
            text(c, T.done, right, y, { size: 14, heavy: true, align: 'right', color: GREEN });
        }
        else
        {
            price(c, right, y, next, 'right');
        }
    }

    private upgrade (id: TalentId, a: Art): void
    {
        const next = talentCost(player.talents[id]);

        if (next === null)
        {
            this.host.toast(T.about[id]);
        }
        else if (player.buyTalent(id))
        {
            a.redraw();
            a.pop();
            posthog.capture('talent_upgraded', { talent_id: id, new_level: player.talents[id], price: next });
            this.bought(`${T.name[id]}: ${T.value[id](talentValue(id, player.talents[id]))}`);
        }
        else
        {
            this.refuse(STRINGS.needStars(next - player.balance));
        }
    }
}
