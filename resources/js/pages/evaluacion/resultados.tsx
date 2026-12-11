import {
    IconoAdvertencia,
    IconoCargando,
    IconoConHoja,
    IconoDescalificar,
    IconoDeshacer,
    IconoEditarDatos,
    IconoExcel,
    IconoFlechaIzquierda,
    IconoGuardar,
    IconoInfo,
    IconoInscripciones,
    IconoOjo,
    IconoPdf,
    IconoPuestos,
    IconoSinHoja,
    IconoTrofeo,
    IconoUnidades,
} from '@/components/iconos';
import { BotonDescarga, type OpcionDescarga } from '@/components/panel/boton-descarga';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoVacio } from '@/components/panel/estado-vacio';
import { aplicadosDe, FiltrosActivos, FiltroTabla, type SeccionFiltro } from '@/components/panel/filtros-tabla';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { SelectorProceso } from '@/components/panel/selector-proceso';
import {
    BarraTabla,
    type ColumnaTabla,
    ErrorTabla,
    TablaPanel,
    TarjetaTabla,
    VacioTabla,
} from '@/components/panel/tabla-panel';
import { TarjetaCifra } from '@/components/panel/tarjeta-cifra';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { InputFlotante, SelectFlotante, TextareaFlotante } from '@/components/ui/campo-flotante';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { SelectItem } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcion, Paginado } from '@/types';
import type { ProcesoOpcion } from '@/types/panel';
import { type FormEvent, type ReactNode, useState } from 'react';

interface ResumenPuesto {
    id: number;
    nombre: string;
    codigo: string;
    unidad: string | null;
    inscritos: number;
    aptos: number;
    noAptos: number;
    ausentes: number;
    descalificados: number;
    /** Las dos formas del PDF del puesto; null si no se puede descargar. */
    pdf: OpcionDescarga[] | null;
}

interface FilaMerito {
    id: number;
    nombre: string;
    numero: number;
    documento: string;
    nota: number;
    notaParcial: string;
    puntaje: string;
    apto: boolean;
    condicion: string;
    observacion: string | null;
    descalificado: boolean;
    rutas: { descalificar: string; quitar: string };
}

interface DatosPublicacion {
    puntajeMinimo: string;
    fechaLimite: string | null;
    correo: string;
    fechaResultados: string | null;
    ciudad: string;
    comite: string;
}

interface FiltrosResultados {
    q: string;
    unidad: string | null;
    puesto: string | null;
    proceso: string | null;
}

interface ResultadosProps {
    filtros: Omit<FiltrosResultados, 'q'>;
    procesos: ProcesoOpcion[];
    unidades: Opcion[];
    puestos: Opcion[];
    publicacion: { completa: boolean; datos: DatosPublicacion } | null;
    hayExamenes: boolean;
    totales: { inscritos: number; aptos: number; desaprobados: number; ausentes: number; descalificados: number };
    resumen: ResumenPuesto[];
    elegido: {
        puesto: { id: number; nombre: string; codigo: string; unidad: string | null };
        filas: FilaMerito[];
    } | null;
    descargas: { pdf: OpcionDescarga[]; excel: OpcionDescarga[]; puestos: number } | null;
    comites: Opcion[];
    motivos: string[];
    otroMotivo: string;
    permisos: { generar: boolean; exportar: boolean };
    rutas: { indice: string; publicacion: string };
}

const RECARGAR = ['filtros', 'puestos', 'totales', 'resumen', 'elegido', 'descargas', 'publicacion', 'hayExamenes'];

/** Una lista entera como página única de la tabla (los resultados no se paginan). */
function enUnaPagina<T>(filas: T[]): Paginado<T> {
    return { data: filas, total: filas.length, desde: 1, hasta: filas.length, paginaActual: 1, ultimaPagina: 1 };
}

function Condicion({ fila }: { fila: FilaMerito }) {
    return <Badge variant={fila.apto ? 'exito' : 'peligro'}>{fila.condicion}</Badge>;
}

