let llegadaConsumida = false;

/**
 * true solo para la primera página que se monta tras abrir un enlace o
 * escribir la dirección. Da false al recargar o al volver con Atrás desde
 * otro sitio (ahí el navegador ya restaura el scroll) y en las visitas
 * posteriores de Inertia dentro del portal.
 */
export function esLlegadaPorEnlace(): boolean {
    if (llegadaConsumida) {
        return false;
    }

    llegadaConsumida = true;

    const [navegacion] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];

    return navegacion?.type === 'navigate';
}

/**
 * Clic normal (botón principal, sin Ctrl/Cmd/Mayús/Alt): se intercepta para
 * hacer una recarga parcial. Los demás abren el enlace como siempre (otra
 * pestaña, otra ventana).
 */
export function esClicSimple(evento: {
    button: number;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
}): boolean {
    return evento.button === 0 && !evento.metaKey && !evento.ctrlKey && !evento.shiftKey && !evento.altKey;
}

/** Cada portal vive en su dominio, así que una sola clave por sessionStorage basta. */
const CLAVE_VOLVER = 'portal:volver';

/**
 * Se llama al abrir una ficha desde el listado: guarda el listado (con sus
 * filtros y página) y la ficha a la que se fue, para que esta pueda volver.
 */
export function recordarListado(urlFicha: string): void {
    try {
        sessionStorage.setItem(
            CLAVE_VOLVER,
            JSON.stringify({
                lista: window.location.pathname + window.location.search,
                ficha: new URL(urlFicha, window.location.href).pathname,
            }),
        );
    } catch {
        // Sin almacenamiento (navegación privada estricta): la ficha vuelve a la portada.
    }
}

/**
 * El listado desde el que se abrió esta ficha en esta pestaña, o null si se
 * llegó por otro camino (un enlace compartido, el buscador de Google).
 */
export function listadoDeOrigen(): string | null {
    try {
        const guardado: unknown = JSON.parse(sessionStorage.getItem(CLAVE_VOLVER) ?? 'null');

        if (
            typeof guardado === 'object' &&
            guardado !== null &&
            'lista' in guardado &&
            'ficha' in guardado &&
            typeof guardado.lista === 'string' &&
            guardado.ficha === window.location.pathname
        ) {
            return guardado.lista;
        }
    } catch {
        // Valor corrupto o sin almacenamiento: como si no hubiera origen.
    }

    return null;
}
