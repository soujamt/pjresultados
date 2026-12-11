import {
    IconoAdvertencia,
    IconoAlerta,
    IconoCargando,
    IconoLectora,
    IconoReintentar,
    IconoSubir,
    IconoTxt,
} from '@/components/iconos';
import { ObservacionesImportacion, type ResultadoImportacion } from '@/components/panel/importacion-excel';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { ZonaArchivo } from '@/components/panel/zona-archivo';
import { Button } from '@/components/ui/button';
import { useAvisoSalida } from '@/hooks/use-aviso-salida';
import { formatoNumero } from '@/lib/formato';
import { ErrorDePeticion, subirArchivo } from '@/lib/peticiones';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

/** AnalisisDeExamenes::resumen() más el nombre del archivo y si ya se cargó antes. */
interface VistaPrevia {
    filas: number;
    preguntas: number | null;
    inscritos: number;
    validas: number;
    nuevas: number;
    actualizadas: number;
    sin_cambios: number;
    puntajes: { maximo: string; minimo: string; promedio: string } | null;
    errores: string[];
    total_errores: number;
    faltantes: { documento: string; nombres: string; puesto: string }[];
    total_faltantes: number;
    nombres_distintos: { documento: string; padron: string; hoja: string }[];
    total_nombres_distintos: number;
    importable: boolean;
    archivo: string;
    cargado_antes: string | null;
}

interface ImportacionLectoraProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    proceso: string;
    rutas: { revisar: string; importar: string };
    recargar: string[];
}

type Paso = 'eligiendo' | 'revisando' | 'revisado' | 'importando';

const plural = (cantidad: number, uno: string, varios: string) =>
    `${formatoNumero.format(cantidad)} ${cantidad === 1 ? uno : varios}`;

/**
 * Importación del archivo de la lectora en dos pasos: al elegirlo se revisa
 * completo sin guardar nada y se muestra qué pasaría (hojas válidas,
 * observaciones, quiénes quedarían sin examen); solo al confirmar se escribe.
 */
