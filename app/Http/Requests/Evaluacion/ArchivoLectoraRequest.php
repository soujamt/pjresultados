<?php

namespace App\Http\Requests\Evaluacion;

use App\Enums\Permiso;
use App\Models\Proceso;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Archivo .txt que exporta la lectora óptica, con el proceso al que van las
 * hojas. Lo usan la revisión previa y la importación.
 */
class ArchivoLectoraRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows(Permiso::ExamenesImportar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'proceso' => ['required', 'string', Rule::exists('tbl_proceso', 'codigo_pro')->whereNull('deleted_at')],
            'archivo' => ['required', 'file', 'extensions:txt,csv', 'mimetypes:text/plain,text/csv,application/csv', 'max:5120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'proceso.required' => 'Elige primero el proceso al que pertenecen las hojas.',
            'proceso.exists' => 'El proceso elegido ya no existe. Actualiza la página.',
            'archivo.required' => 'Elige el archivo .txt que exportó la lectora óptica.',
            'archivo.extensions' => 'Sube el archivo de texto (.txt) que exporta la lectora.',
            'archivo.mimetypes' => 'El archivo no es de texto. Sube el .txt tal como lo exporta la lectora.',
            'archivo.max' => 'El archivo no puede pesar más de 5 MB.',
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
