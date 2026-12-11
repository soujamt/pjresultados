<?php

namespace App\Http\Requests\Seleccion;

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Proceso;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Datos de cabecera del Anexo 06-A de la convocatoria.
 */
class ProcesoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows($this->proceso() === null ? Permiso::ProcesosCrear->value : Permiso::ProcesosEditar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'codigo' => [
                'required', 'string', 'max:60',
                Rule::unique('tbl_proceso', 'codigo_pro')->ignore($this->proceso()?->id_pro, 'id_pro')->whereNull('deleted_at'),
            ],
            'nombre' => ['required', 'string', 'max:255'],
            'entidad' => ['required', 'string', 'max:150'],
            'regimen' => ['nullable', 'string', 'max:150'],
            'fechaEvaluacion' => ['nullable', 'date'],
            'horaEvaluacion' => ['nullable', 'string', 'max:60'],
            'lugarEvaluacion' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'codigo' => 'código',
            'regimen' => 'régimen laboral',
            'fechaEvaluacion' => 'fecha de la evaluación',
            'horaEvaluacion' => 'hora de la evaluación',
            'lugarEvaluacion' => 'lugar de la evaluación',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'codigo.unique' => 'Ya existe un proceso con ese código.',
        ];
    }

    /**
     * Columnas del proceso. Uno nuevo nace habilitado; el estado se cambia
     * desde la tabla.
     *
     * @return array<string, mixed>
     */
    public function datos(): array
    {
        $texto = fn (string $campo): ?string => blank($this->input($campo)) ? null : trim($this->string($campo)->value());

        return [
            'codigo_pro' => mb_strtoupper(trim($this->string('codigo')->value())),
            'nombre_pro' => trim($this->string('nombre')->value()),
            'entidad_pro' => trim($this->string('entidad')->value()),
            'regimen_pro' => $texto('regimen'),
            'fecha_evaluacion_pro' => $texto('fechaEvaluacion'),
            'hora_evaluacion_pro' => $texto('horaEvaluacion'),
            'lugar_evaluacion_pro' => $texto('lugarEvaluacion'),
            ...($this->proceso() === null ? ['estado_pro' => EstadoRegistro::Habilitado] : []),
        ];
    }

    private function proceso(): ?Proceso
    {
        $proceso = $this->route('proceso');

        return $proceso instanceof Proceso ? $proceso : null;
    }
}
