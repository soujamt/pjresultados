import { useCallback, useSyncExternalStore } from 'react';

/** Clave en localStorage; la lee también app.blade.php antes del primer pintado. */
const CLAVE = 'panel.menu';
const ATRIBUTO = 'data-menu-panel';

function suscribir(avisar: () => void): () => void {
    const observador = new MutationObserver(avisar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: [ATRIBUTO] });

    return () => observador.disconnect();
}

const estaPlegado = (): boolean => document.documentElement.getAttribute(ATRIBUTO) === 'plegado';

function marcar(plegar: boolean): void {
    if (plegar) {
        document.documentElement.setAttribute(ATRIBUTO, 'plegado');
    } else {
        document.documentElement.removeAttribute(ATRIBUTO);
    }
}

function preferenciaPlegado(): boolean {
    try {
        return localStorage.getItem(CLAVE) === 'plegado';
    } catch {
        return false;
    }
}

/**
 * Al llegar a una página: plegado si la página va sin columna (Inicio) y, si
 * no, como lo dejó el usuario. No toca la preferencia.
 */
export function aplicarMenuDeLaPagina(conColumna: boolean): void {
    marcar(!conColumna || preferenciaPlegado());
}

/**
 * Menú del módulo plegado (solo queda el riel). Igual que el tema: la vista
 * raíz pone `data-menu-panel` en el <html> antes del primer pintado y el CSS
 * (variante `menu-plegado:`) decide qué se ve, así la columna no aparece
 * abierta un instante al cargar. Aquí solo se lee y se alterna.
 *
 * Con `recordar` en false (en Inicio, que va sin columna) se abre o se cierra
 * solo para esta página: la preferencia guardada sigue igual.
 */
export function useMenuPlegado(): {
    plegado: boolean;
    alternar: (recordar?: boolean) => void;
    fijar: (plegar: boolean, recordar?: boolean) => void;
} {
    const plegado = useSyncExternalStore(suscribir, estaPlegado, () => false);

    const fijar = useCallback((siguiente: boolean, recordar = true) => {
        marcar(siguiente);

        if (!recordar) {
            return;
        }

        try {
            localStorage.setItem(CLAVE, siguiente ? 'plegado' : 'abierto');
        } catch {
            // Navegación privada sin almacenamiento: vale solo para esta visita.
        }
    }, []);

    const alternar = useCallback((recordar = true) => fijar(!estaPlegado(), recordar), [fijar]);

    return { plegado, alternar, fijar };
}
