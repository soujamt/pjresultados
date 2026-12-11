import { type Icono, IconoCheckCuadro, IconoEquisCuadro } from '@/components/iconos';
import { AccionesFila, type AccionFila } from '@/components/panel/acciones-fila';
import {
    aplicadosDe,
    FiltrosActivos,
    FiltroTabla,
    type OpcionFiltro,
    type SeccionFiltro,
} from '@/components/panel/filtros-tabla';
import {
    BarraTabla,
    BuscadorTabla,
    type ColumnaTabla,
    ErrorTabla,
    PieTabla,
    TablaPanel,
    TarjetaTabla,
    VacioTabla,
} from '@/components/panel/tabla-panel';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import type { Paginado } from '@/types';
import type { FiltrosCatalogo } from '@/types/panel';
import type { ReactNode } from 'react';

/** Opciones del filtro de estado de los catálogos: «todos» es no elegir ninguno. */
const OPCIONES_ESTADO: OpcionFiltro[] = [
    {
        valor: 'HABILITADO',
        etiqueta: 'Habilitados',
        icono: <IconoCheckCuadro className="text-lime-600 dark:text-lime-400" />,
    },
    {
        valor: 'DESHABILITADO',
        etiqueta: 'Deshabilitados',
        icono: <IconoEquisCuadro className="text-rose-600 dark:text-rose-400" />,
    },
];

/**
 * Un filtro propio del catálogo, de un solo valor en la URL (?facultad=3):
 * va en la barra junto al de estado y, aplicado, en la fila de chips.
 */
export interface FiltroExtraCatalogo<F> {
    /** El nombre en la URL y en `filtros`: 'facultad'. */
    clave: Exclude<keyof F, 'q' | 'estado'> & string;
    /** «Facultad». */
    etiqueta: string;
    icono?: Icono;
    opciones: OpcionFiltro[];
    /** «Buscar facultad…» (el buscador aparece solo con muchas opciones). */
    ayudaBusqueda?: string;
}

interface TablaCatalogoProps<T extends { id: number; nombre: string }, F extends FiltrosCatalogo> {
    /** Dirección de la lista (rutas.indice). */
    ruta: string;
    /** Los de siempre (buscar, estado) y los propios del catálogo. */
    filtros: F;
    paginado: Paginado<T>;
    /** Nombre de la prop paginada, que viaja al filtrar o paginar: 'organos'. */
    prop: string;
    columnas: ColumnaTabla<T>[];
    /** «Órganos emisores»: nombre de la tabla para lectores de pantalla. */
    etiqueta: string;
    /** «órganos emisores»: para el vacío. */
    entidad: string;
    /** Texto del buscador: «Buscar por nombre o siglas…». */
    ayudaBuscar: string;
    /** El botón «Nuevo …» (si el usuario puede crear). */
    accion?: ReactNode;
    /** Acciones de la fila, ya filtradas por permisos (useCatalogoPanel().acciones). */
    acciones: (fila: T) => AccionFila[];
    /** Filtros propios del catálogo, después del de estado. */
    filtrosExtra?: FiltroExtraCatalogo<F>[];
    /** Ayuda del vacío sin filtros: cómo se agregan los primeros. */
    ayudaVacio?: string;
}

/**
 * Tabla de un catálogo del panel: buscador y filtros en la URL (el de estado
 * y los propios), los chips de lo aplicado, la tabla o las tarjetas, el vacío
 * (con «Limpiar filtros» si hay filtros) y la paginación.
 */
export function TablaCatalogo<T extends { id: number; nombre: string }, F extends FiltrosCatalogo>({
    ruta,
    filtros,
    paginado,
    prop,
    columnas,
    etiqueta,
    entidad,
    ayudaBuscar,
    accion,
    acciones,
    filtrosExtra = [],
    ayudaVacio,
}: TablaCatalogoProps<T, F>) {
    // Tipado con los filtros comunes: los propios viajan igual (useTablaPanel escribe todos en la URL).
    const tabla = useTablaPanel<FiltrosCatalogo>({ ruta, filtros, recargar: [prop, 'filtros'] });
    const visitarFiltros = (cambios: Record<string, string | null>) =>
        tabla.visitar(cambios as Parameters<typeof tabla.visitar>[0]);

    /** Un filtro de un valor como sección del kit: lo elegido es el valor de la URL, si hay. */
    const seccionDe = (clave: string, opciones: OpcionFiltro[]): SeccionFiltro => {
        const valor = (filtros as unknown as Record<string, string | null>)[clave];

        return { clave, opciones, elegidos: valor ? [valor] : [], unica: true };
    };

    const filtrar = (clave: string, elegidos: string[]) => visitarFiltros({ [clave]: elegidos[0] ?? null });

    const todos = [
        { clave: 'estado', etiqueta: 'Estado', icono: undefined, opciones: OPCIONES_ESTADO, ayudaBusqueda: undefined },
        ...filtrosExtra,
    ].map((filtro) => ({ ...filtro, seccion: seccionDe(filtro.clave, filtro.opciones) }));

    const aplicados = todos.flatMap(({ seccion, etiqueta: nombre }) =>
        aplicadosDe(seccion, nombre, () => filtrar(seccion.clave, [])),
    );

    /** «Limpiar todo» de los chips: quita los filtros y deja la búsqueda. */
    const limpiarFiltros = () => visitarFiltros(Object.fromEntries(todos.map(({ clave }) => [clave, null])));

    return (
        <TarjetaTabla>
            <BarraTabla accion={accion}>
                <BuscadorTabla
                    valor={tabla.busqueda}
                    onCambiar={tabla.setBusqueda}
                    ayuda={ayudaBuscar}
                    etiqueta={`Buscar ${entidad}`}
                />
                <div className="grid grid-cols-2 gap-3 @xl:flex @xl:flex-wrap">
                    {todos.map((filtro) => (
                        <FiltroTabla
                            key={filtro.clave}
                            etiqueta={filtro.etiqueta}
                            icono={filtro.icono}
                            secciones={[filtro.seccion]}
                            onCambiar={filtrar}
                            onLimpiar={() => filtrar(filtro.clave, [])}
                            ayudaBusqueda={filtro.ayudaBusqueda}
                        />
                    ))}
                </div>
            </BarraTabla>

            <FiltrosActivos filtros={aplicados} onLimpiarTodo={limpiarFiltros} />

            <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

            <TablaPanel
                columnas={columnas}
                paginado={paginado}
                clave={(fila) => fila.id}
                etiqueta={etiqueta}
                cargando={tabla.cargando}
                acciones={(fila) => <AccionesFila nombre={fila.nombre} acciones={acciones(fila)} />}
                vacio={
                    <VacioTabla
                        entidad={entidad}
                        filtrado={tabla.filtrado}
                        onLimpiar={tabla.limpiar}
                        accion={accion}
                        ayuda={ayudaVacio}
                    />
                }
            />

            <PieTabla
                paginado={paginado}
                onPagina={(page) => tabla.visitar({ page })}
                hrefDePagina={(page) => tabla.urlDe({ page })}
            />
        </TarjetaTabla>
    );
}
