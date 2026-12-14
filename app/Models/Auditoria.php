<?php

namespace App\Models;

use App\Enums\EstadoRegistro;
use App\Enums\EventoAuditoria;
use App\Enums\Permiso;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;
use Illuminate\Support\Str;

/**
 * Una fila de la bitacora: quien hizo que, sobre que registro, desde donde y
 * cuando. Los cambios en los datos los escribe el trait Auditable; los
 * ingresos, AuditarAccesos.
 *
 * @property int $id_aud
 * @property ?int $id_usu
 * @property EventoAuditoria $evento_aud
 * @property ?string $tabla_aud
 * @property ?int $id_registro_aud
 * @property ?string $descripcion_aud
 * @property ?array<string, mixed> $anteriores_aud
 * @property ?array<string, mixed> $nuevos_aud
 * @property ?string $ip_aud
 * @property ?string $agente_aud
 * @property Carbon $creado_aud
 * @property-read ?Usuario $usuario
 */
class Auditoria extends Model
{
    public const CREATED_AT = 'creado_aud';

    public const UPDATED_AT = null;

    /**
     * Nombre visible de cada tabla auditada, para la pantalla y su filtro.
     */
    public const MODULOS = [
        'tbl_usuario' => 'Usuarios',
        'tbl_rol' => 'Roles',
        'tbl_proceso' => 'Procesos',
        'tbl_unidad' => 'Unidades',
        'tbl_puesto' => 'Puestos',
        'tbl_inscripcion' => 'Inscripciones',
        'tbl_descalificacion' => 'Descalificaciones',
        'tbl_examen' => 'Exámenes',
    ];

    protected $table = 'tbl_auditoria';

    protected $primaryKey = 'id_aud';

    protected $fillable = [
        'id_usu',
        'evento_aud',
        'tabla_aud',
        'id_registro_aud',
        'descripcion_aud',
        'anteriores_aud',
        'nuevos_aud',
        'ip_aud',
        'agente_aud',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'evento_aud' => EventoAuditoria::class,
            'anteriores_aud' => 'array',
            'nuevos_aud' => 'array',
            'creado_aud' => 'datetime',
        ];
    }

    /**
     * Deja una fila con el usuario de la sesion, la IP y el navegador de la
     * peticion actual. Fuera de una peticion (seeders, consola) queda sin
     * usuario: en pantalla aparece como «Sistema».
     *
     * @param  ?array<string, mixed>  $anteriores
     * @param  ?array<string, mixed>  $nuevos
     */
    public static function registrar(
        EventoAuditoria $evento,
        ?string $tabla = null,
        ?int $idRegistro = null,
        ?string $descripcion = null,
        ?array $anteriores = null,
        ?array $nuevos = null,
        ?int $idUsuario = null,
    ): self {
        return self::create([
            'id_usu' => $idUsuario ?? Auth::id(),
            'evento_aud' => $evento,
            'tabla_aud' => $tabla,
            'id_registro_aud' => $idRegistro,
            'descripcion_aud' => $descripcion === null ? null : mb_substr($descripcion, 0, 255),
            'anteriores_aud' => $anteriores ?: null,
            'nuevos_aud' => $nuevos ?: null,
            'ip_aud' => Request::ip(),
            'agente_aud' => mb_substr((string) Request::userAgent(), 0, 255) ?: null,
        ]);
    }

    /**
     * Con withTrashed: la bitacora sigue mostrando a quien hizo el cambio
     * aunque su cuenta se haya eliminado despues.
     *
     * @return BelongsTo<Usuario, $this>
     */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usu', 'id_usu')->withTrashed();
    }

    public function modulo(): ?string
    {
        return $this->tabla_aud === null ? null : (self::MODULOS[$this->tabla_aud] ?? $this->tabla_aud);
    }

    /**
     * Cada campo que figura antes o despues, con los dos valores ya en texto,
     * para mostrarlos lado a lado. En un alta solo hay «despues» y en una
     * baja solo «antes».
     *
     * @return list<array{campo: string, antes: ?string, despues: ?string}>
     */
    public function cambios(): array
    {
        $antes = $this->anteriores_aud ?? [];
        $despues = $this->nuevos_aud ?? [];
        $cambios = [];

        foreach (array_unique([...array_keys($antes), ...array_keys($despues)]) as $campo) {
            $cambios[] = [
                'campo' => self::nombreDelCampo((string) $campo),
                'antes' => self::comoTexto((string) $campo, $antes[$campo] ?? null),
                'despues' => self::comoTexto((string) $campo, $despues[$campo] ?? null),
            ];
        }

        return $cambios;
    }

    /**
     * «apellidos_nombres_ins» → «Apellidos nombres»; las llaves foraneas
     * («id_rol») dicen a que apuntan.
     */
    private static function nombreDelCampo(string $campo): string
    {
        $foraneas = [
            'id_usu' => 'Usuario (id)',
            'id_rol' => 'Rol (id)',
            'id_pro' => 'Proceso (id)',
            'id_uni' => 'Unidad (id)',
            'id_pue' => 'Puesto (id)',
            'id_ins' => 'Inscripción (id)',
            'id_des' => 'Descalificación (id)',
        ];

        if (isset($foraneas[$campo])) {
            return $foraneas[$campo];
        }

        $sinSufijo = (string) preg_replace('/_[a-z]{3}$/', '', $campo);

        return Str::ucfirst(str_replace('_', ' ', $sinSufijo));
    }

    private static function comoTexto(string $campo, mixed $valor): ?string
    {
        if ($valor === null || $valor === '') {
            return null;
        }

        if (str_starts_with($campo, 'estado_') && is_int($valor)) {
            return EstadoRegistro::tryFrom($valor)?->etiqueta() ?? (string) $valor;
        }

        // «usuarios.ver» → «Ver usuarios», como en la pantalla de roles.
        if ($campo === 'permisos_rol' && is_array($valor)) {
            $valor = array_map(fn (mixed $permiso): mixed => is_string($permiso)
                ? (Permiso::tryFrom($permiso)?->etiqueta() ?? $permiso)
                : $permiso, $valor);
        }

        return match (true) {
            is_bool($valor) => $valor ? 'Sí' : 'No',
            is_array($valor) => array_is_list($valor) && array_filter($valor, 'is_scalar') === $valor
                ? implode(', ', $valor)
                : (string) json_encode($valor, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            default => (string) $valor,
        };
    }
}
