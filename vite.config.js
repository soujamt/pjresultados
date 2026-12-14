import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { fontsource } from 'laravel-vite-plugin/fonts';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, lazyPlugins } from 'vite-plus';

/**
 * Todo el sistema es Inertia + React: app.css y app.tsx, con las páginas en
 * resources/js/pages. Sin SSR: es un sistema interno detrás del ingreso y la
 * vista raíz aplica el tema antes del primer pintado.
 */
export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            /*
             * IBM Plex Sans, tomada del paquete @fontsource/ibm-plex-sans y
             * servida desde el propio servidor: ni el build la descarga de
             * internet ni el navegador la pide a un CDN, que en la red de la
             * Corte puede estar bloqueado.
             */
            fonts: [
                fontsource('IBM Plex Sans', {
                    alias: 'institucional',
                    variable: '--fuente-institucional',
                    weights: [400, 500, 600, 700],
                    preload: [{ weight: 400 }, { weight: 500 }, { weight: 600 }],
                    optimizedFallbacks: false,
                }),
            ],
        }),
        inertia(),
        react(),
        tailwindcss(),
    ]),
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    server: {
        cors: true,
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/storage/framework/views/**',
                '**/vendor/**',
            ],
        },
    },
});
