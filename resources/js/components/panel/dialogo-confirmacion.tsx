import { IconoAlerta, IconoCargando, IconoCheckCirculo, IconoPapelera, type Icono } from '@/components/iconos';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/**
 * Qué tan seria es la acción: decide el ícono, su color y el del botón.
 * - peligro: eliminar y lo que no se deshace (rojo).
 * - advertencia: deshabilitar, cerrar sesiones; se deshace, pero afecta a otros (ámbar).
 * - exito: habilitar, restaurar (verde, con el botón principal).
 * - info: el resto (botón principal).
 */
export type TonoConfirmacion = 'peligro' | 'advertencia' | 'exito' | 'info';

const TONOS: Record<
    TonoConfirmacion,
    { icono: Icono; insignia: string; boton: 'destructive' | 'advertencia' | 'default' }
> = {
    peligro: {
        icono: IconoPapelera,
        insignia: 'bg-destructive/10 text-destructive ring-destructive/5 dark:bg-destructive/20',
        boton: 'destructive',
    },
    advertencia: {
        icono: IconoAlerta,
        insignia:
            'bg-amber-500/12 text-amber-600 ring-amber-500/6 dark:bg-amber-400/15 dark:text-amber-400 dark:ring-amber-400/8',
        boton: 'advertencia',
    },
    exito: {
        icono: IconoCheckCirculo,
        insignia:
            'bg-emerald-500/12 text-emerald-600 ring-emerald-500/6 dark:bg-emerald-400/15 dark:text-emerald-400 dark:ring-emerald-400/8',
        boton: 'default',
    },
    info: {
        icono: IconoAlerta,
        insignia: 'bg-acento-suave text-acento ring-primary/10',
        boton: 'default',
    },
};

interface DialogoConfirmacionProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    titulo: string;
    descripcion: ReactNode;
    /** El registro afectado («SOLICITANTE DE PRUEBA»): va resaltado en un recuadro. */
    sujeto?: ReactNode;
    textoConfirmar: string;
    /** Por defecto «Cancelar». */
    textoCancelar?: string;
    tono?: TonoConfirmacion;
    /** Para cambiar el ícono del tono. */
    icono?: Icono;
    /** Mientras viaja la petición el diálogo sigue abierto y no se puede cerrar. */
    cargando?: boolean;
    onConfirmar: () => void;
}

/**
 * Confirmación antes de una acción (cambiar el estado, eliminar, cerrar
 * sesiones). El foco empieza en «Cancelar» y el diálogo se cierra cuando el
 * servidor responde, no al hacer clic.
 *
 * Arriba, el ícono del tono y el título; el registro afectado en un
 * recuadro; qué va a pasar; abajo, en una franja aparte, los botones.
 */
export function DialogoConfirmacion({
    abierto,
    onCambiar,
    titulo,
    descripcion,
    sujeto,
    textoConfirmar,
    textoCancelar = 'Cancelar',
    tono = 'info',
    icono,
    cargando = false,
    onConfirmar,
}: DialogoConfirmacionProps) {
    const estilo = TONOS[tono];
    const IconoTono = icono ?? estilo.icono;

    return (
        <AlertDialog open={abierto} onOpenChange={(siguiente) => !cargando && onCambiar(siguiente)}>
            <AlertDialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
                <div className="flex flex-col items-center gap-4 px-6 pt-6 pb-5 text-center sm:flex-row sm:items-start sm:text-left">
                    <div
                        aria-hidden="true"
                        className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-full ring-[6px]',
                            estilo.insignia,
                        )}
                    >
                        <IconoTono className="size-5.5" />
                    </div>

                    <div className="min-w-0 flex-1 sm:pt-0.5">
                        <AlertDialogTitle className="text-base leading-6">{titulo}</AlertDialogTitle>

                        {sujeto && (
                            <p className="mt-3 rounded-lg border bg-muted/60 px-3 py-2 text-left text-sm font-medium break-words text-foreground">
                                {sujeto}
                            </p>
                        )}

                        <AlertDialogDescription className={sujeto ? 'mt-3' : 'mt-1.5'}>
                            {descripcion}
                        </AlertDialogDescription>
                    </div>
                </div>

                <AlertDialogFooter className="border-t bg-muted/40 px-6 py-3.5 dark:bg-white/[0.03]">
                    <AlertDialogCancel disabled={cargando}>{textoCancelar}</AlertDialogCancel>
                    <Button variant={estilo.boton} disabled={cargando} onClick={onConfirmar}>
                        {cargando && <IconoCargando className="animate-spin" />}
                        {textoConfirmar}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
