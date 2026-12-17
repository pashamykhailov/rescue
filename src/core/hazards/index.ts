// «Беда на поле»: угроза мира заходит и на поле, растёт вместе со шкалой и уходит, когда угроза падает.
//
// Как устроено:
// - types.ts        — общий язык: BoardHazard (что умеет любая беда), HazardAction (что она сделала с полем), HazardCover (что видно);
// - HazardBase.ts   — основа беды: ступени по угрозе, выбор столбца, помощники (bottomRows, columns, touches);
// - wave.ts, lava.ts, sand.ts, ice.ts, waterfall.ts, hole.ts — по файлу на беду: её числа (*_RULES) и поведение;
// - rules.ts        — все числа вместе (HAZARD_RULES) — их крутит бот баланса;
// - registry.ts     — какая беда у какого мира (HAZARD_OF) и как её создать (HAZARD_MAKERS);
// - HazardDirector  — одна точка входа для уровня и бота: следит, чтобы на поле был ход, помнит закрытые клетки.
//
// Новая беда: класс-наследник HazardBase в своём файле + блок в rules.ts + строка в registry.ts,
// рисунок — src/game/view/hazards/painters (+ строка в их реестре), тексты — STRINGS.hazard, звук — Sfx.hazard.
export * from './types';
export { HazardBase, stepOf, touches, bottomRows, columns } from './HazardBase';
export * from './rules';
export * from './registry';
export * from './HazardDirector';
export { WaveHazard, WAVE_RULES } from './wave';
export type { WaveRules } from './wave';
export { LavaHazard, LAVA_RULES } from './lava';
export type { LavaRules } from './lava';
export { SandHazard, SAND_RULES } from './sand';
export type { SandRules } from './sand';
export { IceHazard, ICE_RULES } from './ice';
export type { IceRules } from './ice';
export { WaterfallHazard, FALL_RULES } from './waterfall';
export type { FallRules } from './waterfall';
export { HoleHazard, HOLE_RULES } from './hole';
export type { HoleRules } from './hole';
