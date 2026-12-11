import { type Icono, IconoCerrar, IconoCheck, IconoChevronAbajo } from '@/components/iconos';
import { MensajeError } from '@/components/ui/campo-flotante';
import { cn } from '@/lib/utils';
import { type KeyboardEvent, useMemo, useRef, useState } from 'react';

export interface OpcionCombobox {
    valor: string;
    etiqueta: string;
}

interface ComboboxProps {
    /** Igual al nombre del campo en el servidor: así se enfoca el primer error. */
    id: string;
    etiqueta: string;
    opciones: OpcionCombobox[];
    valor: string;
    onCambiar: (valor: string) => void;
    icono?: Icono;
    /** Texto de ayuda dentro del campo, solo con el foco y sin texto («Buscar oficina…»). */
    ayuda?: string;
    /** Distintivo junto a la etiqueta («Opcional»). */
    insignia?: string;
    /** Mensaje de la lista cuando no hay ninguna opción para elegir (no cuando el filtro no encuentra). */
    vacio?: string;
    error?: string;
    requerido?: boolean;
    deshabilitado?: boolean;
    claseCaja?: string;
}

/** Espacio que pide la lista abierta; con menos debajo (y más arriba) se abre hacia arriba. */
const ALTO_LISTA = 288;

/** Minúsculas y sin tildes: «biblioteca» encuentra «BIBLIOTECA» y «direccion», «DIRECCIÓN». */
export function normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * La etiqueta partida en trozos con la coincidencia marcada. Se normaliza
 * letra por letra para poder volver de la posición encontrada (sin tildes)
 * a la del texto original.
 */
function partesResaltadas(etiqueta: string, consulta: string): { texto: string; coincide: boolean }[] {
    const buscada = normalizar(consulta.trim());

    if (!buscada) {
        return [{ texto: etiqueta, coincide: false }];
    }

    const letras = Array.from(etiqueta);
    const origen: number[] = [];
    let normal = '';

    letras.forEach((letra, indice) => {
        for (const parte of Array.from(normalizar(letra))) {
            normal += parte;
            origen.push(indice);
        }
    });

    const inicio = normal.indexOf(buscada);

    if (inicio < 0) {
        return [{ texto: etiqueta, coincide: false }];
    }

    const desde = origen[inicio];
    const hasta = origen[inicio + buscada.length - 1] + 1;

    return [
        { texto: letras.slice(0, desde).join(''), coincide: false },
        { texto: letras.slice(desde, hasta).join(''), coincide: true },
        { texto: letras.slice(hasta).join(''), coincide: false },
    ].filter((parte) => parte.texto !== '');
}

/**
 * Campo para elegir de una lista larga escribiendo para filtrar (patrón
 * combobox de WAI-ARIA con lista desplegable): el foco queda siempre en el
 * texto y la opción resaltada se anuncia con aria-activedescendant.
 *
 * - Escribir filtra sin distinguir mayúsculas ni tildes y resalta lo que
 *   coincide; Enter elige la opción resaltada (la primera al escribir).
 * - Flechas para moverse, Escape cierra y devuelve el texto a lo elegido.
 * - Al salir del campo, el texto vuelve siempre a la opción elegida: el
 *   select de Blade dejaba un texto distinto del valor que se enviaba. Si se
 *   escribió el nombre exacto de una opción, se elige; si se borró todo, se
 *   quita la elección.
 *
 * Se ve como InputFlotante (misma caja, etiqueta que sube). La lista se abre
 * hacia arriba si abajo no hay lugar.
 */
