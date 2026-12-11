import { IconoAlerta, IconoCargando, IconoExcel, IconoSubir, type Icono } from '@/components/iconos';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { ZonaArchivo } from '@/components/panel/zona-archivo';
import { Button } from '@/components/ui/button';
import { formatoNumero } from '@/lib/formato';
import { ErrorDePeticion, subirArchivo } from '@/lib/peticiones';
import { router } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

/** App\Services\Seleccion\ResultadoImportacion::toArray() más su mensaje. */
export interface ResultadoImportacion {
    aplicada: boolean;
    mensaje: string;
    filas: number;
    creados: number;
    actualizados: number;
    sin_cambios: number;
    errores: string[];
    nota: string | null;
}

/** Cuántas observaciones se listan; del resto solo se dice cuántas son. */
const OBSERVACIONES_VISIBLES = 50;

/** Las observaciones de un archivo rechazado, en un aviso rojo. */
export function ObservacionesImportacion({ resultado }: { resultado: ResultadoImportacion }) {
    const resto = resultado.errores.length - OBSERVACIONES_VISIBLES;

    return (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-4">
            <div className="flex gap-3">
                <IconoAlerta className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="min-w-0">
                    <p className="text-sm font-medium text-pretty text-foreground">{resultado.mensaje}</p>
                    {resultado.errores.length > 0 && (
                        <ul className="mt-2 max-h-72 list-disc space-y-1 overflow-y-auto ps-5 text-[13px] leading-snug text-muted-foreground">
                            {resultado.errores.slice(0, OBSERVACIONES_VISIBLES).map((error, indice) => (
                                <li key={indice}>{error}</li>
                            ))}
                        </ul>
                    )}
                    {resto > 0 && (
                        <p className="mt-2 text-xs text-muted-foreground">
                            …y {formatoNumero.format(resto)} {resto === 1 ? 'observación más' : 'observaciones más'}.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

interface ImportacionExcelProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    titulo: string;
    icono: Icono;
    /** Código del proceso al que va la carga. */
    proceso: string;
    /** POST que recibe `archivo` y `proceso` y responde ResultadoImportacion. */
    url: string;
    /** Qué columnas se leen y qué pasa al volver a subir el archivo. */
    explicacion: ReactNode;
    /** Props de la página que cambian con la carga. */
    recargar: string[];
    /** Título de la zona del archivo. */
    tituloArchivo?: string;
}

/**
 * Carga de un Excel (.xlsx) en un panel lateral: se elige el archivo, se sube
 * con su avance y, si el servidor lo rechaza, las observaciones quedan en el
 * panel para corregir el archivo y volver a subirlo. Si se aplicó, el panel se
 * cierra, la página se actualiza y el resumen sale en un aviso.
 */
export function ImportacionExcel({
    abierto,
    onCambiar,
    titulo,
    icono,
    proceso,
    url,
    explicacion,
    recargar,
    tituloArchivo = 'Elige el Excel del Anexo 06-A',
}: ImportacionExcelProps) {
    const [archivo, setArchivo] = useState<File | null>(null);
    const [avance, setAvance] = useState<number | null>(null);
    const [error, setError] = useState<string | undefined>();
    const [rechazo, setRechazo] = useState<ResultadoImportacion | null>(null);
    const subiendo = avance !== null;

    const elegir = (elegido: File | null) => {
        setArchivo(elegido);
        setError(undefined);
        setRechazo(null);
    };

    const importar = async () => {
        if (!archivo) {
            setError('Elige el archivo Excel.');

            return;
        }

        setError(undefined);
        setRechazo(null);
        setAvance(0);

        try {
            const resultado = await subirArchivo<ResultadoImportacion>(url, { archivo, proceso }, setAvance).promesa;

            if (!resultado.aplicada) {
                setRechazo(resultado);

                return;
            }

            onCambiar(false);
            router.reload({
                only: recargar,
                onSuccess: () => router.flash('aviso', { tipo: 'exito', mensaje: resultado.mensaje }),
            });
        } catch (fallo) {
            if (fallo instanceof ErrorDePeticion && fallo.estado === 419) {
                window.location.reload();

                return;
            }

            setError(
                fallo instanceof ErrorDePeticion
                    ? (fallo.errores.archivo?.[0] ?? fallo.message)
                    : 'No se pudo subir el archivo.',
            );
        } finally {
            setAvance(null);
        }
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={subiendo}
            icono={icono}
            titulo={titulo}
            descripcion={`Proceso ${proceso}`}
            onEnviar={(evento) => {
                evento.preventDefault();
                void importar();
            }}
            pie={
                <>
                    <Button type="button" variant="outline" disabled={subiendo} onClick={() => onCambiar(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={subiendo || !archivo}>
                        {subiendo ? <IconoCargando className="animate-spin" /> : <IconoSubir />}
                        {subiendo ? 'Importando…' : 'Importar'}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-5">
                <ZonaArchivo
                    archivo={archivo}
                    onElegir={elegir}
                    aceptar=".xlsx"
                    titulo={tituloArchivo}
                    detalle="Formato .xlsx · máximo 10 MB"
                    iconoArchivo={IconoExcel}
                    avance={avance}
                    error={error}
                    deshabilitado={subiendo}
                />

                {rechazo && <ObservacionesImportacion resultado={rechazo} />}

                <div className="text-sm leading-relaxed text-pretty text-muted-foreground">{explicacion}</div>
            </div>
        </PanelLateral>
    );
}
