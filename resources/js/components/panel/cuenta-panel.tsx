import { IconoChevronArriba, IconoLuna, IconoRoles, IconoSalir, IconoSol } from '@/components/iconos';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTema } from '@/hooks/use-tema';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import { router, usePage } from '@inertiajs/react';

/** Círculo con las iniciales, en el rojo institucional. */
function Iniciales({ texto, className }: { texto: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold tracking-wide text-primary-foreground ring-1 ring-white/15',
                className,
            )}
        >
            {texto || '·'}
        </span>
    );
}

/**
 * La cuenta con sesión al pie de la barra lateral: `tarjeta` con el nombre y
 * el correo (columna abierta) o solo el `avatar` (columna plegada). Abre el
 * menú con el rol, el tema y el cierre de sesión.
 */
export function CuentaPanel({ variante, className }: { variante: 'tarjeta' | 'avatar'; className?: string }) {
    const { auth, panel } = usePage<SharedProps>().props;
    const { oscuro, alternar } = useTema();
    const usuario = auth.usuario;

    if (!usuario || !panel) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {variante === 'tarjeta' ? (
                    <button
                        type="button"
                        className={cn(
                            'group/cuenta flex w-full items-center gap-2.5 rounded-xl p-2 text-left shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] transition-colors outline-none hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-primary/70 data-[state=open]:bg-white/[0.06]',
                            className,
                        )}
                    >
                        <Iniciales texto={usuario.iniciales} />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-white">{usuario.nombre}</span>
                            <span className="block truncate text-xs text-neutral-400">{usuario.correo}</span>
                        </span>
                        <IconoChevronArriba className="size-4 shrink-0 text-neutral-500 transition-transform group-data-[state=open]/cuenta:rotate-180" />
                    </button>
                ) : (
                    <button
                        type="button"
                        aria-label={`Cuenta de ${usuario.nombre}`}
                        className={cn(
                            'rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                            className,
                        )}
                    >
                        <Iniciales texto={usuario.iniciales} />
                    </button>
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                side={variante === 'tarjeta' ? 'top' : 'right'}
                align={variante === 'tarjeta' ? 'start' : 'end'}
                sideOffset={8}
                className="w-(--radix-dropdown-menu-trigger-width) min-w-64"
            >
                <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 font-normal">
                    <Iniciales texto={usuario.iniciales} className="ring-0" />
                    <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">{usuario.nombre}</span>
                        <span className="block truncate text-xs text-muted-foreground">{usuario.correo}</span>
                    </span>
                </DropdownMenuLabel>
                <div className="px-2 pb-2">
                    <span
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                            usuario.esSuper
                                ? 'bg-acento-suave text-acento ring-primary/15'
                                : 'bg-muted text-muted-foreground ring-border',
                        )}
                    >
                        <IconoRoles className="size-3.5" />
                        {usuario.rol}
                    </span>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onSelect={(evento) => {
                        evento.preventDefault();
                        alternar();
                    }}
                >
                    {oscuro ? <IconoSol /> : <IconoLuna />}
                    {oscuro ? 'Tema claro' : 'Tema oscuro'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => router.post(panel.rutas.salir)}>
                    <IconoSalir />
                    Cerrar sesión
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