function Aviso({
    tono,
    titulo,
    children,
    accion,
}: {
    tono: 'aviso' | 'info';
    titulo?: string;
    children: ReactNode;
    accion?: ReactNode;
}) {
    const Icono = tono === 'aviso' ? IconoAdvertencia : IconoInfo;

    return (
        <div
            role="status"
            className={cn(
                'flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center',
                tono === 'aviso' ? 'border-amber-500/30 bg-amber-500/[0.07] dark:border-amber-400/25' : 'bg-card',
            )}
        >
            <div className="flex min-w-0 flex-1 gap-3">
                <Icono
                    className={cn(
                        'mt-0.5 size-5 shrink-0',
                        tono === 'aviso' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground',
                    )}
                />
                <div className="min-w-0 text-sm text-pretty">
                    {titulo && <p className="font-medium text-foreground">{titulo}</p>}
                    <p className={cn('text-muted-foreground', titulo && 'mt-0.5')}>{children}</p>
                </div>
            </div>
            {accion && <div className="shrink-0 sm:ms-auto">{accion}</div>}
        </div>
    );
}

export default function Resultados({
    filtros: filtrosServidor,
    procesos,
    unidades,
    puestos,
    publicacion,
    hayExamenes,
    totales,
    resumen,
    elegido,
    descargas,
    comites,
    motivos,
    otroMotivo,
    permisos,
    rutas,
}: ResultadosProps) {
    const filtros: FiltrosResultados = { ...filtrosServidor, q: '' };
    const tabla = useTablaPanel<FiltrosResultados>({ ruta: rutas.indice, filtros, recargar: RECARGAR });
    const [editandoPublicacion, setEditandoPublicacion] = useState(false);
    const [vezPublicacion, setVezPublicacion] = useState(0);
    const [aDescalificar, setADescalificar] = useState<FilaMerito | null>(null);
    const [vezDescalificar, setVezDescalificar] = useState(0);
    const [aRehabilitar, setARehabilitar] = useState<FilaMerito | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const { enviando, enviar } = useEnvioPanel();

    const secciones: Record<'unidad' | 'puesto', SeccionFiltro> = {
        unidad: { clave: 'unidad', opciones: unidades, elegidos: filtros.unidad ? [filtros.unidad] : [], unica: true },
        puesto: { clave: 'puesto', opciones: puestos, elegidos: filtros.puesto ? [filtros.puesto] : [], unica: true },
    };

    const filtrar = (clave: string, elegidos: string[]) =>
        tabla.visitar(
            clave === 'unidad' ? { unidad: elegidos[0] ?? null, puesto: null } : { [clave]: elegidos[0] ?? null },
        );

    const aplicados = [
        ...aplicadosDe(secciones.unidad, 'Unidad', () => filtrar('unidad', [])),
        ...aplicadosDe(secciones.puesto, 'Puesto', () => filtrar('puesto', [])),
    ];

    const abrirPublicacion = () => {
        setVezPublicacion((vez) => vez + 1);
        setEditandoPublicacion(true);
    };

    const abrirDescalificacion = (fila: FilaMerito) => {
        setADescalificar(fila);
        setVezDescalificar((vez) => vez + 1);
    };

    const botonPublicacion = permisos.generar && (
        <Button variant="outline" onClick={abrirPublicacion}>
            <IconoEditarDatos />
            Datos de la publicación
        </Button>
    );

    const motivoSinDescarga =
        totales.inscritos === 0 ? 'No hay postulantes con estos filtros' : 'Completa antes los datos de la publicación';

    const acciones = filtros.proceso && (
        <>
            {botonPublicacion}
            {permisos.exportar &&
                (descargas ? (
                    <>
                        <BotonDescarga
                            opciones={descargas.excel}
                            icono={IconoExcel}
                            variant="exito"
                            tituloMenu="Formato del Excel"
                        >
                            Excel
                        </BotonDescarga>
                        <BotonDescarga
                            opciones={descargas.pdf}
                            icono={IconoPdf}
                            variant="default"
                            tituloMenu="Formato del PDF"
                        >
                            {elegido
                                ? 'PDF del puesto'
                                : `PDF de ${descargas.puestos} ${descargas.puestos === 1 ? 'puesto' : 'puestos'}`}
                        </BotonDescarga>
                    </>
                ) : (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            {/* El span recibe el puntero: un botón deshabilitado no dispara el tooltip. */}
                            <span tabIndex={0} className="flex gap-3 rounded-md">
                                <Button variant="exito" disabled>
                                    <IconoExcel />
                                    Excel
                                </Button>
                                <Button disabled>
                                    <IconoPdf />
                                    PDF
                                </Button>
                            </span>
                        </TooltipTrigger>
                        <TooltipContent>{motivoSinDescarga}</TooltipContent>
                    </Tooltip>
                ))}
        </>
    );

    const columnasResumen: ColumnaTabla<ResumenPuesto>[] = [
        {
            id: 'puesto',
            titulo: 'Puesto y unidad de organización',
            tarjeta: 'titulo',
            celda: (fila) => (
                <div className="min-w-0">
                    <p className="font-medium text-pretty text-foreground">
                        <span className="me-1.5 text-xs font-medium text-muted-foreground tabular-nums">
                            {fila.codigo}
                        </span>
                        {fila.nombre}
                    </p>
                    {fila.unidad && <p className="mt-0.5 text-xs text-pretty text-muted-foreground">{fila.unidad}</p>}
                </div>
            ),
        },
        {
            id: 'inscritos',
            titulo: 'Inscritos',
            className: 'w-24 text-right',
            celda: (fila) => <span className="tabular-nums">{formatoNumero.format(fila.inscritos)}</span>,
        },
        {
            id: 'aptos',
            titulo: 'Aptos',
            className: 'w-24 text-right',
            tarjeta: 'estado',
            celda: (fila) => (
                <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatoNumero.format(fila.aptos)}
                    <span className="sr-only"> aptos</span>
                </span>
            ),
        },
        {
            id: 'no-aptos',
            titulo: 'No aptos',
            className: 'w-24 text-right',
            celda: (fila) => <span className="tabular-nums">{formatoNumero.format(fila.noAptos)}</span>,
        },
        {
            id: 'ausentes',
            titulo: 'No se presentaron',
            className: 'w-36 text-right',
            celda: (fila) => (
                <span className="text-muted-foreground tabular-nums">{formatoNumero.format(fila.ausentes)}</span>
            ),
        },
    ];

    const columnasMerito: ColumnaTabla<FilaMerito>[] = [
        {
            id: 'numero',
            titulo: 'N.º',
            className: 'w-14 text-right',
            tarjeta: 'oculta',
            celda: (fila) => <span className="text-muted-foreground tabular-nums">{fila.numero}</span>,
        },
        {
            id: 'postulante',
            titulo: 'Apellidos y nombres',
            tarjeta: 'titulo',
            celda: (fila) => (
                <div className="min-w-0">
                    <p className="font-medium text-pretty text-foreground">{fila.nombre}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        <span className="@4xl:hidden">N.º {fila.numero} · </span>DNI {fila.documento}
                    </p>
                </div>
            ),
        },
        {
            id: 'nota',
            titulo: 'Nota',
            className: 'w-16 text-right',
            celda: (fila) => <span className="tabular-nums">{fila.nota}</span>,
        },
        {
            id: 'parcial',
            titulo: 'Nota parcial',
            className: 'w-24 text-right',
            celda: (fila) => <span className="tabular-nums">{fila.notaParcial}</span>,
        },
        {
            id: 'puntaje',
            titulo: 'Puntaje',
            className: 'w-20 text-right',
            celda: (fila) => <span className="font-semibold text-foreground tabular-nums">{fila.puntaje}</span>,
        },
        {
            id: 'condicion',
            titulo: 'Condición',
            className: 'w-28',
            tarjeta: 'estado',
            celda: (fila) => <Condicion fila={fila} />,
        },
        {
            id: 'observacion',
            titulo: 'Observaciones',
            className: 'min-w-56',
            tarjeta: 'completo',
            celda: (fila) =>
                fila.observacion ? (
                    <span className="text-xs leading-snug text-pretty text-muted-foreground">{fila.observacion}</span>
                ) : (
                    <span className="text-muted-foreground/60">—</span>
                ),
        },
    ];

    const sinProceso = !filtros.proceso || !publicacion;

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                descripcion="Resultados de la evaluación técnica por puesto, en orden de mérito y con el formato del Anexo 07."
                acciones={<SelectorProceso procesos={procesos} elegido={filtros.proceso} ruta={rutas.indice} />}
            />

            {sinProceso ? (
                <TarjetaTabla>
                    <EstadoVacio
                        titulo="Sin proceso"
                        ayuda="Registra o elige un proceso de selección para ver sus resultados."
                    />
                </TarjetaTabla>
            ) : (
                <>
                    {!publicacion.completa && (
                        <Aviso
                            tono="aviso"
                            titulo="Faltan los datos del pie del Anexo 07"
                            accion={
                                permisos.generar && (
                                    <Button size="sm" variant="outline" onClick={abrirPublicacion}>
                                        Completar datos
                                    </Button>
                                )
                            }
                        >
                            La fecha límite y el correo para enviar documentos, la fecha de publicación y el comité. Sin
                            ellos no se puede descargar el PDF ni el Excel.
                        </Aviso>
                    )}

                    {!hayExamenes && (
                        <Aviso tono="info">
                            Aún no hay exámenes cargados: mientras tanto todos los inscritos figuran como «no se
                            presentó».
                        </Aviso>
                    )}

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-5">
                        <TarjetaCifra
                            etiqueta="Inscritos"
                            valor={formatoNumero.format(totales.inscritos)}
                            icono={IconoInscripciones}
                        />
                        <TarjetaCifra
                            etiqueta="Aptos"
                            valor={formatoNumero.format(totales.aptos)}
                            icono={IconoConHoja}
                            tono="exito"
                            progreso={totales.inscritos > 0 ? (totales.aptos * 100) / totales.inscritos : 0}
                        />
                        <TarjetaCifra
                            etiqueta="No alcanzaron el mínimo"
                            valor={formatoNumero.format(totales.desaprobados)}
                            icono={IconoTrofeo}
                        />
                        <TarjetaCifra
                            etiqueta="No se presentaron"
                            valor={formatoNumero.format(totales.ausentes)}
                            icono={IconoSinHoja}
                        />
                        <TarjetaCifra
                            etiqueta="Descalificados"
                            valor={formatoNumero.format(totales.descalificados)}
                            icono={IconoDescalificar}
                            tono={totales.descalificados > 0 ? 'peligro' : 'neutro'}
                        />
                    </div>

                    <TarjetaTabla>
                        <BarraTabla accion={acciones}>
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
                            onLimpiarTodo={() => tabla.visitar({ unidad: null, puesto: null })}
                        />
                        <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

                        {elegido ? (
                            <>
                                <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                                    <dl className="grid gap-1 text-sm">
                                        <div>
                                            <dt className="inline font-semibold text-foreground">Puesto:</dt>{' '}
                                            <dd className="inline text-muted-foreground">{elegido.puesto.nombre}</dd>
                                        </div>
                                        <div>
                                            <dt className="inline font-semibold text-foreground">Código del puesto:</dt>{' '}
                                            <dd className="inline text-muted-foreground tabular-nums">
                                                {elegido.puesto.codigo}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="inline font-semibold text-foreground">
                                                Unidad de organización:
                                            </dt>{' '}
                                            <dd className="inline text-muted-foreground">
                                                {elegido.puesto.unidad ?? '—'}
                                            </dd>
                                        </div>
                                    </dl>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="self-start"
                                        onClick={() => tabla.visitar({ puesto: null })}
                                    >
                                        <IconoFlechaIzquierda />
                                        Todos los puestos
                                    </Button>
                                </div>
                                <TablaPanel
                                    columnas={columnasMerito}
                                    paginado={enUnaPagina(elegido.filas)}
                                    clave={(fila) => fila.id}
                                    etiqueta={`Orden de mérito del puesto ${elegido.puesto.codigo}`}
                                    cargando={tabla.cargando}
                                    acciones={
                                        permisos.generar
                                            ? (fila) => (
                                                  <Tooltip>
                                                      <TooltipTrigger asChild>
                                                          <Button
                                                              variant="ghost"
                                                              size="icon-sm"
                                                              aria-label={
                                                                  fila.descalificado
                                                                      ? `Quitar la descalificación de ${fila.nombre}`
                                                                      : `Descalificar a ${fila.nombre}`
                                                              }
                                                              onClick={() => {
                                                                  if (fila.descalificado) {
                                                                      setARehabilitar(fila);
                                                                      setConfirmando(true);
                                                                  } else {
                                                                      abrirDescalificacion(fila);
                                                                  }
                                                              }}
                                                          >
                                                              {fila.descalificado ? (
                                                                  <IconoDeshacer />
                                                              ) : (
                                                                  <IconoDescalificar />
                                                              )}
                                                          </Button>
                                                      </TooltipTrigger>
                                                      <TooltipContent>
                                                          {fila.descalificado
                                                              ? 'Quitar descalificación'
                                                              : 'Descalificar'}
                                                      </TooltipContent>
                                                  </Tooltip>
                                              )
                                            : undefined
                                    }
                                    vacio={
                                        <EstadoVacio
                                            titulo="Sin postulantes"
                                            ayuda="El puesto no tiene postulantes inscritos."
                                        />
                                    }
                                />
                            </>
                        ) : (
                            <TablaPanel
                                columnas={columnasResumen}
                                paginado={enUnaPagina(resumen)}
                                clave={(fila) => fila.id}
                                etiqueta={`Resultados por puesto del proceso ${filtros.proceso}`}
                                cargando={tabla.cargando}
                                acciones={(fila) => (
                                    <div className="flex justify-end gap-1">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label={`Ver el orden de mérito de ${fila.codigo}`}
                                                    onClick={() => tabla.visitar({ puesto: String(fila.id) })}
                                                >
                                                    <IconoOjo />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>Ver orden de mérito</TooltipContent>
                                        </Tooltip>
                                        {fila.pdf && (
                                            <BotonDescarga
                                                opciones={fila.pdf}
                                                icono={IconoPdf}
                                                variant="ghost"
                                                size="icon-sm"
                                                etiqueta={`PDF del puesto ${fila.codigo}`}
                                                tituloMenu={`PDF del puesto ${fila.codigo}`}
                                            />
                                        )}
                                    </div>
                                )}
                                vacio={
                                    <VacioTabla
                                        entidad="resultados"
                                        filtrado={tabla.filtrado}
                                        onLimpiar={tabla.limpiar}
                                        ayuda="Los resultados se calculan con las inscripciones y los exámenes cargados del proceso."
                                    />
                                }
                            />
                        )}
                    </TarjetaTabla>
                </>
            )}

            {filtros.proceso && publicacion && (
                <FormularioPublicacion
                    key={`publicacion-${vezPublicacion}`}
                    abierto={editandoPublicacion}
                    onCambiar={setEditandoPublicacion}
                    proceso={filtros.proceso}
                    datos={publicacion.datos}
                    comites={comites}
                    url={rutas.publicacion}
                />
            )}

            <FormularioDescalificacion
                key={`descalificar-${vezDescalificar}`}
                fila={aDescalificar}
                codigoPuesto={elegido?.puesto.codigo ?? null}
                motivos={motivos}
                otroMotivo={otroMotivo}
                onCerrar={() => setADescalificar(null)}
            />

            <DialogoConfirmacion
                abierto={confirmando}
                onCambiar={setConfirmando}
                titulo="¿Quitar la descalificación?"
                sujeto={aRehabilitar?.nombre}
                descripcion="Volverá a calificarse con su hoja de examen."
                textoConfirmar="Quitar descalificación"
                tono="exito"
                icono={IconoDeshacer}
                cargando={enviando}
                onConfirmar={() =>
                    aRehabilitar &&
                    enviar('delete', aRehabilitar.rutas.quitar, {}, { alTerminar: () => setConfirmando(false) })
                }
            />
        </ContenidoPagina>
    );
}

