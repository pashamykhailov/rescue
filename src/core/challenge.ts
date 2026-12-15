import type { Stars } from './rescueRun';

/** Вызов другу: какой уровень пройти и сколько звёзд набрал тот, кто зовёт. Всё лежит в самой ссылке, сервер не нужен. */
export interface Challenge
{
    readonly level: number;
    readonly stars: Stars;
}

const PARAM = 'c';
const MAX_LEVEL = 99999;

/** Адрес игры с вызовом: …/?c=23-3 */
export function challengeUrl (base: string, { level, stars }: Challenge): string
{
    const url = new URL(base);
    url.search = '';
    url.hash = '';
    url.searchParams.set(PARAM, `${level}-${stars}`);

    return url.toString();
}

/** Вызов из адреса страницы; null — его там нет или ссылка испорчена. */
export function parseChallenge (search: string): Challenge | null
{
    const m = /^(\d{1,5})-([123])$/.exec(new URLSearchParams(search).get(PARAM) ?? '');
    const level = Number(m?.[1]);

    return m && level >= 1 && level <= MAX_LEVEL ? { level, stars: Number(m[2]) as Stars } : null;
}
