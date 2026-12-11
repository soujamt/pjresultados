import { iconoDelMenu, IconoBuscar, IconoCerrar, IconoFlechaIzquierda, IconoPlegarMenu } from '@/components/iconos';
import { Isologo } from '@/components/marca';
import { Atajo, useTeclaModificadora } from '@/components/panel/buscador-panel';
import { CuentaPanel } from '@/components/panel/cuenta-panel';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMenuPlegado } from '@/hooks/use-menu-plegado';
import { cn } from '@/lib/utils';
import type { MarcoPanel, ModuloPanel, PaginaPanel } from '@/types/panel';
import { Link, router } from '@inertiajs/react';
import { Dialog } from 'radix-ui';
import { type ReactNode, useEffect, useId, useState } from 'react';

/** Solo con el menú plegado y en el escritorio (en el cajón del celular nunca se pliega). */
const SOLO_PLEGADO = 'hidden md:menu-plegado:inline-flex';

const esEscritorio = () => window.matchMedia('(min-width: 48rem)').matches;

/** Sin `flex`: el Button ya es inline-flex y un `flex` aquí le ganaría (tailwind-merge) al `hidden` de SOLO_PLEGADO. */
const claseBotonRiel =
    'relative size-10 shrink-0 rounded-xl p-0 outline-none transition-[background-color,color,box-shadow,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-0 active:scale-[0.96]';

/** Raya corta entre secciones del riel. */
function Separador({ className }: { className?: string }) {
    return <span aria-hidden="true" className={cn('h-px w-5 shrink-0 rounded-full bg-white/10', className)} />;
}

/**
 * Nombre de un control del riel en un tooltip a la derecha, con su atajo si
 * lo tiene. `soloPlegado`: el control solo existe con el menú plegado; al
 * desplegarlo el tooltip se cierra a mano para que no quede flotando.
 */
function ConTooltip({
    etiqueta,
    atajo,
    soloPlegado = false,
    children,
}: {
    etiqueta: string;
    atajo?: string[];
    soloPlegado?: boolean;
    children: ReactNode;
}) {
    const { plegado } = useMenuPlegado();
    const [abierto, setAbierto] = useState(false);
    const oculto = soloPlegado && !plegado;

    useEffect(() => {
        if (oculto) {
            setAbierto(false);
        }
    }, [oculto]);

    return (
        <Tooltip open={abierto && !oculto} onOpenChange={setAbierto}>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent side="right" sideOffset={10} className="flex items-center gap-2">
                {etiqueta}
                {atajo && <Atajo teclas={atajo} className="opacity-70" />}
            </TooltipContent>
        </Tooltip>
    );
}

/**
 * El isologo del Poder Judicial en el riel, sobre su placa blanca. Con el
 * menú plegado, al pasar el cursor (o llegar con el tabulador) cede su lugar
 * al botón de desplegar.
 */
function Escudo({ onDesplegar }: { onDesplegar: () => void }) {
    const tecla = useTeclaModificadora();

    return (
        <div className="group/escudo relative size-10 shrink-0">
            <Link
                href="/inicio"
                aria-label="Inicio · Resultados PJ"
                className="flex size-10 items-center justify-center rounded-xl bg-white shadow-[0_2px_8px_-2px_rgb(0_0_0/0.6)] ring-1 ring-white/10 transition-opacity duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary/70 md:menu-plegado:group-hover/escudo:opacity-0 md:menu-plegado:group-has-[:focus-visible]/escudo:opacity-0"
            >
                <Isologo alt="" className="h-7 w-auto" />
            </Link>
            <ConTooltip etiqueta="Desplegar el menú" atajo={[tecla, 'B']} soloPlegado>
                <Button
                    variant="ghost"
                    aria-label="Desplegar el menú"
                    onClick={onDesplegar}
                    className={cn(
                        SOLO_PLEGADO,
                        claseBotonRiel,
                        'absolute inset-0 text-neutral-300 opacity-0 group-hover/escudo:opacity-100 hover:bg-white/[0.08] hover:text-white focus-visible:opacity-100',
                    )}
                >
                    <IconoPlegarMenu className="size-5 -scale-x-100" />
                </Button>
            </ConTooltip>
        </div>
    );
}

/** Un módulo en el riel: el de la página en el rojo institucional, el que se mira en un tono claro. */
function BotonModulo({
    modulo,
    mirando,
    expandido,
    idColumna,
    onElegir,
}: {
    modulo: ModuloPanel;
    mirando: boolean;
    expandido: boolean;
    idColumna: string;
    onElegir: (modulo: ModuloPanel) => void;
}) {
    const Icono = iconoDelMenu(modulo.icono);

    return (
        <ConTooltip etiqueta={modulo.nombre}>
            <Button
                variant="ghost"
                aria-label={modulo.nombre}
                aria-current={modulo.activo ? 'true' : undefined}
                aria-controls={modulo.paginas.length > 0 ? idColumna : undefined}
                aria-expanded={modulo.paginas.length > 0 ? expandido : undefined}
                onClick={() => onElegir(modulo)}
                className={cn(
                    claseBotonRiel,
                    modulo.activo
                        ? 'boton-relieve bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'
                        : 'text-neutral-400 hover:bg-white/[0.06] hover:text-white',
                    mirando &&
                        'bg-white/[0.1] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] md:menu-plegado:bg-transparent md:menu-plegado:text-neutral-400 md:menu-plegado:shadow-none',
                )}
            >
                <Icono className="size-[22px]" />
            </Button>
        </ConTooltip>
    );
}

