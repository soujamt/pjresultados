<?php

namespace App\Http\Controllers\Evaluacion;

use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Evaluacion\ArchivoLectoraRequest;
use App\Models\Examen;
use App\Models\Importacion;
use App\Models\Inscripcion;
use App\Models\Proceso;
use App\Services\Evaluacion\ExamenService;
use App\Services\Evaluacion\ImportadorExamenes;
use App\Services\Panel\FiltrosPanel;
use App\Services\Panel\PaginadoPanel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

/**
 * Carga de las hojas calificadas por la lectora óptica y verificación de que
 * cada inscrito tenga la suya.
 */
class ExamenController extends Controller
{
    /** Filas por página: el listado se revisa de corrido contra las hojas físicas. */
    private const POR_PAGINA = 50;

    /** Filtros de la verificación: con hoja, sin hoja o con otro nombre en la hoja. */
    private const ESTADOS = [ExamenService::CON_EXAMEN, ExamenService::SIN_EXAMEN, ExamenService::NOMBRE_DISTINTO];

    public function __construct(private readonly ExamenService $examenes) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::ExamenesVer->value);

        $proceso = FiltrosPanel::proceso($request);
        $busqueda = FiltrosPanel::busqueda($request);
        $unidad = FiltrosPanel::id($request, 'unidad');
        $puesto = FiltrosPanel::id($request, 'puesto');
        $estado = in_array($request->query('estado'), self::ESTADOS, true) ? (string) $request->query('estado') : '';

        $consulta = $this->examenes->consulta([
            'proceso' => $proceso?->id_pro,
            'unidad' => $unidad,
            'puesto' => $puesto,
            'busqueda' => $busqueda,
            'estado' => $estado,
        ]);

        return Inertia::render('evaluacion/examenes', [
            'filtros' => [
                'q' => $busqueda,
                'unidad' => $unidad === null ? null : (string) $unidad,
                'puesto' => $puesto === null ? null : (string) $puesto,
                'estado' => $estado === '' ? null : $estado,
                'proceso' => $proceso?->codigo_pro,
            ],
            'procesos' => FiltrosPanel::opcionesDeProceso(),
            'unidades' => $proceso === null ? [] : FiltrosPanel::opcionesDeUnidad($proceso, 'inscripciones'),
            'puestos' => $proceso === null ? [] : FiltrosPanel::opcionesDePuesto($proceso, $unidad),
            'resumen' => $proceso === null ? null : $this->examenes->resumen($proceso, $unidad, $puesto),
            'examenesDelProceso' => $proceso === null ? 0 : Examen::query()->delProceso($proceso->id_pro)->count(),
            'cargas' => $proceso === null ? [] : $this->examenes->cargas($proceso)
                ->map(fn (Importacion $carga): array => [
                    'id' => $carga->id_imp,
                    'archivo' => $carga->archivo_imp,
                    'fecha' => $carga->created_at->format('d/m/Y H:i'),
                    'usuario' => $carga->usuario->nombre_usu ?? 'Consola',
                    'hojas' => (int) $carga->filas_imp,
                    'aplicada' => (bool) $carga->aplicada_imp,
                    'nuevas' => (int) $carga->creados_imp,
                    'actualizadas' => (int) $carga->actualizados_imp,
                    'observaciones' => count($carga->errores_imp ?? []),
                ])->values()->all(),
            'inscripciones' => PaginadoPanel::de($consulta, fn (Inscripcion $inscripcion): array => [
                'id' => $inscripcion->id_ins,
                'nombre' => $inscripcion->apellidos_nombres_ins,
                'documento' => $inscripcion->documento_ins,
                'puesto' => [
                    'codigo' => $inscripcion->puesto->codigo_pue,
                    'nombre' => $inscripcion->puesto->nombre_pue,
                ],
                'unidad' => $inscripcion->puesto->unidad?->nombre_uni,
                'examen' => $inscripcion->examen === null ? null : [
                    'puntaje' => $inscripcion->examen->puntaje(),
                    'aciertos' => $inscripcion->examen->aciertos_exa,
                    'errores' => $inscripcion->examen->errores_exa,
                    'blancos' => $inscripcion->examen->blancos_exa,
                    'dobles' => $inscripcion->examen->dobles_exa,
                    'nombreEnHoja' => $inscripcion->examen->nombre_coincide_exa ? null : $inscripcion->examen->apellidos_nombres_exa,
                    'hoja' => route('evaluacion.examenes.hoja', $inscripcion->examen),
                ],
            ], self::POR_PAGINA),
            'permisos' => [
                'importar' => Gate::allows(Permiso::ExamenesImportar->value),
                'vaciar' => Gate::allows(Permiso::ExamenesEliminar->value),
            ],
            'rutas' => [
                'indice' => route('evaluacion.examenes'),
                'revisar' => route('evaluacion.examenes.revisar'),
                'importar' => route('evaluacion.examenes.importar'),
                'vaciar' => route('evaluacion.examenes.vaciar'),
            ],
        ]);
    }

    /**
     * Revisa el archivo completo sin guardar nada y responde lo que pasaría
     * al importarlo: hojas válidas, observaciones, quiénes quedarían sin
     * examen y quiénes traen otro nombre en la hoja.
     */
    public function revisar(ArchivoLectoraRequest $request, ImportadorExamenes $importador): JsonResponse
    {
        $proceso = $request->proceso();
        $archivo = $request->archivo();

        try {
            $analisis = $importador->analizar($proceso, $archivo->getRealPath());
        } catch (RuntimeException $error) {
            throw ValidationException::withMessages(['archivo' => $error->getMessage()]);
        }

        $cargaAnterior = $this->examenes->cargaDelMismoArchivo($proceso, $archivo->getRealPath());

        return response()->json($analisis->resumen() + [
            'archivo' => $archivo->getClientOriginalName(),
            'cargado_antes' => $cargaAnterior?->created_at?->format('d/m/Y \a \l\a\s H:i'),
        ]);
    }

    public function importar(ArchivoLectoraRequest $request, ImportadorExamenes $importador): JsonResponse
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

        return response()->json($resultado->toArray() + ['mensaje' => $resultado->mensaje('examen(es)')]);
    }

    /**
     * Borra todas las hojas del proceso, por ejemplo las de una prueba de la
     * lectora antes del examen real.
     */
    public function vaciar(Request $request): RedirectResponse
    {
        Gate::authorize(Permiso::ExamenesEliminar->value);

        $datos = $request->validate([
            'proceso' => ['required', 'string', Rule::exists('tbl_proceso', 'codigo_pro')->whereNull('deleted_at')],
        ]);

        $proceso = Proceso::query()->where('codigo_pro', $datos['proceso'])->firstOrFail();
        $borrados = $this->examenes->vaciar($proceso);

        return $this->avisar("Se borraron {$borrados} examen(es) del proceso {$proceso->codigo_pro}.");
    }

    /**
     * La hoja de respuestas de un postulante, para verla en un panel.
     */
    public function hoja(Examen $examen): JsonResponse
    {
        Gate::authorize(Permiso::ExamenesVer->value);

        $examen->load(['inscripcion.puesto', 'importacion.usuario']);

        return response()->json([
            'nombre' => $examen->inscripcion->apellidos_nombres_ins,
            'documento' => $examen->inscripcion->documento_ins,
            'puesto' => $examen->inscripcion->puesto->denominacion(),
            'nombreEnHoja' => $examen->nombre_coincide_exa ? null : $examen->apellidos_nombres_exa,
            'puntaje' => $examen->puntaje(),
            'aciertos' => $examen->aciertos_exa,
            'errores' => $examen->errores_exa,
            'blancos' => $examen->blancos_exa,
            'dobles' => $examen->dobles_exa,
            'respuestas' => array_values($examen->respuestas()),
            'carga' => $examen->importacion === null ? null : [
                'archivo' => $examen->importacion->archivo_imp,
                'fecha' => $examen->importacion->created_at->format('d/m/Y \a \l\a\s H:i'),
                'usuario' => $examen->importacion->usuario?->nombre_usu,
            ],
        ]);
    }
}
