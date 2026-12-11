import {
    iconoDelMenu,
    IconoCalendario,
    IconoCheck,
    IconoExamenes,
    IconoFlechaDerecha,
    IconoInscripciones,
    IconoLugar,
    IconoMas,
    IconoProcesos,
    IconoPuestos,
    IconoReloj,
    IconoUnidades,
} from '@/components/iconos';
import { Isologo } from '@/components/marca';
import { ContenidoPagina } from '@/components/panel/encabezado-pagina';
import { TarjetaCifra } from '@/components/panel/tarjeta-cifra';
import { Button } from '@/components/ui/button';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import type { ModuloPanel } from '@/types/panel';
import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

interface ProcesoInicio {
    codigo: string;
    nombre: string;
    entidad: string;
    regimen: string | null;
    fechaEvaluacion: string | null;
    diasParaEvaluacion: number | null;
    horaEvaluacion: string | null;
    lugarEvaluacion: string | null;
    publicacionCompleta: boolean;
}

interface TotalesInicio {
    unidades: number;
    puestos: number;
    inscritos: number;
    examenes: number;
    nombreDistinto: number;
}

type Pantalla = 'procesos' | 'unidades' | 'puestos' | 'inscripciones' | 'examenes' | 'resultados';

interface InicioProps {
    proceso: ProcesoInicio | null;
    totales: TotalesInicio | null;
    enlaces: Record<Pantalla, string | null>;
}

function saludo(): string {
    const hora = new Date().getHours();

    return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
}

/** «JUAN PÉREZ» o «juan pérez» → «Juan». */
function primerNombre(nombre: string): string {
    const primero = nombre.trim().split(/\s+/)[0] ?? '';

    return primero.charAt(0).toLocaleUpperCase('es') + primero.slice(1).toLocaleLowerCase('es');
}

function cuandoEs(dias: number): string {
    if (dias === 0) return 'Hoy';
    if (dias === 1) return 'Mañana';
    if (dias === -1) return 'Fue ayer';

    return dias > 0 ? `En ${dias} días` : `Hace ${-dias} días`;
}

const plural = (cantidad: number, singular: string, varios: string) =>
    `${formatoNumero.format(cantidad)} ${cantidad === 1 ? singular : varios}`;

/** Bienvenida en el guinda institucional, con el proceso vigente. */
function Bienvenida({ proceso, enlaceProcesos }: { proceso: ProcesoInicio | null; enlaceProcesos: string | null }) {
    const { auth } = usePage<SharedProps>().props;
    const usuario = auth.usuario;

    return (
        <section className="relative isolate overflow-hidden rounded-3xl bg-pj-900 px-6 py-7 text-white shadow-[0_18px_40px_-24px_rgb(80_0_0/0.8)] sm:px-8 sm:py-8">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                    background:
                        'radial-gradient(48rem 30rem at 100% -20%, var(--color-pj-600) 0%, transparent 60%), radial-gradient(36rem 26rem at -10% 130%, var(--color-pj-950) 0%, transparent 65%)',
                }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 trama-diagonal text-white opacity-[0.06]"
            />
            <Isologo
                alt=""
                className="pointer-events-none absolute -right-10 -bottom-16 -z-10 h-64 w-auto opacity-[0.07] brightness-0 invert"
            />

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <p className="text-sm text-white/70">
                    {saludo()}
                    {usuario && (
                        <>
                            , <span className="font-medium text-white">{primerNombre(usuario.nombre)}</span>
                        </>
                    )}
                    {usuario?.rol && <span className="text-white/50"> · {usuario.rol}</span>}
                </p>
                {enlaceProcesos && (
                    <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="rounded-full border-white/20 bg-white/10 text-white shadow-none hover:bg-white/20 hover:text-white dark:bg-white/10"
                    >
                        <Link href={enlaceProcesos}>
                            Ver procesos
                            <IconoFlechaDerecha />
                        </Link>
                    </Button>
                )}
            </div>

            {proceso ? (
                <>
                    <p className="mt-6 text-xs font-semibold tracking-[0.08em] text-pj-200 uppercase">
                        Proceso vigente · {proceso.codigo}
                    </p>
                    <h1 className="mt-2 max-w-4xl text-xl leading-snug font-semibold tracking-tight text-balance sm:text-2xl">
                        {proceso.nombre}
                    </h1>
                    <p className="mt-1.5 max-w-4xl text-sm text-pretty text-white/65">
                        {proceso.entidad}
                        {proceso.regimen && ` · ${proceso.regimen}`}
                    </p>

                    {proceso.diasParaEvaluacion !== null && (
                        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium ring-1 ring-white/15">
                            <IconoCalendario className="size-4 text-pj-200" />
                            <span>
                                Evaluación técnica{' '}
                                <span className="text-white/70">
                                    · {cuandoEs(proceso.diasParaEvaluacion).toLocaleLowerCase('es')}
                                </span>
                            </span>
                        </p>
                    )}
                </>
            ) : (
                <>
                    <h1 className="mt-5 text-2xl font-semibold tracking-tight">Sistema de Resultados de Evaluación</h1>
                    <p className="mt-1.5 text-sm text-white/65">Comité de Selección de Personal</p>
                </>
            )}
        </section>
    );
}

