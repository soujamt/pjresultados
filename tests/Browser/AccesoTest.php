<?php

use App\Models\Usuario;

beforeEach(function () {
    $this->usuario = Usuario::factory()->superAdministrador()->create([
        'nombre_usu' => 'Ana Torres',
        'usuario_usu' => 'atorres@pj.gob.pe',
        'clave_usu' => 'clave-de-prueba-1',
    ]);
});

it('ingresa con el correo y la contrasena y llega al inicio', function () {
    visit('/acceder')
        ->assertSee('Iniciar sesión')
        ->type('usuario', 'atorres@pj.gob.pe')
        ->type('clave', 'clave-de-prueba-1')
        ->press('Ingresar')
        ->assertPathIs('/inicio')
        ->assertSee('Buenas')
        ->assertSee('Super Administrador')
        ->assertNoJavaScriptErrors();

    $this->assertAuthenticatedAs($this->usuario);
});

it('avisa junto al correo cuando la contrasena no coincide', function () {
    visit('/acceder')
        ->type('usuario', 'atorres@pj.gob.pe')
        ->type('clave', 'otra-clave')
        ->press('Ingresar')
        ->assertPathIs('/acceder')
        ->assertSee('Las credenciales ingresadas no son correctas.');

    $this->assertGuest();
});

it('cierra la sesion desde el menu de la cuenta', function () {
    $this->actingAs($this->usuario);

    visit('/inicio')
        // En Inicio la barra va plegada: del boton de la cuenta solo se ven las iniciales.
        ->click('[aria-label="Cuenta de Ana Torres"]')
        ->click('Cerrar sesión')
        ->assertPathIs('/acceder');

    $this->assertGuest();
});
