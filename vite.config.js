import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const proxy = {
    '/api': {
        target: 'https://api.muapi.ai',
        changeOrigin: true,
        secure: false
    },
    // Local ComfyUI. Set COMFY_URL if it is not on the default port.
    '/comfy': {
        target: process.env.COMFY_URL || 'http://127.0.0.1:8188',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/comfy/, ''),
        configure: (server) => {
            server.on('proxyReq', (proxyReq, req) => {
                // ComfyUI rejects foreign origins. Hide ours, but leave any other
                // site's Origin in place so ComfyUI still blocks it.
                const { origin, host } = req.headers;
                if (origin === `http://${host}`) proxyReq.removeHeader('origin');
            });
        }
    }
};

export default defineConfig({
    plugins: [
        tailwindcss(),
    ],
    server: { proxy },
    preview: { proxy }
});
