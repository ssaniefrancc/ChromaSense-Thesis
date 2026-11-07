import { preview } from 'vite'
await preview({
    configFile: false,
    preview: {
        host: '127.0.0.1',
        port: 4188,
        strictPort: true,
        proxy: { '/api': { target: 'http://127.0.0.1:5023', changeOrigin: false } },
    },
})
