import { type Icono, IconoCerrar, IconoSubir } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { formatoDecimal } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { type DragEvent, useId, useRef, useState } from 'react';

interface ZonaArchivoProps {
    archivo: File | null;
    onElegir: (archivo: File | null) => void;
    /** «.xlsx», «.txt,.csv» */
    aceptar: string;
    titulo: string;
    /** «Formato .xlsx · máximo 10 MB» */
    detalle: string;
    /** Ícono del archivo elegido (Excel, texto). */
    iconoArchivo: Icono;
    /** Avance de la subida, de 0 a 100; null mientras no se sube. */
    avance?: number | null;
    error?: string;
    deshabilitado?: boolean;
}

function peso(bytes: number): string {
    return bytes < 1024 * 1024
        ? `${formatoDecimal.format(bytes / 1024)} KB`
        : `${formatoDecimal.format(bytes / 1024 / 1024)} MB`;
}

/**
 * Zona para elegir un archivo: se arrastra encima o se toca para abrir el
 * selector. Con el archivo elegido muestra su nombre y su peso y, mientras se
 * sube, la barra de avance.
 */
export function ZonaArchivo({
    archivo,
    onElegir,
    aceptar,
    titulo,
    detalle,
    iconoArchivo: IconoArchivo,
    avance = null,
    error,
    deshabilitado = false,
}: ZonaArchivoProps) {
    const id = useId();
    const entrada = useRef<HTMLInputElement>(null);
    const [encima, setEncima] = useState(false);

    const soltar = (evento: DragEvent<HTMLLabelElement>) => {
        evento.preventDefault();
        setEncima(false);

        if (!deshabilitado && evento.dataTransfer.files[0]) {
            onElegir(evento.dataTransfer.files[0]);
        }
    };

    if (archivo) {
        return (
            <div>
                <div
                    className={cn(
                        'flex items-center gap-3 rounded-xl border bg-card p-3',
                        error && 'border-destructive/60',
                    )}
                >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/12 dark:text-emerald-400">
                        <IconoArchivo duotono className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground" title={archivo.name}>
                            {archivo.name}
                        </p>
                        {avance !== null ? (
                            <div className="mt-1.5 flex items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out"
                                        style={{ width: `${avance}%` }}
                                    />
                                </div>
                                <span className="w-9 text-right text-xs text-muted-foreground tabular-nums">
                                    {avance} %
                                </span>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground tabular-nums">{peso(archivo.size)}</p>
                        )}
                    </div>
                    {avance === null && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={deshabilitado}
                            onClick={() => onElegir(null)}
                            aria-label="Quitar el archivo"
                            className="shrink-0 text-muted-foreground hover:text-foreground"
                        >
                            <IconoCerrar className="size-4" />
                        </Button>
                    )}
                </div>
                {error && <p className="mt-1.5 px-1 text-xs leading-5 text-destructive">{error}</p>}
            </div>
        );
    }

    return (
        <div>
            <label
                htmlFor={id}
                onDragOver={(evento) => {
                    evento.preventDefault();
                    setEncima(true);
                }}
                onDragLeave={() => setEncima(false)}
                onDrop={soltar}
                className={cn(
                    'group/zona flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors duration-150',
                    'hover:border-foreground/30 hover:bg-muted/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                    encima ? 'border-primary bg-acento-suave/60' : 'bg-muted/30',
                    error && 'border-destructive/60',
                    deshabilitado && 'pointer-events-none opacity-50',
                )}
            >
                <span className="mb-3 flex size-11 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-xs transition-colors group-hover/zona:text-foreground">
                    <IconoSubir className="size-5" />
                </span>
                <span className="text-sm font-medium text-foreground">{titulo}</span>
                <span className="mt-1 text-xs text-muted-foreground">Arrástralo aquí o haz clic para elegirlo</span>
                <span className="mt-2 text-xs text-muted-foreground">{detalle}</span>
                <input
                    ref={entrada}
                    id={id}
                    type="file"
                    accept={aceptar}
                    disabled={deshabilitado}
                    className="sr-only"
                    onChange={(evento) => {
                        onElegir(evento.target.files?.[0] ?? null);
                        evento.target.value = '';
                    }}
                />
            </label>
            {error && <p className="mt-1.5 px-1 text-xs leading-5 text-destructive">{error}</p>}
        </div>
    );
}
