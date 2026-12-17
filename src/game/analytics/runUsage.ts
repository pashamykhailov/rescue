/**
 * Чем игрок пользовался за забег — уходит вместе с level_won / level_lost / level_left.
 * Счётчики, а не отдельные события: не тратим лимит сервиса и сразу видно, помогло ли это победить.
 */
export interface RunUsage
{
    /** Лапка: сколько раз зарядилась и сколько раз ударили молнией. */
    paw_charged: number;
    paw_used: number;
    /** Сработал «Второй шанс» (сам, с 30-го уровня). */
    second_chance: boolean;
    /** Сюрпризы: сколько выпало и сколько собрали. */
    helper_seen: number;
    helper_used: number;
    rainbow_seen: number;
    rainbow_used: number;
    leak_seen: number;
    leak_caught: number;
    sticky_seen: number;
    /** Собрали или отлепили. */
    sticky_caught: number;
    bully_seen: number;
    bully_caught: number;
    /** Собранные спецфишки: линии (за 4) и цветные бомбы (за 5). */
    lines_made: number;
    bombs_made: number;
    /** Сколько раз игра сама показала ход. */
    hints_shown: number;
    /** Беда на поле: пытался сдвинуть закрытую фишку, обжёгся лавой, беда унесла фишек, отбился (плюх, лёд, скотч). */
    hazard_blocked: number;
    hazard_burns: number;
    hazard_taken: number;
    hazard_beaten: number;
}

export function emptyUsage (): RunUsage
{
    return {
        paw_charged: 0, paw_used: 0, second_chance: false,
        helper_seen: 0, helper_used: 0, rainbow_seen: 0, rainbow_used: 0,
        leak_seen: 0, leak_caught: 0, sticky_seen: 0, sticky_caught: 0, bully_seen: 0, bully_caught: 0,
        lines_made: 0, bombs_made: 0, hints_shown: 0,
        hazard_blocked: 0, hazard_burns: 0, hazard_taken: 0, hazard_beaten: 0
    };
}