const claseItem =
    'group/item flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none transition-[background-color,color] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/70';

/** Una página del menú del módulo. */
function ItemMenu({ pagina }: { pagina: PaginaPanel }) {
    const Icono = iconoDelMenu(pagina.icono);

    return (
        <Link
            href={pagina.href}
            aria-current={pagina.activo ? 'page' : undefined}
            className={cn(
                claseItem,
                pagina.activo
                    ? 'bg-white/[0.08] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_1px_2px_rgb(0_0_0/0.3)]'
                    : 'text-neutral-400 hover:bg-white/[0.05] hover:text-neutral-100',
            )}
        >
            <Icono
                duotono={!pagina.activo}
                className={cn(
                    'size-[18px] shrink-0 transition-colors duration-150',
                    pagina.activo ? 'text-pj-400' : 'text-neutral-400 group-hover/item:text-neutral-300',
                )}
            />
            <span className="truncate">{pagina.nombre}</span>
            {pagina.activo && (
                <span
                    aria-hidden="true"
                    className="ml-auto size-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_25%,transparent)]"
                />
            )}
        </Link>
    );
}

/**
 * La columna del módulo, en su propia superficie (un escalón más clara que
 * la carcasa). Plegada (variante `menu-plegado:`, solo desde md) se angosta
 * hasta desaparecer y, con visibility, queda fuera del tabulador.
 */
function CarcasaColumna({ id, pie, children }: { id: string; pie: ReactNode; children: ReactNode }) {
    return (
        <div
            id={id}
            className="w-[16.5rem] shrink-0 overflow-hidden py-2 pr-2 transition-[width,padding,visibility] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none md:menu-plegado:invisible md:menu-plegado:w-0 md:menu-plegado:pr-0"
        >
            <div className="flex h-full w-64 flex-col rounded-2xl bg-white/[0.035] p-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.05),inset_0_1px_0_rgb(255_255_255/0.04)]">
                {children}
                <div className="mt-2 shrink-0">{pie}</div>
            </div>
        </div>
    );
}

/**
 * Barra lateral: el riel de módulos y la columna con las páginas del módulo.
 * Tocar un módulo muestra sus páginas sin navegar; tocar el que ya se ve
 * pliega la columna (⌘B también). Inicio, que no tiene páginas, navega.
 *
 * En el celular va dentro de un cajón (`enCajon`): ahí la columna nunca se
 * pliega y el botón de la cabecera cierra el cajón.
 */
