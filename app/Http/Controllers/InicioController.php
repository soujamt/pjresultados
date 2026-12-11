<?php

namespace App\Http\Controllers;

use App\Enums\Permiso;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Unidad;
use App\Services\Evaluacion\ExamenService;
use App\Services\Seleccion\ProcesoService;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class InicioController extends Controller
{
    /**
     * Resumen del proceso vigente (el habilitado más reciente): sus cifras,
     * la evaluación técnica y cuánto falta para publicar los resultados.
     */
    public function __invoke(ProcesoService $procesos, ExamenService $examenes): Response
    {
        $proceso = $procesos->vigente();

        return Inertia::render('inicio', [
            'proceso' => $proceso === null ? null : $this->proceso($proceso),
            'totales' => $proceso === null ? null : $this->totales($proceso, $examenes),
            'enlaces' => $this->enlaces($proceso),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function proceso(Proceso $proceso): array
    {
        $fecha = $proceso->fecha_evaluacion_pro;

        return [
            'codigo' => $proceso->codigo_pro,
            'nombre' => $proceso->nombre_pro,
            'entidad' => $proceso->entidad_pro,
            'regimen' => $proceso->regimen_pro,
            'fechaEvaluacion' => $fecha?->translatedFormat('l j \d\e F \d\e Y'),
            'diasParaEvaluacion' => $fecha === null ? null : (int) today()->diffInDays($fecha->copy()->startOfDay(), false),
            'horaEvaluacion' => $proceso->hora_evaluacion_pro,
            'lugarEvaluacion' => $proceso->lugar_evaluacion_pro,
            'publicacionCompleta' => $proceso->publicacionCompleta(),
        ];
    }

    /**
     * @return array{unidades: int, puestos: int, inscritos: int, examenes: int, nombreDistinto: int}
     */
    private function totales(Proceso $proceso, ExamenService $examenes): array
    {
        $resumen = $examenes->resumen($proceso);

        return [
            'unidades' => Unidad::query()
                ->whereHas('puestos', fn ($consulta) => $consulta->where('id_pro', $proceso->id_pro))
                ->count(),
            'puestos' => Puesto::query()->delProceso($proceso->id_pro)->count(),
            'inscritos' => $resumen['inscritos'],
            'examenes' => $resumen['con_examen'],
            'nombreDistinto' => $resumen['nombre_distinto'],
        ];
    }

    /**
     * Enlaces a las pantallas, ya con el proceso elegido. Sin permiso el
     * enlace es null y la tarjeta no lo ofrece.
     *
     * @return array<string, ?string>
     */
    private function enlaces(?Proceso $proceso): array
    {
        $conProceso = $proceso === null ? [] : ['proceso' => $proceso->codigo_pro];

        $pantallas = [
            'procesos' => ['seleccion.procesos', Permiso::ProcesosVer, []],
            'unidades' => ['seleccion.unidades', Permiso::UnidadesVer, $conProceso],
            'puestos' => ['seleccion.puestos', Permiso::PuestosVer, $conProceso],
            'inscripciones' => ['seleccion.inscripciones', Permiso::InscripcionesVer, $conProceso],
            'examenes' => ['evaluacion.examenes', Permiso::ExamenesVer, $conProceso],
            'resultados' => ['evaluacion.resultados', Permiso::ResultadosVer, $conProceso],
        ];

        return array_map(
            fn (array $pantalla): ?string => Gate::allows($pantalla[1]->value) ? route($pantalla[0], $pantalla[2]) : null,
            $pantallas,
        );
    }
}
