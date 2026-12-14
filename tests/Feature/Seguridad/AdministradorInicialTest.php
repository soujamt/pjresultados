<?php

use App\Models\Usuario;
use Database\Seeders\RolSeeder;
use Database\Seeders\UsuarioSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->seed(RolSeeder::class);
    config(['app.administrador.usuario' => 'admin@pj.gob.pe']);
});

function administradorInicial(): ?Usuario
{
    return Usuario::where('usuario_usu', 'admin@pj.gob.pe')->first();
}

it('siembra la clave de ejemplo fuera de produccion si no se define ADMIN_CLAVE', function () {
    config(['app.administrador.clave' => null]);

    app(UsuarioSeeder::class)->run();

    expect(Hash::check(UsuarioSeeder::CLAVE_DE_EJEMPLO, administradorInicial()->clave_usu))->toBeTrue();
});

it('no siembra la cuenta en produccion sin una clave propia', function (?string $clave) {
    app()->detectEnvironment(fn () => 'production');
    config(['app.administrador.clave' => $clave]);

    expect(fn () => app(UsuarioSeeder::class)->run())
        ->toThrow(RuntimeException::class, 'Define ADMIN_CLAVE');

    expect(administradorInicial())->toBeNull();
})->with([
    'sin ADMIN_CLAVE' => [null],
    'con ADMIN_CLAVE vacia' => [''],
    'con la clave de ejemplo' => [UsuarioSeeder::CLAVE_DE_EJEMPLO],
]);

it('siembra en produccion la clave de ADMIN_CLAVE', function () {
    app()->detectEnvironment(fn () => 'production');
    config(['app.administrador.clave' => 'Clave-Propia-2026']);

    app(UsuarioSeeder::class)->run();

    expect(Hash::check('Clave-Propia-2026', administradorInicial()->clave_usu))->toBeTrue();
});
