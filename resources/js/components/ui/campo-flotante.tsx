import type { Icono } from '@/components/iconos';
import { Select, SelectContent, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { ComponentProps, ReactNode } from 'react';

/**
 * Campos con etiqueta flotante: la etiqueta ocupa el lugar del texto mientras
 * el campo está vacío y sube (más pequeña) al enfocarlo o escribir. Es el
 * patrón de formularios al que irán migrando las demás vistas.
 *
 * Todo es CSS (peer + :placeholder-shown, y :autofill para lo que rellena el
 * navegador): sin estado de React, funciona igual con el HTML del SSR antes de
 * hidratar.
 *
 * Con `error`, la caja se marca en rojo y el mensaje va debajo, unido al campo
 * por aria-describedby; `requerido` agrega el asterisco a la etiqueta.
 */

const caja =
    'bg-card boton-superficie relative w-full rounded-lg border transition-[border-color,box-shadow] duration-150 ease-out ' +
    'focus-within:border-ring focus-within:ring-ring/40 focus-within:ring-[3px] has-[:disabled]:opacity-50';

/** Caja con error: el borde y el anillo pasan al rojo. */
const cajaConError = 'border-destructive/70 focus-within:border-destructive focus-within:ring-destructive/25';

/** Etiqueta arriba: posición final (enfocado, con valor o fijada). */
const etiquetaArriba = 'top-4 text-xs font-medium';

function Etiqueta({ texto, requerido }: { texto: string; requerido?: boolean }) {
    return (
        <>
            {texto}
            {requerido && (
                <span className="ms-0.5 text-destructive" aria-hidden="true">
                    *
                </span>
            )}
        </>
    );
}

/** Mensaje de error bajo el campo; su id lo enlaza con aria-describedby. */
export function MensajeError({ id, error }: { id: string; error?: string }) {
    if (!error) {
        return null;
    }

    return (
        <p
            id={`${id}-error`}
            className="mt-1.5 animate-in px-1 text-xs leading-5 text-destructive duration-200 fade-in"
        >
            {error}
        </p>
    );
}

interface InputFlotanteProps extends Omit<ComponentProps<'input'>, 'placeholder'> {
    id: string;
    etiqueta: string;
    /** Ícono a la izquierda del texto. */
    icono?: Icono;
    /** Texto de ayuda que solo aparece con el campo enfocado y vacío. */
    ayuda?: string;
    /** Algo a la derecha (por ejemplo, un botón para borrar). */
    fin?: ReactNode;
    /** Etiqueta siempre arriba: para campos que nunca se ven vacíos (fecha, hora). */
    etiquetaFija?: boolean;
    error?: string;
    requerido?: boolean;
    claseCaja?: string;
}

export function InputFlotante({
    id,
    etiqueta,
    icono: IconoCampo,
    ayuda,
    fin,
    etiquetaFija = false,
    error,
    requerido,
    claseCaja,
    className,
    ...props
}: InputFlotanteProps) {
    return (
        <div className={claseCaja}>
            <div className={cn(caja, 'h-14', error && cajaConError)}>
                {IconoCampo && (
                    <IconoCampo className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
                )}

                <input
                    id={id}
                    placeholder={ayuda ?? ' '}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    aria-required={requerido || undefined}
                    className={cn(
                        // 16px en el celular: con menos, Safari de iOS amplía la página al enfocar y no la devuelve.
                        'peer size-full rounded-lg bg-transparent pt-5 pb-1.5 text-base text-foreground outline-none sm:text-sm',
                        // La ayuda solo aparece con foco; sin /70 llega a 4.7:1 (antes 2.7:1).
                        'placeholder:text-transparent focus:placeholder:text-muted-foreground',
                        // Sin invert en oscuro: con color-scheme dark (portal.css) el ícono nativo ya sale claro.
                        '[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60',
                        '[&::-webkit-search-cancel-button]:hidden',
                        IconoCampo ? 'pl-11' : 'pl-3.5',
                        fin ? 'pr-11' : 'pr-3.5',
                        className,
                    )}
                    {...props}
                />

                <label
                    htmlFor={id}
                    className={cn(
                        'pointer-events-none absolute -translate-y-1/2 truncate transition-[top,font-size,color] duration-150 ease-out',
                        error ? 'text-destructive' : 'text-muted-foreground peer-focus:text-foreground',
                        IconoCampo ? 'left-11' : 'left-3.5',
                        fin ? 'right-11' : 'right-3.5',
                        etiquetaFija
                            ? etiquetaArriba
                            : cn(
                                  'top-1/2 text-sm',
                                  'peer-focus:top-4 peer-focus:text-xs peer-focus:font-medium',
                                  'peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium',
                                  // Chrome muestra los datos guardados, pero no los entrega a la página hasta el
                                  // primer toque: para :placeholder-shown el campo sigue vacío y la etiqueta los tapaba.
                                  'peer-autofill:top-4 peer-autofill:text-xs peer-autofill:font-medium',
                              ),
                    )}
                >
                    <Etiqueta texto={etiqueta} requerido={requerido} />
                </label>

                {fin && <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center">{fin}</div>}
            </div>
            <MensajeError id={id} error={error} />
        </div>
    );
}

interface TextareaFlotanteProps extends Omit<ComponentProps<'textarea'>, 'placeholder'> {
    id: string;
    etiqueta: string;
    /** Texto de ayuda dentro del campo vacío. */
    ayuda?: string;
    error?: string;
    requerido?: boolean;
    claseCaja?: string;
}

/**
 * Área de texto con la etiqueta siempre arriba (el texto empieza debajo) y,
 * con maxLength, el conteo de caracteres en la esquina.
 */
export function TextareaFlotante({
    id,
    etiqueta,
    ayuda,
    error,
    requerido,
    claseCaja,
    className,
    value,
    maxLength,
    ...props
}: TextareaFlotanteProps) {
    const largo = String(value ?? '').length;

    return (
        <div className={claseCaja}>
            <div className={cn(caja, error && cajaConError)}>
                <label
                    htmlFor={id}
                    className={cn(
                        'pointer-events-none absolute top-2.5 left-3.5 text-xs font-medium',
                        error ? 'text-destructive' : 'text-muted-foreground',
                    )}
                >
                    <Etiqueta texto={etiqueta} requerido={requerido} />
                </label>
                <textarea
                    id={id}
                    value={value}
                    maxLength={maxLength}
                    placeholder={ayuda}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    aria-required={requerido || undefined}
                    className={cn(
                        'block min-h-36 w-full resize-y rounded-lg bg-transparent px-3.5 pt-8 pb-7 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground sm:text-sm',
                        className,
                    )}
                    {...props}
                />
                {maxLength && (
                    <span className="pointer-events-none absolute right-3 bottom-2 text-[11px] text-muted-foreground tabular-nums">
                        {largo}/{maxLength}
                    </span>
                )}
            </div>
            <MensajeError id={id} error={error} />
        </div>
    );
}

interface SelectFlotanteProps {
    id: string;
    etiqueta: string;
    valor: string;
    onCambiar: (valor: string) => void;
    icono?: Icono;
    placeholder?: string;
    children: ReactNode;
    error?: string;
    requerido?: boolean;
    deshabilitado?: boolean;
    claseCaja?: string;
}

/**
 * Select de shadcn (Radix) con etiqueta flotante. Un select siempre muestra
 * una opción, así que su etiqueta va siempre arriba.
 */
export function SelectFlotante({
    id,
    etiqueta,
    valor,
    onCambiar,
    icono: IconoCampo,
    placeholder,
    children,
    error,
    requerido,
    deshabilitado,
    claseCaja,
}: SelectFlotanteProps) {
    return (
        <div className={claseCaja}>
            <Select value={valor} onValueChange={onCambiar} disabled={deshabilitado}>
                <div className="group/select relative">
                    {IconoCampo && (
                        <IconoCampo className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-5 -translate-y-1/2 text-muted-foreground" />
                    )}
                    <SelectTrigger
                        id={id}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${id}-error` : undefined}
                        aria-required={requerido || undefined}
                        className={cn(
                            'h-14! w-full rounded-lg border bg-card pr-3 text-sm boton-superficie shadow-none',
                            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40',
                            'data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-ring/40',
                            error && 'border-destructive/70',
                            IconoCampo ? 'pl-11' : 'pl-3.5',
                        )}
                    >
                        <span className="mt-4 min-w-0 truncate text-left [&>[data-slot=select-value]:has(>svg)]:inline-flex [&>[data-slot=select-value]:has(>svg)]:items-center [&>[data-slot=select-value]:has(>svg)]:gap-1.5">
                            <SelectValue placeholder={placeholder} />
                        </span>
                    </SelectTrigger>
                    <label
                        htmlFor={id}
                        className={cn(
                            'pointer-events-none absolute right-10 -translate-y-1/2 truncate',
                            error
                                ? 'text-destructive'
                                : 'text-muted-foreground group-focus-within/select:text-foreground',
                            etiquetaArriba,
                            IconoCampo ? 'left-11' : 'left-3.5',
                        )}
                    >
                        <Etiqueta texto={etiqueta} requerido={requerido} />
                    </label>
                </div>
                <SelectContent position="popper" sideOffset={6} className="max-h-80 w-(--radix-select-trigger-width)">
                    {children}
                </SelectContent>
            </Select>
            <MensajeError id={id} error={error} />
        </div>
    );
}
