import { type Icono, IconoFlechaDerecha } from '@/components/iconos';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export type TonoCifra = 'neutro' | 'acento' | 'exito' | 'advertencia' | 'peligro';

const TONOS: Record<TonoCifra, { icono: string; barra: string; valor: string }> = {
    neutro: { icono: 'bg-muted text-muted-foreground', barra: 'bg-foreground/70', valor: 'text-foreground' },
    acento: { icono: 'bg-acento-suave text-acento', barra: 'bg-primary', valor: 'text-foreground' },
    exito: {
        icono: 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/12 dark:text-emerald-400',
        barra: 'bg-emerald-500',
        valor: 'text-emerald-700 dark:text-emerald-400',
    },
    advertencia: {
        icono: 'bg-amber-500/14 text-amber-600 dark:bg-amber-400/12 dark:text-amber-400',
        barra: 'bg-amber-500',
        valor: 'text-amber-700 dark:text-amber-400',
    },
    peligro: {
        icono: 'bg-rose-500/12 text-rose-600 dark:bg-rose-400/12 dark:text-rose-400',
        barra: 'bg-rose-500',
        valor: 'text-rose-700 dark:text-rose-400',
    },
};

interface TarjetaCifraProps {
    etiqueta: string;
    valor: number | string;
    icono: Icono;
    /** Línea bajo la cifra: «en 12 unidades», «38 % del padrón». */
    detalle?: ReactNode;
    tono?: TonoCifra;
    /** Barra de avance bajo la cifra, de 0 a 100. */
    progreso?: number;
    /** Enlace «Ver detalle» al pie (una página del panel). */
    href?: string | null;
    textoEnlace?: string;
    /** Con onClick la tarjeta entera es un botón que filtra (aria-pressed). */
    onClick?: () => void;
    activa?: boolean;
    className?: string;
}

/**
 * Cifra de un resumen (Inicio, Exámenes, Resultados): el ícono en su color,
 * el número grande y, si hay, una línea de detalle, una barra de avance y un
 * enlace. Con `onClick` funciona como filtro: marcada, lleva el borde del acento.
 */
export function TarjetaCifra({
    etiqueta,
    valor,
    icono: IconoCifra,
    detalle,
    tono = 'acento',
    progreso,
    href,
    textoEnlace = 'Ver detalle',
    onClick,
    activa = false,
    className,
}: TarjetaCifraProps) {
    const estilo = TONOS[tono];

    const contenido = (
        <>
            <div className="flex items-center gap-3">
                <span
                    aria-hidden="true"
                    className={cn('flex size-9 shrink-0 items-center justify-center rounded-[10px]', estilo.icono)}
                >
                    <IconoCifra duotono className="size-5" />
                </span>
                <span className="min-w-0 text-sm leading-tight font-medium text-muted-foreground">{etiqueta}</span>
            </div>

            <p
                className={cn(
                    'mt-4 text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums',
                    estilo.valor,
                )}
            >
                {typeof valor === 'number' ? formatoNumero.format(valor) : valor}
            </p>

            {progreso !== undefined && (
                <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progreso)}
                    aria-label={`${etiqueta}: avance`}
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
                >
                    <div
                        className={cn('h-full rounded-full transition-[width] duration-500 ease-out', estilo.barra)}
                        style={{ width: `${Math.min(100, Math.max(0, progreso))}%` }}
                    />
                </div>
            )}

            {detalle && <p className="mt-2.5 text-xs leading-relaxed text-pretty text-muted-foreground">{detalle}</p>}

            {href && (
                <Link
                    href={href}
                    className="group/enlace mt-auto inline-flex items-center gap-1 self-start pt-4 text-sm font-medium text-acento underline-offset-4 hover:underline"
                >
                    {textoEnlace}
                    <IconoFlechaDerecha className="size-4 transition-transform duration-150 group-hover/enlace:translate-x-0.5" />
                </Link>
            )}
        </>
    );

    const clase = cn(
        'flex flex-col rounded-2xl border bg-card p-5 text-left shadow-xs',
        onClick &&
            'cursor-pointer transition-[border-color,box-shadow] duration-150 outline-none hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring',
        activa && 'border-primary/60 ring-[3px] ring-primary/15 hover:border-primary/70',
        className,
    );

    if (onClick) {
        return (
            <button type="button" onClick={onClick} aria-pressed={activa} className={clase}>
                {contenido}
            </button>
        );
    }

    return <div className={clase}>{contenido}</div>;
}