export function Combobox({
    id,
    etiqueta,
    opciones,
    valor,
    onCambiar,
    icono: IconoCampo,
    ayuda,
    insignia,
    vacio = 'Sin resultados.',
    error,
    requerido,
    deshabilitado,
    claseCaja,
}: ComboboxProps) {
    const cajaRef = useRef<HTMLDivElement>(null);
    const entradaRef = useRef<HTMLInputElement>(null);
    const listaRef = useRef<HTMLUListElement>(null);
    const [texto, setTexto] = useState('');
    const [filtrando, setFiltrando] = useState(false);
    const [abierto, setAbierto] = useState(false);
    const [activo, setActivo] = useState(-1);
    const [haciaArriba, setHaciaArriba] = useState(false);

    const elegida = opciones.find((opcion) => opcion.valor === valor) ?? null;
    // Mientras se escribe se ve lo escrito; si no, siempre la opción elegida (también si cambia desde afuera).
    const textoVisible = filtrando ? texto : (elegida?.etiqueta ?? '');
    const consulta = filtrando ? texto : '';

    const filtradas = useMemo(() => {
        const buscada = normalizar(consulta.trim());

        return buscada ? opciones.filter((opcion) => normalizar(opcion.etiqueta).includes(buscada)) : opciones;
    }, [opciones, consulta]);

    const indiceActivo = activo >= 0 && activo < filtradas.length ? activo : -1;
    const idLista = `${id}-opciones`;
    const idOpcion = (opcion: OpcionCombobox) => `${id}-opcion-${opcion.valor}`;
    const listaVisible = abierto && !deshabilitado;

    /** Deja a la vista la opción resaltada sin mover la página (scrollIntoView movería también la ventana). */
    const mostrarOpcion = (indice: number) =>
        window.requestAnimationFrame(() => {
            const lista = listaRef.current;
            const opcion = lista?.children[indice] as HTMLElement | undefined;

            if (!lista || !opcion) {
                return;
            }

            if (opcion.offsetTop < lista.scrollTop) {
                lista.scrollTop = opcion.offsetTop - 4;
            } else if (opcion.offsetTop + opcion.offsetHeight > lista.scrollTop + lista.clientHeight) {
                lista.scrollTop = opcion.offsetTop + opcion.offsetHeight - lista.clientHeight + 4;
            }
        });

    const abrir = (indice: number) => {
        const caja = cajaRef.current;

        if (caja) {
            const { top, bottom } = caja.getBoundingClientRect();
            const abajo = window.innerHeight - bottom;
            setHaciaArriba(abajo < ALTO_LISTA && top > abajo);
        }

        setAbierto(true);
        setActivo(indice);
        mostrarOpcion(indice);
    };

    /** Abre la lista completa con la opción elegida (o la primera) resaltada. */
    const abrirDesdeElegida = (alFinal = false) => {
        const posicion = opciones.findIndex((opcion) => opcion.valor === valor);
        abrir(posicion >= 0 ? posicion : alFinal ? opciones.length - 1 : 0);
    };

    const cerrar = () => {
        setAbierto(false);
        setFiltrando(false);
        setActivo(-1);
    };

    const elegir = (opcion: OpcionCombobox) => {
        if (opcion.valor !== valor) {
            onCambiar(opcion.valor);
        }

        cerrar();
    };

    const mover = (paso: 1 | -1) => {
        if (filtradas.length === 0) {
            return;
        }

        const desde = indiceActivo < 0 ? (paso === 1 ? -1 : 0) : indiceActivo;
        const siguiente = (desde + paso + filtradas.length) % filtradas.length;
        setActivo(siguiente);
        mostrarOpcion(siguiente);
    };

    const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
        switch (evento.key) {
            case 'ArrowDown':
                evento.preventDefault();
                listaVisible ? mover(1) : abrirDesdeElegida();
                break;
            case 'ArrowUp':
                evento.preventDefault();
                listaVisible ? mover(-1) : abrirDesdeElegida(true);
                break;
            case 'Enter':
                // Con la lista abierta, Enter elige y no envía el formulario.
                if (listaVisible) {
                    evento.preventDefault();

                    if (indiceActivo >= 0) {
                        elegir(filtradas[indiceActivo]);
                    }
                }
                break;
            case 'Escape':
                if (listaVisible || filtrando) {
                    evento.preventDefault();
                    evento.stopPropagation();
                    cerrar();
                }
                break;
        }
    };

    const alSalir = () => {
        if (filtrando) {
            const escrito = normalizar(texto.trim());

            if (!escrito) {
                if (valor) {
                    onCambiar('');
                }
            } else {
                const exacta = opciones.find((opcion) => normalizar(opcion.etiqueta) === escrito);

                if (exacta && exacta.valor !== valor) {
                    onCambiar(exacta.valor);
                }
            }
        }

        cerrar();
    };

    const limpiar = () => {
        onCambiar('');
        setTexto('');
        cerrar();
        entradaRef.current?.focus();
    };

    const conteo = filtradas.length === 1 ? '1 opción' : `${filtradas.length} opciones`;

    return (
        <div className={claseCaja}>
            {/* Misma caja que InputFlotante (campo-flotante.tsx); sin overflow-hidden: la lista sale de ella. */}
            <div
                ref={cajaRef}
                className={cn(
                    'relative h-14 w-full rounded-lg border bg-card boton-superficie transition-[border-color,box-shadow] duration-150 ease-out',
                    'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/40 has-[:disabled]:opacity-50',
                    error && 'border-destructive/70 focus-within:border-destructive focus-within:ring-destructive/25',
                )}
            >
                {IconoCampo && (
                    <IconoCampo className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
                )}

                <input
                    ref={entradaRef}
                    id={id}
                    type="text"
                    role="combobox"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={textoVisible}
                    placeholder={ayuda ?? ' '}
                    disabled={deshabilitado}
                    aria-autocomplete="list"
                    aria-expanded={listaVisible}
                    aria-controls={listaVisible && filtradas.length > 0 ? idLista : undefined}
                    aria-activedescendant={
                        listaVisible && indiceActivo >= 0 ? idOpcion(filtradas[indiceActivo]) : undefined
                    }
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    aria-required={requerido || undefined}
                    onChange={(evento) => {
                        const escrito = evento.target.value;
                        setTexto(escrito);
                        setFiltrando(true);
                        abrir(escrito.trim() ? 0 : -1);
                    }}
                    onClick={(evento) => {
                        if (!listaVisible) {
                            abrirDesdeElegida();
                        }

                        // Con una opción elegida, el texto queda seleccionado: escribir la reemplaza.
                        if (!filtrando && valor) {
                            evento.currentTarget.select();
                        }
                    }}
                    onKeyDown={alTeclear}
                    onBlur={alSalir}
                    className={cn(
                        // 16px en el celular: con menos, Safari de iOS amplía la página al enfocar.
                        'peer size-full rounded-lg bg-transparent pt-5 pr-11 pb-1.5 text-base text-foreground outline-none sm:text-sm',
                        'placeholder:text-transparent focus:placeholder:text-muted-foreground disabled:cursor-not-allowed',
                        IconoCampo ? 'pl-11' : 'pl-3.5',
                    )}
                />

                <label
                    htmlFor={id}
                    className={cn(
                        'pointer-events-none absolute right-11 flex -translate-y-1/2 items-center gap-1.5 truncate transition-[top,font-size,color] duration-150 ease-out',
                        error ? 'text-destructive' : 'text-muted-foreground peer-focus:text-foreground',
                        IconoCampo ? 'left-11' : 'left-3.5',
                        'top-1/2 text-sm',
                        'peer-focus:top-4 peer-focus:text-xs peer-focus:font-medium',
                        'peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium',
                    )}
                >
                    <span className="truncate">
                        {etiqueta}
                        {requerido && (
                            <span className="ms-0.5 text-destructive" aria-hidden="true">
                                *
                            </span>
                        )}
                    </span>
                    {insignia && (
                        // A 10 px el gris de muted-foreground sobre muted no llega a 4.5:1; neutral-600 sí.
                        <span className="shrink-0 rounded bg-muted px-1.5 py-px text-[10px] leading-4 font-medium text-neutral-600 dark:text-neutral-300">
                            {insignia}
                        </span>
                    )}
                </label>

                <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center">
                    {valor && !deshabilitado ? (
                        <button
                            type="button"
                            onMouseDown={(evento) => evento.preventDefault()}
                            onClick={limpiar}
                            aria-label={`Borrar ${etiqueta.toLowerCase()}`}
                            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <IconoCerrar className="size-4" />
                        </button>
                    ) : (
                        <IconoChevronAbajo
                            className={cn(
                                'pointer-events-none mr-1.5 size-4 text-muted-foreground transition-transform duration-200 ease-out',
                                listaVisible && 'rotate-180',
                            )}
                        />
                    )}
                </div>

                {listaVisible && (
                    <div
                        // Un clic en la lista (también en su barra de desplazamiento) no saca el foco del campo.
                        onMouseDown={(evento) => evento.preventDefault()}
                        className={cn(
                            'absolute inset-x-0 z-30 animate-in rounded-lg border bg-popover text-popover-foreground shadow-lg duration-150 ease-out fade-in-0 zoom-in-[0.98] dark:border-white/10 dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)]',
                            haciaArriba
                                ? 'bottom-full mb-1.5 origin-bottom slide-in-from-bottom-1'
                                : 'top-full mt-1.5 origin-top slide-in-from-top-1',
                        )}
                    >
                        {filtradas.length > 0 ? (
                            <ul
                                ref={listaRef}
                                id={idLista}
                                role="listbox"
                                aria-label={etiqueta}
                                className="relative max-h-64 overflow-y-auto overscroll-contain p-1"
                            >
                                {filtradas.map((opcion, indice) => {
                                    const esElegida = opcion.valor === valor;

                                    return (
                                        <li
                                            key={opcion.valor}
                                            id={idOpcion(opcion)}
                                            role="option"
                                            aria-selected={esElegida}
                                            data-activa={indice === indiceActivo || undefined}
                                            onClick={() => elegir(opcion)}
                                            onMouseMove={() => indice !== indiceActivo && setActivo(indice)}
                                            className={cn(
                                                'relative cursor-pointer rounded-md py-2 pr-8 pl-2.5 text-sm leading-5 text-pretty select-none data-activa:bg-accent data-activa:text-accent-foreground',
                                                esElegida && 'font-medium',
                                            )}
                                        >
                                            {partesResaltadas(opcion.etiqueta, consulta).map((parte, posicion) =>
                                                parte.coincide ? (
                                                    <mark
                                                        key={posicion}
                                                        className="bg-transparent font-semibold text-foreground underline decoration-primary/60 decoration-2 underline-offset-2"
                                                    >
                                                        {parte.texto}
                                                    </mark>
                                                ) : (
                                                    <span key={posicion}>{parte.texto}</span>
                                                ),
                                            )}
                                            {esElegida && (
                                                <IconoCheck className="absolute top-1/2 right-2 size-4 -translate-y-1/2 text-acento" />
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="px-3 py-6 text-center text-sm text-pretty text-muted-foreground">
                                {opciones.length > 0 ? 'Sin resultados.' : vacio}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Cuántas opciones quedan al escribir, para quien usa lector de pantalla. */}
            <p role="status" className="sr-only">
                {listaVisible && filtrando
                    ? filtradas.length > 0
                        ? conteo
                        : opciones.length > 0
                          ? 'Sin resultados.'
                          : vacio
                    : ''}
            </p>

            <MensajeError id={id} error={error} />
        </div>
    );
}
