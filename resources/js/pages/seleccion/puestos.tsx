import {
    IconoCargando,
    IconoCheckCuadro,
    IconoEquisCuadro,
    IconoGuardar,
    IconoHistorial,
    IconoMas,
    IconoPuestos,
    IconoSubir,
    IconoUnidades,
} from '@/components/iconos';
import { AccionesFila } from '@/components/panel/acciones-fila';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoRegistro } from '@/components/panel/estado-registro';
import { EstadoVacio } from '@/components/panel/estado-vacio';
import {
    aplicadosDe,
    FiltrosActivos,
    FiltroTabla,
    type OpcionFiltro,
    type SeccionFiltro,
} from '@/components/panel/filtros-tabla';
import { ImportacionExcel } from '@/components/panel/importacion-excel';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { SelectorProceso } from '@/components/panel/selector-proceso';
import { BarraTabla, BuscadorTabla, ErrorTabla, TarjetaTabla, VacioTabla } from '@/components/panel/tabla-panel';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { Combobox } from '@/components/ui/combobox';
import { useCatalogoPanel } from '@/hooks/use-catalogo-panel';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcion } from '@/types';
import type {
    EstadoRegistro as Estado,
    FiltrosCatalogo,
    PermisosCatalogo,
    ProcesoOpcion,
    RutasFilaCatalogo,
} from '@/types/panel';
import { Link } from '@inertiajs/react';
import { type FormEvent, Fragment, type ReactNode, useState } from 'react';

interface Puesto {
    id: number;
    nombre: string;
    codigo: string;
    /** Id de la unidad, para el formulario. */
    unidad: string | null;
    inscritos: number;
    estado: Estado;
    enlaces: { inscripciones: string | null };
    rutas: RutasFilaCatalogo;
}

interface GrupoPuestos {
    /** Nombre de la unidad; null para los puestos sin unidad. */
    unidad: string | null;
    inscritos: number;
    puestos: Puesto[];
}

interface FiltrosPuestos extends FiltrosCatalogo {
    unidad: string | null;
    proceso: string | null;
}

interface PuestosProps {
    filtros: FiltrosPuestos;
    procesos: ProcesoOpcion[];
    grupos: GrupoPuestos[];
    resumen: { puestos: number; inscritos: number };
    /** Las unidades con puestos en el proceso (filtro). */
    unidadesDelProceso: Opcion[];
    /** Todas las unidades (formulario). */
    unidades: Opcion[];
    ultimaCarga: { archivo: string; fecha: string; usuario: string | null } | null;
    permisos: PermisosCatalogo & { importar: boolean };
    rutas: { indice: string; guardar: string; importar: string };
}

const OPCIONES_ESTADO: OpcionFiltro[] = [
    {
        valor: 'HABILITADO',
        etiqueta: 'Habilitados',
        icono: <IconoCheckCuadro className="text-lime-600 dark:text-lime-400" />,
    },
    {
        valor: 'DESHABILITADO',
        etiqueta: 'Deshabilitados',
        icono: <IconoEquisCuadro className="text-rose-600 dark:text-rose-400" />,
    },
];

const plural = (cantidad: number, uno: string, varios: string) =>
    `${formatoNumero.format(cantidad)} ${cantidad === 1 ? uno : varios}`;

const RECARGAR = ['grupos', 'resumen', 'filtros', 'unidadesDelProceso', 'ultimaCarga'];

function Inscritos({ puesto }: { puesto: Puesto }) {
    const texto = formatoNumero.format(puesto.inscritos);

    return puesto.enlaces.inscripciones ? (
        <Link
            href={puesto.enlaces.inscripciones}
            className="font-medium text-acento tabular-nums underline-offset-4 hover:underline"
            title={`Ver los inscritos de ${puesto.codigo}`}
        >
            {texto}
        </Link>
    ) : (
        <span className="tabular-nums">{texto}</span>
    );
}

function NombreGrupo({ grupo }: { grupo: GrupoPuestos }) {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <IconoUnidades duotono className="size-4 shrink-0 text-acento" />
            <span className="text-sm font-semibold text-foreground">
                {grupo.unidad ?? 'Sin unidad de organización'}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
                {plural(grupo.puestos.length, 'puesto', 'puestos')} · {plural(grupo.inscritos, 'inscrito', 'inscritos')}
            </span>
        </div>
    );
}

