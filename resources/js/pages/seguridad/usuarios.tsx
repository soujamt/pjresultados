import {
    IconoCandado,
    IconoCargando,
    IconoCorreo,
    IconoGuardar,
    IconoMas,
    IconoOjo,
    IconoOjoTachado,
    IconoPersona,
    IconoRoles,
    IconoUsuarios,
} from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { ContenidoPagina, EncabezadoPagina } from '@/components/panel/encabezado-pagina';
import { EstadoRegistro } from '@/components/panel/estado-registro';
import { PanelLateral } from '@/components/panel/panel-lateral';
import { TablaCatalogo } from '@/components/panel/tabla-catalogo';
import type { ColumnaTabla } from '@/components/panel/tabla-panel';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { Combobox } from '@/components/ui/combobox';
import { useCatalogoPanel } from '@/hooks/use-catalogo-panel';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import PanelLayout from '@/layouts/panel-layout';
import { cn } from '@/lib/utils';
import type { Opcion, Paginado } from '@/types';
import type { EstadoRegistro as Estado, FiltrosCatalogo, PermisosCatalogo, RutasFilaCatalogo } from '@/types/panel';
import { type FormEvent, type ReactNode, useState } from 'react';

interface Usuario {
    id: number;
    nombre: string;
    correo: string;
    iniciales: string;
    rol: { id: string; nombre: string; esSuper: boolean };
    estado: Estado;
    /** La cuenta con la que se ingresó: no se deshabilita ni se elimina. */
    esTuyo: boolean;
    rutas: RutasFilaCatalogo;
}

interface FiltrosUsuarios extends FiltrosCatalogo {
    rol: string | null;
}

interface UsuariosProps {
    filtros: FiltrosUsuarios;
    usuarios: Paginado<Usuario>;
    roles: Opcion[];
    permisos: PermisosCatalogo;
    rutas: { indice: string; guardar: string };
}

