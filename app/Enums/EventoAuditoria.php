<?php

namespace App\Enums;

/**
 * Lo que puede quedar en la bitacora de auditoria (`tbl_auditoria`).
 */
enum EventoAuditoria: string
{
    case Crear = 'CREAR';
    case Actualizar = 'ACTUALIZAR';
    case Eliminar = 'ELIMINAR';
    case Restaurar = 'RESTAURAR';
    case Vaciar = 'VACIAR';
    case IniciarSesion = 'INICIAR_SESION';
    case CerrarSesion = 'CERRAR_SESION';
    case AccesoFallido = 'ACCESO_FALLIDO';
    case AccesoBloqueado = 'ACCESO_BLOQUEADO';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Crear => 'Creó',
            self::Actualizar => 'Modificó',
            self::Eliminar => 'Eliminó',
            self::Restaurar => 'Restauró',
            self::Vaciar => 'Vació',
            self::IniciarSesion => 'Inició sesión',
            self::CerrarSesion => 'Cerró sesión',
            self::AccesoFallido => 'Acceso fallido',
            self::AccesoBloqueado => 'Acceso bloqueado',
        };
    }

    /**
     * Los eventos de acceso no tocan ningun registro: se muestran aparte de
     * los cambios en los datos.
     */
    public function esDeAcceso(): bool
    {
        return in_array($this, [self::IniciarSesion, self::CerrarSesion, self::AccesoFallido, self::AccesoBloqueado], true);
    }
}
