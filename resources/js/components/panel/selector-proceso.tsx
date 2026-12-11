import { IconoBuscar, IconoCheck, IconoChevronAbajo, IconoProcesos } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { normalizar } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { ProcesoOpcion } from '@/types/panel';
import { router } from '@inertiajs/react';
import { useState } from 'react';

interface SelectorProcesoProps {
    procesos: ProcesoOpcion[];
    /** Código del proceso de la pantalla. */
    elegido: string | null;
    /** Dirección de la pantalla, sin consulta: se vuelve a abrir con ?proceso=CÓDIGO. */
    ruta: string;
    className?: string;
}

/**
 * El proceso de la pantalla (Unidades, Puestos, Inscripciones, Exámenes,
 * Resultados). Va en el encabezado porque todo lo de la página depende de él:
 * al cambiarlo se vuelve a abrir con ese proceso y sin los demás filtros, que
 * eran del anterior (sus unidades y puestos no son los mismos).
 */
export function SelectorProceso({ procesos, elegido, ruta, className }: SelectorProcesoProps) {
    const [abierto, setAbierto] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const actual = procesos.find((proceso) => proceso.codigo === elegido);
    const consulta = normalizar(busqueda.trim());
    const visibles = consulta
        ? procesos.filter((proceso) => normalizar(`${proceso.codigo} ${proceso.nombre}`).includes(consulta))
        : procesos;

    const elegir = (codigo: string) => {
        setAbierto(false);

        if (codigo !== elegido) {
            router.get(ruta, { proceso: codigo });
        }
    };

    if (procesos.length === 0) {
        return (
            <Button variant="outline" disabled className={cn('h-10 justify-start rounded-lg', className)}>
                <IconoProcesos className="size-4 text-muted-foreground" />
                Sin procesos registrados
            </Button>
        );
    }

    return (
        <Popover
            open={abierto}
            onOpenChange={(siguiente) => {
                setAbierto(siguiente);
                setBusqueda('');
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={cn(
                        'h-10 min-w-0 justify-between gap-2 rounded-lg bg-card px-3 font-normal boton-superficie shadow-none sm:max-w-80 dark:bg-card',
                        className,
                    )}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <IconoProcesos className="size-4 shrink-0 text-acento" />
                        <span className="min-w-0 truncate">
                            <span className="text-muted-foreground">Proceso: </span>
                            <span className="font-semibold text-foreground tabular-nums">
                                {actual?.codigo ?? 'Elegir'}
                            </span>
                        </span>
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
                align="end"
                sideOffset={6}
                className="flex max-h-[min(28rem,var(--radix-popover-content-available-height))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden p-0"
                onOpenAutoFocus={(evento) => procesos.length > 5 && evento.preventDefault()}
            >
                <div className="border-b px-3 py-2.5">
                    <p className="text-sm font-medium">Proceso de selección</p>
                    <p className="text-xs text-muted-foreground">
                        Las cifras y listas de la pantalla son de este proceso.
                    </p>
                </div>

                {procesos.length > 5 && (
                    <div className="relative border-b p-2">
                        <IconoBuscar className="pointer-events-none absolute top-1/2 left-4.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            autoFocus
                            type="search"
                            value={busqueda}
                            onChange={(evento) => setBusqueda(evento.target.value)}
                            placeholder="Buscar por código o nombre…"
                            aria-label="Buscar proceso"
                            className="h-9 rounded-md ps-8 shadow-none [&::-webkit-search-cancel-button]:hidden"
                        />
                    </div>
                )}

                <ul role="listbox" aria-label="Procesos" className="min-h-0 flex-1 overflow-y-auto p-1">
                    {visibles.length === 0 && (
                        <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                            Ningún proceso coincide.
                        </li>
                    )}
                    {visibles.map((proceso) => {
                        const marcado = proceso.codigo === elegido;

                        return (
                            <li key={proceso.codigo} role="option" aria-selected={marcado}>
                                <button
                                    type="button"
                                    onClick={() => elegir(proceso.codigo)}
                                    className={cn(
                                        'flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left outline-none hover:bg-accent focus-visible:bg-accent',
                                        marcado && 'bg-acento-suave/60',
                                    )}
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-foreground tabular-nums">
                                                {proceso.codigo}
                                            </span>
                                            {!proceso.habilitado && (
                                                <span className="rounded bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground">
                                                    Deshabilitado
                                                </span>
                                            )}
                                        </span>
                                        <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted-foreground">
                                            {proceso.nombre}
                                        </span>
                                    </span>
                                    <IconoCheck
                                        className={cn('mt-0.5 size-4 shrink-0 text-acento', !marcado && 'invisible')}
                                    />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </PopoverContent>
        </Popover>
    );
}
