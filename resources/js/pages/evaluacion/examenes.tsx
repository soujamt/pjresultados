import { HojaRespuestas } from '@/components/evaluacion/hoja-respuestas';
import { ImportacionLectora } from '@/components/evaluacion/importacion-lectora';
import {
    IconoAdvertencia,
    IconoConHoja,
    IconoInscripciones,
    IconoLectora,
    IconoNombreDistinto,
    IconoOjo,
    IconoPapelera,
    IconoPuestos,
    IconoSinHoja,
    IconoTxt,
    IconoUnidades,
} from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoVacio } from '@/components/panel/estado-vacio';
import { aplicadosDe, FiltrosActivos, FiltroTabla, type SeccionFiltro } from '@/components/panel/filtros-tabla';
import { SelectorProceso } from '@/components/panel/selector-proceso';
import {
    BarraTabla,
    BuscadorTabla,
    type ColumnaTabla,
    ErrorTabla,
    PieTabla,
    TablaPanel,
    TarjetaTabla,
    VacioTabla,
} from '@/components/panel/tabla-panel';
import { TarjetaCifra } from '@/components/panel/tarjeta-cifra';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoDecimal, formatoNumero } from '@/lib/formato';
import type { Opcion, Paginado } from '@/types';
import type { ProcesoOpcion } from '@/types/panel';
import { type ReactNode, useState } from 'react';

/** ExamenService::CON_EXAMEN, SIN_EXAMEN y NOMBRE_DISTINTO. */
type EstadoHoja = 'con' | 'sin' | 'nombre';

interface Examen {
    puntaje: string;
    aciertos: number;
    errores: number;
    blancos: number;
    dobles: number;
    /** Lo que imprimió la lectora, si no coincide con el padrón. */
    nombreEnHoja: string | null;
    hoja: string;
}

interface Postulante {
    id: number;
    nombre: string;
    documento: string;
    puesto: { codigo: string; nombre: string };
    unidad: string | null;
    examen: Examen | null;
}

interface Carga {
    id: number;
    archivo: string;
    fecha: string;
    usuario: string;
    hojas: number;
    aplicada: boolean;
    nuevas: number;
    actualizadas: number;
    observaciones: number;
}

interface FiltrosExamenes {
    q: string;
    unidad: string | null;
    puesto: string | null;
    estado: EstadoHoja | null;
    proceso: string | null;
}

interface ExamenesProps {
    filtros: FiltrosExamenes;
    procesos: ProcesoOpcion[];
    unidades: Opcion[];
    puestos: Opcion[];
    resumen: { inscritos: number; con_examen: number; sin_examen: number; nombre_distinto: number } | null;
    examenesDelProceso: number;
    cargas: Carga[];
    inscripciones: Paginado<Postulante>;
    permisos: { importar: boolean; vaciar: boolean };
    rutas: { indice: string; revisar: string; importar: string; vaciar: string };
}

const RECARGAR = ['inscripciones', 'filtros', 'resumen', 'examenesDelProceso', 'cargas', 'unidades', 'puestos'];

const plural = (cantidad: number, uno: string, varios: string) =>
    `${formatoNumero.format(cantidad)} ${cantidad === 1 ? uno : varios}`;

/** Celda de un conteo de la hoja; sin hoja, una raya. */
function Conteo({ valor, fuerte = false }: { valor: number | string | undefined; fuerte?: boolean }) {
    if (valor === undefined) {
        return <span className="text-muted-foreground/60">—</span>;
    }

    return (
        <span className={fuerte ? 'font-semibold text-foreground tabular-nums' : 'text-muted-foreground tabular-nums'}>
            {valor}
        </span>
    );
}

