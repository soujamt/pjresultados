import type { Icono } from '@/components/iconos';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

export interface OpcionSegmentada<T extends string> {
    valor: T;
    etiqueta: string;
    Icono: Icono;
    /** Color del ícono cuando la opción está activa. */
    tinte: string;
    conteo?: number;
}

interface ControlSegmentadoProps<T extends string> {
    opciones: OpcionSegmentada<T>[];
    valor: T;
    onCambiar: (valor: T) => void;
    etiqueta: string;
    /** Único por página: con dos controles, cada pastilla se desliza solo dentro del suyo. */
    idPastilla: string;
    /** Id de lo que filtran las opciones (la tabla): sin él no se anuncia ningún panel. */
    controla?: string;
    className?: string;
}

/**
 * Pestañas de shadcn (Radix: teclado y ARIA incluidos) sobre un riel hundido.
 * No tienen paneles: cada opción filtra lo mismo, así que `aria-controls`
 * solo se pone si la página dice qué controlan.
 * La pastilla de la opción activa es un solo elemento con layoutId que se
 * desliza entre opciones.
 *
 * El ancho lo pone la página (todo el ancho en celular o uno fijo junto a otros
 * controles) y no se encoge: es un @container, sin ancho propio. Si las opciones
 * no caben en ese ancho, se compactan en vez de salirse del margen del riel:
 * bajo 19rem con menos aire y bajo 16rem además sin íconos.
 */
export function ControlSegmentado<T extends string>({
    opciones,
    valor,
    onCambiar,
    etiqueta,
    idPastilla,
    controla,
    className,
}: ControlSegmentadoProps<T>) {
    return (
        <Tabs
            value={valor}
            onValueChange={(nuevo) => onCambiar(nuevo as T)}
            className={cn('@container shrink-0', className)}
        >
            <TabsList
                aria-label={etiqueta}
                className="h-10! w-full rounded-lg bg-riel p-1 shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)]"
            >
                {opciones.map(({ valor: opcion, etiqueta: texto, Icono, tinte, conteo }) => {
                    const activa = opcion === valor;

                    return (
                        <TabsTrigger
                            key={opcion}
                            value={opcion}
                            // Radix apunta a un panel por opción y aquí no hay paneles: las opciones filtran una lista.
                            aria-controls={controla}
                            className="h-full rounded-md border-0 px-3 data-[state=active]:bg-transparent! data-[state=active]:shadow-none! @max-[19rem]:gap-1 @max-[19rem]:px-2 dark:data-[state=active]:bg-transparent!"
                        >
                            {activa && (
                                <motion.span
                                    layoutId={idPastilla}
                                    transition={{ type: 'spring', duration: 0.35, bounce: 0.12 }}
                                    className="absolute inset-0 rounded-md bg-card shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_rgb(0_0_0/0.04)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255/0.05)]"
                                />
                            )}
                            <Icono
                                className={cn(
                                    'relative z-10 size-4 transition-colors duration-200 @max-3xs:hidden',
                                    activa ? tinte : 'text-muted-foreground',
                                )}
                            />
                            <span className="relative z-10">{texto}</span>
                            {conteo !== undefined && (
                                <span
                                    className={cn(
                                        'relative z-10 min-w-5 rounded-sm px-1 text-[11px] font-medium tabular-nums transition-colors duration-200',
                                        activa ? 'bg-muted text-foreground' : 'text-muted-foreground',
                                    )}
                                >
                                    {formatoNumero.format(conteo)}
                                </span>
                            )}
                        </TabsTrigger>
                    );
                })}
            </TabsList>
        </Tabs>
    );
}
