import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Clave que usaba la versión anterior (Flux): se conserva para que cada
 * persona mantenga el tema que ya había elegido.
 */
const CLAVE_TEMA = 'flux.appearance';

/** Lo que se guarda: claro, oscuro o el del sistema operativo. */
export type ModoTema = 'light' | 'dark' | 'system';

function suscribir(avisar: () => void): () => void {
    const observador = new MutationObserver(avisar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observador.disconnect();
}

const esOscuro = (): boolean => document.documentElement.classList.contains('dark');

const sistemaOscuro = (): boolean => window.matchMedia('(prefers-color-scheme: dark)').matches;

/**
 * Pone o quita la clase `dark` apagando las transiciones dos fotogramas
 * (igual que en resources/js/app.js): si no, cada elemento anima su color
 * por separado y el cambio se ve como una mancha lenta. Los íconos del botón
 * (`data-icono-tema`) quedan fuera porque su cruce es la señal del cambio.
 */
function aplicarOscuro(oscuro: boolean): void {
    const sinTransiciones = document.createElement('style');
    sinTransiciones.textContent = '*:not([data-icono-tema]),*::before,*::after{transition:none!important}';
    document.head.append(sinTransiciones);

    document.documentElement.classList.toggle('dark', oscuro);
    // La barra del navegador en el celular sigue al fondo de la página (ver inertia.blade.php).
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0a0a0a' : '#fafafa');

    void document.body.offsetHeight;
    requestAnimationFrame(() => requestAnimationFrame(() => sinTransiciones.remove()));
}

function guardarModo(modo: ModoTema): void {
    try {
        localStorage.setItem(CLAVE_TEMA, modo);
    } catch {
        // Navegación privada sin almacenamiento: el cambio vale solo para esta visita.
    }
}

function leerModo(): ModoTema {
    try {
        const guardado = localStorage.getItem(CLAVE_TEMA);

        return guardado === 'dark' || guardado === 'system' ? guardado : 'light';
    } catch {
        return 'light';
    }
}

/**
 * Tema claro/oscuro. La vista raíz pone la clase `dark` antes del primer
 * pintado; aquí solo se lee y se alterna.
 */
export function useTema(): { oscuro: boolean; alternar: () => void } {
    const oscuro = useSyncExternalStore(suscribir, esOscuro, () => false);

    const alternar = useCallback(() => {
        const nuevoOscuro = !esOscuro();

        aplicarOscuro(nuevoOscuro);
        guardarModo(nuevoOscuro ? 'dark' : 'light');
    }, []);

    return { oscuro, alternar };
}

/**
 * El modo guardado (claro, oscuro o del sistema) y cómo cambiarlo, para la
 * página Apariencia. Con «sistema» sigue al sistema operativo también si
 * cambia mientras la página está abierta.
 */
export function useModoTema(): { modo: ModoTema; fijar: (modo: ModoTema) => void } {
    // 'light' en el SSR; el guardado se lee al montar.
    const [modo, setModo] = useState<ModoTema>('light');

    useEffect(() => setModo(leerModo()), []);

    useEffect(() => {
        if (modo !== 'system') {
            return;
        }

        const consulta = window.matchMedia('(prefers-color-scheme: dark)');
        const alCambiar = () => aplicarOscuro(consulta.matches);
        consulta.addEventListener('change', alCambiar);

        return () => consulta.removeEventListener('change', alCambiar);
    }, [modo]);

    const fijar = useCallback((siguiente: ModoTema) => {
        setModo(siguiente);
        guardarModo(siguiente);

        const oscuro = siguiente === 'system' ? sistemaOscuro() : siguiente === 'dark';

        if (oscuro !== esOscuro()) {
            aplicarOscuro(oscuro);
        }
    }, []);

    return { modo, fijar };
}
