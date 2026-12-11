<?php

namespace App\Http\Controllers\Seguridad;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seguridad\UsuarioRequest;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use App\Services\Seguridad\UsuarioService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

/**
 * Cuentas con acceso al sistema y el rol que define lo que pueden hacer.
 */
class UsuarioController extends Controller
{
    public function __construct(private readonly UsuarioService $usuarios) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::UsuariosVer->value);

        $busqueda = FiltrosPanel::busqueda($request);
        $estado = FiltrosPanel::estado($request);
        $rol = FiltrosPanel::id($request, 'rol');
        $actual = $request->user();

        $consulta = Usuario::query()
            ->with('rol')
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where(function (Builder $donde) use ($busqueda): void {
                $donde->where('nombre_usu', 'like', "%{$busqueda}%")
                    ->orWhere('usuario_usu', 'like', "%{$busqueda}%");
            }))
            ->when($estado !== null, fn (Builder $consulta) => $consulta->where('estado_usu', $estado))
            ->when($rol !== null, fn (Builder $consulta) => $consulta->where('id_rol', $rol))
            ->orderBy('nombre_usu');

        return Inertia::render('seguridad/usuarios', [
            'filtros' => [
                'q' => $busqueda,
                'estado' => $estado?->clave(),
                'rol' => $rol === null ? null : (string) $rol,
            ],
            'usuarios' => PaginadoPanel::de($consulta, function (Usuario $usuario) use ($actual): array {
                $esTuyo = $usuario->is($actual);

                return [
                    'id' => $usuario->id_usu,
                    'nombre' => $usuario->nombre_usu,
                    'correo' => $usuario->usuario_usu,
                    'iniciales' => $usuario->iniciales(),
                    'rol' => [
                        'id' => (string) $usuario->rol->id_rol,
                        'nombre' => $usuario->rol->nombre_rol,
                        'esSuper' => $usuario->rol->esSuperAdministrador(),
                    ],
                    'estado' => $usuario->estado_usu->clave(),
                    'esTuyo' => $esTuyo,
                    'rutas' => [
                        'actualizar' => route('seguridad.usuarios.update', $usuario),
                        // Tu propia cuenta no se deshabilita ni se elimina desde aquí.
                        'estado' => $esTuyo ? null : route('seguridad.usuarios.estado', $usuario),
                        'eliminar' => $esTuyo ? null : route('seguridad.usuarios.destroy', $usuario),
                    ],
                ];
            }),
            'roles' => Rol::query()->withCount('usuarios')->orderByDesc('es_super_rol')->orderBy('nombre_rol')->get()
                ->map(fn (Rol $opcion): array => [
                    'valor' => (string) $opcion->id_rol,
                    'etiqueta' => $opcion->nombre_rol,
                    'detalle' => $opcion->esSuperAdministrador() ? 'Acceso total' : $opcion->descripcion_rol,
                    'cantidad' => (int) $opcion->usuarios_count,
                ])->values()->all(),
            'permisos' => [
                'crear' => Gate::allows(Permiso::UsuariosCrear->value),
                'modificar' => Gate::allows(Permiso::UsuariosEditar->value),
                'estado' => Gate::allows(Permiso::UsuariosEditar->value),
                'eliminar' => Gate::allows(Permiso::UsuariosEliminar->value),
            ],
            'rutas' => [
                'indice' => route('seguridad.usuarios'),
                'guardar' => route('seguridad.usuarios.store'),
            ],
        ]);
    }

    public function store(UsuarioRequest $request): RedirectResponse
    {
        $this->guardar($request);

        return $this->avisar('El usuario fue registrado.');
    }

    public function update(UsuarioRequest $request, Usuario $usuario): RedirectResponse
    {
        $this->guardar($request, $usuario);

        return $this->avisar('El usuario fue guardado.');
    }

    public function estado(Request $request, Usuario $usuario): RedirectResponse
    {
        Gate::authorize(Permiso::UsuariosEditar->value);

        try {
            $this->usuarios->alternarEstado($usuario, $request->user());
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar($usuario->estaHabilitado() ? 'El usuario fue habilitado.' : 'El usuario fue deshabilitado.');
    }

    public function destroy(Request $request, Usuario $usuario): RedirectResponse
    {
        Gate::authorize(Permiso::UsuariosEliminar->value);

        try {
            $this->usuarios->eliminar($usuario, $request->user());
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('El usuario fue eliminado.');
    }

    /**
     * Lo que el servicio rechaza (quitarle el rol al único super
     * administrador) se muestra junto al rol, con el panel abierto.
     */
    private function guardar(UsuarioRequest $request, ?Usuario $usuario = null): void
    {
        try {
            $this->usuarios->guardar($request->datos(), $usuario, $request->user());
        } catch (RuntimeException $error) {
            throw ValidationException::withMessages(['rol' => $error->getMessage()]);
        }
    }
}
