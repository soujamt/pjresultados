import { IconoBorrador, IconoBuscar, IconoCerrar } from '@/components/iconos';
import { AvisoError } from '@/components/panel/aviso-error';
import { EstadoVacio } from '@/components/panel/estado-vacio';
import { Paginacion } from '@/components/panel/paginacion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Paginado } from '@/types';
import type { ReactNode } from 'react';

/* -------------------------------------------------------------------------
 * Tabla de las páginas del panel: barra (buscador, filtros, botón principal),
 * la tabla en pantallas anchas y tarjetas en las angostas, y el pie con el
 * conteo y la paginación.
 *
 * El cambio tabla ↔ tarjetas es por el ancho de la tarjeta (@container), no de
 * la ventana: con el menú lateral abierto la tabla necesita más pantalla.
 * ---------------------------------------------------------------------- */

/** Contenedor de la tabla con su barra y su pie. */
/**
 * «13/11/2026 07:49 pm» en dos líneas: la fecha y, debajo, la hora. Así la
 * columna cabe en 8rem y la tabla no se desborda a lo ancho.
 */
export function FechaHoraCelda({ valor }: { valor: string | null }) {
    if (!valor) {
        return <span className="text-muted-foreground">—</span>;
    }

    const [fecha, ...hora] = valor.split(' ');

    return (
        <div className="whitespace-nowrap tabular-nums">
            <p className="text-muted-foreground">{fecha}</p>
            {hora.length > 0 && <p className="text-xs text-muted-foreground">{hora.join(' ')}</p>}
        </div>
    );
}

export function TarjetaTabla({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <section className={cn('@container overflow-hidden rounded-2xl border bg-card shadow-xs', className)}>
            {children}
        </section>
    );
}

/**
 * Barra de arriba: el buscador, los filtros y, a la derecha, las acciones
 * (exportar, el botón principal). Todo va en una fila que se parte cuando no
 * cabe: las acciones siguen pegadas a la derecha de la última línea y nunca
 * quedan flotando a media altura. En la tarjeta angosta, todo apilado.
 */
export function BarraTabla({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
    return (
        <div className="flex flex-col gap-3 border-b p-4 @xl:flex-row @xl:flex-wrap @xl:items-center">
            {children}
            {accion && (
                <div className="flex shrink-0 flex-wrap gap-2 *:flex-1 @xl:ms-auto @xl:*:flex-none">{accion}</div>
            )}
        </div>
    );
}

interface BuscadorTablaProps {
    valor: string;
    onCambiar: (valor: string) => void;
    /** «Buscar órganos emisores…» */
    ayuda: string;
    /** Nombre accesible si `ayuda` no basta: «Buscar órganos emisores». */
    etiqueta?: string;
}

/** Buscador en vivo: busca solo al dejar de escribir (useTablaPanel). */
export function BuscadorTabla({ valor, onCambiar, ayuda, etiqueta }: BuscadorTablaProps) {
    return (
        <div role="search" className="relative w-full @xl:w-auto @xl:max-w-md @xl:min-w-64 @xl:flex-1">
            <IconoBuscar className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
            <Input
                type="search"
                value={valor}
                onChange={(evento) => onCambiar(evento.target.value)}
                placeholder={ayuda}
                aria-label={etiqueta ?? ayuda.replace(/…$/, '')}
                maxLength={100}
                enterKeyHint="search"
                className="h-10 rounded-lg bg-card ps-9.5 pe-9 boton-superficie shadow-none dark:bg-card [&::-webkit-search-cancel-button]:hidden"
            />
            {valor && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onCambiar('')}
                    aria-label="Borrar búsqueda"
                    className="absolute top-1/2 right-1.5 size-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                    <IconoCerrar className="size-4" />
                </Button>
            )}
        </div>
    );
}

/** Dónde va una columna en la tarjeta del celular. */
type LugarEnTarjeta = 'titulo' | 'estado' | 'dato' | 'completo' | 'oculta';

