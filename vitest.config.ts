import { defineConfig } from 'vitest/config';

// Юнит-тесты гоняются в Node без браузера: логика поля не зависит от Phaser.
export default defineConfig({
    test: {
        include: ['tests/**/*.test.ts'],
        environment: 'node'
    }
});
