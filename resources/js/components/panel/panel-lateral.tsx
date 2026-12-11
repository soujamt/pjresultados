import { type Icono, IconoCerrar } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Dialog } from 'radix-ui';
import type { FormEvent, ReactNode } from 'react';

interface PanelLateralProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    titulo: string;
    descripcion?: string;
    icono?: Icono;
    /** Con onEnviar el panel es un <form>: Enter guarda y el pie lleva el botón submit. */
    onEnviar?: (evento: FormEvent<HTMLFormElement>) => void;
    /** Botones al pie (Guardar), alineados a la derecha. */
    pie?: ReactNode;
    /** Mientras guarda no se cierra con Escape ni tocando afuera. */
    bloqueado?: boolean;
    children: ReactNode;
    className?: string;
}

/**
 * Panel que entra desde la derecha con un formulario (crear, editar). Radix
 * pone el foco dentro, lo atrapa, lo devuelve al botón que lo abrió y cierra
 * con Escape.
 *
 * En el celular ocupa todo el ancho; el contenido se desplaza y el pie queda
 * fijo abajo.
 */
export function PanelLateral({
    abierto,
    onCambiar,
    titulo,
    descripcion,
    icono: IconoPanel,
    onEnviar,
    pie,
    bloqueado = false,
    children,
    className,
}: PanelLateralProps) {
    // Sin onEnviar es un <div>; el tipo de 'form' cubre los dos (el <div> no recibe onSubmit).
    const Contenedor = (onEnviar ? 'form' : 'div') as 'form';

    return (
        <Dialog.Root open={abierto} onOpenChange={(siguiente) => !bloqueado && onCambiar(siguiente)}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 duration-200 ease-out data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-black/60" />
                <Dialog.Content
                    className={cn(
                        'fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-popover text-popover-foreground sombra-elevada outline-none sm:inset-y-2 sm:right-2 sm:max-w-lg sm:rounded-2xl sm:border dark:border-white/10',
                        'duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-right-8 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-right-8',
                        className,
                    )}
                >
                    <Contenedor
                        onSubmit={onEnviar}
                        noValidate={onEnviar ? true : undefined}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        <header className="flex items-start gap-3.5 border-b px-5 py-4 sm:px-6">
                            {IconoPanel && (
                                <div
                                    aria-hidden="true"
                                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-acento-suave text-acento"
                                >
                                    <IconoPanel className="size-5" />
                                </div>
                            )}
                            <div className="min-w-0 flex-1 pt-0.5">
                                <Dialog.Title className="font-semibold text-balance text-foreground">
                                    {titulo}
                                </Dialog.Title>
                                {descripcion ? (
                                    <Dialog.Description className="mt-0.5 text-sm text-pretty text-muted-foreground">
                                        {descripcion}
                                    </Dialog.Description>
                                ) : (
                                    <Dialog.Description className="sr-only">{titulo}</Dialog.Description>
                                )}
                            </div>
                            <Dialog.Close asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    disabled={bloqueado}
                                    aria-label="Cerrar"
                                    className="-me-1.5 text-muted-foreground hover:text-foreground"
                                >
                                    <IconoCerrar className="size-5" />
                                </Button>
                            </Dialog.Close>
                        </header>

                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                            {children}
                        </div>

                        {pie && (
                            <footer className="flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                                {pie}
                            </footer>
                        )}
                    </Contenedor>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