export interface ColumnaTabla<T> {
    id: string;
    titulo: string;
    celda: (fila: T) => ReactNode;
    /** Ancho y alineación de la columna en la tabla (th y td). */
    className?: string;
    /**
     * En la tarjeta: 'titulo' la encabeza, 'estado' va a su derecha, 'dato'
     * (por defecto) es un par título-valor en dos columnas, 'completo' ocupa
     * todo el ancho y 'oculta' no aparece.
     */
    tarjeta?: LugarEnTarjeta;
}

interface TablaPanelProps<T> {
    columnas: ColumnaTabla<T>[];
    paginado: Paginado<T>;
    clave: (fila: T) => string | number;
    /** Menú de acciones de la fila (en la tarjeta va arriba a la derecha). */
    acciones?: (fila: T) => ReactNode;
    /**
     * Desde qué ancho de la tarjeta se ve como tabla (antes, tarjetas). Por
     * defecto @4xl; con dos o tres columnas cabe antes, por ejemplo en una
     * columna de una página partida.
     */
    tablaDesde?: 'xl' | '2xl' | '4xl';
    /** Etiqueta de la tabla para lectores de pantalla: «Órganos emisores». */
    etiqueta: string;
    cargando?: boolean;
    /** Lo que se muestra sin filas. */
    vacio: ReactNode;
    /** Columna N° con el número de fila. Sin ella, la tabla gana ese ancho. */
    numerada?: boolean;
}

const claseCelda = 'px-4 py-3 align-middle';

/** Clases enteras (Tailwind no arma nombres): [la tabla, las tarjetas]. */
const CORTES = {
    xl: ['@xl:block', '@xl:hidden'],
    '2xl': ['@2xl:block', '@2xl:hidden'],
    '4xl': ['@4xl:block', '@4xl:hidden'],
} as const;

