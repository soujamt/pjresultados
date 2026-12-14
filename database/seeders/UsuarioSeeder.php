<?php

namespace Database\Seeders;

use App\Enums\EstadoRegistro;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use RuntimeException;

class UsuarioSeeder extends Seeder
{
    /** Clave de la cuenta inicial cuando no se define ADMIN_CLAVE, solo fuera de produccion. */
    public const CLAVE_DE_EJEMPLO = 'admin1234';

    /**
     * Cuenta inicial del super administrador. El correo y la contrasena se
     * fijan con ADMIN_USUARIO y ADMIN_CLAVE. En produccion la clave de ejemplo
     * no se acepta: sembrarla dejaria entrar a cualquiera que lea la guia.
     */
    public function run(): void
    {
        $clave = config('app.administrador.clave') ?: self::CLAVE_DE_EJEMPLO;

        if (app()->isProduction() && $clave === self::CLAVE_DE_EJEMPLO) {
            throw new RuntimeException('Define ADMIN_CLAVE en el .env con una clave propia antes de sembrar la base en produccion.');
        }

        $idRol = Rol::where('es_super_rol', true)->value('id_rol');

        Usuario::firstOrCreate(
            ['usuario_usu' => config('app.administrador.usuario')],
            [
                'id_rol' => $idRol,
                'nombre_usu' => 'Administrador del sistema',
                'clave_usu' => $clave,
                'estado_usu' => EstadoRegistro::Habilitado,
            ],
        );
    }
}
