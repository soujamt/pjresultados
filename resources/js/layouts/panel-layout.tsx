import { IconoBuscar, IconoMenu } from '@/components/iconos';
import { Avisos } from '@/components/panel/avisos';
import { BarraLateral } from '@/components/panel/barra-lateral';
import { BotonTema } from '@/components/panel/boton-tema';
import { BuscadorPanel } from '@/components/panel/buscador-panel';
import { DialogoSalida } from '@/components/panel/dialogo-salida';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { aplicarMenuDeLaPagina, useMenuPlegado } from '@/hooks/use-menu-plegado';
import type { SharedProps } from '@/types';
import type { MigaPanel } from '@/types/panel';
import { router, usePage } from '@inertiajs/react';
import { MotionConfig } from 'motion/react';
import { Dialog } from 'radix-ui';
import { Fragment, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** «Módulo / Página»: la última miga es la página. En Inicio, solo el título. */
function Migas({ migas }: { migas: MigaPanel[] }) {
    if (migas.length === 0) {
        return <p className="truncate text-[15px] font-semibold text-foreground">Inicio</p>;
    }

    return (
        <nav aria-label="Ruta de navegación" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-[15px]">
                {migas.map((miga, indice) => {
                    const ultima = indice === migas.length - 1;

                    return (
                        <Fragment key={`${miga.nombre}-${indice}`}>
                            {indice > 0 && (
                                <li aria-hidden="true" className="hidden text-muted-foreground/60 sm:block">
                                    /
                                </li>
                            )}
                            <li className={ultima ? 'min-w-0 truncate' : 'hidden truncate sm:block'}>
                                {ultima ? (
                                    <span aria-current="page" className="font-semibold text-foreground">
                                        {miga.nombre}
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground">{miga.nombre}</span>
                                )}
                            </li>
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
}

/**
 * Marco del sistema: la barra lateral oscura (riel de módulos + páginas del
 * módulo) y el contenido en un lienzo redondeado con su cabecera (migas y
 * tema). En el celular la barra lateral es un cajón.
 *
 * Es un layout persistente: entre páginas no se vuelve a montar, así que el
 * cajón se cierra al navegar y los avisos no se pierden.
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
    const { panel: marco } = usePage<SharedProps>().props;
    const [cajonAbierto, setCajonAbierto] = useState(false);
    const cajon = useRef<HTMLDivElement>(null);
    const [buscando, setBuscando] = useState(false);
    const { alternar: alternarMenu } = useMenuPlegado();

    useEffect(() => router.on('navigate', () => setCajonAbierto(false)), []);

    // Antes de pintar: al entrar a Inicio la columna se pliega y al salir vuelve como estaba.
    const conColumna = marco?.columna ?? true;

    useLayoutEffect(() => aplicarMenuDeLaPagina(conColumna), [conColumna]);

    // ⌘K / Ctrl+K abre el buscador; ⌘B / Ctrl+B pliega el menú (solo en el escritorio, donde se ve).
    useEffect(() => {
        const alTeclear = (evento: KeyboardEvent) => {
            if (!(evento.metaKey || evento.ctrlKey) || evento.altKey || evento.shiftKey) {
                return;
            }

            const tecla = evento.key.toLowerCase();

            if (tecla === 'k') {
                evento.preventDefault();
                setBuscando((abierto) => !abierto);
            } else if (tecla === 'b' && window.matchMedia('(min-width: 48rem)').matches) {
                evento.preventDefault();
                alternarMenu(conColumna);
            }
        };

        window.addEventListener('keydown', alTeclear);

        return () => window.removeEventListener('keydown', alTeclear);
    }, [alternarMenu, conColumna]);

    if (!marco) {
        return <>{children}</>;
    }

    return (
        <MotionConfig reducedMotion="user">
            <TooltipProvider delayDuration={300} skipDelayDuration={0}>
                <a
                    href="#contenido"
                    className="sr-only z-50 rounded-lg bg-background px-3 py-2 text-sm text-foreground shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
                >
                    Saltar al contenido
                </a>

                <div className="flex h-dvh bg-neutral-950">
                    <aside className="hidden md:block" aria-label="Navegación del sistema">
                        <BarraLateral marco={marco} onBuscar={() => setBuscando(true)} />
                    </aside>

                    <Dialog.Root open={cajonAbierto} onOpenChange={setCajonAbierto}>
                        <Dialog.Portal>
                            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 md:hidden" />
                            <Dialog.Content
                                ref={cajon}
                                aria-describedby={undefined}
                                onOpenAutoFocus={(evento) => {
                                    // Al cajón y no al primer ícono del riel: su tooltip taparía el buscador.
                                    evento.preventDefault();
                                    cajon.current?.focus();
                                }}
                                className="fixed inset-y-0 left-0 z-50 flex max-w-[calc(100vw-3rem)] bg-neutral-950 shadow-2xl duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left md:hidden"
                            >
                                <Dialog.Title className="sr-only">Navegación del sistema</Dialog.Title>
                                <BarraLateral
                                    marco={marco}
                                    enCajon
                                    onBuscar={() => {
                                        setCajonAbierto(false);
                                        setBuscando(true);
                                    }}
                                />
                            </Dialog.Content>
                        </Dialog.Portal>
                    </Dialog.Root>

                    <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">
                        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background md:rounded-2xl md:shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_8px_24px_-12px_rgb(0_0_0/0.4)] dark:md:shadow-[0_0_0_1px_rgb(255_255_255/0.06)]">
                            <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 md:px-6">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Abrir el menú"
                                    className="-ml-2 md:hidden"
                                    onClick={() => setCajonAbierto(true)}
                                >
                                    <IconoMenu className="size-5" />
                                </Button>
                                <div className="min-w-0 flex-1">
                                    <Migas migas={marco.migas} />
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Buscar página"
                                        className="md:hidden"
                                        onClick={() => setBuscando(true)}
                                    >
                                        <IconoBuscar className="size-5" />
                                    </Button>
                                    <BotonTema className="rounded-full border-0 bg-transparent shadow-none" />
                                </div>
                            </header>

                            {/* scroll-region: Inertia lleva este scroll al inicio en cada página y lo devuelve al volver con Atrás. */}
                            <main
                                id="contenido"
                                scroll-region=""
                                tabIndex={-1}
                                className="relative min-h-0 flex-1 overflow-y-auto outline-none"
                            >
                                {children}
                            </main>
                        </div>
                    </div>
                </div>

                <BuscadorPanel modulos={marco.modulos} abierto={buscando} onCambiar={setBuscando} />
                <Avisos />
                <DialogoSalida />
            </TooltipProvider>
        </MotionConfig>
    );
}
