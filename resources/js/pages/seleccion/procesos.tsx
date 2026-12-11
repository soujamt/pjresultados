import {
    IconoCalendario,
    IconoCargando,
    IconoGuardar,
    IconoInstitucion,
    IconoLugar,
    IconoMas,
    IconoProcesos,
    IconoReloj,
} from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoRegistro } from '@/components/panel/estado-registro';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { TablaCatalogo } from '@/components/panel/tabla-catalogo';
import type { ColumnaTabla } from '@/components/panel/tabla-panel';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { useCatalogoPanel } from '@/hooks/use-catalogo-panel';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import type { Paginado } from '@/types';
import type { EstadoRegistro as Estado, FiltrosCatalogo, PermisosCatalogo, RutasFilaCatalogo } from '@/types/panel';
import { Link } from '@inertiajs/react';
import { type FormEvent, type ReactNode, useState } from 'react';

interface Proceso {
    id: number;
    nombre: string;
    codigo: string;
    entidad: string;
    regimen: string | null;
    /** AAAA-MM-DD */
    fechaEvaluacion: string | null;
    horaEvaluacion: string | null;
    lugarEvaluacion: string | null;
    puestos: number;
    inscritos: number;
    estado: Estado;
    /** El habilitado más reciente: con el que abren las demás pantallas. */
    vigente: boolean;
    enlaces: { puestos: string | null; inscripciones: string | null };
    rutas: RutasFilaCatalogo;
}

interface ProcesosProps {
    filtros: FiltrosCatalogo;
    procesos: Paginado<Proceso>;
    permisos: PermisosCatalogo;
    rutas: { indice: string; guardar: string };
}

const ENTIDAD_POR_DEFECTO = 'Corte Superior de Justicia de Ucayali';

/** «2026-09-26» → «26/09/2026», sin pasar por Date (que la correría por la zona horaria). */
function fechaCorta(fecha: string | null): string | null {
    if (!fecha) {
        return null;
    }

    const [anio, mes, dia] = fecha.split('-');

    return `${dia}/${mes}/${anio}`;
}

/** Una cifra que lleva a su pantalla con el proceso ya elegido. */
function CifraEnlazada({ valor, href, titulo }: { valor: number; href: string | null; titulo: string }) {
    const texto = formatoNumero.format(valor);

    if (!href) {
        return <span className="text-foreground tabular-nums">{texto}</span>;
    }

    return (
        <Link
            href={href}
            title={titulo}
            className="rounded-sm font-medium text-acento tabular-nums underline-offset-4 hover:underline"
        >
            {texto}
        </Link>
    );
}

const COLUMNAS: ColumnaTabla<Proceso>[] = [
    {
        id: 'proceso',
        titulo: 'Proceso',
        tarjeta: 'titulo',
        className: 'min-w-80 whitespace-normal',
        celda: (proceso) => (
            <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold tracking-wide text-acento tabular-nums">
                        {proceso.codigo}
                    </span>
                    {proceso.vigente && (
                        <span className="rounded-full bg-acento-suave px-2 py-px text-[11px] font-medium text-acento ring-1 ring-primary/15 ring-inset">
                            Vigente
                        </span>
                    )}
                </p>
                <p className="mt-0.5 font-medium text-pretty text-foreground">{proceso.nombre}</p>
                <p className="mt-0.5 text-xs text-pretty text-muted-foreground">
                    {proceso.entidad}
                    {proceso.regimen && ` · ${proceso.regimen}`}
                </p>
            </div>
        ),
    },
    {
        id: 'evaluacion',
        titulo: 'Evaluación técnica',
        className: 'w-44',
        celda: (proceso) =>
            proceso.fechaEvaluacion ? (
                <div className="tabular-nums">
                    <p className="text-foreground">{fechaCorta(proceso.fechaEvaluacion)}</p>
                    {proceso.horaEvaluacion && (
                        <p className="text-xs text-muted-foreground">{proceso.horaEvaluacion}</p>
                    )}
                </div>
            ) : (
                <span className="text-muted-foreground">Por definir</span>
            ),
    },
    {
        id: 'puestos',
        titulo: 'Puestos',
        className: 'w-24 text-right',
        celda: (proceso) => (
            <CifraEnlazada
                valor={proceso.puestos}
                href={proceso.enlaces.puestos}
                titulo={`Ver los puestos de ${proceso.codigo}`}
            />
        ),
    },
    {
        id: 'inscritos',
        titulo: 'Inscritos',
        className: 'w-24 text-right',
        celda: (proceso) => (
            <CifraEnlazada
                valor={proceso.inscritos}
                href={proceso.enlaces.inscripciones}
                titulo={`Ver los inscritos de ${proceso.codigo}`}
            />
        ),
    },
    {
        id: 'estado',
        titulo: 'Estado',
        className: 'w-36',
        tarjeta: 'estado',
        celda: (proceso) => <EstadoRegistro estado={proceso.estado} />,
    },
];

