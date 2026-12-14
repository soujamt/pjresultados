<?php

namespace App\Listeners;

use App\Enums\EventoAuditoria;
use App\Models\Auditoria;
use App\Models\Usuario;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Deja en la bitacora los ingresos, las salidas y los intentos fallidos o
 * bloqueados. Se registra en AppServiceProvider con Event::subscribe.
 *
 * De un intento fallido se guarda el correo escrito, nunca la clave.
 */
class AuditarAccesos
{
    private const TABLA = 'tbl_usuario';

    public function alIniciarSesion(Login $evento): void
    {
        // El guard dispara Login antes de fijar al usuario en la sesion: se pasa a mano.
        $this->registrar(EventoAuditoria::IniciarSesion, $evento->user);
    }

    public function alCerrarSesion(Logout $evento): void
    {
        if ($evento->user !== null) {
            $this->registrar(EventoAuditoria::CerrarSesion, $evento->user);
        }
    }

    public function alFallarElAcceso(Failed $evento): void
    {
        Auditoria::registrar(
            evento: EventoAuditoria::AccesoFallido,
            tabla: self::TABLA,
            idRegistro: $evento->user === null ? null : (int) $evento->user->getAuthIdentifier(),
            descripcion: $this->correoIntentado($evento->credentials['usuario_usu'] ?? null),
        );
    }

    public function alBloquearElAcceso(Lockout $evento): void
    {
        Auditoria::registrar(
            evento: EventoAuditoria::AccesoBloqueado,
            tabla: self::TABLA,
            descripcion: $this->correoIntentado($evento->request->input('usuario')),
        );
    }

    /**
     * @return array<class-string, string>
     */
    public function subscribe(): array
    {
        return [
            Login::class => 'alIniciarSesion',
            Logout::class => 'alCerrarSesion',
            Failed::class => 'alFallarElAcceso',
            Lockout::class => 'alBloquearElAcceso',
        ];
    }

    private function registrar(EventoAuditoria $evento, Authenticatable $usuario): void
    {
        Auditoria::registrar(
            evento: $evento,
            tabla: self::TABLA,
            idRegistro: (int) $usuario->getAuthIdentifier(),
            descripcion: $usuario instanceof Usuario ? $usuario->usuario_usu : null,
            idUsuario: (int) $usuario->getAuthIdentifier(),
        );
    }

    private function correoIntentado(mixed $correo): ?string
    {
        return is_string($correo) && $correo !== '' ? mb_strtolower(trim($correo)) : null;
    }
}
