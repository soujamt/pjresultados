import { iconoDelMenu } from '@/components/iconos';
import type { SharedProps } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

interface EncabezadoPaginaProps {
    /** Por defecto, el nombre de la página en el menú. */
    titulo?: string;
    descripcion: ReactNode;
    /** Botones a la derecha (en el celular, debajo). */
    acciones?: ReactNode;
}

/**
 * Encabezado de una página del panel: el ícono y el nombre que tiene en el
 * menú, una línea de ayuda y el <title> de la pestaña («Puestos | Resultados PJ»).
 */
export function EncabezadoPagina({ titulo, descripcion, acciones }: EncabezadoPaginaProps) {
    const { panel } = usePage<SharedProps>().props;
    const pagina = panel?.modulos.flatMap((modulo) => modulo.paginas).find((actual) => actual.activo);
    const nombre = titulo ?? pagina?.nombre ?? '';
    const Icono = iconoDelMenu(pagina?.icono);

    return (
        <>
            <Head title={nombre} />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3.5">
                    <div
                        aria-hidden="true"
                        className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-card text-acento shadow-xs"
                    >
                        <Icono duotono className="size-6" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground">{nombre}</h1>
                        <p className="text-sm text-pretty text-muted-foreground">{descripcion}</p>
                    </div>
                </div>
                {acciones && <div className="flex shrink-0 flex-wrap gap-2 *:flex-1 sm:*:flex-none">{acciones}</div>}
            </div>
        </>
    );
}

/** Contenedor de una página del panel: ancho máximo y márgenes. */
export function ContenidoPagina({ children }: { children: ReactNode }) {
    return <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">{children}</div>;
}