export default function Procesos({ filtros, procesos, permisos, rutas }: ProcesosProps) {
    const catalogo = useCatalogoPanel<Proceso>(permisos, {
        conArticulo: 'el proceso',
        alEliminar: 'No se puede eliminar si tiene puestos o inscripciones.',
        alDeshabilitar: 'Dejará de ofrecerse como proceso vigente al abrir las demás pantallas.',
        alHabilitar: 'Volverá a ofrecerse en las demás pantallas; el habilitado más reciente es el vigente.',
    });

    const nuevo = permisos.crear && (
        <Button onClick={() => catalogo.abrirFormulario()}>
            <IconoMas />
            Nuevo proceso
        </Button>
    );

    return (
        <ContenidoPagina>
            <EncabezadoPagina
                titulo="Procesos de selección"
                descripcion="Cada convocatoria de la Corte es un proceso con sus propios puestos, postulantes y resultados."
            />

            <TablaCatalogo
                ruta={rutas.indice}
                filtros={filtros}
                paginado={procesos}
                prop="procesos"
                columnas={COLUMNAS}
                etiqueta="Procesos de selección"
                entidad="procesos"
                ayudaBuscar="Buscar por código o nombre…"
                accion={nuevo}
                acciones={(proceso) => catalogo.acciones(proceso)}
            />

            <FormularioProceso key={catalogo.claveFormulario} {...catalogo.formulario} urlGuardar={rutas.guardar} />

            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

type Campo = 'codigo' | 'nombre' | 'entidad' | 'regimen' | 'fechaEvaluacion' | 'horaEvaluacion' | 'lugarEvaluacion';

interface FormularioProcesoProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    registro: Proceso | null;
    urlGuardar: string;
}

/** Datos de cabecera del Anexo 06-A de la convocatoria. */
function FormularioProceso({ abierto, onCambiar, registro: proceso, urlGuardar }: FormularioProcesoProps) {
    const [datos, setDatos] = useState<Record<Campo, string>>({
        codigo: proceso?.codigo ?? '',
        nombre: proceso?.nombre ?? '',
        entidad: proceso?.entidad ?? ENTIDAD_POR_DEFECTO,
        regimen: proceso?.regimen ?? '',
        fechaEvaluacion: proceso?.fechaEvaluacion ?? '',
        horaEvaluacion: proceso?.horaEvaluacion ?? '',
        lugarEvaluacion: proceso?.lugarEvaluacion ?? '',
    });
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<Campo>();

    const campo = (nombre: Campo) => ({
        id: nombre,
        value: datos[nombre],
        error: errores[nombre],
        onChange: (evento: { target: { value: string } }) => {
            const valor = nombre === 'codigo' ? evento.target.value.toLocaleUpperCase('es') : evento.target.value;
            setDatos((actuales) => ({ ...actuales, [nombre]: valor }));
            limpiarError(nombre);
        },
    });

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        enviar(proceso ? 'put' : 'post', proceso ? proceso.rutas.actualizar : urlGuardar, datos, {
            alExito: () => onCambiar(false),
        });
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoProcesos}
            titulo={proceso ? 'Editar proceso' : 'Nuevo proceso'}
            descripcion={proceso ? proceso.codigo : 'Los datos de cabecera del Anexo 06-A de la convocatoria.'}
            onEnviar={guardar}
            className="sm:max-w-xl"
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
                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-3 text-sm font-semibold text-foreground">Convocatoria</legend>
                    <InputFlotante
                        {...campo('codigo')}
                        etiqueta="Código"
                        ayuda="Ej.: 002-2026-UE-UCAYALI"
                        requerido
                        maxLength={60}
                        autoComplete="off"
                        autoFocus={!proceso}
                    />
                    <InputFlotante
                        {...campo('nombre')}
                        etiqueta="Nombre"
                        ayuda="Proceso de Selección de Personal Indeterminado N° 002-2026-UE-UCAYALI"
                        requerido
                        maxLength={255}
                        autoComplete="off"
                    />
                    <InputFlotante
                        {...campo('entidad')}
                        etiqueta="Entidad"
                        icono={IconoInstitucion}
                        requerido
                        maxLength={150}
                        autoComplete="off"
                    />
                    <InputFlotante
                        {...campo('regimen')}
                        etiqueta="Régimen laboral"
                        ayuda="Decreto Legislativo N° 728, a plazo indeterminado"
                        maxLength={150}
                        autoComplete="off"
                    />
                </fieldset>

                <fieldset className="flex flex-col gap-4 border-t pt-5">
                    <legend className="float-left mb-3 w-full text-sm font-semibold text-foreground">
                        Evaluación técnica
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InputFlotante
                            {...campo('fechaEvaluacion')}
                            type="date"
                            etiqueta="Fecha"
                            icono={IconoCalendario}
                            etiquetaFija
                        />
                        <InputFlotante
                            {...campo('horaEvaluacion')}
                            etiqueta="Hora"
                            ayuda="10:00 am. a 11:00 am."
                            icono={IconoReloj}
                            maxLength={60}
                            autoComplete="off"
                        />
                    </div>
                    <InputFlotante
                        {...campo('lugarEvaluacion')}
                        etiqueta="Lugar"
                        icono={IconoLugar}
                        maxLength={255}
                        autoComplete="off"
                    />
                </fieldset>
            </div>
        </PanelLateral>
    );
}

Procesos.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
