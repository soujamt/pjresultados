import { type Icono, IconoCargando, IconoChevronAbajo } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDescarga } from '@/hooks/use-descarga';
import type { ComponentProps, ReactNode } from 'react';

/** Una forma del archivo: «Títulos en cada página», «Una hoja por puesto». */
export interface OpcionDescarga {
    etiqueta: string;
    descripcion: string | null;
    url: string;
}

interface BotonDescargaProps {
    opciones: OpcionDescarga[];
    icono: Icono;
    /** Texto del botón; sin él queda como botón de ícono (pasa `etiqueta`). */
    children?: ReactNode;
    /** Nombre accesible: obligatorio sin texto. */
    etiqueta?: string;
    /** Título del menú con varias formas: «Formato del PDF». */
    tituloMenu?: string;
    variant?: ComponentProps<typeof Button>['variant'];
    size?: ComponentProps<typeof Button>['size'];
}

/**
 * Botón que descarga un archivo mostrando que se está generando: mientras el
 * servidor arma el PDF o el Excel, el ícono gira y el botón no acepta otro
 * clic. Con varias formas del mismo archivo abre un menú para elegir una.
 */
export function BotonDescarga({
    opciones,
    icono: IconoArchivo,
    children,
    etiqueta,
    tituloMenu,
    variant = 'outline',
    size,
}: BotonDescargaProps) {
    const { descargar, estaDescargando } = useDescarga();
    const ocupado = estaDescargando();
    const contenido = (
        <>
            {ocupado ? <IconoCargando className="animate-spin" /> : <IconoArchivo />}
            {children}
        </>
    );

    if (opciones.length === 1) {
        return (
            <Button
                variant={variant}
                size={size}
                aria-label={etiqueta}
                aria-busy={ocupado || undefined}
                className={ocupado ? 'pointer-events-none' : undefined}
                onClick={() => descargar(opciones[0].url)}
            >
                {contenido}
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant={variant}
                    size={size}
                    aria-label={etiqueta}
                    aria-busy={ocupado || undefined}
                    className={ocupado ? 'pointer-events-none' : undefined}
                >
                    {contenido}
                    {children && <IconoChevronAbajo className="-me-1 size-3.5 opacity-70" />}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
                {tituloMenu && (
                    <DropdownMenuLabel className="text-xs text-muted-foreground">{tituloMenu}</DropdownMenuLabel>
                )}
                {opciones.map((opcion) => (
                    <DropdownMenuItem
                        key={opcion.url}
                        onSelect={() => descargar(opcion.url)}
                        className="flex-col items-start gap-0.5 py-2"
                    >
                        <span className="font-medium text-foreground">{opcion.etiqueta}</span>
                        {opcion.descripcion && (
                            <span className="text-xs leading-snug text-pretty text-muted-foreground">
                                {opcion.descripcion}
                            </span>
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