type CampoPublicacion =
    'puntajeMinimo' | 'fechaLimite' | 'correo' | 'fechaResultados' | 'ciudad' | 'comite' | 'proceso';

interface FormularioPublicacionProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    proceso: string;
    datos: DatosPublicacion;
    comites: Opcion[];
    url: string;
}

function FormularioPublicacion({ abierto, onCambiar, proceso, datos, comites, url }: FormularioPublicacionProps) {
    const [campos, setCampos] = useState({
        ...datos,
        fechaLimite: datos.fechaLimite ?? '',
        fechaResultados: datos.fechaResultados ?? '',
    });
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<CampoPublicacion>();

    const cambiar = (campo: keyof typeof campos, valor: string) => {
        setCampos((actuales) => ({ ...actuales, [campo]: valor }));
        limpiarError(campo);
    };

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        enviar('put', url, { proceso, ...campos }, { alExito: () => onCambiar(false) });
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoEditarDatos}
            titulo="Datos de la publicación"
            descripcion={`Van al pie del Anexo 07 de todos los puestos del proceso ${proceso}.`}
            className="sm:max-w-xl"
            onEnviar={guardar}
            pie={
                <>
                    <Button type="button" variant="outline" disabled={enviando} onClick={() => onCambiar(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={enviando}>
                        {enviando ? <IconoCargando className="animate-spin" /> : <IconoGuardar />}
                        {enviando ? 'Guardando…' : 'Guardar'}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-6">
                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-3 text-sm font-semibold text-foreground">Calificación</legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <InputFlotante
                                id="puntajeMinimo"
                                etiqueta="Puntaje mínimo para ser apto"
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                max="6"
                                requerido
                                value={campos.puntajeMinimo}
                                onChange={(evento) => cambiar('puntajeMinimo', evento.target.value)}
                                error={errores.puntajeMinimo}
                            />
                            {!errores.puntajeMinimo && (
                                <p className="mt-1.5 px-1 text-xs text-muted-foreground">
                                    Con 3,9 hacen falta 20 aciertos.
                                </p>
                            )}
                        </div>
                        <SelectFlotante
                            id="comite"
                            etiqueta="Comité que publica"
                            valor={campos.comite}
                            onCambiar={(valor) => cambiar('comite', valor)}
                            placeholder="Elige el comité"
                            requerido
                            error={errores.comite}
                        >
                            {comites.map((comite) => (
                                <SelectItem key={comite.valor} value={comite.valor}>
                                    {comite.etiqueta}
                                </SelectItem>
                            ))}
                        </SelectFlotante>
                    </div>
                </fieldset>

                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-3 text-sm font-semibold text-foreground">
                        Envío de documentos de los aptos
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <InputFlotante
                                id="fechaLimite"
                                etiqueta="Fecha límite"
                                type="date"
                                etiquetaFija
                                requerido
                                value={campos.fechaLimite}
                                onChange={(evento) => cambiar('fechaLimite', evento.target.value)}
                                error={errores.fechaLimite}
                            />
                            {!errores.fechaLimite && (
                                <p className="mt-1.5 px-1 text-xs text-muted-foreground">Hasta las 23:59 horas.</p>
                            )}
                        </div>
                        <InputFlotante
                            id="correo"
                            etiqueta="Correo para los documentos"
                            type="email"
                            ayuda="convocatorias728_ucayali@pj.gob.pe"
                            requerido
                            maxLength={150}
                            value={campos.correo}
                            onChange={(evento) => cambiar('correo', evento.target.value)}
                            error={errores.correo}
                        />
                    </div>
                </fieldset>

                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-3 text-sm font-semibold text-foreground">Firma</legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InputFlotante
                            id="fechaResultados"
                            etiqueta="Fecha de publicación"
                            type="date"
                            etiquetaFija
                            requerido
                            value={campos.fechaResultados}
                            onChange={(evento) => cambiar('fechaResultados', evento.target.value)}
                            error={errores.fechaResultados}
                        />
                        <InputFlotante
                            id="ciudad"
                            etiqueta="Ciudad"
                            requerido
                            maxLength={60}
                            value={campos.ciudad}
                            onChange={(evento) => cambiar('ciudad', evento.target.value)}
                            error={errores.ciudad}
                        />
                    </div>
                </fieldset>
            </div>
        </PanelLateral>
    );
}

interface FormularioDescalificacionProps {
    fila: FilaMerito | null;
    codigoPuesto: string | null;
    motivos: string[];
    otroMotivo: string;
    onCerrar: () => void;
}

function FormularioDescalificacion({
    fila,
    codigoPuesto,
    motivos,
    otroMotivo,
    onCerrar,
}: FormularioDescalificacionProps) {
    const [motivo, setMotivo] = useState('');
    const [texto, setTexto] = useState('');
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<'motivo' | 'otroMotivo'>();

    const descalificar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        if (!fila) {
            return;
        }

        enviar('post', fila.rutas.descalificar, { motivo, otroMotivo: texto }, { alExito: onCerrar });
    };

    return (
        <PanelLateral
            abierto={fila !== null}
            onCambiar={(abierto) => !abierto && onCerrar()}
            bloqueado={enviando}
            icono={IconoDescalificar}
            titulo="Descalificar postulante"
            descripcion={
                fila ? [fila.nombre, `DNI ${fila.documento}`, codigoPuesto].filter(Boolean).join(' · ') : undefined
            }
            className="sm:max-w-xl"
            onEnviar={descalificar}
            pie={
                <>
                    <Button type="button" variant="outline" disabled={enviando} onClick={onCerrar}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="destructive" disabled={enviando}>
                        {enviando ? <IconoCargando className="animate-spin" /> : <IconoDescalificar />}
                        {enviando ? 'Descalificando…' : 'Descalificar'}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-5">
                <fieldset aria-describedby={errores.motivo ? 'motivo-error' : undefined}>
                    <legend className="mb-3 text-sm font-semibold text-foreground">
                        Motivo que se publicará en observaciones
                    </legend>
                    <RadioGroup
                        value={motivo}
                        onValueChange={(valor) => {
                            setMotivo(valor);
                            limpiarError('motivo');
                        }}
                        className="gap-2"
                    >
                        {[...motivos, otroMotivo].map((opcion) => (
                            <label
                                key={opcion}
                                className={cn(
                                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors hover:bg-muted/50',
                                    motivo === opcion &&
                                        'border-primary/60 bg-acento-suave/50 hover:bg-acento-suave/60',
                                )}
                            >
                                <RadioGroupItem value={opcion} className="mt-0.5" />
                                <span className="leading-snug text-pretty text-foreground">
                                    {opcion === otroMotivo ? 'Otro motivo' : opcion}
                                </span>
                            </label>
                        ))}
                    </RadioGroup>
                    {errores.motivo && (
                        <p id="motivo-error" className="mt-2 px-1 text-xs text-destructive">
                            {errores.motivo}
                        </p>
                    )}
                </fieldset>

                {motivo === otroMotivo && (
                    <TextareaFlotante
                        id="otroMotivo"
                        etiqueta="Motivo"
                        ayuda="DESCALIFICADO/A - …"
                        rows={2}
                        maxLength={255}
                        autoFocus
                        value={texto}
                        onChange={(evento) => {
                            setTexto(evento.target.value);
                            limpiarError('otroMotivo');
                        }}
                        error={errores.otroMotivo}
                    />
                )}

                <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-pretty text-muted-foreground">
                    Quedará <strong className="font-semibold text-foreground">NO APTO</strong> con nota y puntaje 0,
                    aunque tenga hoja de examen. La descalificación se puede quitar después.
                </p>
            </div>
        </PanelLateral>
    );
}

Resultados.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
