import { iconoDelMenu, IconoBuscar, IconoFlechaDerecha } from '@/components/iconos';
import { normalizar } from '@/components/ui/combobox';
import { cn } from '@/lib/utils';
import type { ModuloPanel } from '@/types/panel';
import { router } from '@inertiajs/react';
import { Dialog } from 'radix-ui';
import { type KeyboardEvent, useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';

/** Teclas de un atajo («⌘ K»), con el estilo de las teclas del sistema. */
export function Atajo({ teclas, className }: { teclas: string[]; className?: string }) {
    return (
        <span aria-hidden="true" className={cn('flex shrink-0 items-center gap-1', className)}>
            {teclas.map((tecla) => (
                <kbd
                    key={tecla}
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-current/20 px-1 font-sans text-[11px] leading-none font-medium"
                >
                    {tecla}
                </kbd>
            ))}
        </span>
    );
}

const esMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** «⌘» en la Mac y «Ctrl» en Windows y Linux. */
export function useTeclaModificadora(): string {
    return useSyncExternalStore(
        () => () => undefined,
        () => (esMac() ? '⌘' : 'Ctrl'),
        () => 'Ctrl',
    );
}

interface PaginaBuscable {
    id: string;
    nombre: string;
    descripcion: string;
    icono: string;
    href: string;
    modulo: string | null;
}

/** Inicio y las páginas de cada módulo, en el orden del menú. */
function paginasDe(modulos: ModuloPanel[]): PaginaBuscable[] {
    return modulos.flatMap((modulo): PaginaBuscable[] =>
        modulo.paginas.length === 0
            ? [{ ...modulo, modulo: null }]
            : modulo.paginas.map((pagina) => ({ ...pagina, modulo: modulo.nombre })),
    );
}

/** Las páginas que tienen todas las palabras buscadas en su nombre, su módulo o su descripción. */
function filtrar(paginas: PaginaBuscable[], consulta: string): PaginaBuscable[] {
    const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);

    if (palabras.length === 0) {
        return paginas;
    }

    return paginas
        .map((pagina) => {
            const nombre = normalizar(pagina.nombre);
            const texto = `${nombre} ${normalizar(pagina.modulo ?? '')} ${normalizar(pagina.descripcion)}`;

            if (!palabras.every((palabra) => texto.includes(palabra))) {
                return null;
            }

            return { pagina, puntaje: nombre.startsWith(palabras[0]) ? 0 : nombre.includes(palabras[0]) ? 1 : 2 };
        })
        .filter((resultado) => resultado !== null)
        .sort((a, b) => a.puntaje - b.puntaje)
        .map(({ pagina }) => pagina);
}

/**
 * Buscador de páginas (⌘K / Ctrl+K): escribir y Enter lleva a la pantalla.
 * Las flechas mueven la selección; el foco se queda en el campo, como en los
 * buscadores de comandos.
 */
export function BuscadorPanel({
    modulos,
    abierto,
    onCambiar,
}: {
    modulos: ModuloPanel[];
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
}) {
    const [consulta, setConsulta] = useState('');
    const [elegido, setElegido] = useState(0);
    const idLista = useId();
    const paginas = useMemo(() => paginasDe(modulos), [modulos]);
    const resultados = useMemo(() => filtrar(paginas, consulta), [paginas, consulta]);

    useEffect(() => {
        if (abierto) {
            setConsulta('');
            setElegido(0);
        }
    }, [abierto]);

    useEffect(() => setElegido(0), [consulta]);

    const ir = (pagina: PaginaBuscable | undefined) => {
        if (!pagina) {
            return;
        }

        onCambiar(false);
        router.visit(pagina.href);
    };

    const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
        if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
            evento.preventDefault();
            const paso = evento.key === 'ArrowDown' ? 1 : -1;
            setElegido((actual) => (actual + paso + resultados.length) % Math.max(resultados.length, 1));
        } else if (evento.key === 'Enter') {
            evento.preventDefault();
            ir(resultados[elegido]);
        }
    };

    return (
        <Dialog.Root open={abierto} onOpenChange={onCambiar}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-black/60" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed top-[12vh] left-1/2 z-50 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border bg-popover text-popover-foreground sombra-elevada duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] dark:border-white/10"
                >
                    <Dialog.Title className="sr-only">Buscar página</Dialog.Title>
                    <div className="flex items-center gap-3 border-b px-4">
                        <IconoBuscar className="size-5 shrink-0 text-muted-foreground" />
                        <input
                            autoFocus
                            value={consulta}
                            onChange={(evento) => setConsulta(evento.target.value)}
                            onKeyDown={alTeclear}
                            placeholder="Buscar página…"
                            aria-label="Buscar página"
                            role="combobox"
                            aria-expanded="true"
                            aria-controls={idLista}
                            aria-activedescendant={resultados[elegido] ? `${idLista}-${elegido}` : undefined}
                            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                        />
                        <kbd className="rounded-md border px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Esc
                        </kbd>
                    </div>

                    <ul
                        id={idLista}
                        role="listbox"
                        aria-label="Páginas"
                        className="max-h-[min(24rem,60vh)] overflow-y-auto p-2"
                    >
                        {resultados.length === 0 ? (
                            <li className="px-3 py-10 text-center text-sm text-muted-foreground">
                                Ninguna página coincide con «{consulta.trim()}».
                            </li>
                        ) : (
                            resultados.map((pagina, indice) => {
                                const Icono = iconoDelMenu(pagina.icono);
                                const activo = indice === elegido;

                                return (
                                    <li
                                        key={pagina.id}
                                        id={`${idLista}-${indice}`}
                                        role="option"
                                        aria-selected={activo}
                                        onPointerMove={() => setElegido(indice)}
                                        onClick={() => ir(pagina)}
                                        className={cn(
                                            'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-100',
                                            activo && 'bg-accent',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'flex size-9 shrink-0 items-center justify-center rounded-lg border',
                                                activo
                                                    ? 'border-transparent bg-acento-suave text-acento'
                                                    : 'bg-card text-muted-foreground',
                                            )}
                                        >
                                            <Icono duotono className="size-[18px]" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium text-foreground">
                                                {pagina.nombre}
                                                {pagina.modulo && (
                                                    <span className="font-normal text-muted-foreground">
                                                        {' '}
                                                        · {pagina.modulo}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {pagina.descripcion}
                                            </span>
                                        </span>
                                        <IconoFlechaDerecha
                                            className={cn(
                                                'size-4 shrink-0 text-muted-foreground',
                                                !activo && 'opacity-0',
                                            )}
                                        />
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
