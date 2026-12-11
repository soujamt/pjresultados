<?php

namespace App\Http\Requests\Seguridad;

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Rol;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Rol con las acciones que pueden realizar sus usuarios. Del super
 * administrador solo se cambian el nombre y la descripción: su acceso total
 * no depende de la lista (RolService lo protege).
 */
class RolRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows($this->rol() === null ? Permiso::RolesCrear->value : Permiso::RolesEditar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'nombre' => [
                'required', 'string', 'max:60',
                Rule::unique('tbl_rol', 'nombre_rol')->ignore($this->rol()?->id_rol, 'id_rol')->whereNull('deleted_at'),
            ],
            'descripcion' => ['nullable', 'string', 'max:255'],
            'permisos' => ['array'],
            'permisos.*' => [Rule::in(Permiso::valores())],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'nombre' => 'nombre',
            'descripcion' => 'descripción',
            'permisos' => 'permisos',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.unique' => 'Ya existe un rol con ese nombre.',
            'permisos.*.in' => 'Uno de los permisos marcados no existe. Actualiza la página.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function datos(): array
    {
        /** @var list<string> $permisos */
        $permisos = array_values(array_filter((array) $this->input('permisos', []), 'is_string'));

        return [
            'nombre_rol' => trim($this->string('nombre')->value()),
            'descripcion_rol' => $this->filled('descripcion') ? trim($this->string('descripcion')->value()) : null,
            'permisos_rol' => $permisos,
            ...($this->rol() === null ? ['estado_rol' => EstadoRegistro::Habilitado] : []),
        ];
    }

    private function rol(): ?Rol
    {
        $rol = $this->route('rol');

        return $rol instanceof Rol ? $rol : null;
    }
}
