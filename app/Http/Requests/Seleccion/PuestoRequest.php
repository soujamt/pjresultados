<?php

namespace App\Http\Requests\Seleccion;

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Services\Seleccion\AnexoPostulantes;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Puesto convocado en un proceso. Uno nuevo llega con el código del proceso
 * de la pantalla; al editarlo, el proceso no cambia.
 */
class PuestoRequest extends FormRequest
{
    private ?int $idProceso = null;

    public function authorize(): bool
    {
        return Gate::allows($this->puesto() === null ? Permiso::PuestosCrear->value : Permiso::PuestosEditar->value);
    }

    /**
     * El código se normaliza antes de validar para que «00306_1» choque con
     * el «00306-1» que ya existe.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['codigo' => AnexoPostulantes::normalizarCodigo($this->string('codigo')->value())]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'proceso' => [
                Rule::requiredIf($this->puesto() === null), 'nullable', 'string',
                Rule::exists('tbl_proceso', 'codigo_pro')->whereNull('deleted_at'),
            ],
            'codigo' => [
                'required', 'string', 'max:20', 'regex:/^[0-9A-Za-z_\-]+$/',
                Rule::unique('tbl_puesto', 'codigo_pue')
                    ->where('id_pro', $this->idProceso())
                    ->ignore($this->puesto()?->id_pue, 'id_pue')
                    ->whereNull('deleted_at'),
            ],
            'nombre' => ['required', 'string', 'max:150'],
            'unidad' => ['nullable', 'integer', Rule::exists('tbl_unidad', 'id_uni')->whereNull('deleted_at')],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'codigo' => 'código',
            'nombre' => 'nombre del puesto',
            'unidad' => 'unidad de organización',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'proceso.required' => 'Elige primero el proceso al que pertenece el puesto.',
            'codigo.unique' => 'El proceso ya tiene un puesto con ese código.',
            'codigo.regex' => 'El código solo admite números, letras y guiones (por ejemplo 00340-1).',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function datos(): array
    {
        return [
            'id_pro' => $this->idProceso(),
            'id_uni' => $this->filled('unidad') ? $this->integer('unidad') : null,
            'codigo_pue' => $this->string('codigo')->value(),
            'nombre_pue' => mb_strtoupper(trim((string) preg_replace('/\s+/u', ' ', $this->string('nombre')->value()))),
            ...($this->puesto() === null ? ['estado_pue' => EstadoRegistro::Habilitado] : []),
        ];
    }

    private function idProceso(): ?int
    {
        return $this->idProceso ??= $this->puesto()->id_pro
            ?? Proceso::query()->where('codigo_pro', $this->string('proceso')->value())->value('id_pro');
    }

    private function puesto(): ?Puesto
    {
        $puesto = $this->route('puesto');

        return $puesto instanceof Puesto ? $puesto : null;
    }
}