interface Paso {
    titulo: string;
    detalle: string;
    hecho: boolean;
    href: string | null;
    accion: string;
    /** Avance parcial del paso (las hojas cargadas sobre el padrón). */
    avance?: number;
}

/** Lo que falta para publicar: un paso tras otro, con el siguiente resaltado. */
function AvanceProceso({
    proceso,
    totales,
    enlaces,
}: {
    proceso: ProcesoInicio;
    totales: TotalesInicio;
    enlaces: InicioProps['enlaces'];
}) {
    const avanceHojas = totales.inscritos > 0 ? (totales.examenes / totales.inscritos) * 100 : 0;
    const listo = totales.examenes > 0 && proceso.publicacionCompleta;

    const pasos: Paso[] = [
        {
            titulo: 'Puestos convocados',
            detalle:
                totales.puestos > 0
                    ? `${plural(totales.puestos, 'puesto', 'puestos')} en ${plural(totales.unidades, 'unidad', 'unidades')} de organización.`
                    : 'Importa el Excel de puestos de la convocatoria.',
            hecho: totales.puestos > 0,
            href: enlaces.puestos,
            accion: 'Ir a Puestos',
        },
        {
            titulo: 'Postulantes inscritos',
            detalle:
                totales.inscritos > 0
                    ? `${plural(totales.inscritos, 'postulante inscrito', 'postulantes inscritos')} en el padrón.`
                    : 'Importa el Anexo de postulantes aptos para la evaluación.',
            hecho: totales.inscritos > 0,
            href: enlaces.inscripciones,
            accion: 'Ir a Inscripciones',
        },
        {
            titulo: 'Hojas de la lectora óptica',
            detalle:
                totales.examenes > 0
                    ? `${formatoNumero.format(totales.examenes)} de ${formatoNumero.format(totales.inscritos)} postulantes con hoja cargada.`
                    : 'Sube el archivo .txt que exporta la lectora de fichas ópticas.',
            hecho: totales.examenes > 0,
            href: enlaces.examenes,
            accion: 'Ir a Exámenes',
            avance: totales.examenes > 0 ? avanceHojas : undefined,
        },
        {
            titulo: 'Datos de la publicación',
            detalle: proceso.publicacionCompleta
                ? 'El pie del Anexo 07 está completo.'
                : 'Falta completar el puntaje mínimo, la fecha límite, el correo o el comité del Anexo 07.',
            hecho: proceso.publicacionCompleta,
            href: enlaces.resultados,
            accion: 'Completar datos',
        },
        {
            titulo: 'Resultados del Anexo 07',
            detalle: listo
                ? 'Listos para descargar en PDF y Excel.'
                : 'Se habilitan con las hojas cargadas y los datos de la publicación.',
            hecho: listo,
            href: enlaces.resultados,
            accion: 'Ver resultados',
        },
    ];

    const hechos = pasos.filter((paso) => paso.hecho).length;
    const siguiente = pasos.findIndex((paso) => !paso.hecho);

    return (
        <section
            aria-labelledby="avance-titulo"
            className="rounded-2xl border bg-card p-5 shadow-xs sm:p-6 xl:col-span-2"
        >
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 id="avance-titulo" className="font-semibold text-foreground">
                        Avance del proceso
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">Del padrón de postulantes a la publicación.</p>
                </div>
                <p className="text-sm text-muted-foreground tabular-nums">
                    <span className="font-semibold text-foreground">{hechos}</span> de {pasos.length} pasos
                </p>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                    className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
                    style={{ width: `${(hechos / pasos.length) * 100}%` }}
                />
            </div>

            <ol className="mt-6 flex flex-col">
                {pasos.map((paso, indice) => {
                    const actual = indice === siguiente;
                    const ultimo = indice === pasos.length - 1;

                    return (
                        <li key={paso.titulo} className="relative flex gap-4 pb-6 last:pb-0">
                            {!ultimo && (
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'absolute top-9 bottom-1 left-[15px] w-px',
                                        paso.hecho ? 'bg-emerald-500/40' : 'bg-border',
                                    )}
                                />
                            )}
                            <span
                                className={cn(
                                    'relative flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums',
                                    paso.hecho && 'bg-emerald-500 text-white shadow-[0_0_0_4px_rgb(16_185_129/0.12)]',
                                    actual && 'boton-relieve bg-primary text-primary-foreground',
                                    !paso.hecho && !actual && 'bg-muted text-muted-foreground',
                                )}
                            >
                                {paso.hecho ? <IconoCheck className="size-4" /> : indice + 1}
                                <span className="sr-only">
                                    {paso.hecho ? ' (completado)' : actual ? ' (siguiente paso)' : ' (pendiente)'}
                                </span>
                            </span>

                            <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <p
                                        className={cn(
                                            'text-sm font-medium',
                                            paso.hecho || actual ? 'text-foreground' : 'text-muted-foreground',
                                        )}
                                    >
                                        {paso.titulo}
                                    </p>
                                    <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{paso.detalle}</p>
                                    {paso.avance !== undefined && (
                                        <div className="mt-2 flex max-w-xs items-center gap-2">
                                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-emerald-500"
                                                    style={{ width: `${Math.min(100, paso.avance)}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {Math.round(paso.avance)} %
                                            </span>
                                        </div>
                                    )}
                                </div>
                                {paso.href && (actual || (ultimo && paso.hecho)) && (
                                    <Button
                                        asChild
                                        size="sm"
                                        variant={actual ? 'default' : 'outline'}
                                        className="shrink-0 self-start"
                                    >
                                        <Link href={paso.href}>
                                            {paso.accion}
                                            <IconoFlechaDerecha />
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function Dato({
    icono: IconoDato,
    titulo,
    children,
}: {
    icono: typeof IconoReloj;
    titulo: string;
    children: ReactNode;
}) {
    return (
        <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
                <IconoDato duotono className="size-[18px]" />
            </span>
            <div className="min-w-0">
                <dt className="text-xs font-medium tracking-[0.04em] text-muted-foreground uppercase">{titulo}</dt>
                <dd className="mt-0.5 text-sm font-medium text-pretty text-foreground first-letter:uppercase">
                    {children}
                </dd>
            </div>
        </div>
    );
}

/** Fecha, hora y lugar de la evaluación técnica (Anexo 06-A). */
function EvaluacionTecnica({ proceso }: { proceso: ProcesoInicio }) {
    return (
        <section
            aria-labelledby="evaluacion-titulo"
            className="flex flex-col rounded-2xl border bg-card p-5 shadow-xs sm:p-6"
        >
            <h2 id="evaluacion-titulo" className="font-semibold text-foreground">
                Evaluación técnica
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Datos del Anexo 06-A de la convocatoria.</p>

            <dl className="mt-5 flex flex-col gap-4">
                <Dato icono={IconoCalendario} titulo="Fecha">
                    {proceso.fechaEvaluacion ?? 'Por definir'}
                </Dato>
                <Dato icono={IconoReloj} titulo="Hora">
                    {proceso.horaEvaluacion ?? 'Por definir'}
                </Dato>
                <Dato icono={IconoLugar} titulo="Lugar">
                    {proceso.lugarEvaluacion ?? 'Por definir'}
                </Dato>
            </dl>
        </section>
    );
}

/** Accesos a las pantallas que el usuario puede abrir, como en el menú. */
function TusModulos({ modulos }: { modulos: ModuloPanel[] }) {
    const paginas = modulos.flatMap((modulo) => modulo.paginas.map((pagina) => ({ ...pagina, modulo: modulo.nombre })));

    if (paginas.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="modulos-titulo">
            <h2 id="modulos-titulo" className="font-semibold text-foreground">
                Accesos directos
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Las pantallas a las que tiene acceso tu rol.</p>

            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {paginas.map((pagina) => {
                    const Icono = iconoDelMenu(pagina.icono);

                    return (
                        <li key={pagina.id}>
                            <Link
                                href={pagina.href}
                                className="group/modulo flex h-full items-start gap-3.5 rounded-2xl border bg-card p-4 shadow-xs transition-[border-color,box-shadow,translate] duration-150 ease-out outline-none hover:-translate-y-px hover:border-foreground/15 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-acento-suave text-acento transition-colors duration-150">
                                    <Icono duotono className="size-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                                        {pagina.modulo}
                                    </span>
                                    <span className="mt-0.5 block text-sm font-semibold text-foreground">
                                        {pagina.nombre}
                                    </span>
                                    <span className="mt-0.5 block text-[13px] leading-snug text-pretty text-muted-foreground">
                                        {pagina.descripcion}
                                    </span>
                                </span>
                                <IconoFlechaDerecha className="mt-1 size-4 shrink-0 text-muted-foreground/60 transition-[color,translate] duration-150 group-hover/modulo:translate-x-0.5 group-hover/modulo:text-foreground" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default function Inicio({ proceso, totales, enlaces }: InicioProps) {
    const { panel } = usePage<SharedProps>().props;

    return (
        <ContenidoPagina>
            <Head title="Inicio" />

            <Bienvenida proceso={proceso} enlaceProcesos={enlaces.procesos} />

            {proceso && totales ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <TarjetaCifra
                            etiqueta="Unidades de organización"
                            valor={totales.unidades}
                            icono={IconoUnidades}
                            detalle="Con puestos en el proceso."
                            href={enlaces.unidades}
                        />
                        <TarjetaCifra
                            etiqueta="Puestos convocados"
                            valor={totales.puestos}
                            icono={IconoPuestos}
                            detalle={`Código del proceso ${proceso.codigo}.`}
                            href={enlaces.puestos}
                        />
                        <TarjetaCifra
                            etiqueta="Postulantes inscritos"
                            valor={totales.inscritos}
                            icono={IconoInscripciones}
                            detalle="Aptos para la evaluación técnica."
                            href={enlaces.inscripciones}
                        />
                        <TarjetaCifra
                            etiqueta="Exámenes cargados"
                            valor={totales.examenes}
                            icono={IconoExamenes}
                            tono={totales.nombreDistinto > 0 ? 'advertencia' : 'exito'}
                            progreso={totales.inscritos > 0 ? (totales.examenes / totales.inscritos) * 100 : 0}
                            detalle={
                                totales.nombreDistinto > 0
                                    ? `${plural(totales.nombreDistinto, 'hoja', 'hojas')} con el nombre distinto al padrón.`
                                    : `De ${formatoNumero.format(totales.inscritos)} postulantes del padrón.`
                            }
                            href={enlaces.examenes}
                        />
                    </div>

                    <div className="grid gap-4 xl:grid-cols-3">
                        <AvanceProceso proceso={proceso} totales={totales} enlaces={enlaces} />
                        <EvaluacionTecnica proceso={proceso} />
                    </div>
                </>
            ) : (
                <section className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-acento-suave text-acento">
                        <IconoProcesos duotono className="size-6" />
                    </span>
                    <h2 className="mt-4 font-semibold text-foreground">No hay procesos habilitados</h2>
                    <p className="mt-1 max-w-md text-sm text-pretty text-muted-foreground">
                        Registra un proceso de selección para empezar a cargar puestos, postulantes y exámenes.
                    </p>
                    {enlaces.procesos && (
                        <Button asChild className="mt-5">
                            <Link href={enlaces.procesos}>
                                <IconoMas />
                                Registrar un proceso
                            </Link>
                        </Button>
                    )}
                </section>
            )}

            {panel && <TusModulos modulos={panel.modulos} />}
        </ContenidoPagina>
    );
}

Inicio.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
