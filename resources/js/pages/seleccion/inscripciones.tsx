import {
    IconoCargando,
    IconoCheckCirculo,
    IconoDescalificar,
    IconoExcel,
    IconoInscripciones,
    IconoPapelera,
    IconoPuestos,
    IconoSubir,
    IconoUnidades,
} from '@/components/iconos';
import { AccionesFila } from '@/components/panel/acciones-fila';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoVacio } from '@/components/panel/estado-vacio';
import { aplicadosDe, FiltrosActivos, FiltroTabla, type SeccionFiltro } from '@/components/panel/filtros-tabla';
import { ImportacionExcel } from '@/components/panel/importacion-excel';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useDescarga } from '@/hooks/use-descarga';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import PanelLayout from '@/layouts/panel-layout';
import type { Opcion, Paginado } from '@/types';
import type { ProcesoOpcion } from '@/types/panel';
import { type ReactNode, useState } from 'react';

interface Inscripcion {
    id: number;
    nombre: string;
    numero: number | null;
    documento: string;
    puesto: { codigo: string; nombre: string };
    unidad: string | null;
    /** Si la hoja de la lectora ya se cargó. */
    examen: boolean;
    descalificado: boolean;
    rutas: { eliminar: string | null };
}

interface FiltrosInscripciones {
    q: string;
    unidad: string | null;
    puesto: string | null;
    proceso: string | null;
}

interface InscripcionesProps {
    filtros: FiltrosInscripciones;
    procesos: ProcesoOpcion[];
    unidades: Opcion[];
    puestos: Opcion[];
    inscripciones: Paginado<Inscripcion>;
    permisos: { importar: boolean; exportar: boolean; eliminar: boolean };
    rutas: { indice: string; importar: string; exportar: string | null };
}

const RECARGAR = ['inscripciones', 'filtros', 'unidades', 'puestos'];

const COLUMNAS: ColumnaTabla<Inscripcion>[] = [
    {
        id: 'numero',
        titulo: 'N°',
        className: 'w-16 text-right',
        tarjeta: 'oculta',
        celda: (fila) => <span className="text-muted-foreground tabular-nums">{fila.numero ?? '—'}</span>,
    },
    {
        id: 'postulante',
        titulo: 'Postulante',
        tarjeta: 'titulo',
        celda: (fila) => (
            <div className="min-w-0">
                <p className="font-medium text-pretty text-foreground">{fila.nombre}</p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    DNI {fila.documento}
                    {fila.numero !== null && <span className="@4xl:hidden"> · N° {fila.numero}</span>}
                </p>
            </div>
        ),
    },
    {
        id: 'puesto',
        titulo: 'Puesto y unidad de organización',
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
        id: 'examen',
        titulo: 'Hoja de examen',
        className: 'w-40',
        tarjeta: 'estado',
        celda: (fila) => (
            <div className="flex flex-wrap items-center gap-1.5">
                {fila.examen ? (
                    <Badge variant="exito">
                        <IconoCheckCirculo />
                        Cargada
                    </Badge>
                ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                        Pendiente
                    </Badge>
                )}
                {fila.descalificado && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Badge variant="peligro" tabIndex={0}>
                                <IconoDescalificar />
                                <span className="sr-only">Descalificado</span>
                            </Badge>
                        </TooltipTrigger>
                        <TooltipContent>Descalificado en Resultados</TooltipContent>
                    </Tooltip>
                )}
            </div>
        ),
    },
];

