import { IconoLuna, IconoSol } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { useTema } from '@/hooks/use-tema';
import { cn } from '@/lib/utils';

const claseIcono = 'col-start-1 row-start-1 size-5 transition-[opacity,filter,scale,rotate] duration-300 ease-icon';

/**
 * Alterna el tema. Qué ícono se ve lo decide la clase `dark` del <html> por
 * CSS, no el estado de React: así el HTML del SSR ya sale con el ícono
 * correcto y no hay salto al hidratar. Con tema-oscuro (solo el <html>) y no
 * con dark: en la barra de los portales, que siempre va oscura, el sol se ve
 * igual en el tema claro.
 */
export function BotonTema({ className }: { className?: string }) {
    const { oscuro, alternar } = useTema();

    return (
        <Button
            variant="outline"
            size="icon"
            onClick={alternar}
            aria-pressed={oscuro}
            aria-label="Cambiar entre tema claro y oscuro"
            className={className}
        >
            <span className="grid place-items-center" aria-hidden="true">
                <IconoSol
                    data-icono-tema
                    className={cn(
                        claseIcono,
                        'text-amber-600 tema-oscuro:scale-25 tema-oscuro:-rotate-90 tema-oscuro:opacity-0 tema-oscuro:blur-xs',
                    )}
                />
                <IconoLuna
                    data-icono-tema
                    className={cn(
                        claseIcono,
                        'scale-25 rotate-90 text-sky-300 opacity-0 blur-xs tema-oscuro:scale-100 tema-oscuro:rotate-0 tema-oscuro:opacity-100 tema-oscuro:blur-none',
                    )}
                />
            </span>
        </Button>
    );
}