export function ImportacionLectora({ abierto, onCambiar, proceso, rutas, recargar }: ImportacionLectoraProps) {
    const [archivo, setArchivo] = useState<File | null>(null);
    const [paso, setPaso] = useState<Paso>('eligiendo');
    const [avance, setAvance] = useState<number | null>(null);
    const [error, setError] = useState<string | undefined>();
    const [vista, setVista] = useState<VistaPrevia | null>(null);
    const [rechazo, setRechazo] = useState<ResultadoImportacion | null>(null);
    const ocupado = paso === 'revisando' || paso === 'importando';

    useAvisoSalida(paso === 'importando', 'Las hojas que faltan guardar no se guardarán.');

    const reiniciar = () => {
        setArchivo(null);
        setPaso('eligiendo');
        setAvance(null);
        setError(undefined);
        setVista(null);
        setRechazo(null);
    };

    const cambiar = (siguiente: boolean) => {
        if (ocupado) {
            return;
        }

        onCambiar(siguiente);

        if (!siguiente) {
            reiniciar();
        }
    };

    const mensajeDeFallo = (fallo: unknown, general: string) => {
        if (fallo instanceof ErrorDePeticion && fallo.estado === 419) {
            window.location.reload();
        }

        return fallo instanceof ErrorDePeticion ? (fallo.errores.archivo?.[0] ?? fallo.message) : general;
    };

    const revisar = async (elegido: File | null) => {
        reiniciar();

        if (!elegido) {
            return;
        }

        setArchivo(elegido);
        setPaso('revisando');
        setAvance(0);

        try {
            const resumen = await subirArchivo<VistaPrevia>(rutas.revisar, { archivo: elegido, proceso }, setAvance)
                .promesa;

            setVista(resumen);
            setPaso('revisado');
        } catch (fallo) {
            setError(mensajeDeFallo(fallo, 'No se pudo revisar el archivo.'));
            setPaso('eligiendo');
        } finally {
            setAvance(null);
        }
    };

    const importar = async () => {
        if (!archivo || !vista?.importable) {
            return;
        }

        setPaso('importando');
        setRechazo(null);

        try {
            const resultado = await subirArchivo<ResultadoImportacion>(
                rutas.importar,
                { archivo, proceso },
                () => undefined,
            ).promesa;

            if (!resultado.aplicada) {
                setRechazo(resultado);
                setPaso('revisado');

                return;
            }

            onCambiar(false);
            reiniciar();
            router.reload({
                only: recargar,
                onSuccess: () => router.flash('aviso', { tipo: 'exito', mensaje: resultado.mensaje }),
            });
        } catch (fallo) {
            setError(mensajeDeFallo(fallo, 'No se pudo importar el archivo.'));
            setPaso('revisado');
        }
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={cambiar}
            bloqueado={ocupado}
            icono={IconoLectora}
            titulo="Importar exámenes"
            descripcion={`Proceso ${proceso}`}
            className="sm:max-w-3xl"
            onEnviar={(evento) => {
                evento.preventDefault();
                void importar();
            }}
            pie={
                <>
                    <Button type="button" variant="outline" disabled={ocupado} onClick={() => cambiar(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={!vista?.importable || ocupado}>
                        {paso === 'importando' ? <IconoCargando className="animate-spin" /> : <IconoSubir />}
                        {paso === 'importando'
                            ? 'Importando…'
                            : vista?.importable
                              ? `Importar ${plural(vista.validas, 'hoja', 'hojas')}`
                              : 'Importar'}
                    </Button>
                </>
            }
        >
            {!vista ? (
                <div className="flex flex-col gap-5">
                    <ZonaArchivo
                        archivo={paso === 'revisando' ? archivo : null}
                        onElegir={(elegido) => void revisar(elegido)}
                        aceptar=".txt,.csv"
                        titulo="Elige el archivo de la lectora"
                        detalle="Formato .txt · máximo 5 MB · se revisa antes de guardar"
                        iconoArchivo={IconoTxt}
                        avance={avance}
                        error={error}
                        deshabilitado={ocupado}
                    />
                    {paso === 'revisando' && avance === 100 && (
                        <p className="-mt-2 flex items-center gap-2 text-sm text-muted-foreground" role="status">
                            <IconoCargando className="size-4 animate-spin" />
                            Revisando las hojas…
                        </p>
                    )}
                    <div className="flex flex-col gap-2 rounded-xl bg-muted/50 px-4 py-3 text-sm leading-relaxed text-pretty text-muted-foreground">
                        <p>
                            <span className="font-medium text-foreground">Columnas que se leen:</span>{' '}
                            <strong className="font-semibold text-foreground">«NRO DE DNI»</strong>, «APELLIDOS Y
                            NOMBRES», «Nota», «Aciertos», «Errores», «Blancos», «Dobles» y las «RESPUESTAS». El puntaje
                            es el número de aciertos.
                        </p>
                        <p>
                            Antes de guardar verás cuántas hojas trae el archivo, quiénes quedarán sin examen y si hay
                            alguna observación. Con una sola observación no se puede importar.
                        </p>
                    </div>
                </div>
            ) : (
                <VistaPreviaLectora
                    vista={vista}
                    error={error}
                    rechazo={rechazo}
                    ocupado={ocupado}
                    onElegirOtro={reiniciar}
                />
            )}
        </PanelLateral>
    );
}

interface VistaPreviaLectoraProps {
    vista: VistaPrevia;
    error?: string;
    rechazo: ResultadoImportacion | null;
    ocupado: boolean;
    onElegirOtro: () => void;
}

function VistaPreviaLectora({ vista, error, rechazo, ocupado, onElegirOtro }: VistaPreviaLectoraProps) {
    const conObservaciones = vista.total_errores > 0;
    const detalleCarga = conObservaciones
        ? 'Nada, hasta corregir el archivo'
        : [
              vista.nuevas > 0 && plural(vista.nuevas, 'nueva', 'nuevas'),
              vista.actualizadas > 0 && plural(vista.actualizadas, 'actualizada', 'actualizadas'),
              vista.sin_cambios > 0 && `${formatoNumero.format(vista.sin_cambios)} sin cambios`,
          ]
              .filter(Boolean)
              .join(' · ');

    const cifras: { etiqueta: string; valor: number; detalle: string; tono?: 'peligro' | 'aviso' }[] = [
        {
            etiqueta: 'Hojas en el archivo',
            valor: vista.filas,
            detalle: conObservaciones
                ? `${formatoNumero.format(vista.total_errores)} con observaciones`
                : 'Todas son de inscritos',
            tono: conObservaciones ? 'peligro' : undefined,
        },
        { etiqueta: 'Se cargarán', valor: conObservaciones ? 0 : vista.validas, detalle: detalleCarga || '—' },
        {
            etiqueta: 'Quedarán sin examen',
            valor: vista.total_faltantes,
            detalle: `de ${formatoNumero.format(vista.inscritos)} inscritos`,
            tono: vista.total_faltantes > 0 ? 'aviso' : undefined,
        },
        {
            etiqueta: 'Nombre distinto',
            valor: vista.total_nombres_distintos,
            detalle: 'Se cargan marcadas',
            tono: vista.total_nombres_distintos > 0 ? 'aviso' : undefined,
        },
    ];

    return (
        <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 px-4 py-3">
                <IconoTxt duotono className="size-6 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground" title={vista.archivo}>
                        {vista.archivo}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                        {plural(vista.filas, 'hoja', 'hojas')}
                        {vista.preguntas ? ` · ${vista.preguntas} preguntas por hoja` : ''}
                    </p>
                </div>
                <Button type="button" variant="ghost" size="sm" disabled={ocupado} onClick={onElegirOtro}>
                    <IconoReintentar />
                    Elegir otro
                </Button>
            </div>

            {error && (
                <Aviso tono="peligro" titulo={error}>
                    Vuelve a intentarlo o elige el archivo otra vez.
                </Aviso>
            )}

            {rechazo && <ObservacionesImportacion resultado={rechazo} />}

            {conObservaciones ? (
                <Aviso
                    tono="peligro"
                    titulo={`No se puede importar: ${plural(vista.total_errores, 'observación', 'observaciones')}`}
                >
                    Corrige el archivo y vuelve a elegirlo. Mientras tanto no se guarda nada.
                </Aviso>
            ) : (
                vista.cargado_antes && (
                    <Aviso tono="aviso">
                        Este mismo archivo ya se cargó el {vista.cargado_antes}. Importarlo otra vez no cambia ninguna
                        hoja.
                    </Aviso>
                )
            )}

            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
                {cifras.map((cifra) => (
                    <div key={cifra.etiqueta} className="bg-card px-4 py-3">
                        <dt className="text-xs font-medium text-muted-foreground">{cifra.etiqueta}</dt>
                        <dd
                            className={cn(
                                'mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums',
                                cifra.tono === 'peligro' && 'text-rose-600 dark:text-rose-400',
                                cifra.tono === 'aviso' && 'text-amber-600 dark:text-amber-400',
                                !cifra.tono && 'text-foreground',
                            )}
                        >
                            {formatoNumero.format(cifra.valor)}
                        </dd>
                        <dd className="mt-1.5 text-xs text-muted-foreground tabular-nums">{cifra.detalle}</dd>
                    </div>
                ))}
            </dl>

            {vista.puntajes && (
                <p className="-mt-1 text-sm text-muted-foreground tabular-nums">
                    Puntaje de las hojas válidas: máximo{' '}
                    <span className="font-semibold text-foreground">{vista.puntajes.maximo}</span>, promedio{' '}
                    <span className="font-semibold text-foreground">{vista.puntajes.promedio}</span> y mínimo{' '}
                    <span className="font-semibold text-foreground">{vista.puntajes.minimo}</span>.
                </p>
            )}

            {conObservaciones && (
                <section>
                    <h3 className="mb-2 text-sm font-semibold text-foreground">Observaciones</h3>
                    <ul className="max-h-52 space-y-1 overflow-y-auto rounded-xl bg-rose-500/[0.07] px-4 py-3 text-sm text-rose-800 dark:text-rose-300">
                        {vista.errores.map((observacion, indice) => (
                            <li key={indice}>{observacion}</li>
                        ))}
                    </ul>
                    {vista.total_errores > vista.errores.length && (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                            …y {formatoNumero.format(vista.total_errores - vista.errores.length)} más.
                        </p>
                    )}
                </section>
            )}

            {vista.total_faltantes > 0 && (
                <ListaPrevia
                    titulo="Quedarán sin examen"
                    total={vista.total_faltantes}
                    ayuda="Inscritos que no están en este archivo ni en una carga anterior. Si es el archivo completo del examen, son quienes no se presentaron."
                    columnas={['DNI', 'Apellidos y nombres', 'Puesto']}
                    filas={vista.faltantes.map((faltante) => [
                        faltante.documento,
                        <span className="font-medium text-foreground">{faltante.nombres}</span>,
                        <span className="text-xs text-muted-foreground">{faltante.puesto}</span>,
                    ])}
                    resto={
                        vista.total_faltantes > vista.faltantes.length &&
                        `…y ${formatoNumero.format(vista.total_faltantes - vista.faltantes.length)} más; después de importar los verás todos con la cifra «Sin examen».`
                    }
                />
            )}

            {vista.total_nombres_distintos > 0 && (
                <ListaPrevia
                    titulo="Nombre distinto al del padrón"
                    total={vista.total_nombres_distintos}
                    ayuda="Se cargan por su DNI, pero conviene confirmar con la hoja física que el DNI marcado sea el correcto."
                    columnas={['DNI', 'En el padrón', 'En la hoja']}
                    filas={vista.nombres_distintos.map((distinto) => [
                        distinto.documento,
                        <span className="font-medium text-foreground">{distinto.padron}</span>,
                        <span className="text-amber-700 dark:text-amber-400">{distinto.hoja}</span>,
                    ])}
                />
            )}
        </div>
    );
}

function Aviso({ tono, titulo, children }: { tono: 'peligro' | 'aviso'; titulo?: string; children: ReactNode }) {
    const Icono = tono === 'peligro' ? IconoAlerta : IconoAdvertencia;

    return (
        <div
            role={tono === 'peligro' ? 'alert' : 'status'}
            className={cn(
                'flex gap-3 rounded-xl border p-4 text-sm',
                tono === 'peligro'
                    ? 'border-destructive/30 bg-destructive/[0.06]'
                    : 'border-amber-500/30 bg-amber-500/[0.07] dark:border-amber-400/25',
            )}
        >
            <Icono
                className={cn(
                    'mt-0.5 size-5 shrink-0',
                    tono === 'peligro' ? 'text-destructive' : 'text-amber-600 dark:text-amber-400',
                )}
            />
            <div className="min-w-0 text-pretty">
                {titulo && <p className="font-medium text-foreground">{titulo}</p>}
                <p className={cn('text-muted-foreground', titulo && 'mt-0.5')}>{children}</p>
            </div>
        </div>
    );
}

interface ListaPreviaProps {
    titulo: string;
    total: number;
    ayuda: string;
    columnas: [string, string, string];
    filas: [string, ReactNode, ReactNode][];
    resto?: string | false;
}

function ListaPrevia({ titulo, total, ayuda, columnas, filas, resto }: ListaPreviaProps) {
    return (
        <section>
            <h3 className="text-sm font-semibold text-foreground">
                {titulo}{' '}
                <span className="font-normal text-muted-foreground tabular-nums">({formatoNumero.format(total)})</span>
            </h3>
            <p className="mt-0.5 mb-2 text-xs text-pretty text-muted-foreground">{ayuda}</p>
            <div className="max-h-60 overflow-y-auto rounded-xl border">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-muted text-xs tracking-wide text-muted-foreground uppercase">
                        <tr>
                            {columnas.map((columna) => (
                                <th key={columna} scope="col" className="px-3 py-2 text-left font-medium">
                                    {columna}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {filas.map(([documento, segunda, tercera]) => (
                            <tr key={documento}>
                                <td className="px-3 py-2 text-muted-foreground tabular-nums">{documento}</td>
                                <td className="px-3 py-2">{segunda}</td>
                                <td className="px-3 py-2">{tercera}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {resto && <p className="mt-1.5 text-xs text-muted-foreground">{resto}</p>}
        </section>
    );
}
