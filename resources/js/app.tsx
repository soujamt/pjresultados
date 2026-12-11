import { createInertiaApp } from '@inertiajs/react';

/**
 * Entrada de las páginas Inertia + React. El plugin @inertiajs/vite convierte
 * `pages` en el resolutor con import.meta.glob.
 */
createInertiaApp({
    pages: './pages',
    title: (titulo) => (titulo ? `${titulo} | Resultados PJ` : 'Resultados PJ'),
    progress: {
        color: 'var(--primary)',
        delay: 200,
    },
});
