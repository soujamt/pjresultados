import { useFiltrosUrl } from '@/hooks/use-filtros-url';

interface OpcionesTablaPanel<F extends { q: string }> {
    /** Dirección de la lista, sin consulta. */
    ruta: string;
    /** Filtros normalizados que devolvió el servidor. */
    filtros: F;
    /** Props que viajan al filtrar o paginar; el resto de la página se queda. */
    recargar: string[];
}

/**
 * Filtros de una tabla en la URL: `?q=…`, los demás con su nombre (`proceso`,
 * `unidad`, `estado`…) y `page`. Los vacíos y la página 1 no se escriben, así
 * los enlaces de siempre (?proceso=…&puesto=…) siguen funcionando.
 */
export function useTablaPanel<F extends { q: string }>({ ruta, filtros, recargar }: OpcionesTablaPanel<F>) {
    const tabla = useFiltrosUrl<F>({
        filtros,
        recargar,
        ruta,
        aConsulta: ({ page, ...resto }) => {
            const consulta: Record<string, string | number> = {};

            for (const [clave, valor] of Object.entries(resto)) {
                if (typeof valor === 'string' && valor !== '') {
                    consulta[clave] = valor;
                } else if (typeof valor === 'number') {
                    consulta[clave] = valor;
                }
            }

            if (page > 1) {
                consulta.page = page;
            }

            return consulta;
        },
    });

    /** Hay algún filtro aplicado además del proceso (para ofrecer «Limpiar filtros» en el vacío). */
    const filtrado = Object.entries(filtros).some(([clave, valor]) => clave !== 'proceso' && Boolean(valor));

    /** Vuelve a la lista sin filtros: el proceso elegido se conserva. */
    const limpiar = () =>
        tabla.visitar(
            Object.fromEntries(
                Object.keys(filtros)
                    .filter((clave) => clave !== 'proceso')
                    .map((clave) => [clave, clave === 'q' ? '' : null]),
            ) as Partial<F>,
        );

    return { ...tabla, filtrado, limpiar };
}
