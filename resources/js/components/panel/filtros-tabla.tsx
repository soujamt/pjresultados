import {
    type Icono,
    IconoBorrador,
    IconoBuscar,
    IconoCerrar,
    IconoChevronAbajo,
    IconoFiltro,
} from '@/components/iconos';
import { FiltroActivo } from '@/components/panel/filtro-activo';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { normalizar } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { AnimatePresence } from 'motion/react';
import { Fragment, type ReactNode, useId, useState } from 'react';

/* -------------------------------------------------------------------------
 * Filtros de las tablas del panel, iguales en todas las páginas:
 *
 * - <FiltroTabla>: botón de la barra que abre sus opciones. Con muchas
 *   opciones trae su propio buscador; marca una (radio) o varias (casillas);
 *   el botón dice lo elegido («Estado: Publicado +1»). Con `secciones` agrupa
 *   varios filtros en uno («Más filtros»).
 * - <FiltrosActivos>: la fila de chips de lo aplicado, con «Limpiar todo».
 * ---------------------------------------------------------------------- */

export interface OpcionFiltro {
    valor: string;
    etiqueta: string;
    /** Ícono o punto de color, ya con su tinte: <IconoCheck className="text-emerald-600" />. */
    icono?: ReactNode;
    /** Texto secundario a la derecha del nombre («SECGEN»). */
    detalle?: string;
    /** Cuántos registros tiene, si el servidor lo sabe. */
    cantidad?: number;
}

export interface SeccionFiltro {
    /** El nombre del filtro en la URL: 'estado', 'tipo'. */
    clave: string;
    /** Título de la sección («Tipo»); en un filtro de una sola sección no hace falta. */
    titulo?: string;
    opciones: OpcionFiltro[];
    elegidos: string[];
    /** Una sola opción a la vez (radio). Por defecto, varias (casillas). */
    unica?: boolean;
}

interface FiltroTablaProps {
    /** «Estado», «Categoría», «Más filtros». */
    etiqueta: string;
    icono?: Icono;
    secciones: SeccionFiltro[];
    onCambiar: (clave: string, elegidos: string[]) => void;
    /** Quita todo lo elegido en este filtro. */
    onLimpiar: () => void;
    /** Buscador dentro del filtro. Por defecto, desde 8 opciones. */
    buscable?: boolean;
    /** «Buscar categoría…» */
    ayudaBusqueda?: string;
    /** Sin ninguna opción: «No hay tipos de reclamo habilitados.» */
    vacio?: string;
    className?: string;
}

/** Desde cuántas opciones el filtro trae su propio buscador. */
const BUSCABLE_DESDE = 6;

function coincide(opcion: OpcionFiltro, consulta: string): boolean {
    return normalizar(`${opcion.etiqueta} ${opcion.detalle ?? ''}`).includes(consulta);
}

/** Nombre de una opción elegida, aunque ya no esté en la lista (un valor viejo de la URL). */
function nombreDe(opciones: OpcionFiltro[], valor: string): string {
    return opciones.find((opcion) => opcion.valor === valor)?.etiqueta ?? valor;
}

/** Qué dice el botón: el nombre del filtro y, si hay uno solo elegido, cuál. */
function resumen(secciones: SeccionFiltro[]): { primero: string | null; total: number } {
    const elegidos = secciones.flatMap((seccion) => seccion.elegidos.map((valor) => nombreDe(seccion.opciones, valor)));

    return { primero: secciones.length === 1 ? (elegidos[0] ?? null) : null, total: elegidos.length };
}

function FilaOpcion({ id, opcion, control }: { id: string; opcion: OpcionFiltro; control: ReactNode }) {
    return (
        <label
            htmlFor={id}
            className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors duration-100 select-none hover:bg-accent has-data-[state=checked]:font-medium has-[:focus-visible]:bg-accent"
        >
            {control}
            {opcion.icono && (
                <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
                    {opcion.icono}
                </span>
            )}
            {/* Hasta dos líneas: los nombres de oficina son largos y cortados a una no se distinguen. */}
            <span className="line-clamp-2 min-w-0 flex-1 leading-snug" title={opcion.etiqueta}>
                {opcion.etiqueta}
                {opcion.detalle && <span className="font-normal text-muted-foreground"> · {opcion.detalle}</span>}
            </span>
            {opcion.cantidad !== undefined && (
                <span className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums">
                    {formatoNumero.format(opcion.cantidad)}
                </span>
            )}
        </label>
    );
}

