import { IconoCargando, IconoGuardar, IconoMas, IconoPuestos, IconoUnidades } from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoRegistro } from '@/components/panel/estado-registro';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { SelectorProceso } from '@/components/panel/selector-proceso';
import { TablaCatalogo } from '@/components/panel/tabla-catalogo';
import type { ColumnaTabla } from '@/components/panel/tabla-panel';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useCatalogoPanel } from '@/hooks/use-catalogo-panel';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import type { Paginado } from '@/types';
import type {
    EstadoRegistro as Estado,
    FiltrosCatalogo,
    PermisosCatalogo,
    ProcesoOpcion,
    RutasFilaCatalogo,
} from '@/types/panel';
import { Link } from '@inertiajs/react';
import { type FormEvent, type ReactNode, useState } from 'react';

interface PuestoDeUnidad {
    id: number;
    codigo: string;
    nombre: string;
    inscritos: number;
}

interface Unidad {
    id: number;
    nombre: string;
    estado: Estado;
    /** Solo los del proceso elegido. */
    puestos: PuestoDeUnidad[];
    inscritos: number;
    enlaces: { puestos: string | null; inscripciones: string | null };
    rutas: RutasFilaCatalogo;
}

interface FiltrosUnidades extends FiltrosCatalogo {
    puestos: 'con' | 'sin' | null;
    proceso: string | null;
}

interface UnidadesProps {
    filtros: FiltrosUnidades;
    procesos: ProcesoOpcion[];
    unidades: Paginado<Unidad>;
    resumen: { inscritos: number };
    permisos: PermisosCatalogo;
    rutas: { indice: string; guardar: string };
}

const plural = (cantidad: number, uno: string, varios: string) =>
    `${formatoNumero.format(cantidad)} ${cantidad === 1 ? uno : varios}`;

const COLUMNAS: ColumnaTabla<Unidad>[] = [
    {
        id: 'unidad',
        titulo: 'Unidad de organización',
        tarjeta: 'titulo',
        className: 'min-w-64 whitespace-normal',
        celda: (unidad) => <p className="font-medium text-pretty text-foreground">{unidad.nombre}</p>,
    },
    {
        id: 'puestos',
        titulo: 'Puestos en el proceso',
        tarjeta: 'completo',
        className: 'min-w-56 whitespace-normal',
        celda: (unidad) =>
            unidad.puestos.length === 0 ? (
                <span className="text-xs text-muted-foreground">Sin puestos en este proceso</span>
            ) : (
                <ul className="flex flex-wrap gap-1.5" aria-label={`Puestos de ${unidad.nombre}`}>
                    {unidad.puestos.map((puesto) => (
                        <li key={puesto.id}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <span
                                        tabIndex={0}
                                        className="inline-flex h-6 cursor-default items-center rounded-md bg-muted px-2 text-xs font-medium text-foreground tabular-nums ring-1 ring-border outline-none ring-inset focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        {puesto.codigo}
                                        <span className="sr-only">
                                            : {puesto.nombre}, {plural(puesto.inscritos, 'inscrito', 'inscritos')}
                                        </span>
                                    </span>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-72">
                                    {puesto.nombre} · {plural(puesto.inscritos, 'inscrito', 'inscritos')}
                                </TooltipContent>
                            </Tooltip>
                        </li>
                    ))}
                </ul>
            ),
    },
    {
        id: 'inscritos',
        titulo: 'Inscritos',
        className: 'w-24 text-right',
        celda: (unidad) =>
            unidad.enlaces.inscripciones ? (
                <Link
                    href={unidad.enlaces.inscripciones}
                    className="font-medium text-acento tabular-nums underline-offset-4 hover:underline"
                >
                    {formatoNumero.format(unidad.inscritos)}
                </Link>
            ) : (
                <span className="text-muted-foreground tabular-nums">{formatoNumero.format(unidad.inscritos)}</span>
            ),
    },
    {
        id: 'estado',
        titulo: 'Estado',
        className: 'w-36',
        tarjeta: 'estado',
        celda: (unidad) => <EstadoRegistro estado={unidad.estado} />,
    },
];

