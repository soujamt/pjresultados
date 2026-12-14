import { IconoHistorial, IconoOjo, IconoPersona, IconoSeleccion, IconoTodas } from '@/components/iconos';
import { AccionesFila } from '@/components/panel/acciones-fila';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { aplicadosDe, FiltrosActivos, FiltroTabla, type SeccionFiltro } from '@/components/panel/filtros-tabla';
import { PanelLateral } from '@/components/panel/panel-lateral';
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useTablaPanel } from '@/hooks/use-tabla-panel';
import PanelLayout from '@/layouts/panel-layout';
import { cn } from '@/lib/utils';
import type { Opcion, Paginado } from '@/types';
import { type ReactNode, useState } from 'react';

type Evento =
    | 'CREAR'
    | 'ACTUALIZAR'
    | 'ELIMINAR'
    | 'RESTAURAR'
    | 'VACIAR'
    | 'INICIAR_SESION'
    | 'CERRAR_SESION'
    | 'ACCESO_FALLIDO'
    | 'ACCESO_BLOQUEADO';

interface Cambio {
    campo: string;
    antes: string | null;
    despues: string | null;
}

interface Registro {
    id: number;
    fecha: string;
    hora: string;
    /** Null: lo hizo el sistema (un seeder) o alguien sin sesión (un intento de acceso). */
    usuario: { nombre: string; correo: string; iniciales: string } | null;
    evento: { valor: Evento; etiqueta: string; deAcceso: boolean };
    /** «Usuarios», «Puestos»… Null en los eventos de acceso. */
    modulo: string | null;
    /** Cómo se llamaba el registro en ese momento, o el correo de un acceso. */
    registro: string | null;
    idRegistro: number | null;
    ip: string | null;
    navegador: string | null;
    cambios: Cambio[];
}

interface FiltrosAuditoria {
    q: string;
    evento: string | null;
    modulo: string | null;
    usuario: string | null;
}

interface AuditoriaProps {
    filtros: FiltrosAuditoria;
    registros: Paginado<Registro>;
    eventos: Opcion[];
    modulos: Opcion[];
    usuarios: Opcion[];
    rutas: { indice: string };
}

/** Altas en verde, cambios en ámbar, bajas y accesos rechazados en rojo; el resto, neutro. */
const TONO_EVENTO: Record<Evento, string> = {
    CREAR: 'bg-lime-500/12 text-lime-700 ring-lime-600/20 dark:bg-lime-400/10 dark:text-lime-300 dark:ring-lime-400/20',
    RESTAURAR:
        'bg-lime-500/12 text-lime-700 ring-lime-600/20 dark:bg-lime-400/10 dark:text-lime-300 dark:ring-lime-400/20',
    ACTUALIZAR:
        'bg-amber-500/12 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20',
    ELIMINAR:
        'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20',
    VACIAR: 'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20',
    ACCESO_FALLIDO:
        'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20',
    ACCESO_BLOQUEADO:
        'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20',
    INICIAR_SESION: 'bg-muted text-muted-foreground ring-border',
    CERRAR_SESION: 'bg-muted text-muted-foreground ring-border',
};

function DistintivoEvento({ evento }: { evento: Registro['evento'] }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                TONO_EVENTO[evento.valor],
            )}
        >
            {evento.etiqueta}
        </span>
    );
}

/** Sin usuario: un intento de acceso lo hizo alguien sin sesión; un cambio, el sistema (un seeder). */
function sinAutor(fila: Registro): string {
    return fila.evento.deAcceso ? 'Sin sesión' : 'Sistema';
}

function Autor({ fila }: { fila: Registro }) {
    const usuario = fila.usuario;

    if (usuario === null) {
        return <span className="text-muted-foreground">{sinAutor(fila)}</span>;
    }

    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="size-7 shrink-0">
                <AvatarFallback className="bg-acento-suave text-[0.6875rem] font-semibold text-acento">
                    {usuario.iniciales}
                </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
                <p className="truncate text-foreground">{usuario.nombre}</p>
                <p className="truncate text-xs text-muted-foreground">{usuario.correo}</p>
            </div>
        </div>
    );
}

function QueRegistro({ fila }: { fila: Registro }) {
    return (
        <div className="min-w-0">
            <p className="truncate text-foreground">{fila.registro ?? '—'}</p>
            {fila.modulo && <p className="truncate text-xs text-muted-foreground">{fila.modulo}</p>}
        </div>
    );
}

