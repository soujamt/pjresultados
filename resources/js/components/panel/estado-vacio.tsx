import { IconoBuscarDocumento } from '@/components/iconos';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface EstadoVacioProps {
    titulo: ReactNode;
    ayuda: ReactNode;
    /** Salidas del vacío (ver concluidas, buscar en todas, limpiar filtros…). */
    children?: ReactNode;
    className?: string;
}

/** Lista sin resultados: qué falta y cómo salir de ahí. */
export function EstadoVacio({ titulo, ayuda, children, className }: EstadoVacioProps) {
    return (
        <div className={cn('animate-in px-6 py-16 text-center duration-300 fade-in zoom-in-[0.98]', className)}>
            <span className="mx-auto flex size-14 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <IconoBuscarDocumento className="size-7" />
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">{titulo}</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-pretty text-muted-foreground">{ayuda}</p>
            {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
        </div>
    );
}
