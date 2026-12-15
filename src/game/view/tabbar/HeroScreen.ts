import Phaser from 'phaser';
import { STRINGS } from '../../../config/strings';
import type { HouseItemId } from '../../../core/goods';
import { COSY_STEPS, cosyBonus, HOUSE_ITEMS } from '../../../core/goods';
import type { WearSlot, Worn } from '../../../core/wear';
import { isDressed, WEAR, WEAR_SLOTS, wearItem } from '../../../core/wear';
import { drawHeroFigure } from '../../assets/heroArt';
import type { Ctx } from '../../assets/heroKit';
import { button, card, drawCosyBar, drawHouseItem, drawRoom, drawWearIcon, HOUSE_PLACE, price, slab, star, text } from '../../assets/shelfArt';
import { wornOutfit } from '../../assets/wearArt';
import { analytics, player } from '../../services';
import { uiPressFeedback } from '../ui';
import type { TabHost, TabScreenArea } from './Stage';
import { Art, MOCK_K, TabScreen } from './Stage';

type Mode = 'wear' | 'house';
const S = STRINGS.hero;
const INK = '#0B2E33';
const housePrice = (id: HouseItemId): number => HOUSE_ITEMS.find((it) => it.id === id)?.price ?? 0;

/** «Персонаж»: наверху переключатель — одеваем мишку или обставляем его домик. */
export class HeroScreen extends TabScreen
{
    private mode: Mode = 'wear';
    private slot: WearSlot = 'hat';
    /** Что на мишке сейчас: надетое плюс вещь, которую примеряют. */
    private look: Worn = player.worn;
    private readonly room: Art;
    private readonly houseArts = new Map<HouseItemId, Art>();
    private readonly bear: Art;
    private readonly wearUi: Phaser.GameObjects.Container;
    private readonly houseUi: Phaser.GameObjects.Container;
    private readonly slots = new Map<WearSlot, Art>();
    private readonly cells: Art[] = [];
    private readonly info: Art;
    private readonly action: Art;
    private readonly cosy: Art;
    private readonly toggle: Art;

    constructor (scene: Phaser.Scene, area: TabScreenArea, host: TabHost)
    {
        super(scene, area, host, 'hero', { bg: 0xffe9cc, low: 0xffe9cc }, 728, { spareTop: 62, scroll: false });
        // Комната — от края до края экрана, с запасом вниз на прокрутку.
        const top = this.sheetTop;
        const h = this.sheetBottom + 130 - top;
        this.room = this.art(this.left - 2, top, this.right - this.left + 4, h, (c) =>
        {
            c.translate(2 - this.left, -top);
            drawRoom(c, this.left - 8, this.right + 8, top - 8, top + h + 8);
        });
        HOUSE_ITEMS.filter(({ id }) => !HOUSE_PLACE[id].front).forEach(({ id }) => this.addHouseItem(id));
        this.bear = this.art(55, 110, 280, 340, () => undefined).setName('hero-bear');
        HOUSE_ITEMS.filter(({ id }) => HOUSE_PLACE[id].front).forEach(({ id }) => this.addHouseItem(id));

        // Одежда: четыре места по бокам и карточка с вещами выбранного места.
        this.wearUi = scene.add.container(0, 0);
        WEAR_SLOTS.forEach((s, i) =>
        {
            const a = this.art(i < 2 ? 12 : 298, 140 + (i % 2) * 142, 80, 126, (c) => this.drawSlot(c, s), () => this.pickSlot(s), `slot-${s}`);
            this.slots.set(s, a);
            this.wearUi.add(a);
        });
        // На низком экране карточка поднимается к лапам мишки, чтобы кнопка не ушла под меню.
        const cardY = 464 - this.rise;
        this.info = this.art(14, cardY, 362, 264, (c) => this.drawInfo(c));
        this.wearUi.add(this.info);

        for (let i = 0; i < 4; i++)
        {
            const a = this.art(25 + i * 85, cardY + 78, 79, 96, (c) => this.drawCell(c, i), () => this.tryOn(i), `wear-${i}`);
            this.cells.push(a);
            this.wearUi.add(a);
        }

        this.action = this.art(64, cardY + 192, 262, 52, (c) => this.drawAction(c), () => this.act(), 'wear-action');
        this.wearUi.add(this.action);

        // Домик: карточка уюта.
        this.cosy = this.art(14, 616 - this.rise, 362, 112, (c) => this.drawCosy(c));
        this.houseUi = scene.add.container(0, 0, [ this.cosy ]);
        this.sheet.add([ this.wearUi, this.houseUi ]);

        // Переключатель — в верхней строке экрана, рядом с кошельком.
        const half = (250 * MOCK_K) / 2;
        this.toggle = new Art(scene, 0, 0, 250, 48, (c) => this.drawToggle(c)).setPosition(area.centerX + 334 - half, area.barY).setScale(MOCK_K);
        this.container.add(this.toggle);
        ([ 'wear', 'house' ] as const).forEach((m, i) =>
        {
            const zone = scene.add.zone(this.toggle.x + (i - 0.5) * half, area.barY, half, 100).setName(`hero-${m}`).setInteractive({ useHandCursor: true });
            zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.pickMode(m));
            this.container.add(zone);
        });