function ListaSeccion({
    seccion,
    consulta,
    onCambiar,
}: {
    seccion: SeccionFiltro;
    consulta: string;
    onCambiar: (clave: string, elegidos: string[]) => void;
}) {
    const base = useId();
    const visibles = consulta === '' ? seccion.opciones : seccion.opciones.filter((o) => coincide(o, consulta));
    const idTitulo = `${base}-titulo`;

    if (visibles.length === 0) {
        return null;
    }

    const titulo = seccion.titulo && (
        <p id={idTitulo} className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
            {seccion.titulo}
        </p>
    );

    if (seccion.unica) {
        return (
            <div>
                {titulo}
                <RadioGroup
                    aria-labelledby={seccion.titulo ? idTitulo : undefined}
                    aria-label={seccion.titulo ? undefined : seccion.clave}
                    value={seccion.elegidos[0] ?? ''}
                    onValueChange={(valor) => onCambiar(seccion.clave, valor === '' ? [] : [valor])}
                    className="gap-0"
                >
                    {visibles.map((opcion) => {
                        const id = `${base}-${opcion.valor}`;

                        return (
                            <FilaOpcion
                                key={opcion.valor}
                                id={id}
                                opcion={opcion}
                                control={<RadioGroupItem id={id} value={opcion.valor} />}
                            />
                        );
                    })}
                </RadioGroup>
            </div>
        );
    }

    return (
        <div role="group" aria-labelledby={seccion.titulo ? idTitulo : undefined}>
            {titulo}
            {visibles.map((opcion) => {
                const id = `${base}-${opcion.valor}`;
                const marcado = seccion.elegidos.includes(opcion.valor);

                return (
                    <FilaOpcion
                        key={opcion.valor}
                        id={id}
                        opcion={opcion}
                        control={
                            <Checkbox
                                id={id}
                                checked={marcado}
                                onCheckedChange={(valor) =>
                                    onCambiar(
                                        seccion.clave,
                                        valor === true
                                            ? [...seccion.elegidos, opcion.valor]
                                            : seccion.elegidos.filter((elegido) => elegido !== opcion.valor),
                                    )
                                }
                            />
                        }
                    />
                );
            })}
        </div>
    );
}

/**
 * Filtro de la barra de una tabla. Aplica al marcar (el panel queda abierto
 * para marcar más); «Limpiar» quita lo de este filtro.
 */