export function BarraLateral({
    marco,
    onBuscar,
    enCajon = false,
}: {
    marco: MarcoPanel;
    onBuscar: () => void;
    enCajon?: boolean;
}) {
    const { plegado, alternar, fijar } = useMenuPlegado();
    const tecla = useTeclaModificadora();
    const idColumna = useId();
    const [elegido, setElegido] = useState<string | null>(null);

    useEffect(() => router.on('navigate', () => setElegido(null)), []);

    const deLaPagina = marco.modulos.find((modulo) => modulo.activo);
    const conPaginas = (modulo: ModuloPanel | undefined) => (modulo && modulo.paginas.length > 0 ? modulo : undefined);
    const visible =
        marco.modulos.find((modulo) => modulo.id === elegido) ??
        conPaginas(deLaPagina) ??
        marco.modulos.find((modulo) => modulo.paginas.length > 0);
    const hayColumna = marco.modulos.some((modulo) => modulo.paginas.length > 0);
    // En Inicio, que va sin columna, abrirla o cerrarla no cambia la preferencia guardada.
    const recordar = marco.columna;

    const elegir = (modulo: ModuloPanel) => {
        // Inicio no tiene páginas que mostrar: se entra.
        if (modulo.paginas.length === 0) {
            router.visit(modulo.href);

            return;
        }

        const escritorio = !enCajon && esEscritorio();

        if (escritorio && !plegado && modulo.id === visible?.id) {
            fijar(true, recordar);

            return;
        }

        setElegido(modulo.activo ? null : modulo.id);

        if (escritorio && plegado) {
            fijar(false, recordar);
        }
    };

    const paginas = visible?.paginas.length ?? 0;
    const IconoVisible = iconoDelMenu(visible?.icono);

    const accion = enCajon ? (
        <Dialog.Close asChild>
            <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Cerrar el menú"
                className="shrink-0 rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
            >
                <IconoCerrar aria-hidden="true" />
            </Button>
        </Dialog.Close>
    ) : (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Plegar el menú"
                    aria-controls={idColumna}
                    aria-expanded={!plegado}
                    onClick={() => alternar(recordar)}
                    className="shrink-0 rounded-lg text-neutral-400 hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-0"
                >
                    <IconoPlegarMenu className="size-[18px]" />
                </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="flex items-center gap-2">
                Plegar el menú
                <Atajo teclas={[tecla, 'B']} className="opacity-70" />
            </TooltipContent>
        </Tooltip>
    );

    return (
        <div className="flex h-full">
            {/* Riel de módulos. */}
            <div className="flex h-full w-16 shrink-0 flex-col items-center py-3">
                <Escudo onDesplegar={() => fijar(false, recordar)} />

                <Separador className="mt-4" />

                <nav aria-label="Módulos" className="mt-3 flex min-h-0 flex-1 flex-col items-center gap-1.5 py-1">
                    {marco.modulos.map((modulo) => (
                        <BotonModulo
                            key={modulo.id}
                            modulo={modulo}
                            mirando={!modulo.activo && modulo.id === visible?.id}
                            expandido={!plegado && modulo.id === visible?.id}
                            idColumna={idColumna}
                            onElegir={elegir}
                        />
                    ))}
                </nav>

                <div className="mt-3 flex flex-col items-center gap-1.5">
                    <ConTooltip etiqueta="Buscar página" atajo={[tecla, 'K']} soloPlegado>
                        <Button
                            variant="ghost"
                            aria-label="Buscar página"
                            onClick={onBuscar}
                            className={cn(
                                SOLO_PLEGADO,
                                claseBotonRiel,
                                'text-neutral-400 hover:bg-white/[0.06] hover:text-white',
                            )}
                        >
                            <IconoBuscar className="size-5" />
                        </Button>
                    </ConTooltip>
                    <CuentaPanel variante="avatar" className={cn(SOLO_PLEGADO, 'mt-1')} />
                </div>
            </div>

            {/* Columna del módulo. */}
            {hayColumna && (
                <CarcasaColumna id={idColumna} pie={<CuentaPanel variante="tarjeta" />}>
                    <div className="flex h-11 shrink-0 items-center gap-2 pl-1">
                        {visible ? (
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'flex size-9 shrink-0 items-center justify-center rounded-[10px] ring-1 ring-inset',
                                        visible.activo
                                            ? 'bg-primary/20 text-pj-300 ring-primary/30'
                                            : 'bg-white/[0.06] text-neutral-200 ring-white/[0.08]',
                                    )}
                                >
                                    <IconoVisible duotono className="size-5" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-[15px] leading-5 font-semibold tracking-tight text-white">
                                        {visible.nombre}
                                    </span>
                                    <span className="block truncate text-xs text-neutral-400">
                                        {paginas === 1 ? '1 página' : `${paginas} páginas`}
                                    </span>
                                </span>
                            </div>
                        ) : (
                            <span className="flex-1" />
                        )}
                        {accion}
                    </div>

                    <Button
                        variant="ghost"
                        onClick={onBuscar}
                        className="mt-3 h-9 w-full shrink-0 justify-start gap-2.5 rounded-lg bg-black/20 px-2.5 font-normal text-neutral-400 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] hover:bg-black/30 hover:text-neutral-200 focus-visible:ring-2 focus-visible:ring-offset-0"
                    >
                        <IconoBuscar className="size-4" />
                        <span className="flex-1 text-left">Buscar página…</span>
                        <Atajo teclas={[tecla, 'K']} className="text-neutral-400" />
                    </Button>

                    {visible && conPaginas(deLaPagina) && !visible.activo && (
                        <Button
                            variant="ghost"
                            onClick={() => setElegido(null)}
                            className="mt-2 h-8 w-full shrink-0 justify-start gap-2 rounded-lg px-2.5 text-xs font-normal text-neutral-400 hover:bg-white/[0.05] hover:text-white"
                        >
                            <IconoFlechaIzquierda className="size-3.5" />
                            <span className="truncate">
                                Volver a <span className="font-medium text-pj-300">{deLaPagina?.nombre}</span>
                            </span>
                        </Button>
                    )}

                    <nav
                        aria-label={visible ? `Menú de ${visible.nombre}` : 'Menú'}
                        className="mt-4 min-h-0 flex-1 desplazamiento-oscuro overflow-y-auto"
                    >
                        <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-[0.08em] text-neutral-400 uppercase">
                            Menú
                        </p>
                        <ul className="flex flex-col gap-0.5">
                            {visible?.paginas.map((pagina) => (
                                <li key={pagina.id}>
                                    <ItemMenu pagina={pagina} />
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="mt-2 shrink-0 px-2.5 py-2 text-[11px] leading-relaxed text-neutral-500">
                        <p className="font-medium text-neutral-400">Corte Superior de Justicia de Ucayali</p>
                        <p>Comité de Selección de Personal</p>
                    </div>
                </CarcasaColumna>
            )}
        </div>
    );
}