const COLUMNAS: ColumnaTabla<Registro>[] = [
    {
        id: 'fecha',
        titulo: 'Fecha',
        className: 'w-32',
        celda: (fila) => (
            <div className="tabular-nums">
                <p className="text-foreground">{fila.fecha}</p>
                <p className="text-xs text-muted-foreground">{fila.hora}</p>
            </div>
        ),
    },
    {
        id: 'evento',
        titulo: 'Acción',
        className: 'w-40',
        tarjeta: 'estado',
        celda: (fila) => <DistintivoEvento evento={fila.evento} />,
    },
    {
        id: 'registro',
        titulo: 'Registro',
        tarjeta: 'titulo',
        celda: (fila) => <QueRegistro fila={fila} />,
    },
    {
        id: 'usuario',
        titulo: 'Usuario',
        className: 'w-64',
        celda: (fila) => <Autor fila={fila} />,
    },
    {
        id: 'ip',
        titulo: 'IP',
        className: 'w-36',
        celda: (fila) => <span className="text-muted-foreground tabular-nums">{fila.ip ?? '—'}</span>,
    },
];

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">{titulo}</dt>
            <dd className="mt-0.5 text-sm break-words text-foreground">{children}</dd>
        </div>
    );
}

function Valor({ texto, tachado = false }: { texto: string | null; tachado?: boolean }) {
    if (texto === null) {
        return <span className="text-muted-foreground">—</span>;
    }

    return <span className={cn('break-words', tachado && 'text-muted-foreground line-through')}>{texto}</span>;
}