export default function Examenes({
    filtros,
    procesos,
    unidades,
    puestos,
    resumen,
    examenesDelProceso,
    cargas,
    inscripciones,
    permisos,
    rutas,
}: ExamenesProps) {
    const tabla = useTablaPanel<FiltrosExamenes>({ ruta: rutas.indice, filtros, recargar: RECARGAR });
    const [importando, setImportando] = useState(false);
    const [hojaAbierta, setHojaAbierta] = useState<string | null>(null);
    const [vaciando, setVaciando] = useState(false);
    const { enviando, enviar } = useEnvioPanel();

    const secciones: Record<'unidad' | 'puesto', SeccionFiltro> = {
        unidad: { clave: 'unidad', opciones: unidades, elegidos: filtros.unidad ? [filtros.unidad] : [], unica: true },
        puesto: { clave: 'puesto', opciones: puestos, elegidos: filtros.puesto ? [filtros.puesto] : [], unica: true },
    };

    const filtrar = (clave: string, elegidos: string[]) =>
        tabla.visitar(
            clave === 'unidad' ? { unidad: elegidos[0] ?? null, puesto: null } : { [clave]: elegidos[0] ?? null },
        );

    /** Cada cifra filtra el listado; otro clic lo quita. */
    const filtrarPorEstado = (estado: EstadoHoja | null) =>
        tabla.visitar({ estado: estado === filtros.estado ? null : estado });

    const etiquetasEstado: Record<EstadoHoja, string> = {
        con: 'Con examen',
        sin: 'Sin examen',
        nombre: 'Nombre distinto',
    };

    const aplicados = [
        ...aplicadosDe(secciones.unidad, 'Unidad', () => filtrar('unidad', [])),
        ...aplicadosDe(secciones.puesto, 'Puesto', () => filtrar('puesto', [])),
        ...(filtros.estado
            ? [
                  {
                      clave: `estado-${filtros.estado}`,
                      etiqueta: 'Hoja',
                      valor: etiquetasEstado[filtros.estado],
                      onQuitar: () => tabla.visitar({ estado: null }),
                  },
              ]
            : []),
    ];

    const columnas: ColumnaTabla<Postulante>[] = [
        {
            id: 'postulante',
            titulo: 'Postulante',
            tarjeta: 'titulo',
            celda: (fila) => (
                <div className="min-w-0">
                    <p className="font-medium text-pretty text-foreground">{fila.nombre}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">DNI {fila.documento}</p>
                    {fila.examen?.nombreEnHoja && (
                        <p className="mt-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-400">
                            <IconoAdvertencia className="mt-px size-3.5 shrink-0" />
                            <span>En la hoja: {fila.examen.nombreEnHoja}</span>
                        </p>
                    )}
                </div>
            ),
        },
        {
            id: 'puesto',
            titulo: 'Puesto',
            tarjeta: 'completo',
            celda: (fila) => (
                <div className="min-w-0">
                    <p className="text-pretty text-foreground">
                        <span className="me-1.5 text-xs font-medium text-muted-foreground tabular-nums">
                            {fila.puesto.codigo}
                        </span>
                        {fila.puesto.nombre}
                    </p>
                    {fila.unidad && <p className="mt-0.5 text-xs text-pretty text-muted-foreground">{fila.unidad}</p>}
                </div>
            ),
        },
        {
            id: 'puntaje',
            titulo: 'Puntaje',
            className: 'w-24 text-right',
            tarjeta: 'estado',
            celda: (fila) =>
                fila.examen ? (
                    <span className="text-base font-semibold text-foreground tabular-nums">{fila.examen.puntaje}</span>
                ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                        Sin examen
                    </Badge>
                ),
        },
        {
            id: 'aciertos',
            titulo: 'Aciertos',
            className: 'w-20 text-right',
            celda: (fila) => <Conteo valor={fila.examen?.aciertos} />,
        },
        {
            id: 'errores',
            titulo: 'Errores',
            className: 'w-20 text-right',
            celda: (fila) => <Conteo valor={fila.examen?.errores} />,
        },
        {
            id: 'blancos',
            titulo: 'Blancos',
            className: 'w-20 text-right',
            celda: (fila) => <Conteo valor={fila.examen?.blancos} />,
        },
        {
            id: 'dobles',
            titulo: 'Dobles',
            className: 'w-20 text-right',
            celda: (fila) => <Conteo valor={fila.examen?.dobles} />,
        },
    ];

    const botonImportar = permisos.importar && (
        <Button onClick={() => setImportando(true)}>
            <IconoLectora />
            Importar desde la lectora
        </Button>
    );

    const acciones = filtros.proceso && (permisos.importar || (permisos.vaciar && examenesDelProceso > 0)) && (
        <>
            {permisos.vaciar && examenesDelProceso > 0 && (
                <Button
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setVaciando(true)}
                >
                    <IconoPapelera />
                    Vaciar exámenes
                </Button>
            )}
            {botonImportar}
        </>
    );

    const avance = resumen && resumen.inscritos > 0 ? (resumen.con_examen * 100) / resumen.inscritos : 0;

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                descripcion="Hojas de respuestas calificadas por la lectora óptica y cruzadas por DNI con los postulantes inscritos."
                acciones={<SelectorProceso procesos={procesos} elegido={filtros.proceso} ruta={rutas.indice} />}
            />

            {!filtros.proceso || !resumen ? (
                <TarjetaTabla>
                    <EstadoVacio
                        titulo="Sin proceso"
                        ayuda="Registra o elige un proceso de selección para cargar sus exámenes."
                    />
                </TarjetaTabla>
            ) : (
                <>
                    {/* Verificación de la carga: cada cifra es también un filtro del listado. */}
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <TarjetaCifra
                            etiqueta="Inscritos"
                            valor={formatoNumero.format(resumen.inscritos)}
                            icono={IconoInscripciones}
                            detalle="Todos los postulantes"
                            onClick={() => tabla.visitar({ estado: null })}
                            activa={filtros.estado === null}
                        />
                        <TarjetaCifra
                            etiqueta="Con examen"
                            valor={formatoNumero.format(resumen.con_examen)}
                            icono={IconoConHoja}
                            tono="exito"
                            progreso={avance}
                            detalle={`${formatoDecimal.format(avance)} % de los inscritos`}
                            onClick={() => filtrarPorEstado('con')}
                            activa={filtros.estado === 'con'}
                        />
                        <TarjetaCifra
                            etiqueta="Sin examen"
                            valor={formatoNumero.format(resumen.sin_examen)}
                            icono={IconoSinHoja}
                            tono={resumen.sin_examen > 0 ? 'peligro' : 'neutro'}
                            detalle="Sin hoja en la lectora"
                            onClick={() => filtrarPorEstado('sin')}
                            activa={filtros.estado === 'sin'}
                        />
                        <TarjetaCifra
                            etiqueta="Nombre distinto"
                            valor={formatoNumero.format(resumen.nombre_distinto)}
                            icono={IconoNombreDistinto}
                            tono={resumen.nombre_distinto > 0 ? 'advertencia' : 'neutro'}
                            detalle="La hoja trae otro nombre"
                            onClick={() => filtrarPorEstado('nombre')}
                            activa={filtros.estado === 'nombre'}
                        />
                    </div>

                    <TarjetaTabla>
                        <BarraTabla accion={acciones}>
                            <BuscadorTabla
                                valor={tabla.busqueda}
                                onCambiar={tabla.setBusqueda}
                                ayuda="Buscar por DNI o apellidos…"
                                etiqueta="Buscar postulantes"
                            />
                            <div className="grid grid-cols-2 gap-3 @xl:flex @xl:flex-wrap">
                                <FiltroTabla
                                    etiqueta="Unidad"
                                    icono={IconoUnidades}
                                    secciones={[secciones.unidad]}
                                    onCambiar={filtrar}
                                    onLimpiar={() => filtrar('unidad', [])}
                                    ayudaBusqueda="Buscar unidad…"
                                    vacio="El proceso aún no tiene puestos con unidad."
                                />
                                <FiltroTabla
                                    etiqueta="Puesto"
                                    icono={IconoPuestos}
                                    secciones={[secciones.puesto]}
                                    onCambiar={filtrar}
                                    onLimpiar={() => filtrar('puesto', [])}
                                    ayudaBusqueda="Buscar puesto o código…"
                                    vacio="El proceso aún no tiene puestos."
                                />
                            </div>
                        </BarraTabla>

                        <FiltrosActivos
                            filtros={aplicados}
                            onLimpiarTodo={() => tabla.visitar({ unidad: null, puesto: null, estado: null })}
                        />
                        <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

                        <TablaPanel
                            columnas={columnas}
                            paginado={inscripciones}
                            clave={(fila) => fila.id}
                            etiqueta={`Exámenes del proceso ${filtros.proceso}`}
                            cargando={tabla.cargando}
                            acciones={(fila) =>
                                fila.examen && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Ver la hoja de respuestas de ${fila.nombre}`}
                                                onClick={() => setHojaAbierta(fila.examen?.hoja ?? null)}
                                            >
                                                <IconoOjo />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Ver hoja de respuestas</TooltipContent>
                                    </Tooltip>
                                )
                            }
                            vacio={
                                <VacioTabla
                                    entidad="postulantes inscritos"
                                    filtrado={tabla.filtrado}
                                    onLimpiar={tabla.limpiar}
                                    ayuda="Las hojas de la lectora se cruzan por DNI: importa primero las inscripciones del proceso."
                                />
                            }
                        />

                        <PieTabla
                            paginado={inscripciones}
                            onPagina={(page) => tabla.visitar({ page })}
                            hrefDePagina={(page) => tabla.urlDe({ page })}
                        />
                    </TarjetaTabla>

                    <ArchivosCargados cargas={cargas} accion={botonImportar} />
                </>
            )}

            {filtros.proceso && (
                <ImportacionLectora
                    abierto={importando}
                    onCambiar={setImportando}
                    proceso={filtros.proceso}
                    rutas={rutas}
                    recargar={RECARGAR}
                />
            )}

            <HojaRespuestas url={hojaAbierta} onCerrar={() => setHojaAbierta(null)} />

            <DialogoConfirmacion
                abierto={vaciando}
                onCambiar={setVaciando}
                titulo="¿Vaciar los exámenes del proceso?"
                sujeto={`${plural(examenesDelProceso, 'examen cargado', 'exámenes cargados')} · ${filtros.proceso}`}
                descripcion="Se borran las hojas de todas sus unidades y puestos. Los inscritos quedarán sin examen hasta que vuelvas a importar el archivo de la lectora."
                textoConfirmar="Vaciar exámenes"
                tono="peligro"
                cargando={enviando}
                onConfirmar={() =>
                    enviar(
                        'delete',
                        rutas.vaciar,
                        { proceso: filtros.proceso },
                        { alTerminar: () => setVaciando(false) },
                    )
                }
            />
        </ContenidoPagina>
    );
}

function ArchivosCargados({ cargas, accion }: { cargas: Carga[]; accion: ReactNode }) {
    return (
        <TarjetaTabla>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-4 sm:px-5">
                <div>
                    <h2 className="font-semibold text-foreground">Archivos cargados</h2>
                    <p className="mt-0.5 text-sm text-pretty text-muted-foreground">
                        Últimas cargas de la lectora en este proceso, incluidas las que se rechazaron.
                    </p>
                </div>
            </div>
            {cargas.length === 0 ? (
                <EstadoVacio titulo="Aún no hay cargas" ayuda="Aún no se ha subido ningún archivo de la lectora.">
                    {accion}
                </EstadoVacio>
            ) : (
                <ul className="divide-y">
                    {cargas.map((carga) => (
                        <li key={carga.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                <IconoTxt duotono className="size-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-foreground" title={carga.archivo}>
                                    {carga.archivo}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                    {carga.fecha} · {carga.usuario} · {plural(carga.hojas, 'hoja', 'hojas')}
                                </p>
                            </div>
                            {carga.aplicada ? (
                                <Badge variant="exito">
                                    {plural(carga.nuevas, 'nueva', 'nuevas')} ·{' '}
                                    {plural(carga.actualizadas, 'actualizada', 'actualizadas')}
                                </Badge>
                            ) : (
                                <Badge variant="peligro">
                                    Rechazado · {plural(carga.observaciones, 'observación', 'observaciones')}
                                </Badge>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </TarjetaTabla>
    );
}

Examenes.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
