<?php

namespace App\Http\Controllers\Seleccion;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seleccion\ProcesoRequest;
use App\Models\Proceso;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use App\Services\Seleccion\ProcesoService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class ProcesoController extends Controller
{
    public function __construct(private readonly ProcesoService $procesos) {}

    /**
     * Cada convocatoria de la Corte es un proceso con sus propios puestos,
     * postulantes y resultados.
     */
    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::ProcesosVer->value);

        $busqueda = FiltrosPanel::busqueda($request);
        $estado = FiltrosPanel::estado($request);
        $vigente = $this->procesos->vigente()?->id_pro;

        $consulta = Proceso::query()
            ->withCount(['puestos', 'inscripciones'])
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where(
                fn (Builder $donde) => $donde->where('codigo_pro', 'like', "%{$busqueda}%")
                    ->orWhere('nombre_pro', 'like', "%{$busqueda}%")
            ))
            ->when($estado !== null, fn (Builder $consulta) => $consulta->where('estado_pro', $estado))
            ->latest('id_pro');

        return Inertia::render('seleccion/procesos', [
            'filtros' => ['q' => $busqueda, 'estado' => $estado?->clave()],
            'procesos' => PaginadoPanel::de($consulta, fn (Proceso $proceso): array => $this->fila($proceso, $vigente)),
            'permisos' => [
                'crear' => Gate::allows(Permiso::ProcesosCrear->value),
                'modificar' => Gate::allows(Permiso::ProcesosEditar->value),
                'estado' => Gate::allows(Permiso::ProcesosEditar->value),
                'eliminar' => Gate::allows(Permiso::ProcesosEliminar->value),
            ],
            'rutas' => [
                'indice' => route('seleccion.procesos'),
                'guardar' => route('seleccion.procesos.store'),
            ],
        ]);
    }

    public function store(ProcesoRequest $request): RedirectResponse
    {
        $this->procesos->guardar($request->datos());

        return $this->avisar('El proceso fue registrado.');
    }

    public function update(ProcesoRequest $request, Proceso $proceso): RedirectResponse
    {
        $this->procesos->guardar($request->datos(), $proceso);

        return $this->avisar('El proceso fue guardado.');
    }

    public function estado(Proceso $proceso): RedirectResponse
    {
        Gate::authorize(Permiso::ProcesosEditar->value);

        $this->procesos->alternarEstado($proceso);

        return $this->avisar($proceso->estaHabilitado() ? 'El proceso fue habilitado.' : 'El proceso fue deshabilitado.');
    }

    public function destroy(Proceso $proceso): RedirectResponse
    {
        Gate::authorize(Permiso::ProcesosEliminar->value);

        try {
            $this->procesos->eliminar($proceso);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('El proceso fue eliminado.');
    }

    /**
     * @return array<string, mixed>
     */
    private function fila(Proceso $proceso, ?int $vigente): array
    {
        $conProceso = ['proceso' => $proceso->codigo_pro];

        return [
            'id' => $proceso->id_pro,
            'nombre' => $proceso->nombre_pro,
            'codigo' => $proceso->codigo_pro,
            'entidad' => $proceso->entidad_pro,
            'regimen' => $proceso->regimen_pro,
            'fechaEvaluacion' => $proceso->fecha_evaluacion_pro?->toDateString(),
            'horaEvaluacion' => $proceso->hora_evaluacion_pro,
            'lugarEvaluacion' => $proceso->lugar_evaluacion_pro,
            'puestos' => $proceso->puestos_count,
            'inscritos' => $proceso->inscripciones_count,
            'estado' => $proceso->estado()->clave(),
            'vigente' => $proceso->id_pro === $vigente,
            'enlaces' => [
                'puestos' => Gate::allows(Permiso::PuestosVer->value) ? route('seleccion.puestos', $conProceso) : null,
                'inscripciones' => Gate::allows(Permiso::InscripcionesVer->value) ? route('seleccion.inscripciones', $conProceso) : null,
            ],
            'rutas' => [
                'actualizar' => route('seleccion.procesos.update', $proceso),
                'estado' => route('seleccion.procesos.estado', $proceso),
                'eliminar' => route('seleccion.procesos.destroy', $proceso),
            ],
        ];
    }
}