function Detalle({ fila }: { fila: Registro }) {
    const conAntes = fila.cambios.some((cambio) => cambio.antes !== null);
    const conDespues = fila.cambios.some((cambio) => cambio.despues !== null);

    return (
        <div className="space-y-6 px-5 py-5 sm:px-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Dato titulo="Fecha">
                    <span className="tabular-nums">
                        {fila.fecha} {fila.hora}
                    </span>
                </Dato>
                <Dato titulo="Acción">
                    <DistintivoEvento evento={fila.evento} />
                </Dato>
                <Dato titulo="Usuario">{fila.usuario ? fila.usuario.nombre : sinAutor(fila)}</Dato>
                <Dato titulo="IP">
                    <span className="tabular-nums">{fila.ip ?? '—'}</span>
                </Dato>
                {fila.modulo && (
                    <Dato titulo="Módulo">
                        {fila.modulo}
                        {fila.idRegistro !== null && (
                            <span className="text-muted-foreground tabular-nums"> · id {fila.idRegistro}</span>
                        )}
                    </Dato>
                )}
                {fila.registro && <Dato titulo={fila.evento.deAcceso ? 'Correo' : 'Registro'}>{fila.registro}</Dato>}
                {fila.navegador && (
                    <div className="col-span-2">
                        <Dato titulo="Navegador">
                            <span className="text-xs text-muted-foreground">{fila.navegador}</span>
                        </Dato>
                    </div>
                )}
            </dl>

            {fila.cambios.length > 0 && (
                <section>
                    <h3 className="mb-2 text-sm font-medium text-foreground">
                        {conAntes && conDespues ? 'Qué cambió' : conAntes ? 'Datos que tenía' : 'Datos registrados'}
                    </h3>
                    <div className="overflow-hidden rounded-xl border">
                        <table className="w-full table-fixed text-sm">
                            <thead className="bg-muted/50 text-xs text-muted-foreground">
                                <tr>
                                    <th scope="col" className="w-1/3 px-3 py-2 text-start font-medium">
                                        Campo
                                    </th>
                                    {conAntes && (
                                        <th scope="col" className="px-3 py-2 text-start font-medium">
                                            Antes
                                        </th>
                                    )}
                                    {conDespues && (
                                        <th scope="col" className="px-3 py-2 text-start font-medium">
                                            {conAntes ? 'Después' : 'Valor'}
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {fila.cambios.map((cambio) => (
                                    <tr key={cambio.campo} className="align-top">
                                        <th
                                            scope="row"
                                            className="px-3 py-2 text-start font-normal text-muted-foreground"
                                        >
                                            {cambio.campo}
                                        </th>
                                        {conAntes && (
                                            <td className="px-3 py-2">
                                                <Valor texto={cambio.antes} tachado={conDespues} />
                                            </td>
                                        )}
                                        {conDespues && (
                                            <td className="px-3 py-2 text-foreground">
                                                <Valor texto={cambio.despues} />
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
}

export default function Auditoria({ filtros, registros, eventos, modulos, usuarios, rutas }: AuditoriaProps) {
    const tabla = useTablaPanel<FiltrosAuditoria>({ ruta: rutas.indice, filtros, recargar: ['registros', 'filtros'] });
    const [abierto, setAbierto] = useState<Registro | null>(null);
    const [panelAbierto, setPanelAbierto] = useState(false);

    const filtrosDeLaBarra = [
        { clave: 'evento', etiqueta: 'Acción', icono: IconoTodas, opciones: eventos, ayuda: 'Buscar acción…' },
        { clave: 'modulo', etiqueta: 'Módulo', icono: IconoSeleccion, opciones: modulos, ayuda: 'Buscar módulo…' },
        { clave: 'usuario', etiqueta: 'Usuario', icono: IconoPersona, opciones: usuarios, ayuda: 'Buscar usuario…' },
    ] as const;

    const seccionDe = (clave: keyof Omit<FiltrosAuditoria, 'q'>, opciones: Opcion[]): SeccionFiltro => ({
        clave,
        opciones,
        elegidos: filtros[clave] ? [filtros[clave]] : [],
        unica: true,
    });

    const filtrar = (clave: string, elegidos: string[]) => tabla.visitar({ [clave]: elegidos[0] ?? null });

    const aplicados = filtrosDeLaBarra.flatMap(({ clave, etiqueta, opciones }) =>
        aplicadosDe(seccionDe(clave, opciones), etiqueta, () => filtrar(clave, [])),
    );

    const verDetalle = (fila: Registro) => {
        setAbierto(fila);
        setPanelAbierto(true);
    };

    return (
        <ContenidoPagina>
            <EncabezadoPagina descripcion="Quién creó, modificó o eliminó cada registro, y quién ingresó al sistema. De lo más reciente a lo más antiguo." />

            <TarjetaTabla>
                <BarraTabla>
                    <BuscadorTabla
                        valor={tabla.busqueda}
                        onCambiar={tabla.setBusqueda}
                        ayuda="Buscar por registro, correo o IP…"
                        etiqueta="Buscar en la bitácora"
                    />
                    <div className="grid grid-cols-2 gap-3 @xl:flex @xl:flex-wrap">
                        {filtrosDeLaBarra.map((filtro) => (
                            <FiltroTabla
                                key={filtro.clave}
                                etiqueta={filtro.etiqueta}
                                icono={filtro.icono}
                                secciones={[seccionDe(filtro.clave, filtro.opciones)]}
                                onCambiar={filtrar}
                                onLimpiar={() => filtrar(filtro.clave, [])}
                                ayudaBusqueda={filtro.ayuda}
                            />
                        ))}
                    </div>
                </BarraTabla>

                <FiltrosActivos
                    filtros={aplicados}
                    onLimpiarTodo={() => tabla.visitar({ evento: null, modulo: null, usuario: null })}
                />

                <ErrorTabla mensaje={tabla.error} onReintentar={tabla.reintentar} />

                <TablaPanel
                    columnas={COLUMNAS}
                    paginado={registros}
                    clave={(fila) => fila.id}
                    etiqueta="Bitácora de auditoría"
                    cargando={tabla.cargando}
                    acciones={(fila) => (
                        <AccionesFila
                            nombre={`${fila.evento.etiqueta} ${fila.registro ?? ''}`.trim()}
                            acciones={[{ texto: 'Ver detalle', icono: IconoOjo, alElegir: () => verDetalle(fila) }]}
                        />
                    )}
                    vacio={
                        <VacioTabla
                            entidad="movimientos"
                            filtrado={tabla.filtrado}
                            onLimpiar={tabla.limpiar}
                            ayuda="Aquí aparecerá cada cambio en los datos y cada ingreso al sistema."
                        />
                    }
                />

                <PieTabla
                    paginado={registros}
                    onPagina={(page) => tabla.visitar({ page })}
                    hrefDePagina={(page) => tabla.urlDe({ page })}
                />
            </TarjetaTabla>

            <PanelLateral
                abierto={panelAbierto}
                onCambiar={setPanelAbierto}
                titulo={abierto ? `${abierto.evento.etiqueta}${abierto.registro ? ` · ${abierto.registro}` : ''}` : ''}
                descripcion={abierto?.modulo ?? (abierto?.evento.deAcceso ? 'Acceso al sistema' : undefined)}
                icono={IconoHistorial}
            >
                {abierto && <Detalle fila={abierto} />}
            </PanelLateral>
        </ContenidoPagina>
    );
}

Auditoria.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
