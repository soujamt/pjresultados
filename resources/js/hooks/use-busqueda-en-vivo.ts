import { useEffect, useEffectEvent, useRef, useState } from 'react';

/** Espera tras la última tecla antes de buscar, como el wire:model.live.debounce de antes. */
const ESPERA_BUSQUEDA_MS = 400;

/**
 * Buscador en vivo sincronizado con el `q` de la URL.
 *
 * Recuerda el último término que se pidió al servidor, no el último que
 * llegó: así la respuesta a «consejo» no pisa «consejo univ» si la persona
 * siguió escribiendo. El campo solo sigue a la URL cuando el término cambia
 * por otra causa (atrás/adelante del navegador).
 *
 * Cada visita de la página debe llevar `termino` (lo escrito) y pasar por
 * `registrarVisita`: así otro filtro no descarta lo que se escribió y la
 * espera pendiente no lanza después una visita con filtros viejos.
 *
 * @param terminoDeUrl - el `q` normalizado que devolvió el servidor
 * @param buscar - visita con el término nuevo; se llama al terminar la espera
 */
export function useBusquedaEnVivo(
    terminoDeUrl: string,
    buscar: (termino: string) => void,
): {
    busqueda: string;
    setBusqueda: (valor: string) => void;
    termino: string;
    registrarVisita: (termino: string) => void;
} {
    const [busqueda, setBusqueda] = useState(terminoDeUrl);
    const pedidoRef = useRef(terminoDeUrl);
    const esperaRef = useRef<number | undefined>(undefined);
    const buscarAhora = useEffectEvent(buscar);

    useEffect(() => {
        const termino = busqueda.trim();

        if (termino === pedidoRef.current) {
            return;
        }

        esperaRef.current = window.setTimeout(() => buscarAhora(termino), ESPERA_BUSQUEDA_MS);

        return () => window.clearTimeout(esperaRef.current);
    }, [busqueda]);

    useEffect(() => {
        if (terminoDeUrl === pedidoRef.current) {
            return;
        }

        pedidoRef.current = terminoDeUrl;
        setBusqueda(terminoDeUrl);
    }, [terminoDeUrl]);

    const registrarVisita = (termino: string) => {
        window.clearTimeout(esperaRef.current);
        pedidoRef.current = termino;

        // Limpiar o quitar el chip de búsqueda: el campo lo refleja al instante.
        if (termino !== busqueda.trim()) {
            setBusqueda(termino);
        }
    };

    return { busqueda, setBusqueda, termino: busqueda.trim(), registrarVisita };
}
