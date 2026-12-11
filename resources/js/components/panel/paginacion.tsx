import { IconoChevronDerecha, IconoChevronIzquierda } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { esClicSimple } from '@/lib/navegacion';
import { cn } from '@/lib/utils';
import { Fragment, type MouseEvent, type ReactNode } from 'react';

interface PaginacionProps {
    paginaActual: number;
    ultimaPagina: number;
    onCambiar: (pagina: number) => void;
    /**
     * Dirección de cada página. Con ella las páginas son enlaces reales: los
     * buscadores los siguen y se abren en otra pestaña; el clic normal sigue
     * siendo una recarga parcial (onCambiar).
     */
    hrefDePagina?: (pagina: number) => string;
}

/**
 * Páginas a mostrar: primera, última, la actual y una a cada lado; los saltos
 * se marcan con null (puntos suspensivos).
 */
function paginasVisibles(actual: number, ultima: number): (number | null)[] {
    const paginas = new Set([1, ultima, actual - 1, actual, actual + 1]);
    const ordenadas = [...paginas].filter((pagina) => pagina >= 1 && pagina <= ultima).sort((a, b) => a - b);

    return ordenadas.flatMap((pagina, indice) => {
        const anterior = ordenadas[indice - 1];

        return anterior !== undefined && pagina - anterior > 1 ? [null, pagina] : [pagina];
    });
}

export function Paginacion({ paginaActual, ultimaPagina, onCambiar, hrefDePagina }: PaginacionProps) {
    if (ultimaPagina <= 1) {
        return null;
    }

    /** Botón de página: enlace real si hay dirección, botón si no (o si está deshabilitado). */
    const pagina = (
        destino: number,
        contenido: ReactNode,
        props: { variant: 'default' | 'outline'; className?: string; 'aria-label'?: string; 'aria-current'?: 'page' },
    ) => {
        const deshabilitado = destino < 1 || destino > ultimaPagina || destino === paginaActual;

        if (hrefDePagina && !deshabilitado) {
            return (
                <Button asChild size="icon" {...props}>
                    <a
                        href={hrefDePagina(destino)}
                        onClick={(evento: MouseEvent<HTMLAnchorElement>) => {
                            if (esClicSimple(evento)) {
                                evento.preventDefault();
                                onCambiar(destino);
                            }
                        }}
                    >
                        {contenido}
                    </a>
                </Button>
            );
        }

        return (
            <Button
                size="icon"
                {...props}
                disabled={deshabilitado && destino !== paginaActual}
                onClick={() => !deshabilitado && onCambiar(destino)}
            >
                {contenido}
            </Button>
        );
    };

    return (
        <nav aria-label="Paginación" className="flex items-center justify-center gap-1.5">
            {pagina(paginaActual - 1, <IconoChevronIzquierda />, {
                variant: 'outline',
                'aria-label': 'Página anterior',
            })}

            {/*
             * Bajo 360px no caben la primera, la última y los saltos con números de tres
             * cifras («1 … 149 150 151 … 303»): quedan la actual y sus vecinas.
             */}
            {paginasVisibles(paginaActual, ultimaPagina).map((numero, indice) =>
                numero === null ? (
                    <span
                        key={`salto-${indice}`}
                        className="px-1 text-muted-foreground max-[359px]:hidden"
                        aria-hidden="true"
                    >
                        …
                    </span>
                ) : (
                    <Fragment key={numero}>
                        {pagina(numero, numero, {
                            variant: numero === paginaActual ? 'default' : 'outline',
                            className: cn('tabular-nums', Math.abs(numero - paginaActual) > 1 && 'max-[359px]:hidden'),
                            'aria-current': numero === paginaActual ? 'page' : undefined,
                        })}
                    </Fragment>
                ),
            )}

            {pagina(paginaActual + 1, <IconoChevronDerecha />, {
                variant: 'outline',
                'aria-label': 'Página siguiente',
            })}
        </nav>
    );
}
