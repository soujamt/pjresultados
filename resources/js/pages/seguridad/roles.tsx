import { IconoCargando, IconoGuardar, IconoMas, IconoRoles } from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoRegistro } from '@/components/panel/estado-registro';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { TablaCatalogo } from '@/components/panel/tabla-catalogo';
import type { ColumnaTabla } from '@/components/panel/tabla-panel';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { Checkbox } from '@/components/ui/checkbox';
import { useCatalogoPanel } from '@/hooks/use-catalogo-panel';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import PanelLayout from '@/layouts/panel-layout';
import { formatoNumero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Paginado } from '@/types';
import type { EstadoRegistro as Estado, FiltrosCatalogo, PermisosCatalogo, RutasFilaCatalogo } from '@/types/panel';
import { type FormEvent, type ReactNode, useState } from 'react';

interface Rol {
    id: number;
    nombre: string;
    descripcion: string | null;
    /** Acceso total: sus permisos no se restringen. */
    esSuper: boolean;
    permisos: string[];
    usuarios: number;
    estado: Estado;
    rutas: RutasFilaCatalogo;
}

/** Un módulo de la matriz con sus acciones (Permiso::agrupados()). */
interface ModuloPermisos {
    clave: string;
    nombre: string;
    permisos: { valor: string; etiqueta: string }[];
}

interface RolesProps {
    filtros: FiltrosCatalogo;
    roles: Paginado<Rol>;
    modulos: ModuloPermisos[];
    totalPermisos: number;
    permisos: PermisosCatalogo;
    rutas: { indice: string; guardar: string };
}

