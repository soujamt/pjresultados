import { IconoCheckCuadro, IconoEquisCuadro, IconoTodas } from '@/components/iconos';
import type { OpcionSegmentada } from '@/components/panel/control-segmentado';
import { cn } from '@/lib/utils';
import type { EstadoRegistro as Estado } from '@/types/panel';

const ESTILOS: Record<Estado, { texto: string; Icono: typeof IconoCheckCuadro; clase: string }> = {
    HABILITADO: {
        texto: 'Habilitado',
        Icono: IconoCheckCuadro,
        clase: 'bg-lime-500/12 text-lime-700 ring-lime-600/20 dark:bg-lime-400/10 dark:text-lime-300 dark:ring-lime-400/20',
    },
    DESHABILITADO: {
        texto: 'Deshabilitado',
        Icono: IconoEquisCuadro,
        clase: 'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20',
    },
};

/** Distintivo de habilitado / deshabilitado (los colores de EstadoEnum::getColor). */
export function EstadoRegistro({ estado, className }: { estado: Estado; className?: string }) {
    const { texto, Icono, clase } = ESTILOS[estado];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-md py-0.5 pr-2 pl-1.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                clase,
                className,
            )}
        >
            <Icono className="size-3.5" />
            {texto}
        </span>
    );
}

/** Valor del filtro de estado: vacío en la URL es «todos». */
export type FiltroEstado = Estado | 'TODOS';

/** Opciones del filtro de estado de las tablas de catálogo (ControlSegmentado). */
export const OPCIONES_FILTRO_ESTADO: OpcionSegmentada<FiltroEstado>[] = [
    { valor: 'TODOS', etiqueta: 'Todos', Icono: IconoTodas, tinte: 'text-acento' },
    {
        valor: 'HABILITADO',
        etiqueta: 'Habilitados',
        Icono: IconoCheckCuadro,
        tinte: 'text-lime-600 dark:text-lime-400',
    },
    {
        valor: 'DESHABILITADO',
        etiqueta: 'Deshabilitados',
        Icono: IconoEquisCuadro,
        tinte: 'text-rose-600 dark:text-rose-400',
    },
];
