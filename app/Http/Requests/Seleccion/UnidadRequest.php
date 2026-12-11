<?php

namespace App\Http\Requests\Seleccion;

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Unidad;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Unidad de organización tal como figura en el cuadro de puestos de la
 * convocatoria.
 */
class UnidadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows($this->unidad() === null ? Permiso::UnidadesCrear->value : Permiso::UnidadesEditar->value);
    }

    /**
     * El nombre se normaliza antes de validar, para que la regla de unicidad
     * compare lo mismo que se va a guardar.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['nombre' => Unidad::normalizarNombre($this->string('nombre')->value())]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'nombre' => [
                'required', 'string', 'max:150',
                Rule::unique('tbl_unidad', 'nombre_uni')->ignore($this->unidad()?->id_uni, 'id_uni')->whereNull('deleted_at'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.unique' => 'Ya existe una unidad de organización con ese nombre.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function datos(): array
    {
        return [
            'nombre_uni' => $this->string('nombre')->value(),
            ...($this->unidad() === null ? ['estado_uni' => EstadoRegistro::Habilitado] : []),
        ];
    }

    private function unidad(): ?Unidad
    {
        $unidad = $this->route('unidad');

        return $unidad instanceof Unidad ? $unidad : null;
    }
}
