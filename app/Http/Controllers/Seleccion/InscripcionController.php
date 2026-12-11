<?php

namespace App\Http\Controllers\Seleccion;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Seleccion\ImportarAnexoRequest;
use App\Models\Inscripcion;
use App\Models\Puesto;
use App\Models\Unidad;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use App\Services\Seleccion\ImportadorInscripciones;
use App\Services\Seleccion\InscripcionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class InscripcionController extends Controller
{
    /** Filas por página: el listado se revisa de corrido contra el Anexo. */
    private const POR_PAGINA = 50;

    public function __construct(private readonly InscripcionService $inscripciones) {}

    /**
     * Postulantes que participan de la evaluación técnica, según el listado
     * del Anexo 06-A.
     */
    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::InscripcionesVer->value);

        $proceso = FiltrosPanel::proceso($request);
        $busqueda = FiltrosPanel::busqueda($request);
        $unidad = FiltrosPanel::id($request, 'unidad');
        $puesto = FiltrosPanel::id($request, 'puesto');

        $consulta = $this->inscripciones->consulta([
            'proceso' => $proceso?->id_pro,
            'unidad' => $unidad,
            'puesto' => $puesto,
            'busqueda' => $busqueda,
        ])->withExists(['examen', 'descalificacion']);

        $puedeEliminar = Gate::allows(Permiso::InscripcionesEliminar->value);

        return Inertia::render('seleccion/inscripciones', [
            'filtros' => [
                'q' => $busqueda,
                'unidad' => $unidad === null ? null : (string) $unidad,
                'puesto' => $puesto === null ? null : (string) $puesto,
                'proceso' => $proceso?->codigo_pro,
            ],
            'procesos' => FiltrosPanel::opcionesDeProceso(),
            'unidades' => $proceso === null ? [] : FiltrosPanel::opcionesDeUnidad($proceso, 'inscripciones'),
            'puestos' => $proceso === null ? [] : FiltrosPanel::opcionesDePuesto($proceso, $unidad),
            'inscripciones' => PaginadoPanel::de($consulta, fn (Inscripcion $inscripcion): array => [
                'id' => $inscripcion->id_ins,
                'nombre' => $inscripcion->apellidos_nombres_ins,
                'numero' => $inscripcion->numero_ins,
                'documento' => $inscripcion->documento_ins,
                'puesto' => [
                    'codigo' => $inscripcion->puesto->codigo_pue,
                    'nombre' => $inscripcion->puesto->nombre_pue,
                ],
                'unidad' => $inscripcion->puesto->unidad?->nombre_uni,
                'examen' => (bool) $inscripcion->getAttribute('examen_exists'),
                'descalificado' => (bool) $inscripcion->getAttribute('descalificacion_exists'),
                'rutas' => [
                    'eliminar' => $puedeEliminar ? route('seleccion.inscripciones.destroy', $inscripcion) : null,
                ],
            ], self::POR_PAGINA),
            'permisos' => [
                'importar' => Gate::allows(Permiso::InscripcionesImportar->value),
                'exportar' => Gate::allows(Permiso::InscripcionesExportar->value),
                'eliminar' => $puedeEliminar,
            ],
            'rutas' => [
                'indice' => route('seleccion.inscripciones'),
                'importar' => route('seleccion.inscripciones.importar'),
                // Lleva los filtros de la pantalla: el Excel sale con lo que se ve.
                'exportar' => $proceso === null ? null : route('seleccion.inscripciones.excel', array_filter([
                    'proceso' => $proceso->codigo_pro,
                    'unidad' => $unidad,
                    'puesto' => $puesto,
                    'q' => $busqueda,
                ], fn (mixed $valor): bool => $valor !== null && $valor !== '')),
            ],
        ]);
    }

    /**
     * Lee el listado de postulantes con su DNI. Si trae «PUESTO» y «UNIDAD DE
     * ORGANIZACIÓN», en la misma carga crea los puestos que falten.
     */
    public function importar(ImportarAnexoRequest $request, ImportadorInscripciones $importador): JsonResponse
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

        return response()->json($resultado->toArray() + ['mensaje' => $resultado->mensaje('inscrito(s)')]);
    }

    public function destroy(Inscripcion $inscripcion): RedirectResponse
    {
        Gate::authorize(Permiso::InscripcionesEliminar->value);

        try {
            $this->inscripciones->eliminar($inscripcion);
        } catch (RuntimeException $error) {
            return $this->avisar($error->getMessage(), 'error');
        }

        return $this->avisar('La inscripción fue eliminada.');
    }
}
