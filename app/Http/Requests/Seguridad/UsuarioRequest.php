<?php

namespace App\Http\Requests\Seguridad;

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Usuario;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Cuenta de acceso. Al editarla, la contraseña en blanco deja la que tiene;
 * el estado no se cambia aquí sino desde la acción de la fila.
 */
class UsuarioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows($this->usuario() === null ? Permiso::UsuariosCrear->value : Permiso::UsuariosEditar->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:150'],
            'correo' => [
                'required', 'email', 'max:150',
                Rule::unique('tbl_usuario', 'usuario_usu')->ignore($this->usuario()?->id_usu, 'id_usu'),
            ],
            'rol' => ['required', 'integer', Rule::exists('tbl_rol', 'id_rol')->whereNull('deleted_at')],
            'clave' => [$this->usuario() === null ? 'required' : 'nullable', 'string', Password::defaults(), 'confirmed'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'nombre' => 'nombre',
            'correo' => 'correo',
            'rol' => 'rol',
            'clave' => 'contraseña',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'correo.unique' => 'Ya hay una cuenta con ese correo.',
            'clave.confirmed' => 'Las contraseñas no coinciden.',
        ];
    }

    /**
     * @return array{id_rol: int, nombre_usu: string, usuario_usu: string, estado_usu: EstadoRegistro, clave_usu: ?string}
     */
    public function datos(): array
    {
        return [
            'id_rol' => $this->integer('rol'),
            'nombre_usu' => trim($this->string('nombre')->value()),
            'usuario_usu' => Str::of($this->string('correo')->value())->trim()->lower()->value(),
            'estado_usu' => $this->usuario()->estado_usu ?? EstadoRegistro::Habilitado,
            'clave_usu' => $this->filled('clave') ? $this->string('clave')->value() : null,
        ];
    }

    private function usuario(): ?Usuario
    {
        $usuario = $this->route('usuario');

        return $usuario instanceof Usuario ? $usuario : null;
    }
}