export default function Unidades({ filtros, procesos, unidades, resumen, permisos, rutas }: UnidadesProps) {
    const catalogo = useCatalogoPanel<Unidad>(permisos, {
        conArticulo: 'la unidad de organización',
        femenino: true,
        alEliminar: 'No se puede eliminar si tiene puestos en algún proceso.',
        alDeshabilitar: 'Seguirá con sus puestos, pero se marcará como deshabilitada.',
    });

    const nueva = permisos.crear && (
        <Button onClick={() => catalogo.abrirFormulario()}>
            <IconoMas />
            Nueva unidad
        </Button>
    );

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                titulo="Unidades de organización"
                descripcion="Juzgados, salas y módulos de la Corte a los que pertenecen los puestos convocados."
                acciones={<SelectorProceso procesos={procesos} elegido={filtros.proceso} ruta={rutas.indice} />}
            />

            {filtros.proceso && unidades.total > 0 && (
                <p className="-mb-2 text-sm text-muted-foreground tabular-nums">
                    <span className="font-medium text-foreground">{plural(unidades.total, 'unidad', 'unidades')}</span>{' '}
                    ·{' '}
                    <span className="font-medium text-foreground">
                        {plural(resumen.inscritos, 'inscrito', 'inscritos')}
                    </span>{' '}
                    en {filtros.proceso}
                </p>
            )}

            <TablaCatalogo
                ruta={rutas.indice}
                filtros={filtros}
                paginado={unidades}
                prop="unidades"
                columnas={COLUMNAS}
                etiqueta="Unidades de organización"
                entidad="unidades de organización"
                ayudaBuscar="Buscar unidad…"
                ayudaVacio="Se registran solas al importar el listado de postulantes con la columna «UNIDAD DE ORGANIZACIÓN»."
                accion={nueva}
                filtrosExtra={[
                    {
                        clave: 'puestos',
                        etiqueta: 'Puestos',
                        icono: IconoPuestos,
                        opciones: [
                            { valor: 'con', etiqueta: 'Con puestos en el proceso' },
                            { valor: 'sin', etiqueta: 'Sin puestos en el proceso' },
                        ],
                    },
                ]}
                acciones={(unidad) =>
                    catalogo.acciones(
                        unidad,
                        unidad.enlaces.puestos
                            ? [
                                  {
                                      texto: 'Ver sus puestos',
                                      icono: IconoPuestos,
                                      href: unidad.enlaces.puestos,
                                      inertia: true,
                                  },
                              ]
                            : [],
                    )
                }
            />

            <FormularioUnidad key={catalogo.claveFormulario} {...catalogo.formulario} urlGuardar={rutas.guardar} />

            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

interface FormularioUnidadProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    registro: Unidad | null;
    urlGuardar: string;
}

function FormularioUnidad({ abierto, onCambiar, registro: unidad, urlGuardar }: FormularioUnidadProps) {
    const [nombre, setNombre] = useState(unidad?.nombre ?? '');
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<'nombre'>();

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        enviar(
            unidad ? 'put' : 'post',
            unidad ? unidad.rutas.actualizar : urlGuardar,
            { nombre },
            {
                alExito: () => onCambiar(false),
            },
        );
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoUnidades}
            titulo={unidad ? 'Editar unidad' : 'Nueva unidad'}
            descripcion="Tal como figura en el cuadro de puestos de la convocatoria."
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
            <InputFlotante
                id="nombre"
                etiqueta="Nombre"
                ayuda="MÓDULO PENAL CENTRAL"
                requerido
                maxLength={150}
                autoComplete="off"
                autoFocus
                value={nombre}
                onChange={(evento) => {
                    setNombre(evento.target.value.toLocaleUpperCase('es'));
                    limpiarError('nombre');
                }}
                error={errores.nombre}
            />
            <p className="mt-3 px-1 text-xs leading-relaxed text-muted-foreground">
                Se guarda en mayúsculas y sin espacios de más, igual que al importar el listado de postulantes.
            </p>
        </PanelLateral>
    );
}

Unidades.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
