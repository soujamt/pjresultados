import { type Icono, IconoPuntos } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Link } from '@inertiajs/react';
import { Fragment } from 'react';

export interface AccionFila {
    texto: string;
    icono: Icono;
    /** Lo que hace al elegirla. Si la acción lleva a otra página o archivo, mejor `href`. */
    alElegir?: () => void;
    /**
     * Un enlace de verdad: se abre con Cmd/Ctrl+clic, con el clic central o
     * en otra pestaña. `pestana` lo abre en una nueva; `inertia`, como visita
     * de Inertia (páginas del panel).
     */
    href?: string;
    pestana?: boolean;
    inertia?: boolean;
    /** Rojo y separado de las demás (eliminar). */
    peligro?: boolean;
}

interface AccionesFilaProps {
    /** Lo que nombra la fila para los lectores de pantalla: «Acciones de RECTORADO». */
    nombre: string;
    acciones: AccionFila[];
}

/**
 * Menú de acciones de una fila (Editar, Estado, Eliminar…). La página arma
 * solo las que el usuario puede; sin ninguna no se muestra el botón.
 */
export function AccionesFila({ nombre, acciones }: AccionesFilaProps) {
    if (acciones.length === 0) {
        return null;
    }

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Acciones de ${nombre}`}
                    className="text-muted-foreground hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground"
                >
                    <IconoPuntos className="size-5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
                {acciones.map(({ texto, icono: IconoAccion, alElegir, href, pestana, inertia, peligro }, indice) => (
                    <Fragment key={texto}>
                        {peligro && indice > 0 && <DropdownMenuSeparator />}
                        {href ? (
                            <DropdownMenuItem asChild variant={peligro ? 'destructive' : 'default'}>
                                {inertia ? (
                                    <Link href={href}>
                                        <IconoAccion />
                                        {texto}
                                    </Link>
                                ) : (
                                    <a
                                        href={href}
                                        {...(pestana ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    >
                                        <IconoAccion />
                                        {texto}
                                    </a>
                                )}
                            </DropdownMenuItem>
                        ) : (
                            <DropdownMenuItem variant={peligro ? 'destructive' : 'default'} onSelect={alElegir}>
                                <IconoAccion />
                                {texto}
                            </DropdownMenuItem>
                        )}
                    </Fragment>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