export default function Inscripciones({
    filtros,
    procesos,
    unidades,
    puestos,
    inscripciones,
    permisos,
    rutas,
}: InscripcionesProps) {
    const tabla = useTablaPanel<FiltrosInscripciones>({ ruta: rutas.indice, filtros, recargar: RECARGAR });
    const [importando, setImportando] = useState(false);
    const [aEliminar, setAEliminar] = useState<Inscripcion | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const { enviando, enviar } = useEnvioPanel();
    const { descargar, estaDescargando } = useDescarga();

    const secciones: Record<'unidad' | 'puesto', SeccionFiltro> = {
        unidad: { clave: 'unidad', opciones: unidades, elegidos: filtros.unidad ? [filtros.unidad] : [], unica: true },
        puesto: { clave: 'puesto', opciones: puestos, elegidos: filtros.puesto ? [filtros.puesto] : [], unica: true },
    };

    // El puesto elegido puede no ser de la nueva unidad: al cambiarla se suelta.
    const filtrar = (clave: string, elegidos: string[]) =>
        tabla.visitar(
            clave === 'unidad' ? { unidad: elegidos[0] ?? null, puesto: null } : { [clave]: elegidos[0] ?? null },
        );

    const aplicados = [
        ...aplicadosDe(secciones.unidad, 'Unidad', () => filtrar('unidad', [])),
        ...aplicadosDe(secciones.puesto, 'Puesto', () => filtrar('puesto', [])),
    ];

    const eliminar = () => {
        if (!aEliminar?.rutas.eliminar) {
            return;
        }

        enviar('delete', aEliminar.rutas.eliminar, {}, { alTerminar: () => setConfirmando(false) });
    };

    const botonImportar = permisos.importar && (
        <Button variant={permisos.exportar ? 'outline' : 'default'} onClick={() => setImportando(true)}>
            <IconoSubir />
            Importar desde Excel
        </Button>
    );

    const acciones = filtros.proceso && (permisos.importar || (permisos.exportar && rutas.exportar)) && (
        <>
            {botonImportar}
            {permisos.exportar && rutas.exportar && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="exito"
                            disabled={inscripciones.total === 0}
                            aria-busy={estaDescargando() || undefined}
                            onClick={() => rutas.exportar && descargar(rutas.exportar)}
                        >
                            {estaDescargando() ? <IconoCargando className="animate-spin" /> : <IconoExcel />}
                            Exportar Excel
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>DNI y apellidos y nombres, para la lectora de fichas ópticas</TooltipContent>
                </Tooltip>
            )}
        </>
    );

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                descripcion="Postulantes que participan de la evaluación técnica, según el listado del Anexo 06-A."
                acciones={<SelectorProceso procesos={procesos} elegido={filtros.proceso} ruta={rutas.indice} />}
            />

            {!filtros.proceso ? (
                <TarjetaTabla>
                    <EstadoVacio
                        titulo="Sin proceso"
                        ayuda="Registra o elige un proceso de selección para ver sus inscripciones."
                    />
                </TarjetaTabla>
            ) : (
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
                        onLimpiarTodo={() => tabla.visitar({ unidad: null, puesto: null })}
                    />
                    <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

                    <TablaPanel
                        columnas={COLUMNAS}
                        paginado={inscripciones}
                        clave={(fila) => fila.id}
                        etiqueta={`Inscripciones del proceso ${filtros.proceso}`}
                        cargando={tabla.cargando}
                        acciones={
                            permisos.eliminar
                                ? (fila) => (
                                      <AccionesFila
                                          nombre={fila.nombre}
                                          acciones={[
                                              {
                                                  texto: 'Eliminar',
                                                  icono: IconoPapelera,
                                                  peligro: true,
                                                  alElegir: () => {
                                                      setAEliminar(fila);
                                                      setConfirmando(true);
                                                  },
                                              },
                                          ]}
                                      />
                                  )
                                : undefined
                        }
                        vacio={
                            <VacioTabla
                                entidad="postulantes inscritos"
                                filtrado={tabla.filtrado}
                                onLimpiar={tabla.limpiar}
                                ayuda="Importa el listado del Anexo 06-A con la columna «DNI»: sin el documento no se podrá cruzar a cada postulante con su hoja de examen."
                                accion={botonImportar}
                            />
                        }
                    />

                    <PieTabla
                        paginado={inscripciones}
                        onPagina={(page) => tabla.visitar({ page })}
                        hrefDePagina={(page) => tabla.urlDe({ page })}
                    />
                </TarjetaTabla>
            )}

            {filtros.proceso && (
                <ImportacionExcel
                    abierto={importando}
                    onCambiar={setImportando}
                    titulo="Importar inscripciones"
                    icono={IconoInscripciones}
                    proceso={filtros.proceso}
                    url={rutas.importar}
                    recargar={RECARGAR}
                    tituloArchivo="Elige el Excel de postulantes"
                    explicacion={
                        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 px-4 py-3">
                            <p>
                                <span className="font-medium text-foreground">Columnas que se leen:</span> «Nº»
                                (opcional), <strong className="font-semibold text-foreground">«DNI»</strong>, «APELLIDOS
                                Y NOMBRES» y «CÓDIGO DE PUESTO». Si además trae «PUESTO» y «UNIDAD DE ORGANIZACIÓN», en
                                la misma carga se crean los puestos que falten y se les registra su unidad.
                            </p>
                            <p>
                                Si hay una sola observación no se guarda nada; volver a subir el archivo actualiza a los
                                postulantes por su DNI.
                            </p>
                        </div>
                    }
                />
            )}

            <DialogoConfirmacion
                abierto={confirmando}
                onCambiar={setConfirmando}
                titulo="¿Eliminar la inscripción?"
                sujeto={aEliminar?.nombre}
                descripcion="El postulante saldrá del listado del proceso. No se puede eliminar si ya tiene su hoja de examen cargada o una descalificación."
                textoConfirmar="Eliminar"
                tono="peligro"
                cargando={enviando}
                onConfirmar={eliminar}
            />
        </ContenidoPagina>
    );
}

Inscripciones.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