const COLUMNAS: ColumnaTabla<Usuario>[] = [
    {
        id: 'usuario',
        titulo: 'Usuario',
        tarjeta: 'titulo',
        celda: (usuario) => (
            <div className="flex min-w-0 items-center gap-3">
                <Avatar className="size-9 shrink-0">
                    <AvatarFallback
                        className={cn(
                            'text-xs font-semibold',
                            usuario.rol.esSuper ? 'bg-primary text-primary-foreground' : 'bg-acento-suave text-acento',
                        )}
                    >
                        {usuario.iniciales}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                        {usuario.nombre}
                        {usuario.esTuyo && (
                            <span className="ms-1.5 text-xs font-normal text-muted-foreground">(tú)</span>
                        )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{usuario.correo}</p>
                </div>
            </div>
        ),
    },
    {
        id: 'rol',
        titulo: 'Rol',
        className: 'w-64',
        celda: (usuario) => (
            <span
                className={cn(
                    'inline-flex items-center gap-1.5',
                    usuario.rol.esSuper ? 'font-medium text-acento' : 'text-foreground',
                )}
            >
                {usuario.rol.esSuper && <IconoRoles className="size-4" />}
                {usuario.rol.nombre}
            </span>
        ),
    },
    {
        id: 'estado',
        titulo: 'Estado',
        className: 'w-36',
        tarjeta: 'estado',
        celda: (usuario) => <EstadoRegistro estado={usuario.estado} />,
    },
];

export default function Usuarios({ filtros, usuarios, roles, permisos, rutas }: UsuariosProps) {
    const catalogo = useCatalogoPanel<Usuario>(permisos, {
        conArticulo: 'el usuario',
        alDeshabilitar: 'No podrá ingresar al sistema hasta que se vuelva a habilitar.',
        alHabilitar: 'Podrá volver a ingresar con su correo y su contraseña.',
        alEliminar: 'Perderá el acceso al sistema.',
    });

    const nuevo = permisos.crear && (
        <Button onClick={() => catalogo.abrirFormulario()}>
            <IconoMas />
            Nuevo usuario
        </Button>
    );

    return (
        <ContenidoPagina>
            <EncabezadoPagina descripcion="Cuentas con acceso al sistema y el rol que define lo que pueden hacer." />

            <TablaCatalogo
                ruta={rutas.indice}
                filtros={filtros}
                paginado={usuarios}
                prop="usuarios"
                columnas={COLUMNAS}
                etiqueta="Usuarios"
                entidad="usuarios"
                ayudaBuscar="Buscar por nombre o correo…"
                accion={nuevo}
                acciones={(usuario) => catalogo.acciones(usuario)}
                filtrosExtra={[
                    { clave: 'rol', etiqueta: 'Rol', icono: IconoRoles, opciones: roles, ayudaBusqueda: 'Buscar rol…' },
                ]}
            />

            <FormularioUsuario
                key={catalogo.claveFormulario}
                {...catalogo.formulario}
                roles={roles}
                urlGuardar={rutas.guardar}
            />

            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

type Campo = 'nombre' | 'correo' | 'rol' | 'clave';

interface FormularioUsuarioProps {
    abierto: boolean;
    onCambiar: (abierto: boolean) => void;
    registro: Usuario | null;
    roles: Opcion[];
    urlGuardar: string;
}

function FormularioUsuario({ abierto, onCambiar, registro: usuario, roles, urlGuardar }: FormularioUsuarioProps) {
    const [nombre, setNombre] = useState(usuario?.nombre ?? '');
    const [correo, setCorreo] = useState(usuario?.correo ?? '');
    const [rol, setRol] = useState(usuario?.rol.id ?? '');
    const [clave, setClave] = useState('');
    const [confirmacion, setConfirmacion] = useState('');
    const [verClave, setVerClave] = useState(false);
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<Campo>();

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        enviar(
            usuario ? 'put' : 'post',
            usuario ? usuario.rutas.actualizar : urlGuardar,
            { nombre, correo, rol, clave, clave_confirmation: confirmacion },
            { alExito: () => onCambiar(false) },
        );
    };

    const botonVer = (
        <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setVerClave((actual) => !actual)}
            aria-label={verClave ? 'Ocultar las contraseñas' : 'Mostrar las contraseñas'}
            aria-pressed={verClave}
            className="text-muted-foreground hover:text-foreground"
        >
            {verClave ? <IconoOjoTachado /> : <IconoOjo />}
        </Button>
    );

    return (
        <PanelLateral
            abierto={abierto}
            onCambiar={onCambiar}
            bloqueado={enviando}
            icono={IconoUsuarios}
            titulo={usuario ? 'Editar usuario' : 'Nuevo usuario'}
            descripcion={usuario ? usuario.correo : 'Podrá ingresar con su correo y la contraseña que le asignes.'}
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
                    <legend className="mb-3 text-sm font-semibold text-foreground">Datos de la cuenta</legend>
                    <InputFlotante
                        id="nombre"
                        etiqueta="Nombre"
                        icono={IconoPersona}
                        requerido
                        maxLength={150}
                        autoComplete="off"
                        autoFocus={!usuario}
                        value={nombre}
                        onChange={(evento) => {
                            setNombre(evento.target.value);
                            limpiarError('nombre');
                        }}
                        error={errores.nombre}
                    />
                    <InputFlotante
                        id="correo"
                        etiqueta="Correo"
                        icono={IconoCorreo}
                        type="email"
                        ayuda="nombre@pj.gob.pe"
                        requerido
                        maxLength={150}
                        autoComplete="off"
                        value={correo}
                        onChange={(evento) => {
                            setCorreo(evento.target.value);
                            limpiarError('correo');
                        }}
                        error={errores.correo}
                    />
                    <Combobox
                        id="rol"
                        etiqueta="Rol"
                        icono={IconoRoles}
                        opciones={roles}
                        valor={rol}
                        onCambiar={(valor) => {
                            setRol(valor);
                            limpiarError('rol');
                        }}
                        ayuda="Buscar rol…"
                        vacio="Aún no hay roles registrados."
                        error={errores.rol}
                    />
                </fieldset>

                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-1 text-sm font-semibold text-foreground">Contraseña</legend>
                    <p className="-mt-1 text-xs text-pretty text-muted-foreground">
                        {usuario
                            ? 'Déjala en blanco para mantener la actual.'
                            : 'Al menos 10 caracteres, con letras y números. Compártela con la persona por un medio seguro.'}
                    </p>
                    <InputFlotante
                        id="clave"
                        etiqueta={usuario ? 'Nueva contraseña' : 'Contraseña'}
                        icono={IconoCandado}
                        type={verClave ? 'text' : 'password'}
                        requerido={!usuario}
                        autoComplete="new-password"
                        value={clave}
                        onChange={(evento) => {
                            setClave(evento.target.value);
                            limpiarError('clave');
                        }}
                        fin={botonVer}
                        error={errores.clave}
                    />
                    <InputFlotante
                        id="clave_confirmation"
                        etiqueta="Repite la contraseña"
                        icono={IconoCandado}
                        type={verClave ? 'text' : 'password'}
                        requerido={!usuario || clave !== ''}
                        autoComplete="new-password"
                        value={confirmacion}
                        onChange={(evento) => {
                            setConfirmacion(evento.target.value);
                            limpiarError('clave');
                        }}
                    />
                </fieldset>
            </div>
        </PanelLateral>
    );
}

Usuarios.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
