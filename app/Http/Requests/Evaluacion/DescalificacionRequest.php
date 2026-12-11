<?php

namespace App\Http\Requests\Evaluacion;

use App\Enums\Permiso;
use App\Models\Descalificacion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Motivo de una descalificación: uno de la lista o, con «otro», el que se
 * escriba tal como se publicará.
 */
class DescalificacionRequest extends FormRequest
{
    /** Motivo elegido cuando no es ninguno de la lista. */
    public const OTRO_MOTIVO = 'otro';

    public function authorize(): bool
    {
        return Gate::allows(Permiso::ResultadosGenerar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'motivo' => ['required', Rule::in([...Descalificacion::MOTIVOS, self::OTRO_MOTIVO])],
            'otroMotivo' => ['required_if:motivo,'.self::OTRO_MOTIVO, 'nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'motivo.required' => 'Elige el motivo de la descalificación.',
            'motivo.in' => 'Elige uno de los motivos de la lista.',
            'otroMotivo.required_if' => 'Escribe el motivo tal como se publicará.',
        ];
    }

    public function motivo(): string
    {
        return $this->input('motivo') === self::OTRO_MOTIVO
            ? trim($this->string('otroMotivo')->value())
            : $this->string('motivo')->value();
    }
}