export function TablaPanel<T>({
    columnas,
    paginado,
    clave,
    acciones,
    etiqueta,
    cargando = false,
    vacio,
    tablaDesde = '4xl',
    numerada = true,
}: TablaPanelProps<T>) {
    const [verTabla, verTarjetas] = CORTES[tablaDesde];
    const filas = paginado.data;
    const numero = (indice: number) => (paginado.desde ?? 1) + indice;
    const columnasDe = (lugar: LugarEnTarjeta) => columnas.filter((columna) => (columna.tarjeta ?? 'dato') === lugar);
    const titulo = columnasDe('titulo')[0];
    const estado = columnasDe('estado')[0];
    const datos = columnas.filter((columna) => ['dato', 'completo'].includes(columna.tarjeta ?? 'dato'));

    return (
        <div
            aria-busy={cargando || undefined}
            className={cn('relative transition-opacity duration-200', cargando && 'pointer-events-none opacity-60')}
        >
            {cargando && (
                <div aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-acento/15">
                    <div className="h-full animate-barra-carga w-1/3 rounded-full bg-acento" />
                </div>
            )}

            {filas.length === 0 ? (
                vacio
            ) : (
                <>
                    {/* Escritorio: la tabla. */}
                    <div className={cn('hidden overflow-x-auto', verTabla)}>
                        <table className="w-full text-sm">
                            <caption className="sr-only">{etiqueta}</caption>
                            <thead className="bg-muted/50 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                <tr>
                                    {numerada && (
                                        <th scope="col" className={cn(claseCelda, 'w-14 py-2.5 font-medium')}>
                                            N°
                                        </th>
                                    )}
                                    {columnas.map((columna) => (
                                        <th
                                            key={columna.id}
                                            scope="col"
                                            className={cn(claseCelda, 'py-2.5 font-medium', columna.className)}
                                        >
                                            {columna.titulo}
                                        </th>
                                    ))}
                                    {acciones && (
                                        <th
                                            scope="col"
                                            className={cn(claseCelda, 'w-16 py-2.5 text-right font-medium')}
                                        >
                                            <span className="sr-only">Acciones</span>
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {filas.map((fila, indice) => (
                                    <tr
                                        key={clave(fila)}
                                        className="border-t transition-colors duration-150 hover:bg-muted/40"
                                    >
                                        {numerada && (
                                            <td className={cn(claseCelda, 'text-muted-foreground tabular-nums')}>
                                                {numero(indice)}
                                            </td>
                                        )}
                                        {columnas.map((columna) => (
                                            <td key={columna.id} className={cn(claseCelda, columna.className)}>
                                                {columna.celda(fila)}
                                            </td>
                                        ))}
                                        {acciones && (
                                            <td className={cn(claseCelda, 'py-2 text-right')}>{acciones(fila)}</td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Celular y tablet: una tarjeta por fila, con el estado y el menú arriba a la derecha. */}
                    <ul aria-label={etiqueta} className={cn('divide-y', verTarjetas)}>
                        {filas.map((fila) => (
                            <li key={clave(fila)} className="flex flex-col gap-3 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 pt-1 font-medium break-words text-foreground">
                                        {titulo?.celda(fila)}
                                    </div>
                                    <div className="-mr-1.5 flex shrink-0 items-center gap-1">
                                        {estado?.celda(fila)}
                                        {acciones?.(fila)}
                                    </div>
                                </div>

                                {datos.length > 0 && (
                                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                                        {datos.map((columna) => (
                                            <div
                                                key={columna.id}
                                                className={cn(
                                                    'min-w-0',
                                                    columna.tarjeta === 'completo' && 'col-span-2',
                                                )}
                                            >
                                                <dt className="text-xs text-muted-foreground">{columna.titulo}</dt>
                                                <dd className="mt-0.5 break-words text-foreground">
                                                    {columna.celda(fila)}
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}

interface VacioTablaProps {
    /** «órganos emisores»: arma «No hay órganos emisores…». */
    entidad: string;
    filtrado: boolean;
    onLimpiar: () => void;
    /** Botón para crear el primero, si el usuario puede. */
    accion?: ReactNode;
    /** Qué hacer para que aparezcan: «Se registran solas al importar…». */
    ayuda?: string;
}

/** Tabla sin filas: distingue «no hay ninguno» de «ninguno coincide con los filtros». */
export function VacioTabla({ entidad, filtrado, onLimpiar, accion, ayuda }: VacioTablaProps) {
    if (filtrado) {
        return (
            <EstadoVacio
                titulo="Sin resultados"
                ayuda={`Ningún registro de ${entidad} coincide con la búsqueda o los filtros.`}
            >
                <Button variant="outline" onClick={onLimpiar}>
                    <IconoBorrador />
                    Limpiar filtros
                </Button>
            </EstadoVacio>
        );
    }

    return (
        <EstadoVacio titulo={`Aún no hay ${entidad}`} ayuda={ayuda ?? 'Los registros que se agreguen aparecerán aquí.'}>
            {accion}
        </EstadoVacio>
    );
}

interface PieTablaProps {
    paginado: Paginado<unknown>;
    onPagina: (pagina: number) => void;
    hrefDePagina: (pagina: number) => string;
}

/** «Mostrando 1–10 de 34» y la paginación. */
export function PieTabla({ paginado, onPagina, hrefDePagina }: PieTablaProps) {
    if (paginado.total === 0) {
        return null;
    }

    return (
        <div className="flex flex-col items-center gap-3 border-t px-4 py-3 @xl:flex-row @xl:justify-between">
            <p className="text-sm text-muted-foreground tabular-nums">
                Mostrando{' '}
                <span className="font-medium text-foreground">
                    {formatoNumero.format(paginado.desde ?? 0)}–{formatoNumero.format(paginado.hasta ?? 0)}
                </span>{' '}
                de <span className="font-medium text-foreground">{formatoNumero.format(paginado.total)}</span>
            </p>
            <Paginacion
                paginaActual={paginado.paginaActual}
                ultimaPagina={paginado.ultimaPagina}
                onCambiar={onPagina}
                hrefDePagina={hrefDePagina}
            />
        </div>
    );
}

/** Aviso de que la lista no se pudo actualizar, dentro de la tarjeta. */
export function ErrorTabla({ mensaje, onReintentar }: { mensaje: string | null; onReintentar: () => void }) {
    if (!mensaje) {
        return null;
    }

    return (
        <div className="px-4 pt-4 *:mb-0">
            <AvisoError mensaje={mensaje} onReintentar={onReintentar} />
        </div>
    );
}
