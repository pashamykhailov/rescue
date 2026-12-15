import type Phaser from 'phaser';
import posthog from 'posthog-js';
import { STRINGS } from '../../../config/strings';
import type { MapToyId, SealId, TileSkinId } from '../../../core/goods';
import { MAP_TOYS, SEALS, SHOP_PRICE, TILE_SKINS } from '../../../core/goods';
import { refreshSkin } from '../../assets/loadTextures';
import { button, drawAwning, drawGood, drawShelf, price, tag, text } from '../../assets/shelfArt';
import { setSkin } from '../../assets/skin';
import { player } from '../../services';
import type { Art, TabHost, TabScreenArea } from './Stage';
import { TabScreen } from './Stage';

type GoodId = SealId | TileSkinId | MapToyId;
const S = STRINGS.shop;
const SHELVES = [ { id: 'seals', goods: SEALS }, { id: 'tiles', goods: TILE_SKINS }, { id: 'toys', goods: MAP_TOYS } ] as const;
const isToy = (id: GoodId): boolean => MAP_TOYS.some((t) => t === id);

/** «Магазин»: три полки под навесом. Только красота за звёзды — на победу не влияет. */
export class ShopScreen extends TabScreen
{
    private selected: GoodId = 'blueberry';
    private readonly goods = new Map<GoodId, Art>();
    private readonly buy: Art;

    constructor (scene: Phaser.Scene, area: TabScreenArea, host: TabHost)
    {
        super(scene, area, host, 'shop', { bg: 0xc4f3e3, low: 0x9ee8d2 }, 730);
        const left = this.left - 4;
        const w = this.right - this.left + 8;
        this.art(left, 72, w, 108, (c) =>
        {
            c.translate(-left, 0);
            drawAwning(c, left, left + w, 106);
        });
        this.title(STRINGS.tabs.shop, 111);

        SHELVES.forEach(({ id, goods }, r) =>
        {
            const y = 190 + r * 162;
            this.art(18, y, 354, 26, (c) => text(c, S.shelf[id], 4, 13, { size: 19, heavy: true }));
            this.art(10, y + 112, 370, 30, (c) => drawShelf(c, 370));
            goods.forEach((g, i) => this.goods.set(g, this.art(18 + i * 120, y + 27, 114, 122, (c) =>
            {
                if (g === this.selected)
                {
                    c.beginPath();
                    c.roundRect(0, 0, 114, 122, 20);
                    c.fillStyle = 'rgba(255,255,255,.75)';
                    c.fill();
                }

                c.save();
                c.translate(9, 4);
                drawGood(c, g, 96, 82);
                c.restore();

                if (player.inUse(g))
                {
                    tag(c, 57, 104, S.inUse);
                }
                else if (player.ownsGood(g))
                {
                    tag(c, 57, 104, S.owned, '#3F6F69');
                }
                else
                {
                    price(c, 57, 104, SHOP_PRICE[g], 'center');
                }
            }, () => this.select(g), `good-${g}`)));
        });

        this.buy = this.art(30, 676, 330, 54, (c) =>
        {
            const g = this.selected;

            if (!player.ownsGood(g))
            {
                button(c, 330, 54, S.name[g], 'go', SHOP_PRICE[g]);
            }
            else if (player.inUse(g))
            {
                button(c, 330, 54, isToy(g) ? S.removeToy : S.chosen(S.name[g]), isToy(g) ? 'plain' : 'off');
            }
            else
            {
                button(c, 330, 54, isToy(g) ? S.placeToy : S.take(S.name[g]), 'go');
            }
        }, () => this.act(), 'shop-action');
        // На низком экране полки прокручиваются, а кнопка всегда на виду.
        this.pinned.add(this.buy);
    }

    private select (g: GoodId): void
    {
        this.selected = g;
        this.redrawAll();
        this.goods.get(g)?.pop();
    }

    private act (): void
    {
        const g = this.selected;

        if (!player.ownsGood(g))
        {
            if (!player.buyGood(g))
            {
                this.refuse(STRINGS.needStars(SHOP_PRICE[g] - player.balance));

                return;
            }

            posthog.capture('shop_item_purchased', { item_id: g, price: SHOP_PRICE[g], is_toy: isToy(g) });
            this.bought(S.bought(S.name[g]));
        }
        else if (player.inUse(g) && !isToy(g))
        {
            return;
        }

        // Купленное сразу в деле: печать и фишки сменились, игрушка стоит на карте.
        player.use(g);

        if (!isToy(g))
        {
            setSkin(player);
            refreshSkin(this.scene);
        }

        this.redrawAll();
        this.goods.get(g)?.pop();
    }

    private redrawAll (): void
    {
        this.goods.forEach((a) => a.redraw());
        this.buy.redraw();
    }
}
