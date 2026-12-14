<?php

namespace App\Http\Controllers\Seguridad;

use App\Enums\EventoAuditoria;
use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Models\Auditoria;
use App\Models\Usuario;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Bitacora de auditoria: solo lectura, de lo mas reciente a lo mas antiguo.
 */
class AuditoriaController extends Controller
{
    public function __invoke(Request $request): Response
    {
        Gate::authorize(Permiso::AuditoriaVer->value);

        $busqueda = FiltrosPanel::busqueda($request);
        $evento = EventoAuditoria::tryFrom($request->string('evento')->value());
        $modulo = array_key_exists($request->string('modulo')->value(), Auditoria::MODULOS)
            ? $request->string('modulo')->value()
            : null;
        $usuario = FiltrosPanel::id($request, 'usuario');

        $consulta = Auditoria::query()
            ->with('usuario')
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where(function (Builder $donde) use ($busqueda): void {
                $donde->where('descripcion_aud', 'like', "%{$busqueda}%")
                    ->orWhere('ip_aud', 'like', "%{$busqueda}%");
            }))
            ->when($evento !== null, fn (Builder $consulta) => $consulta->where('evento_aud', $evento))
            ->when($modulo !== null, fn (Builder $consulta) => $consulta->where('tabla_aud', $modulo))
            ->when($usuario !== null, fn (Builder $consulta) => $consulta->where('id_usu', $usuario))
            ->orderByDesc('id_aud');

        return Inertia::render('seguridad/auditoria', [
            'filtros' => [
                'q' => $busqueda,
                'evento' => $evento?->value,
                'modulo' => $modulo,
                'usuario' => $usuario === null ? null : (string) $usuario,
            ],
            'registros' => PaginadoPanel::de($consulta, fn (Auditoria $registro): array => [
                'id' => $registro->id_aud,
                'fecha' => $registro->creado_aud->format('d/m/Y'),
                'hora' => $registro->creado_aud->format('H:i:s'),
                'usuario' => $registro->usuario === null ? null : [
                    'nombre' => $registro->usuario->nombre_usu,
                    'correo' => $registro->usuario->usuario_usu,
                    'iniciales' => $registro->usuario->iniciales(),
                ],
                'evento' => [
                    'valor' => $registro->evento_aud->value,
                    'etiqueta' => $registro->evento_aud->etiqueta(),
                    'deAcceso' => $registro->evento_aud->esDeAcceso(),
                ],
                'modulo' => $registro->evento_aud->esDeAcceso() ? null : $registro->modulo(),
                'registro' => $registro->descripcion_aud,
                'idRegistro' => $registro->id_registro_aud,
                'ip' => $registro->ip_aud,
                'navegador' => $registro->agente_aud,
                'cambios' => $registro->cambios(),
            ]),
            'eventos' => array_map(fn (EventoAuditoria $opcion): array => [
                'valor' => $opcion->value,
                'etiqueta' => $opcion->etiqueta(),
            ], EventoAuditoria::cases()),
            'modulos' => collect(Auditoria::MODULOS)
                ->map(fn (string $nombre, string $tabla): array => ['valor' => $tabla, 'etiqueta' => $nombre])
                ->values()->all(),
            'usuarios' => Usuario::withTrashed()->orderBy('nombre_usu')->get()
                ->map(fn (Usuario $opcion): array => [
                    'valor' => (string) $opcion->id_usu,
                    'etiqueta' => $opcion->nombre_usu,
                    'detalle' => $opcion->usuario_usu,
                ])->values()->all(),
            'rutas' => ['indice' => route('seguridad.auditoria')],
        ]);
    }
}
