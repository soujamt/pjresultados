<?php

namespace App\Http\Controllers\Seleccion;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seleccion\UnidadRequest;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Unidad;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use App\Services\Seleccion\UnidadService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class UnidadController extends Controller
{
    /** Filtro por la presencia de puestos en el proceso elegido. */
    private const CON_PUESTOS = 'con';

    private const SIN_PUESTOS = 'sin';

    public function __construct(private readonly UnidadService $unidades) {}

    /**
     * Las unidades son de la Corte, pero los puestos y los inscritos que se
     * muestran son solo los del proceso elegido.
     */
    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::UnidadesVer->value);

        $proceso = FiltrosPanel::proceso($request);
        $idProceso = $proceso->id_pro ?? 0;
        $busqueda = FiltrosPanel::busqueda($request);
        $estado = FiltrosPanel::estado($request);
        $puestos = in_array($request->query('puestos'), [self::CON_PUESTOS, self::SIN_PUESTOS], true)
            ? (string) $request->query('puestos')
            : null;
        $delProceso = fn (Builder $consulta) => $consulta->where('id_pro', $idProceso);

        $consulta = Unidad::query()
            ->with(['puestos' => fn ($consulta) => $consulta->where('id_pro', $idProceso)->withCount('inscripciones')->orderBy('codigo_pue')])
            ->withCount([
                'puestos' => $delProceso,
                'inscripciones' => fn (Builder $consulta) => $consulta->where('tbl_inscripcion.id_pro', $idProceso),
            ])
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where('nombre_uni', 'like', '%'.mb_strtoupper($busqueda).'%'))
            ->when($estado !== null, fn (Builder $consulta) => $consulta->where('estado_uni', $estado))
            ->when($puestos === self::CON_PUESTOS, fn (Builder $consulta) => $consulta->whereHas('puestos', $delProceso))
            ->when($puestos === self::SIN_PUESTOS, fn (Builder $consulta) => $consulta->whereDoesntHave('puestos', $delProceso))
            ->orderBy('nombre_uni');

        return Inertia::render('seleccion/unidades', [
            'filtros' => [
                'q' => $busqueda,
                'estado' => $estado?->clave(),
                'puestos' => $puestos,
                'proceso' => $proceso?->codigo_pro,
            ],
            'procesos' => FiltrosPanel::opcionesDeProceso(),
            'unidades' => PaginadoPanel::de($consulta, fn (Unidad $unidad): array => $this->fila($unidad, $proceso)),
            'resumen' => [
                'inscritos' => (int) (clone $consulta)->setEagerLoads([])->get()->sum('inscripciones_count'),
            ],
            'permisos' => [
                'crear' => Gate::allows(Permiso::UnidadesCrear->value),
                'modificar' => Gate::allows(Permiso::UnidadesEditar->value),
                'estado' => Gate::allows(Permiso::UnidadesEditar->value),
                'eliminar' => Gate::allows(Permiso::UnidadesEliminar->value),
            ],
            'rutas' => [
                'indice' => route('seleccion.unidades'),
                'guardar' => route('seleccion.unidades.store'),
            ],
        ]);
    }

    public function store(UnidadRequest $request): RedirectResponse
    {
        $this->unidades->guardar($request->datos());

        return $this->avisar('La unidad de organización fue registrada.');
    }

    public function update(UnidadRequest $request, Unidad $unidad): RedirectResponse
    {
        $this->unidades->guardar($request->datos(), $unidad);

        return $this->avisar('La unidad de organización fue guardada.');
    }

    public function estado(Unidad $unidad): RedirectResponse
    {
        Gate::authorize(Permiso::UnidadesEditar->value);

        $this->unidades->alternarEstado($unidad);

        return $this->avisar($unidad->estaHabilitado() ? 'La unidad fue habilitada.' : 'La unidad fue deshabilitada.');
    }

    public function destroy(Unidad $unidad): RedirectResponse
    {
        Gate::authorize(Permiso::UnidadesEliminar->value);

        try {
            $this->unidades->eliminar($unidad);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('La unidad de organización fue eliminada.');
    }

    /**
     * @return array<string, mixed>
     */
    private function fila(Unidad $unidad, ?Proceso $proceso): array
    {
        $filtro = ['proceso' => $proceso?->codigo_pro, 'unidad' => $unidad->id_uni];

        return [
            'id' => $unidad->id_uni,
            'nombre' => $unidad->nombre_uni,
            'estado' => $unidad->estado()->clave(),
            'puestos' => $unidad->puestos->map(fn (Puesto $puesto): array => [
                'id' => $puesto->id_pue,
                'codigo' => $puesto->codigo_pue,
                'nombre' => $puesto->nombre_pue,
                'inscritos' => (int) $puesto->inscripciones_count,
            ])->values()->all(),
            'inscritos' => (int) $unidad->inscripciones_count,
            'enlaces' => [
                'puestos' => $proceso !== null && $unidad->puestos_count > 0 && Gate::allows(Permiso::PuestosVer->value)
                    ? route('seleccion.puestos', $filtro)
                    : null,
                'inscripciones' => $proceso !== null && $unidad->inscripciones_count > 0 && Gate::allows(Permiso::InscripcionesVer->value)
                    ? route('seleccion.inscripciones', $filtro)
                    : null,
            ],
            'rutas' => [
                'actualizar' => route('seleccion.unidades.update', $unidad),
                'estado' => route('seleccion.unidades.estado', $unidad),
                'eliminar' => route('seleccion.unidades.destroy', $unidad),
            ],
        ];
    }
}
