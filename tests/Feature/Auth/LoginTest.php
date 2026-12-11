<?php

use App\Models\Usuario;
use Inertia\Testing\AssertableInertia as Assert;

it('muestra la pantalla de acceso a los visitantes', function () {
    $this->get(route('auth.login'))
        ->assertOk()
        ->assertSee('apple-touch-icon.png')
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->component('auth/acceder')
            ->where('anio', now()->year));
});

it('envia al inicio a quien ya inicio sesion', function () {
    $this->actingAs(Usuario::factory()->create())
        ->get(route('auth.login'))
        ->assertRedirect(route('inicio'));
});

it('inicia sesion con credenciales correctas', function () {
    $usuario = Usuario::factory()->superAdministrador()->create([
        'usuario_usu' => 'admin@pj.gob.pe',
        'clave_usu' => 'clave-correcta',
    ]);

    $this->post(route('auth.acceder'), ['usuario' => 'ADMIN@pj.gob.pe', 'clave' => 'clave-correcta'])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('inicio'));

    expect(auth()->id())->toBe($usuario->id_usu);
});

it('rechaza una contrasena incorrecta', function () {
    Usuario::factory()->create(['usuario_usu' => 'admin@pj.gob.pe', 'clave_usu' => 'clave-correcta']);

    $this->post(route('auth.acceder'), ['usuario' => 'admin@pj.gob.pe', 'clave' => 'otra-clave'])
        ->assertSessionHasErrors('usuario');

    expect(auth()->check())->toBeFalse();
});

it('no deja entrar a un usuario deshabilitado', function () {
    Usuario::factory()->deshabilitado()->create(['usuario_usu' => 'baja@pj.gob.pe', 'clave_usu' => 'clave-correcta']);

    $this->post(route('auth.acceder'), ['usuario' => 'baja@pj.gob.pe', 'clave' => 'clave-correcta'])
        ->assertSessionHasErrors('usuario');

    expect(auth()->check())->toBeFalse();
});

it('bloquea tras cinco intentos fallidos', function () {
    Usuario::factory()->create(['usuario_usu' => 'admin@pj.gob.pe', 'clave_usu' => 'clave-correcta']);

    foreach (range(1, 5) as $intento) {
        $this->post(route('auth.acceder'), ['usuario' => 'admin@pj.gob.pe', 'clave' => 'otra-clave']);
    }

    $this->post(route('auth.acceder'), ['usuario' => 'admin@pj.gob.pe', 'clave' => 'clave-correcta'])
        ->assertSessionHasErrors('usuario');

    expect(auth()->check())->toBeFalse();
});

it('cierra la sesion y regresa al acceso', function () {
    $this->actingAs(Usuario::factory()->create())
        ->post(route('auth.salir'))
        ->assertRedirect(route('auth.login'));

    expect(auth()->check())->toBeFalse();
});

it('valida el correo y la contrasena antes de intentar el acceso', function () {
    $this->post(route('auth.acceder'), ['usuario' => 'no-es-un-correo', 'clave' => ''])
        ->assertSessionHasErrors(['usuario', 'clave']);

    expect(auth()->check())->toBeFalse();
});

it('exige sesion iniciada', function () {
    $this->get(route('inicio'))->assertRedirect(route('auth.login'));
    $this->get(route('seleccion.puestos'))->assertRedirect(route('auth.login'));
});
