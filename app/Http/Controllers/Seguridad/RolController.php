<?php

namespace App\Http\Controllers\Seguridad;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seguridad\RolRequest;
use App\Models\Rol;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use App\Services\Seguridad\RolService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

/**
 * Cada rol agrupa las acciones que pueden realizar sus usuarios en cada módulo.
 */
class RolController extends Controller
{
    public function __construct(private readonly RolService $roles) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::RolesVer->value);

        $busqueda = FiltrosPanel::busqueda($request);
        $estado = FiltrosPanel::estado($request);

        $consulta = Rol::query()
            ->withCount('usuarios')
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where('nombre_rol', 'like', "%{$busqueda}%"))
            ->when($estado !== null, fn (Builder $consulta) => $consulta->where('estado_rol', $estado))
            ->orderByDesc('es_super_rol')
            ->orderBy('nombre_rol');

        return Inertia::render('seguridad/roles', [
            'filtros' => [
                'q' => $busqueda,
                'estado' => $estado?->clave(),
            ],
            'roles' => PaginadoPanel::de($consulta, fn (Rol $rol): array => [
                'id' => $rol->id_rol,
                'nombre' => $rol->nombre_rol,
                'descripcion' => $rol->descripcion_rol,
                'esSuper' => $rol->esSuperAdministrador(),
                'permisos' => array_column($rol->permisos(), 'value'),
                'usuarios' => (int) $rol->usuarios_count,
                'estado' => $rol->estado_rol->clave(),
                'rutas' => [
                    'actualizar' => route('seguridad.roles.update', $rol),
                    // El super administrador no se deshabilita ni se elimina.
                    'estado' => $rol->esSuperAdministrador() ? null : route('seguridad.roles.estado', $rol),
                    'eliminar' => $rol->esSuperAdministrador() ? null : route('seguridad.roles.destroy', $rol),
                ],
            ]),
            'modulos' => array_map(fn (string $recurso, array $permisos): array => [
                'clave' => $recurso,
                'nombre' => Permiso::nombreDelRecurso($recurso),
                'permisos' => array_map(fn (Permiso $permiso): array => [
                    'valor' => $permiso->value,
                    'etiqueta' => $permiso->etiqueta(),
                ], $permisos),
            ], array_keys(Permiso::agrupados()), Permiso::agrupados()),
            'totalPermisos' => count(Permiso::cases()),
            'permisos' => [
                'crear' => Gate::allows(Permiso::RolesCrear->value),
                'modificar' => Gate::allows(Permiso::RolesEditar->value),
                'estado' => Gate::allows(Permiso::RolesEditar->value),
                'eliminar' => Gate::allows(Permiso::RolesEliminar->value),
            ],
            'rutas' => [
                'indice' => route('seguridad.roles'),
                'guardar' => route('seguridad.roles.store'),
            ],
        ]);
    }

    public function store(RolRequest $request): RedirectResponse
    {
        $this->roles->guardar($request->datos());

        return $this->avisar('El rol fue registrado.');
    }

    public function update(RolRequest $request, Rol $rol): RedirectResponse
    {
        $this->roles->guardar($request->datos(), $rol);

        return $this->avisar('El rol fue guardado.');
    }

    public function estado(Rol $rol): RedirectResponse
    {
        Gate::authorize(Permiso::RolesEditar->value);

        try {
            $this->roles->alternarEstado($rol);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar($rol->estaHabilitado() ? 'El rol fue habilitado.' : 'El rol fue deshabilitado.');
    }

    public function destroy(Rol $rol): RedirectResponse
    {
        Gate::authorize(Permiso::RolesEliminar->value);

        try {
            $this->roles->eliminar($rol);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('El rol fue eliminado.');
    }
}
