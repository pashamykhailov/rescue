import startGame from './game/main';
import { initAnalytics } from './analytics';

initAnalytics();

document.addEventListener('DOMContentLoaded', () =>
{
    startGame('game-container');
});
