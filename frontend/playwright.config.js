import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
const brave = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
export default defineConfig({
    testDir: './tests',
    testMatch: ['analytics.spec.js', 'final-survey.spec.js'],
    workers: 1,
    timeout: 60000,
    use: {
        baseURL: 'http://127.0.0.1:4188',
        viewport: { width: 1440, height: 1000 },
        headless: true,
        launchOptions: {
            ...(existsSync(brave) ? { executablePath: brave } : {}),
            args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        },
        screenshot: 'only-on-failure',
    },
    webServer: [
        {
            command:
                '"' +
                resolve('../backend/.venv/Scripts/python.exe') +
                '" "' +
                resolve('../backend/tests/serve_analytics_fixture.py') +
                '"',
            url: 'http://127.0.0.1:5023/health',
            reuseExistingServer: false,
            timeout: 30000,
        },
        {
            command: 'node tests/serve-preview.mjs',
            url: 'http://127.0.0.1:4188',
            reuseExistingServer: false,
            timeout: 30000,
        },
    ],
})
