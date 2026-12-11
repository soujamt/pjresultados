<?php

namespace App\Http\Requests\Evaluacion;

use App\Enums\ComiteSeleccion;
use App\Enums\Permiso;
use App\Models\Proceso;
use App\Services\Evaluacion\ResultadoService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Datos del pie del Anexo 07: el puntaje mínimo para ser apto, hasta cuándo y
 * a qué correo envían sus documentos los aptos, y quién y cuándo publica.
 */
class PublicacionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows(Permiso::ResultadosGenerar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /* Con las 30 preguntas correctas: 20 × 0,3 = 6. */
        $puntajeMaximo = ResultadoService::ESCALA * ResultadoService::PESO;

        return [
            'proceso' => ['required', 'string', Rule::exists('tbl_proceso', 'codigo_pro')->whereNull('deleted_at')],
            'puntajeMinimo' => ['required', 'numeric', 'decimal:0,2', 'gt:0', "lte:{$puntajeMaximo}"],
            'fechaLimite' => ['required', 'date'],
            'correo' => ['required', 'email', 'max:150'],
            'fechaResultados' => ['required', 'date'],
            'ciudad' => ['required', 'string', 'max:60'],
            'comite' => ['required', Rule::enum(ComiteSeleccion::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'puntajeMinimo' => 'puntaje mínimo',
            'fechaLimite' => 'fecha límite',
            'correo' => 'correo',
            'fechaResultados' => 'fecha de publicación',
            'ciudad' => 'ciudad',
            'comite' => 'comité',
        ];
    }

    public function proceso(): Proceso
    {
        return Proceso::query()->where('codigo_pro', $this->string('proceso')->value())->firstOrFail();
    }

    /**
     * @return array{puntaje_minimo_pro: string, fecha_limite_documentos_pro: string, correo_documentos_pro: string, fecha_resultados_pro: string, ciudad_resultados_pro: string, comite_pro: string}
     */
    public function datos(): array
    {
        return [
            'puntaje_minimo_pro' => $this->string('puntajeMinimo')->value(),
            'fecha_limite_documentos_pro' => $this->string('fechaLimite')->value(),
            'correo_documentos_pro' => mb_strtolower(trim($this->string('correo')->value())),
            'fecha_resultados_pro' => $this->string('fechaResultados')->value(),
            'ciudad_resultados_pro' => trim($this->string('ciudad')->value()),
            'comite_pro' => $this->string('comite')->value(),
        ];
    }
}
