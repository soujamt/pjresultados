<?php

namespace App\Http\Controllers\Evaluacion;

use App\Enums\ComiteSeleccion;
use App\Enums\CondicionResultado;
use App\Enums\Permiso;
use App\Http\Controllers\Controller;
use App\Http\Requests\Evaluacion\DescalificacionRequest;
use App\Http\Requests\Evaluacion\PublicacionRequest;
use App\Models\Descalificacion;
use App\Models\Examen;
use App\Models\Inscripcion;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Services\Evaluacion\FilaDeResultado;
use App\Services\Evaluacion\ResultadoDePuesto;
use App\Services\Evaluacion\ResultadoService;
use App\Services\Panel\FiltrosPanel;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Resultados de la evaluación técnica por puesto, en el formato del Anexo 07.
 * Se calculan al momento con los exámenes cargados; aquí se registran las
 * descalificaciones y los datos del pie, y se descarga el PDF o el Excel.
 */
class ResultadoController extends Controller
{
    public function __construct(private readonly ResultadoService $resultados) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permiso::ResultadosVer->value);

        $proceso = FiltrosPanel::proceso($request);
        $unidad = FiltrosPanel::id($request, 'unidad');
        $puesto = FiltrosPanel::id($request, 'puesto');
        $porPuesto = $proceso === null ? [] : $this->resultados->porPuesto($proceso, $unidad, $puesto);
        $puedeExportar = Gate::allows(Permiso::ResultadosExportar->value);
        $puedeDescargar = $puedeExportar && $proceso !== null && $proceso->publicacionCompleta() && $porPuesto !== [];
        $elegido = $puesto !== null ? ($porPuesto[0] ?? null) : null;

        $parametros = $proceso === null ? [] : array_filter([
            'proceso' => $proceso->codigo_pro,
            'unidad' => $unidad,
            'puesto' => $puesto,
        ], fn (string|int|null $valor): bool => $valor !== null);

        return Inertia::render('evaluacion/resultados', [
            'filtros' => [
                'unidad' => $unidad === null ? null : (string) $unidad,
                'puesto' => $puesto === null ? null : (string) $puesto,
                'proceso' => $proceso?->codigo_pro,
            ],
            'procesos' => FiltrosPanel::opcionesDeProceso(),
            'unidades' => $proceso === null ? [] : FiltrosPanel::opcionesDeUnidad($proceso, 'puestos'),
            'puestos' => $proceso === null ? [] : FiltrosPanel::opcionesDePuesto($proceso, $unidad),
            'publicacion' => $proceso === null ? null : $this->datosDePublicacion($proceso),
            'hayExamenes' => $proceso !== null && Examen::query()->delProceso($proceso->id_pro)->exists(),
            'totales' => [
                'inscritos' => $this->sumar($porPuesto, fn (ResultadoDePuesto $delPuesto): int => $delPuesto->inscritos()),
                'aptos' => $this->sumar($porPuesto, fn (ResultadoDePuesto $delPuesto): int => $delPuesto->aptos()),
                'desaprobados' => $this->sumar($porPuesto, fn (ResultadoDePuesto $delPuesto): int => $delPuesto->desaprobados()),
                'ausentes' => $this->sumar($porPuesto, fn (ResultadoDePuesto $delPuesto): int => $delPuesto->ausentes()),
                'descalificados' => $this->sumar($porPuesto, fn (ResultadoDePuesto $delPuesto): int => $delPuesto->descalificados()),
            ],
            'resumen' => $elegido !== null ? [] : array_map(fn (ResultadoDePuesto $delPuesto): array => [
                'id' => $delPuesto->puesto->id_pue,
                'nombre' => $delPuesto->puesto->nombre_pue,
                'codigo' => $delPuesto->puesto->codigo_pue,
                'unidad' => $delPuesto->puesto->unidad?->nombre_uni,
                'inscritos' => $delPuesto->inscritos(),
                'aptos' => $delPuesto->aptos(),
                'noAptos' => $delPuesto->inscritos() - $delPuesto->aptos(),
                'ausentes' => $delPuesto->ausentes(),
                'descalificados' => $delPuesto->descalificados(),
                'pdf' => $puedeDescargar
                    ? $this->opcionesPdf(['proceso' => $proceso->codigo_pro, 'puesto' => $delPuesto->puesto->id_pue])
                    : null,
            ], $porPuesto),
            'elegido' => $elegido === null ? null : $this->ordenDeMerito($elegido),
            'descargas' => $puedeDescargar ? [
                'pdf' => $this->opcionesPdf($parametros),
                // Con un solo puesto las dos formas del Excel son la misma hoja.
                'excel' => count($porPuesto) > 1
                    ? $this->opcionesExcel($parametros)
                    : [['etiqueta' => 'Excel', 'descripcion' => null, 'url' => route('evaluacion.resultados.descargar', $parametros + ['formato' => 'excel'])]],
                'puestos' => count($porPuesto),
            ] : null,
            'comites' => array_map(fn (ComiteSeleccion $comite): array => [
                'valor' => $comite->value,
                'etiqueta' => $comite->etiqueta(),
            ], ComiteSeleccion::cases()),
            'motivos' => Descalificacion::MOTIVOS,
            'otroMotivo' => DescalificacionRequest::OTRO_MOTIVO,
            'permisos' => [
                'generar' => Gate::allows(Permiso::ResultadosGenerar->value),
                'exportar' => $puedeExportar,
            ],
            'rutas' => [
                'indice' => route('evaluacion.resultados'),
                'publicacion' => route('evaluacion.resultados.publicacion'),
            ],
        ]);
    }

    public function publicacion(PublicacionRequest $request): RedirectResponse
    {
        $this->resultados->guardarPublicacion($request->proceso(), $request->datos());

        return $this->avisar('Se guardaron los datos de la publicación.');
    }

    public function descalificar(DescalificacionRequest $request, Inscripcion $inscripcion): RedirectResponse
    {
        $this->resultados->descalificar($inscripcion, $request->motivo(), $request->user());

        return $this->avisar("{$inscripcion->apellidos_nombres_ins} quedó descalificado/a.");
    }

    public function quitarDescalificacion(Inscripcion $inscripcion): RedirectResponse
    {
        Gate::authorize(Permiso::ResultadosGenerar->value);

        $this->resultados->quitarDescalificacion($inscripcion);

        return $this->avisar("Se quitó la descalificación de {$inscripcion->apellidos_nombres_ins}.");
    }

    /**
     * El puesto elegido con sus filas tal como se publicarán.
     *
     * @return array<string, mixed>
     */
    private function ordenDeMerito(ResultadoDePuesto $delPuesto): array
    {
        return [
            'puesto' => [
                'id' => $delPuesto->puesto->id_pue,
                'nombre' => $delPuesto->puesto->nombre_pue,
                'codigo' => $delPuesto->puesto->codigo_pue,
                'unidad' => $delPuesto->puesto->unidad?->nombre_uni,
            ],
            'filas' => array_map(fn (FilaDeResultado $fila): array => [
                'id' => $fila->inscripcion->id_ins,
                'numero' => $fila->numero,
                'documento' => $fila->inscripcion->documento_ins,
                'nombre' => $fila->inscripcion->apellidos_nombres_ins,
                'nota' => $fila->nota,
                'notaParcial' => $fila->notaParcialTexto(),
                'puntaje' => $fila->puntajeTexto(),
                'apto' => $fila->condicion === CondicionResultado::Apto,
                'condicion' => $fila->condicion->etiqueta(),
                'observacion' => $fila->observacion,
                'descalificado' => $fila->descalificado,
                'rutas' => [
                    'descalificar' => route('evaluacion.resultados.descalificar', $fila->inscripcion->id_ins),
                    'quitar' => route('evaluacion.resultados.quitar', $fila->inscripcion->id_ins),
                ],
            ], $delPuesto->filas),
        ];
    }

    /**
     * Datos del pie del Anexo 07, listos para el formulario.
     *
     * @return array{completa: bool, datos: array{puntajeMinimo: string, fechaLimite: ?string, correo: string, fechaResultados: ?string, ciudad: string, comite: string}}
     */
    private function datosDePublicacion(Proceso $proceso): array
    {
        return [
            'completa' => $proceso->publicacionCompleta(),
            'datos' => [
                'puntajeMinimo' => rtrim(rtrim($proceso->puntaje_minimo_pro, '0'), '.'),
                'fechaLimite' => $proceso->fecha_limite_documentos_pro?->toDateString(),
                'correo' => $proceso->correo_documentos_pro ?? '',
                'fechaResultados' => $proceso->fecha_resultados_pro?->toDateString(),
                'ciudad' => $proceso->ciudad_resultados_pro,
                'comite' => $proceso->comite_pro->value ?? '',
            ],
        ];
    }

    /**
     * Las dos formas del PDF: la fila de títulos solo al inicio de cada tabla o en cada página.
     *
     * @param  array<string, string|int>  $parametros
     * @return list<array{etiqueta: string, descripcion: string, url: string}>
     */
    private function opcionesPdf(array $parametros): array
    {
        return [
            [
                'etiqueta' => 'Títulos solo al inicio',
                'descripcion' => 'Si la tabla sigue en otra página, continúan solo las filas.',
                'url' => route('evaluacion.resultados.descargar', $parametros + ['formato' => 'pdf', 'repetir_titulos' => 0]),
            ],
            [
                'etiqueta' => 'Títulos en cada página',
                'descripcion' => 'La fila de títulos se repite en cada página por la que sigue la tabla.',
                'url' => route('evaluacion.resultados.descargar', $parametros + ['formato' => 'pdf', 'repetir_titulos' => 1]),
            ],
        ];
    }

    /**
     * Las dos formas del Excel: todos los puestos en una hoja o cada puesto en la suya.
     *
     * @param  array<string, string|int>  $parametros
     * @return list<array{etiqueta: string, descripcion: string, url: string}>
     */
    private function opcionesExcel(array $parametros): array
    {
        return [
            [
                'etiqueta' => 'Todo en una hoja',
                'descripcion' => 'Los puestos uno tras otro, con la cabecera una sola vez y el cierre al final.',
                'url' => route('evaluacion.resultados.descargar', $parametros + ['formato' => 'excel', 'hoja_por_puesto' => 0]),
            ],
            [
                'etiqueta' => 'Una hoja por puesto',
                'descripcion' => 'Cada puesto en su propia hoja, con su cabecera y su cierre.',
                'url' => route('evaluacion.resultados.descargar', $parametros + ['formato' => 'excel', 'hoja_por_puesto' => 1]),
            ],
        ];
    }

    /**
     * @param  list<ResultadoDePuesto>  $porPuesto
     * @param  callable(ResultadoDePuesto): int  $cifra
     */
    private function sumar(array $porPuesto, callable $cifra): int
    {
        return array_sum(array_map($cifra, $porPuesto));
    }
}
