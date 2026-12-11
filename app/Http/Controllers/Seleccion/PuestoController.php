<?php

namespace App\Http\Controllers\Seleccion;

use App\Enums\Permiso;
use App\Enums\TipoImportacion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seleccion\ImportarAnexoRequest;
use App\Http\Requests\Seleccion\PuestoRequest;
use App\Models\Importacion;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Unidad;
use App\Services\Panel\FiltrosPanel;
use App\Services\Seleccion\ImportadorPuestos;
use App\Services\Seleccion\PuestoService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class PuestoController extends Controller
{
    public function __construct(private readonly PuestoService $puestos) {}

    /**
     * Puestos convocados en el proceso, agrupados por su unidad de
     * organización (los que no tienen unidad, al final).
     */
    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::PuestosVer->value);

        $proceso = FiltrosPanel::proceso($request);
        $busqueda = FiltrosPanel::busqueda($request);
        $estado = FiltrosPanel::estado($request);
        $unidad = FiltrosPanel::id($request, 'unidad');

        /** @var Collection<int, Puesto> $puestos */
        $puestos = $proceso === null ? new Collection : Puesto::query()
            ->delProceso($proceso->id_pro)
            ->with('unidad')
            ->withCount('inscripciones')
            ->when($unidad !== null, fn (Builder $consulta) => $consulta->deLaUnidad($unidad))
            ->when($estado !== null, fn (Builder $consulta) => $consulta->where('estado_pue', $estado))
            ->when($busqueda !== '', fn (Builder $consulta) => $consulta->where(function (Builder $donde) use ($busqueda): void {
                $donde->where('codigo_pue', 'like', "%{$busqueda}%")
                    ->orWhere('nombre_pue', 'like', '%'.mb_strtoupper($busqueda).'%');
            }))
            ->get();

        return Inertia::render('seleccion/puestos', [
            'filtros' => [
                'q' => $busqueda,
                'estado' => $estado?->clave(),
                'unidad' => $unidad === null ? null : (string) $unidad,
                'proceso' => $proceso?->codigo_pro,
            ],
            'procesos' => FiltrosPanel::opcionesDeProceso(),
            'grupos' => $this->grupos($puestos, $proceso),
            'resumen' => [
                'puestos' => $puestos->count(),
                'inscritos' => (int) $puestos->sum('inscripciones_count'),
            ],
            'unidadesDelProceso' => $proceso === null ? [] : FiltrosPanel::opcionesDeUnidad($proceso, 'puestos'),
            'unidades' => Unidad::query()->orderBy('nombre_uni')->get(['id_uni', 'nombre_uni'])
                ->map(fn (Unidad $unidad): array => ['valor' => (string) $unidad->id_uni, 'etiqueta' => $unidad->nombre_uni])
                ->all(),
            'ultimaCarga' => $proceso === null ? null : $this->ultimaCarga($proceso),
            'permisos' => [
                'crear' => Gate::allows(Permiso::PuestosCrear->value),
                'modificar' => Gate::allows(Permiso::PuestosEditar->value),
                'estado' => Gate::allows(Permiso::PuestosEditar->value),
                'eliminar' => Gate::allows(Permiso::PuestosEliminar->value),
                'importar' => Gate::allows(Permiso::PuestosImportar->value),
            ],
            'rutas' => [
                'indice' => route('seleccion.puestos'),
                'guardar' => route('seleccion.puestos.store'),
                'importar' => route('seleccion.puestos.importar'),
            ],
        ]);
    }

    public function store(PuestoRequest $request): RedirectResponse
    {
        $this->puestos->guardar($request->datos());

        return $this->avisar('El puesto fue registrado.');
    }

    public function update(PuestoRequest $request, Puesto $puesto): RedirectResponse
    {
        $this->puestos->guardar($request->datos(), $puesto);

        return $this->avisar('El puesto fue guardado.');
    }

    public function estado(Puesto $puesto): RedirectResponse
    {
        Gate::authorize(Permiso::PuestosEditar->value);

        $this->puestos->alternarEstado($puesto);

        return $this->avisar($puesto->estaHabilitado() ? 'El puesto fue habilitado.' : 'El puesto fue deshabilitado.');
    }

    public function destroy(Puesto $puesto): RedirectResponse
    {
        Gate::authorize(Permiso::PuestosEliminar->value);

        try {
            $this->puestos->eliminar($puesto);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('El puesto fue eliminado.');
    }

    /**
     * Lee el listado de postulantes y agrupa las columnas «CÓDIGO DE PUESTO»,
     * «PUESTO» y, si viene, «UNIDAD DE ORGANIZACIÓN». Responde el resumen de
     * la carga; si el archivo tiene observaciones no se aplica nada.
     */
    public function importar(ImportarAnexoRequest $request, ImportadorPuestos $importador): JsonResponse
    {
        $archivo = $request->archivo();

        try {
            $resultado = $importador->importar(
                $request->proceso(),
                $archivo->getRealPath(),
                $archivo->getClientOriginalName(),
                $request->user(),
            );
        } catch (RuntimeException $error) {
            throw ValidationException::withMessages(['archivo' => $error->getMessage()]);
        }

        return response()->json($resultado->toArray() + ['mensaje' => $resultado->mensaje('puesto(s)')]);
    }

    /**
     * Una sola clave de orden concatenada: sortBy con varias closures las
     * trata como comparadores y no ordena.
     *
     * @param  Collection<int, Puesto>  $puestos
     * @return list<array<string, mixed>>
     */
    private function grupos(Collection $puestos, ?Proceso $proceso): array
    {
        $verInscritos = Gate::allows(Permiso::InscripcionesVer->value);

        return array_values($puestos
            ->sortBy(fn (Puesto $puesto): string => ($puesto->unidad === null ? '1' : '0'.$puesto->unidad->nombre_uni)
                .'|'.$puesto->nombre_pue.'|'.$puesto->codigo_pue)
            ->groupBy(fn (Puesto $puesto): string => $puesto->unidad->nombre_uni ?? '')
            ->map(fn (Collection $grupo, string $nombre): array => [
                'unidad' => $nombre === '' ? null : $nombre,
                'inscritos' => (int) $grupo->sum('inscripciones_count'),
                'puestos' => $grupo->map(fn (Puesto $puesto): array => [
                    'id' => $puesto->id_pue,
                    'nombre' => $puesto->nombre_pue,
                    'codigo' => $puesto->codigo_pue,
                    'unidad' => $puesto->id_uni === null ? null : (string) $puesto->id_uni,
                    'inscritos' => (int) $puesto->inscripciones_count,
                    'estado' => $puesto->estado()->clave(),
                    'enlaces' => [
                        'inscripciones' => $verInscritos && $proceso !== null
                            ? route('seleccion.inscripciones', ['proceso' => $proceso->codigo_pro, 'puesto' => $puesto->id_pue])
                            : null,
                    ],
                    'rutas' => [
                        'actualizar' => route('seleccion.puestos.update', $puesto),
                        'estado' => route('seleccion.puestos.estado', $puesto),
                        'eliminar' => route('seleccion.puestos.destroy', $puesto),
                    ],
                ])->values()->all(),
            ])
            ->all());
    }

    /**
     * @return ?array{archivo: string, fecha: string, usuario: ?string}
     */
    private function ultimaCarga(Proceso $proceso): ?array
    {
        $carga = Importacion::query()
            ->where('id_pro', $proceso->id_pro)
            ->whereIn('tipo_imp', [TipoImportacion::Puestos, TipoImportacion::Inscripciones])
            ->where('aplicada_imp', true)
            ->with('usuario')
            ->latest('id_imp')
            ->first();

        return $carga === null ? null : [
            'archivo' => $carga->archivo_imp,
            'fecha' => $carga->created_at->format('d/m/Y H:i'),
            'usuario' => $carga->usuario?->nombre_usu,
        ];
    }
}