export default function Puestos({
    filtros,
    procesos,
    grupos,
    resumen,
    unidadesDelProceso,
    unidades,
    ultimaCarga,
    permisos,
    rutas,
}: PuestosProps) {
    const tabla = useTablaPanel<FiltrosPuestos>({ ruta: rutas.indice, filtros, recargar: RECARGAR });
    const [importando, setImportando] = useState(false);
    const catalogo = useCatalogoPanel<Puesto>(permisos, {
        conArticulo: 'el puesto',
        alEliminar: 'No se puede eliminar si tiene postulantes inscritos.',
        alDeshabilitar: 'Seguirá con sus inscritos, pero se marcará como deshabilitado.',
    });

    const secciones: Record<'unidad' | 'estado', SeccionFiltro> = {
        unidad: {
            clave: 'unidad',
            opciones: unidadesDelProceso,
            elegidos: filtros.unidad ? [filtros.unidad] : [],
            unica: true,
        },
        estado: {
            clave: 'estado',
            opciones: OPCIONES_ESTADO,
            elegidos: filtros.estado ? [filtros.estado] : [],
            unica: true,
        },
    };
    const filtrar = (clave: string, elegidos: string[]) => tabla.visitar({ [clave]: elegidos[0] ?? null });
    const aplicados = [
        ...aplicadosDe(secciones.unidad, 'Unidad', () => filtrar('unidad', [])),
        ...aplicadosDe(secciones.estado, 'Estado', () => filtrar('estado', [])),
    ];

    const acciones = filtros.proceso && (permisos.importar || permisos.crear) && (
        <>
            {permisos.importar && (
                <Button variant="outline" onClick={() => setImportando(true)}>
                    <IconoSubir />
                    Importar desde Excel
                </Button>
            )}
            {permisos.crear && (
                <Button onClick={() => catalogo.abrirFormulario()}>
                    <IconoMas />
                    Nuevo puesto
                </Button>
            )}
        </>
    );

    const filas = grupos.flatMap((grupo) => grupo.puestos);

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                descripcion="Puestos convocados en el proceso, agrupados por su unidad de organización."
                acciones={<SelectorProceso procesos={procesos} elegido={filtros.proceso} ruta={rutas.indice} />}
            />

            {!filtros.proceso ? (
                <TarjetaTabla>
                    <EstadoVacio
                        titulo="Sin proceso"
                        ayuda="Registra o elige un proceso de selección para ver sus puestos."
                    />
                </TarjetaTabla>
            ) : (
                <TarjetaTabla>
                    <BarraTabla accion={acciones}>
                        <BuscadorTabla
                            valor={tabla.busqueda}
                            onCambiar={tabla.setBusqueda}
                            ayuda="Buscar por código o puesto…"
                            etiqueta="Buscar puestos"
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
                                etiqueta="Estado"
                                secciones={[secciones.estado]}
                                onCambiar={filtrar}
                                onLimpiar={() => filtrar('estado', [])}
                            />
                        </div>
                    </BarraTabla>

                    <FiltrosActivos
                        filtros={aplicados}
                        onLimpiarTodo={() => tabla.visitar({ unidad: null, estado: null })}
                    />
                    <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

                    <div
                        aria-busy={tabla.cargando || undefined}
                        className={cn(
                            'relative transition-opacity duration-200',
                            tabla.cargando && 'pointer-events-none opacity-60',
                        )}
                    >
                        {tabla.cargando && (
                            <div
                                aria-hidden="true"
                                className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-acento/15"
                            >
                                <div className="h-full animate-barra-carga w-1/3 rounded-full bg-acento" />
                            </div>
                        )}

                        {filas.length === 0 ? (
                            <VacioTabla
                                entidad="puestos"
                                filtrado={tabla.filtrado}
                                onLimpiar={tabla.limpiar}
                                ayuda="Impórtalos desde el Anexo 06-A con el botón «Importar desde Excel»."
                                accion={
                                    permisos.importar && (
                                        <Button variant="outline" onClick={() => setImportando(true)}>
                                            <IconoSubir />
                                            Importar desde Excel
                                        </Button>
                                    )
                                }
                            />
                        ) : (
                            <>
                                {/* Escritorio: la tabla con una fila de cabecera por unidad. */}
                                <div className="hidden overflow-x-auto @2xl:block">
                                    <table className="w-full text-sm">
                                        <caption className="sr-only">Puestos del proceso {filtros.proceso}</caption>
                                        <thead className="bg-muted/50 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                            <tr>
                                                <th scope="col" className="w-36 px-4 py-2.5 pl-11 font-medium">
                                                    Código
                                                </th>
                                                <th scope="col" className="px-4 py-2.5 font-medium">
                                                    Puesto
                                                </th>
                                                <th scope="col" className="w-28 px-4 py-2.5 text-right font-medium">
                                                    Inscritos
                                                </th>
                                                <th scope="col" className="w-36 px-4 py-2.5 font-medium">
                                                    Estado
                                                </th>
                                                <th scope="col" className="w-16 px-4 py-2.5">
                                                    <span className="sr-only">Acciones</span>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {grupos.map((grupo) => (
                                                <Fragment key={grupo.unidad ?? 'sin-unidad'}>
                                                    <tr className="border-t bg-muted/30">
                                                        <th
                                                            scope="colgroup"
                                                            colSpan={5}
                                                            className="px-4 py-2 text-left font-normal"
                                                        >
                                                            <NombreGrupo grupo={grupo} />
                                                        </th>
                                                    </tr>
                                                    {grupo.puestos.map((puesto) => (
                                                        <tr
                                                            key={puesto.id}
                                                            className="border-t transition-colors duration-150 hover:bg-muted/40"
                                                        >
                                                            <td className="px-4 py-3 pl-11 font-medium text-muted-foreground tabular-nums">
                                                                {puesto.codigo}
                                                            </td>
                                                            <td className="px-4 py-3 text-pretty text-foreground">
                                                                {puesto.nombre}
                                                            </td>
                                                            <td className="px-4 py-3 text-right">
                                                                <Inscritos puesto={puesto} />
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <EstadoRegistro estado={puesto.estado} />
                                                            </td>
                                                            <td className="px-4 py-2 text-right">
                                                                <AccionesFila
                                                                    nombre={`${puesto.codigo} ${puesto.nombre}`}
                                                                    acciones={catalogo.acciones(puesto)}
                                                                />
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Celular: una tarjeta por puesto bajo el nombre de su unidad. */}
                                <div className="@2xl:hidden">
                                    {grupos.map((grupo) => (
                                        <section
                                            key={grupo.unidad ?? 'sin-unidad'}
                                            className="border-t first:border-t-0"
                                        >
                                            <div className="bg-muted/30 px-4 py-2.5">
                                                <NombreGrupo grupo={grupo} />
                                            </div>
                                            <ul className="divide-y border-t">
                                                {grupo.puestos.map((puesto) => (
                                                    <li key={puesto.id} className="flex items-start gap-3 p-4">
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-semibold text-acento tabular-nums">
                                                                {puesto.codigo}
                                                            </p>
                                                            <p className="mt-0.5 text-sm font-medium text-pretty text-foreground">
                                                                {puesto.nombre}
                                                            </p>
                                                            <p className="mt-1.5 text-xs text-muted-foreground">
                                                                Inscritos: <Inscritos puesto={puesto} />
                                                            </p>
                                                        </div>
                                                        <div className="-mr-1.5 flex shrink-0 items-center gap-1">
                                                            <EstadoRegistro estado={puesto.estado} />
                                                            <AccionesFila
                                                                nombre={`${puesto.codigo} ${puesto.nombre}`}
                                                                acciones={catalogo.acciones(puesto)}
                                                            />
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    {(filas.length > 0 || ultimaCarga) && (
                        <div className="flex flex-col gap-2 border-t px-4 py-3 text-sm text-muted-foreground @xl:flex-row @xl:items-center @xl:justify-between">
                            {filas.length > 0 ? (
                                <p className="tabular-nums">
                                    <span className="font-medium text-foreground">
                                        {plural(resumen.puestos, 'puesto', 'puestos')}
                                    </span>{' '}
                                    en {plural(grupos.length, 'unidad', 'unidades')} ·{' '}
                                    <span className="font-medium text-foreground">
                                        {plural(resumen.inscritos, 'inscrito', 'inscritos')}
                                    </span>
                                </p>
                            ) : (
                                <span />
                            )}
                            {ultimaCarga && (
                                <p className="flex min-w-0 items-center gap-1.5 text-xs">
                                    <IconoHistorial className="size-3.5 shrink-0" />
                                    <span className="min-w-0 truncate">
                                        Última carga:{' '}
                                        <span className="font-medium text-foreground">{ultimaCarga.archivo}</span> ·{' '}
                                        {ultimaCarga.fecha}
                                        {ultimaCarga.usuario && ` · ${ultimaCarga.usuario}`}
                                    </span>
                                </p>
                            )}
                        </div>
                    )}
                </TarjetaTabla>
            )}

            {filtros.proceso && (
                <>
                    <FormularioPuesto
                        key={catalogo.claveFormulario}
                        {...catalogo.formulario}
                        proceso={filtros.proceso}
                        unidadInicial={filtros.unidad}
                        unidades={unidades}
                        urlGuardar={rutas.guardar}
                    />

                    <ImportacionExcel
                        abierto={importando}
                        onCambiar={setImportando}
                        titulo="Importar puestos"
                        icono={IconoPuestos}
                        proceso={filtros.proceso}
                        url={rutas.importar}
                        recargar={RECARGAR}
                        explicacion={
                            <p>
                                Se lee el listado de postulantes y se agrupan las columnas «CÓDIGO DE PUESTO», «PUESTO»
                                y, si viene, «UNIDAD DE ORGANIZACIÓN». Volver a subir el archivo no duplica nada:
                                actualiza el nombre y la unidad de los puestos que ya existen.
                            </p>
                        }
                    />
                </>
            )}

            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

type Campo = 'codigo' | 'nombre' | 'unidad' | 'proceso';

interface FormularioPuestoProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    registro: Puesto | null;
    proceso: string;
    /** La unidad del filtro: un puesto nuevo la trae elegida. */
    unidadInicial: string | null;
    unidades: Opcion[];
    urlGuardar: string;
}

function FormularioPuesto({
    abierto,
    onCambiar,
    registro: puesto,
    proceso,
    unidadInicial,
    unidades,
    urlGuardar,
}: FormularioPuestoProps) {
    const [codigo, setCodigo] = useState(puesto?.codigo ?? '');
    const [nombre, setNombre] = useState(puesto?.nombre ?? '');
    const [unidad, setUnidad] = useState(puesto ? (puesto.unidad ?? '') : (unidadInicial ?? ''));
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<Campo>();

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        enviar(
            puesto ? 'put' : 'post',
            puesto ? puesto.rutas.actualizar : urlGuardar,
            { proceso, codigo, nombre, unidad: unidad || null },
            { alExito: () => onCambiar(false) },
        );
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoPuestos}
            titulo={puesto ? 'Editar puesto' : 'Nuevo puesto'}
            descripcion={`Proceso ${proceso}`}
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
            <div className="flex flex-col gap-5">
                <div>
                    <InputFlotante
                        id="codigo"
                        etiqueta="Código"
                        ayuda="00340-1"
                        requerido
                        maxLength={20}
                        autoComplete="off"
                        autoFocus={!puesto}
                        value={codigo}
                        onChange={(evento) => {
                            setCodigo(evento.target.value.toLocaleUpperCase('es'));
                            limpiarError('codigo');
                        }}
                        error={errores.codigo ?? errores.proceso}
                    />
                    {!errores.codigo && (
                        <p className="mt-1.5 px-1 text-xs text-muted-foreground">
                            Con sufijo cuando el mismo cargo se convoca para varias dependencias.
                        </p>
                    )}
                </div>
                <InputFlotante
                    id="nombre"
                    etiqueta="Puesto"
                    ayuda="ASISTENTE JUDICIAL"
                    requerido
                    maxLength={150}
                    autoComplete="off"
                    value={nombre}
                    onChange={(evento) => {
                        setNombre(evento.target.value.toLocaleUpperCase('es'));
                        limpiarError('nombre');
                    }}
                    error={errores.nombre}
                />
                <Combobox
                    id="unidad"
                    etiqueta="Unidad de organización"
                    icono={IconoUnidades}
                    opciones={unidades}
                    valor={unidad}
                    onCambiar={(valor) => {
                        setUnidad(valor);
                        limpiarError('unidad');
                    }}
                    ayuda="Buscar unidad…"
                    insignia="Opcional"
                    vacio="Aún no hay unidades registradas."
                    error={errores.unidad}
                />
            </div>
        </PanelLateral>
    );
}

Puestos.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
