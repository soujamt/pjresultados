import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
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
             * Fuentes descargadas al compilar y servidas desde el propio
             * servidor: no dependen de un CDN externo, que en la red de la
             * Corte puede estar bloqueado.
             */
            fonts: [
                bunny('Public Sans', {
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
