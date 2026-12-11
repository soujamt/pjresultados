import { useBusquedaEnVivo } from '@/hooks/use-busqueda-en-vivo';
import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';

type Cambios<F> = Partial<F> & { page?: number };

interface OpcionesVisita {
    /** Reemplaza la entrada del historial (lo que se escribe en el buscador). */
    reemplazar?: boolean;
    /** Se llama cuando llega la respuesta: para mover la vista a los resultados. */
    alTerminar?: () => void;
}

/** Textos del aviso cuando la lista no se pudo actualizar. */
export interface MensajesFiltrosUrl {
    sinConexion: string;
    sinRespuesta: string;
}

/** Los de las portadas públicas, que tutean. */
const MENSAJES_TU: MensajesFiltrosUrl = {
    sinConexion: 'No se pudo actualizar la lista. Revisa tu conexión.',
    sinRespuesta: 'El servidor no respondió. Inténtalo de nuevo en un momento.',
};

interface OpcionesFiltrosUrl<F> {
    /** Los filtros normalizados que devolvió el servidor. */
    filtros: F;
    /** Props que viajan en cada recarga parcial; el resto de la página se queda como está. */
    recargar: string[];
    /** Filtros (con la página) → parámetros de la URL, sin los valores por defecto. */
    aConsulta: (filtros: F & { page: number }) => Record<string, string | number>;
    /**
     * Dirección del listado, sin consulta. Por defecto '/': la portada de cada
     * portal, donde viven sus filtros. Un listado en otra ruta (los tickets de
     * incidencias, en /mis-tickets) la pasa para que las visitas y `urlDe` no
     * lleven a la portada.
     */
    ruta?: string;
    /**
     * Textos del aviso de error. Por defecto en tú, como las portadas; una
     * página que trata de usted (los tickets de incidencias) pasa los suyos.
     */
    mensajes?: MensajesFiltrosUrl;
    /**
     * Al llegar los resultados de lo escrito en el buscador. La barra de
     * búsqueda fija deja buscar con la lista recorrida: así la vista vuelve
     * al inicio de los resultados nuevos.
     */
    alTerminarBusqueda?: () => void;
}

/**
 * Filtros de un portal que viven en la URL. Cada portal dice qué props
 * recarga y cómo se escriben sus filtros; lo demás es igual en todos:
 *
 * - búsqueda en vivo que no pierde lo escrito (useBusquedaEnVivo);
 * - recarga parcial de Inertia que conserva estado y scroll;
 * - `cargando` mientras viaja y `error` si la red o el servidor fallan, con
 *   `reintentar` para repetir la última visita (antes la lista se quedaba
 *   vieja sin aviso y un 500 abría el modal de error de Inertia);
 * - `urlDe`, la dirección de unos filtros, para enlaces reales (que se abren
 *   en otra pestaña y que los buscadores pueden seguir).
 */
export function useFiltrosUrl<F extends { q: string }>({
    filtros,
    recargar,
    aConsulta,
    ruta = '/',
    mensajes = MENSAJES_TU,
    alTerminarBusqueda,
}: OpcionesFiltrosUrl<F>) {
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const ultimaVisitaRef = useRef<(() => void) | null>(null);

    const { busqueda, setBusqueda, termino, registrarVisita } = useBusquedaEnVivo(filtros.q, (q) =>
        visitar({ q } as Cambios<F>, { reemplazar: true, alTerminar: alTerminarBusqueda }),
    );

    /** Con los filtros del servidor (no con lo escrito): así coincide el HTML del SSR. */
    const urlDe = (cambios: Cambios<F> = {}): string => {
        const consulta = aConsulta({ ...filtros, page: 1, ...cambios });
        const texto = new URLSearchParams(
            Object.entries(consulta).map(([clave, valor]): [string, string] => [clave, String(valor)]),
        ).toString();

        return texto ? `${ruta}?${texto}` : ruta;
    };

    const visitar = (cambios: Cambios<F>, { reemplazar = false, alTerminar }: OpcionesVisita = {}) => {
        const siguiente = { ...filtros, q: termino, page: 1, ...cambios };

        registrarVisita(siguiente.q);

        const ir = () =>
            router.get(ruta, aConsulta(siguiente), {
                only: recargar,
                preserveState: true,
                preserveScroll: true,
                replace: reemplazar,
                onStart: () => {
                    setCargando(true);
                    setError(null);
                },
                onFinish: () => setCargando(false),
                onSuccess: () => alTerminar?.(),
                onNetworkError: () => {
                    setError(mensajes.sinConexion);

                    return false;
                },
                onHttpException: () => {
                    setError(mensajes.sinRespuesta);

                    return false;
                },
            });

        ultimaVisitaRef.current = ir;
        ir();
    };

    const reintentar = () => ultimaVisitaRef.current?.();

    return { busqueda, setBusqueda, cargando, error, visitar, reintentar, urlDe };
}
