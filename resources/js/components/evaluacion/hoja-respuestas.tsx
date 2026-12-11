import { IconoAdvertencia, IconoExamenes, IconoReintentar } from '@/components/iconos';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorDePeticion, getJson } from '@/lib/peticiones';
import { cn } from '@/lib/utils';
import { useCallback, useEffect, useState } from 'react';

/** ExamenController::hoja(). */
interface Hoja {
    nombre: string;
    documento: string;
    puesto: string;
    nombreEnHoja: string | null;
    puntaje: string;
    aciertos: number;
    errores: number;
    blancos: number;
    dobles: number;
    respuestas: string[];
    carga: { archivo: string; fecha: string; usuario: string | null } | null;
}

/** Marcas de App\Models\Examen: pregunta en blanco y más de una marca. */
const BLANCO = '-';
const DOBLE = '*';

interface HojaRespuestasProps {
    /** Dirección JSON de la hoja abierta; null con el panel cerrado. */
    url: string | null;
    onCerrar: () => void;
}

/**
 * La hoja de un postulante como la leyó la lectora: el puntaje, los
 * conteos y cada respuesta marcada. Se pide al abrir el panel.
 */
export function HojaRespuestas({ url, onCerrar }: HojaRespuestasProps) {
    const [hoja, setHoja] = useState<Hoja | null>(null);
    const [error, setError] = useState<string | null>(null);

    const cargar = useCallback(async (direccion: string, cancelada: () => boolean = () => false) => {
        setHoja(null);
        setError(null);

        try {
            const respuesta = await getJson<Hoja>(direccion);

            if (!cancelada()) {
                setHoja(respuesta);
            }
        } catch (fallo) {
            if (!cancelada()) {
                setError(fallo instanceof ErrorDePeticion ? fallo.message : 'No se pudo abrir la hoja.');
            }
        }
    }, []);

    useEffect(() => {
        if (url === null) {
            return;
        }

        let cancelada = false;
        void cargar(url, () => cancelada);

        return () => {
            cancelada = true;
        };
    }, [url, cargar]);

    const cifras = hoja
        ? [
              ['Puntaje', hoja.puntaje],
              ['Aciertos', hoja.aciertos],
              ['Errores', hoja.errores],
              ['Blancos', hoja.blancos],
              ['Dobles', hoja.dobles],
          ]
        : [];

    return (
        <PanelLateral
            abierto={url !== null}
            onCambiar={(abierto) => !abierto && onCerrar()}
            icono={IconoExamenes}
            titulo={hoja?.nombre ?? 'Hoja de respuestas'}
            descripcion={hoja ? `DNI ${hoja.documento} · ${hoja.puesto}` : undefined}
            className="sm:max-w-2xl"
        >
            {error ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <p className="text-sm text-muted-foreground">{error}</p>
                    <Button variant="outline" onClick={() => url && void cargar(url)}>
                        <IconoReintentar />
                        Reintentar
                    </Button>
                </div>
            ) : !hoja ? (
                <div className="flex flex-col gap-5" aria-busy="true" aria-label="Cargando la hoja">
                    <Skeleton className="h-16 w-full rounded-xl" />
                    <Skeleton className="h-4 w-40" />
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                        {Array.from({ length: 40 }, (_, indice) => (
                            <Skeleton key={indice} className="h-11 rounded-md" />
                        ))}
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-5">
                    {hoja.nombreEnHoja && (
                        <div
                            role="status"
                            className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 text-sm dark:border-amber-400/25"
                        >
                            <IconoAdvertencia className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <p className="text-pretty text-muted-foreground">
                                La lectora imprimió otro nombre en esta hoja:{' '}
                                <strong className="font-semibold text-foreground">{hoja.nombreEnHoja}</strong>. Confirma
                                con la hoja física que el DNI marcado sea el correcto.
                            </p>
                        </div>
                    )}

                    <dl className="grid grid-cols-5 divide-x rounded-xl border bg-muted/50 py-3 text-center">
                        {cifras.map(([etiqueta, valor], indice) => (
                            <div key={etiqueta} className="flex flex-col-reverse gap-1 px-2">
                                <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
                                <dd
                                    className={cn(
                                        'text-lg leading-none font-semibold tabular-nums',
                                        indice === 0 ? 'text-acento' : 'text-foreground',
                                    )}
                                >
                                    {valor}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {hoja.respuestas.length > 0 && (
                        <section>
                            <h3 className="mb-2 text-sm font-semibold text-foreground">Respuestas marcadas</h3>
                            <ol className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                                {hoja.respuestas.map((respuesta, indice) => (
                                    <li
                                        key={indice}
                                        className={cn(
                                            'flex flex-col items-center rounded-md border py-1.5',
                                            respuesta === DOBLE ? 'border-amber-500/30 bg-amber-500/10' : 'bg-card',
                                        )}
                                    >
                                        <span className="text-[0.6875rem] leading-none text-muted-foreground tabular-nums">
                                            {indice + 1}
                                        </span>
                                        <span
                                            className={cn(
                                                'mt-1 text-sm leading-none font-semibold',
                                                respuesta === BLANCO && 'text-muted-foreground/50',
                                                respuesta === DOBLE && 'text-amber-700 dark:text-amber-400',
                                                respuesta !== BLANCO && respuesta !== DOBLE && 'text-foreground',
                                            )}
                                        >
                                            {respuesta === BLANCO ? '–' : respuesta}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-2 text-xs text-muted-foreground">
                                «–» pregunta en blanco · «*» más de una marca.
                            </p>
                        </section>
                    )}

                    {hoja.carga && (
                        <p className="border-t pt-3 text-xs text-muted-foreground tabular-nums">
                            Cargada desde {hoja.carga.archivo} el {hoja.carga.fecha}
                            {hoja.carga.usuario && ` por ${hoja.carga.usuario}`}
                        </p>
                    )}
                </div>
            )}
        </PanelLateral>
    );
}