        this.applyMode();
    }

    private pickMode (mode: Mode): void
    {
        if (mode !== this.mode)
        {
            uiPressFeedback();
            this.mode = mode;
            this.look = player.worn;
            this.applyMode();
            this.bear.pop();
        }
    }

    private applyMode (): void
    {
        const wear = this.mode === 'wear';
        this.room.setAlpha(wear ? 0.5 : 1);
        this.wearUi.setVisible(wear);
        this.houseUi.setVisible(!wear);
        this.toggle.redraw();
        this.houseArts.forEach((a, id) =>
        {
            // Пока одеваем мишку, домик — бледный фон и на нажатия не отвечает.
            a.setAlpha(wear ? 0.35 : 1).setVisible(!wear || player.house.includes(id));

            if (a.input)
            {
                a.input.enabled = !wear;
            }
        });
        this.bear.setY((wear ? 110 : 248) + 170);
        this.redrawWear();
    }

    private drawToggle (c: Ctx): void
    {
        slab(c, 0, 0, 250, 45, 17, '#0F4A50', '#08292D', 0);
        const on = this.mode === 'wear' ? 0 : 1;
        c.beginPath();
        c.roundRect(6 + on * 120, 6, 118, 33, 12);
        c.fillStyle = '#FFF3DA';
        c.fill();
        [ S.wearTab, S.houseTab ].forEach((t, i) => text(c, t, 65 + i * 120, 23, { size: 16, heavy: true, align: 'center', color: i === on ? INK : '#FFFFFF' }));
    }

    // ---------- одежда ----------

    private redrawWear (): void
    {
        const k = this.mode === 'house' ? 0.95 : 1.12;
        const outfit = wornOutfit(this.look);
        this.bear.redraw((c) =>
        {
            c.translate(140, 312);
            c.scale(k, k);
            drawHeroFigure(c, outfit, 'saved');
        });

        if (this.mode === 'wear')
        {
            [ ...this.slots.values(), ...this.cells, this.info, this.action ].forEach((a) => a.redraw());
        }
    }

    private drawSlot (c: Ctx, s: WearSlot): void
    {
        const on = s === this.slot;
        slab(c, 3, 0, 74, 74, 20, on ? '#FFC93A' : '#FFF3DA', on ? '#D4860E' : '#CDB184', 4);
        const it = wearItem(s, player.worn[s]);

        if (it)
        {
            drawWearIcon(c, s, it.id, 13, 10, 54, 52);
        }

        c.beginPath();
        c.roundRect(0, 87, 80, 37, 10);
        c.fillStyle = 'rgba(255,250,236,.94)';
        c.fill();
        text(c, S.slotShort[s], 40, 97, { size: 13, heavy: true, align: 'center', max: 76 });
        text(c, it ? S.value[s](it.value) : S.empty, 40, 113, { size: 13, align: 'center' });
    }

    private pickSlot (s: WearSlot): void
    {
        this.slot = s;
        this.look = player.worn;
        this.redrawWear();
    }

    private drawInfo (c: Ctx): void
    {
        card(c, 0, 0, 362, 256, 26);
        const it = wearItem(this.slot, this.look[this.slot]);
        text(c, it ? S.item[it.id] : S.slot[this.slot], 18, 25, { size: 19, heavy: true });
        text(c, it ? S.about[this.slot](it.value) : isDressed(player.worn) ? S.pick : S.undressed, 18, 50, { size: 15, max: 328 });
    }

    private drawCell (c: Ctx, i: number): void
    {
        const it = WEAR[this.slot][i];
        const on = this.look[this.slot] === it.id;
        c.beginPath();
        c.roundRect(1.5, 1.5, 76, 93, 17);
        c.fillStyle = on ? '#CFF8EA' : '#F6E4BF';
        c.fill();

        if (on)
        {
            c.strokeStyle = '#14876B';
            c.lineWidth = 3;
            c.stroke();
        }

        drawWearIcon(c, this.slot, it.id, 11, 9, 57, 50);

        if (player.ownsWear(this.slot, it.id))
        {
            text(c, player.worn[this.slot] === it.id ? S.worn : S.owned, 39.5, 80, { size: 13, heavy: true, align: 'center' });
        }
        else
        {
            price(c, 39.5, 79, it.price, 'center');
        }
    }

    private tryOn (i: number): void
    {
        this.look = { ...player.worn, [this.slot]: WEAR[this.slot][i].id };
        this.redrawWear();
        this.bear.pop();
    }

    private drawAction (c: Ctx): void
    {
        const it = wearItem(this.slot, this.look[this.slot]);

        if (!it)
        {
            button(c, 262, 52, S.pickButton, 'off');
        }
        else if (player.worn[this.slot] === it.id)
        {
            button(c, 262, 52, S.takeOff, 'plain');
        }
        else if (player.ownsWear(this.slot, it.id))
        {
            button(c, 262, 52, S.putOn, 'go');
        }
        else
        {
            button(c, 262, 52, S.buy, 'go', it.price);
        }
    }

    private act (): void
    {
        const { slot } = this;
        const it = wearItem(slot, this.look[slot]);

        if (!it)
        {
            this.host.toast(S.pick);

            return;
        }

        if (player.worn[slot] === it.id)
        {
            player.wear(slot, null);
        }
        else if (player.ownsWear(slot, it.id))
        {
            player.wear(slot, it.id);
        }
        else if (player.buyWear(slot, it.id))
        {
            player.wear(slot, it.id);
            analytics.track('purchase', { kind: 'wear', item: it.id, price: it.price, balance: player.balance });
            this.bought(S.boughtWear(S.item[it.id]));
        }
        else
        {
            this.refuse(STRINGS.needStars(it.price - player.balance));

            return;
        }

        this.look = player.worn;
        this.redrawWear();
        this.bear.pop();
        this.slots.get(slot)?.pop();
    }

    // ---------- домик ----------

    private addHouseItem (id: HouseItemId): void
    {
        const { x, y, w, h } = HOUSE_PLACE[id];
        this.houseArts.set(id, this.art(x, y, w, h, (c) =>
        {
            if (player.house.includes(id))
            {
                drawHouseItem(c, id, w, h);

                return;
            }

            // Ещё не куплено: бледный силуэт на своём месте и цена.
            c.save();
            drawHouseItem(c, id, w, h);
            c.globalCompositeOperation = 'source-in';
            c.fillStyle = 'rgba(122,63,20,.3)';
            c.fillRect(-10, -10, w + 20, h + 20);
            c.restore();
            price(c, w / 2, h / 2, housePrice(id), 'center');
        }, () => this.tapHouse(id), `house-${id}`));
    }

    private tapHouse (id: HouseItemId): void
    {
        const a = this.houseArts.get(id);

        if (player.house.includes(id))
        {
            a?.pop();
            this.host.toast(S.furniture[id]);
        }
        else if (player.buyHouse(id))
        {
            a?.redraw();
            a?.pop();
            this.cosy.redraw();
            this.bear.pop();
            analytics.track('purchase', { kind: 'house', item: id, price: housePrice(id), balance: player.balance });
            this.bought(S.placed(S.furniture[id]));
        }
        else
        {
            this.refuse(STRINGS.needStars(housePrice(id) - player.balance));
        }
    }

    private drawCosy (c: Ctx): void
    {
        const n = player.house.length;
        const total = HOUSE_ITEMS.length;
        const bonus = cosyBonus(n);
        card(c, 0, 0, 362, 104, 26);
        text(c, S.cosy(n, total), 18, 24, { size: 18, heavy: true });
        text(c, `+${bonus}`, 318, 24, { size: 18, heavy: true, align: 'right' });
        star(c, 332, 23, 24);
        drawCosyBar(c, 18, 41, 326, 16, n / total, COSY_STEPS.slice(0, -1).map((s) => s / total));
        const next = COSY_STEPS.find((s) => s > n);
        text(c, next === undefined ? S.cosyFull : S.cosyNext(next - n, bonus + 1), 18, 77, { size: 15, max: 328 });
    }
}
