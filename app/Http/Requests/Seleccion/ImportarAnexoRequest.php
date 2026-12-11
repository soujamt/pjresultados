<?php

namespace App\Http\Requests\Seleccion;

use App\Enums\Permiso;
use App\Models\Proceso;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Excel del listado de postulantes (Anexo 06-A) que se sube en Puestos o en
 * Inscripciones, con el proceso al que va la carga.
 */
class ImportarAnexoRequest extends FormRequest
{
    public function authorize(): bool
    {
        $permiso = $this->routeIs('seleccion.puestos.importar') ? Permiso::PuestosImportar : Permiso::InscripcionesImportar;

        return Gate::allows($permiso->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'proceso' => ['required', 'string', Rule::exists('tbl_proceso', 'codigo_pro')->whereNull('deleted_at')],
            'archivo' => ['required', 'file', 'mimes:xlsx', 'max:10240'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'proceso.required' => 'Elige primero el proceso al que va la carga.',
            'proceso.exists' => 'El proceso elegido ya no existe. Actualiza la página.',
            'archivo.required' => 'Elige el archivo Excel del Anexo 06-A.',
            'archivo.mimes' => 'Sube el archivo en formato Excel (.xlsx).',
            'archivo.max' => 'El archivo no puede pesar más de 10 MB.',
        ];
    }

    public function proceso(): Proceso
    {
        return Proceso::query()->where('codigo_pro', $this->string('proceso')->value())->firstOrFail();
    }

    public function archivo(): UploadedFile
    {
        /** @var UploadedFile */
        return $this->file('archivo');
    }
}
