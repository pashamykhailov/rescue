import type { Challenge } from '../core/challenge';
import { parseChallenge } from '../core/challenge';

/** Вызов друга, с которым открыли игру (ссылка вида …/?c=23-3). Живёт до «Принять вызов». */
let pending: Challenge | null = null;

/** Прочитать вызов из адреса и убрать его оттуда, чтобы обновление страницы не открывало его снова. */
export function readInvite (): Challenge | null
{
    pending = parseChallenge(window.location.search);

    if (pending)
    {
        window.history.replaceState(null, '', window.location.pathname);
    }

    return pending;
}

export function currentInvite (): Challenge | null
{
    return pending;
}

export function clearInvite (): void
{
    pending = null;
}