export function FiltroTabla({
    etiqueta,
    icono: IconoBoton = IconoFiltro,
    secciones,
    onCambiar,
    onLimpiar,
    buscable,
    ayudaBusqueda,
    vacio = 'No hay opciones para elegir.',
    className,
}: FiltroTablaProps) {
    const [abierto, setAbierto] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const consulta = normalizar(busqueda.trim());
    const totalOpciones = secciones.reduce((total, seccion) => total + seccion.opciones.length, 0);
    const conBuscador = buscable ?? totalOpciones >= BUSCABLE_DESDE;
    const { primero, total } = resumen(secciones);
    const sinResultados =
        consulta !== '' && secciones.every((seccion) => !seccion.opciones.some((opcion) => coincide(opcion, consulta)));

    return (
        <Popover
            open={abierto}
            onOpenChange={(siguiente) => {
                setAbierto(siguiente);

                if (!siguiente) {
                    setBusqueda('');
                }
            }}
        >
            <PopoverTrigger asChild>
                {/*
                 * El nombre accesible es el texto del botón (sin aria-label): así incluye lo que
                 * se ve, «Periodo: Este mes», como pide WCAG 2.5.3. La insignia se lee completa.
                 */}
                <Button
                    variant="outline"
                    className={cn(
                        'h-10 w-full min-w-0 justify-between gap-2 rounded-lg bg-card px-3 font-normal boton-superficie shadow-none @xl:w-auto @xl:max-w-72 dark:bg-card',
                        total > 0 && 'border-primary/50 bg-primary/[0.06] dark:bg-primary/[0.08]',
                        className,
                    )}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <IconoBoton
                            className={cn('size-4 shrink-0', total > 0 ? 'text-primary' : 'text-muted-foreground')}
                        />
                        {/* Nombre y valor en un solo texto: con el gap del flex quedaba «Estado : Vigente». */}
                        <span className="min-w-0 truncate">
                            {etiqueta}
                            {primero !== null && (
                                <>
                                    <span className="text-muted-foreground">: </span>
                                    <span className="font-medium text-foreground">{primero}</span>
                                </>
                            )}
                        </span>
                        {total > (primero !== null ? 1 : 0) && (
                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
                                <span className="sr-only">{primero !== null ? ', ' : ': '}</span>
                                {primero !== null ? `+${total - 1}` : total}
                                <span className="sr-only">
                                    {primero !== null ? ' más' : total === 1 ? ' elegido' : ' elegidos'}
                                </span>
                            </span>
                        )}
                    </span>
                    <IconoChevronAbajo
                        className={cn(
                            'size-4 shrink-0 text-muted-foreground transition-transform duration-150',
                            abierto && 'rotate-180',
                        )}
                    />
                </Button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                sideOffset={6}
                className="flex max-h-[min(28rem,var(--radix-popover-content-available-height))] w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden p-0"
                onOpenAutoFocus={(evento) => {
                    // Con buscador, el foco va al buscador (lo hace autoFocus); sin él, a la primera opción.
                    if (conBuscador) {
                        evento.preventDefault();
                    }
                }}
            >
                <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
                    <p className="text-sm font-medium">{etiqueta}</p>
                    {total > 0 && (
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={onLimpiar}
                            className="-me-1 text-muted-foreground hover:text-foreground"
                        >
                            <IconoBorrador />
                            Limpiar
                        </Button>
                    )}
                </div>

                {conBuscador && (
                    <div className="relative border-b p-2">
                        <IconoBuscar className="pointer-events-none absolute top-1/2 left-4.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            autoFocus
                            type="search"
                            value={busqueda}
                            onChange={(evento) => setBusqueda(evento.target.value)}
                            placeholder={ayudaBusqueda ?? `Buscar en ${etiqueta.toLowerCase()}…`}
                            aria-label={ayudaBusqueda?.replace(/…$/, '') ?? `Buscar en ${etiqueta.toLowerCase()}`}
                            className="h-9 rounded-md ps-8 pe-8 shadow-none [&::-webkit-search-cancel-button]:hidden"
                        />
                        {busqueda && (
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setBusqueda('')}
                                aria-label="Borrar búsqueda"
                                className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground"
                            >
                                <IconoCerrar />
                            </Button>
                        )}
                    </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                    {totalOpciones === 0 ? (
                        <p className="px-2 py-6 text-center text-sm text-pretty text-muted-foreground">{vacio}</p>
                    ) : sinResultados ? (
                        <p className="px-2 py-6 text-center text-sm text-pretty text-muted-foreground">
                            Nada coincide con «{busqueda.trim()}».
                        </p>
                    ) : (
                        secciones.map((seccion, indice) => (
                            <Fragment key={seccion.clave}>
                                {indice > 0 && <div aria-hidden="true" className="mx-2 my-1.5 h-px bg-border" />}
                                <ListaSeccion seccion={seccion} consulta={consulta} onCambiar={onCambiar} />
                            </Fragment>
                        ))
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}

export interface FiltroAplicado {
    /** Única en la fila: 'estado-PUBLICADO'. */
    clave: string;
    etiqueta: string;
    valor: string;
    onQuitar: () => void;
}

/**
 * Fila de lo aplicado, debajo de la barra: un chip por valor y «Limpiar todo».
 * Sin nada aplicado no se pinta.
 */
export function FiltrosActivos({ filtros, onLimpiarTodo }: { filtros: FiltroAplicado[]; onLimpiarTodo: () => void }) {
    if (filtros.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <AnimatePresence initial={false} mode="popLayout">
                {filtros.map((filtro) => (
                    <FiltroActivo
                        key={filtro.clave}
                        etiqueta={filtro.etiqueta}
                        valor={filtro.valor}
                        onQuitar={filtro.onQuitar}
                    />
                ))}
            </AnimatePresence>
            {filtros.length > 1 && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onLimpiarTodo}
                    className="h-8 text-muted-foreground hover:text-foreground"
                >
                    <IconoBorrador />
                    Limpiar todo
                </Button>
            )}
        </div>
    );
}

/** Los elegidos de una sección como chips de <FiltrosActivos>. */
export function aplicadosDe(
    seccion: Pick<SeccionFiltro, 'clave' | 'opciones' | 'elegidos'>,
    etiqueta: string,
    onQuitar: (valor: string) => void,
): FiltroAplicado[] {
    return seccion.elegidos.map((valor) => ({
        clave: `${seccion.clave}-${valor}`,
        etiqueta,
        valor: nombreDe(seccion.opciones, valor),
        onQuitar: () => onQuitar(valor),
    }));
}