export default function Roles({ filtros, roles, modulos, totalPermisos, permisos, rutas }: RolesProps) {
    const catalogo = useCatalogoPanel<Rol>(permisos, {
        conArticulo: 'el rol',
        alDeshabilitar: 'Sus usuarios no podrán realizar ninguna acción hasta que se vuelva a habilitar.',
        alEliminar: 'No se puede eliminar si tiene usuarios asignados.',
    });

    const columnas: ColumnaTabla<Rol>[] = [
        {
            id: 'rol',
            titulo: 'Rol',
            tarjeta: 'titulo',
            celda: (rol) => (
                <div className="min-w-0">
                    <p
                        className={cn(
                            'inline-flex items-center gap-1.5 font-medium',
                            rol.esSuper ? 'text-acento' : 'text-foreground',
                        )}
                    >
                        {rol.esSuper && <IconoRoles className="size-4 shrink-0" />}
                        {rol.nombre}
                    </p>
                    {rol.descripcion && (
                        <p className="mt-0.5 text-xs text-pretty text-muted-foreground">{rol.descripcion}</p>
                    )}
                </div>
            ),
        },
        {
            id: 'permisos',
            titulo: 'Permisos',
            className: 'w-48',
            celda: (rol) =>
                rol.esSuper ? (
                    <span className="font-medium text-acento">Acceso total</span>
                ) : (
                    <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                            <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${(rol.permisos.length * 100) / Math.max(totalPermisos, 1)}%` }}
                            />
                        </div>
                        <span className="text-sm text-muted-foreground tabular-nums">
                            {rol.permisos.length} de {totalPermisos}
                        </span>
                    </div>
                ),
        },
        {
            id: 'usuarios',
            titulo: 'Usuarios',
            className: 'w-24 text-right',
            celda: (rol) => <span className="tabular-nums">{formatoNumero.format(rol.usuarios)}</span>,
        },
        {
            id: 'estado',
            titulo: 'Estado',
            className: 'w-36',
            tarjeta: 'estado',
            celda: (rol) => <EstadoRegistro estado={rol.estado} />,
        },
    ];

    const nuevo = permisos.crear && (
        <Button onClick={() => catalogo.abrirFormulario()}>
            <IconoMas />
            Nuevo rol
        </Button>
    );

    return (
        <ContenidoPagina>
            <EncabezadoPagina descripcion="Cada rol agrupa las acciones que pueden realizar sus usuarios en cada módulo." />

            <TablaCatalogo
                ruta={rutas.indice}
                filtros={filtros}
                paginado={roles}
                prop="roles"
                columnas={columnas}
                etiqueta="Roles"
                entidad="roles"
                ayudaBuscar="Buscar por nombre…"
                accion={nuevo}
                acciones={(rol) => catalogo.acciones(rol)}
            />

            <FormularioRol
                key={catalogo.claveFormulario}
                {...catalogo.formulario}
                modulos={modulos}
                totalPermisos={totalPermisos}
                urlGuardar={rutas.guardar}
            />

            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

type Campo = 'nombre' | 'descripcion' | 'permisos';

interface FormularioRolProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    registro: Rol | null;
    modulos: ModuloPermisos[];
    totalPermisos: number;
    urlGuardar: string;
}

function FormularioRol({ abierto, onCambiar, registro: rol, modulos, totalPermisos, urlGuardar }: FormularioRolProps) {
    const [nombre, setNombre] = useState(rol?.nombre ?? '');
    const [descripcion, setDescripcion] = useState(rol?.descripcion ?? '');
    const [marcados, setMarcados] = useState<Set<string>>(() => new Set(rol?.permisos ?? []));
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<Campo>();
    const esSuper = rol?.esSuper ?? false;

    const alternar = (valor: string, marcado: boolean) => {
        setMarcados((actuales) => {
            const siguientes = new Set(actuales);

            if (marcado) {
                siguientes.add(valor);
            } else {
                siguientes.delete(valor);
            }

            return siguientes;
        });
        limpiarError('permisos');
    };

    /** Marca o desmarca todas las acciones de un módulo. */
    const alternarModulo = (modulo: ModuloPermisos) => {
        const todos = modulo.permisos.every((permiso) => marcados.has(permiso.valor));

        setMarcados((actuales) => {
            const siguientes = new Set(actuales);
            modulo.permisos.forEach((permiso) =>
                todos ? siguientes.delete(permiso.valor) : siguientes.add(permiso.valor),
            );

            return siguientes;
        });
        limpiarError('permisos');
    };

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        enviar(
            rol ? 'put' : 'post',
            rol ? rol.rutas.actualizar : urlGuardar,
            { nombre, descripcion, permisos: Array.from(marcados) },
            { alExito: () => onCambiar(false) },
        );
    };

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoRoles}
            titulo={rol ? 'Editar rol' : 'Nuevo rol'}
            descripcion="Marca las acciones que podrán realizar los usuarios con este rol."
            className="sm:max-w-3xl"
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
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                    <InputFlotante
                        id="nombre"
                        etiqueta="Nombre"
                        requerido
                        maxLength={60}
                        autoComplete="off"
                        autoFocus={!rol}
                        value={nombre}
                        onChange={(evento) => {
                            setNombre(evento.target.value);
                            limpiarError('nombre');
                        }}
                        error={errores.nombre}
                    />
                    <InputFlotante
                        id="descripcion"
                        etiqueta="Descripción"
                        maxLength={255}
                        autoComplete="off"
                        value={descripcion}
                        onChange={(evento) => {
                            setDescripcion(evento.target.value);
                            limpiarError('descripcion');
                        }}
                        error={errores.descripcion}
                    />
                </div>

                {esSuper && (
                    <div className="flex items-start gap-3 rounded-xl bg-acento-suave/70 px-4 py-3 text-sm">
                        <IconoRoles className="mt-0.5 size-5 shrink-0 text-acento" />
                        <p className="leading-relaxed text-pretty text-foreground">
                            <span className="font-semibold">Super administrador.</span> Este rol tiene acceso a todo el
                            sistema, incluidas las acciones que se agreguen más adelante. Sus permisos no se pueden
                            restringir.
                        </p>
                    </div>
                )}

                <fieldset>
                    <div className="mb-3 flex items-baseline justify-between gap-3">
                        <legend className="text-sm font-semibold text-foreground">Permisos</legend>
                        <span className="text-xs text-muted-foreground tabular-nums">
                            {esSuper ? 'Todos' : `${marcados.size} de ${totalPermisos} marcados`}
                        </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {modulos.map((modulo) => {
                            const delModulo = modulo.permisos.filter((permiso) => marcados.has(permiso.valor)).length;
                            const todos = delModulo === modulo.permisos.length;

                            return (
                                <div key={modulo.clave} className="rounded-xl border bg-muted/40 p-3.5">
                                    <div className="mb-2.5 flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            {modulo.nombre}
                                        </span>
                                        {!esSuper && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                onClick={() => alternarModulo(modulo)}
                                                aria-label={`${todos ? 'Desmarcar' : 'Marcar'} todos los permisos de ${modulo.nombre}`}
                                            >
                                                {todos ? 'Desmarcar todos' : 'Marcar todos'}
                                            </Button>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        {modulo.permisos.map((permiso) => {
                                            const id = `permiso-${permiso.valor}`;

                                            return (
                                                <label
                                                    key={permiso.valor}
                                                    htmlFor={id}
                                                    className={cn(
                                                        'flex items-center gap-2.5 text-sm',
                                                        esSuper
                                                            ? 'text-muted-foreground'
                                                            : 'cursor-pointer text-foreground',
                                                    )}
                                                >
                                                    <Checkbox
                                                        id={id}
                                                        checked={esSuper || marcados.has(permiso.valor)}
                                                        disabled={esSuper}
                                                        onCheckedChange={(marcado) =>
                                                            alternar(permiso.valor, marcado === true)
                                                        }
                                                    />
                                                    {permiso.etiqueta}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {errores.permisos && <p className="mt-2 px-1 text-xs text-destructive">{errores.permisos}</p>}
                </fieldset>
            </div>
        </PanelLateral>
    );
}

Roles.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
