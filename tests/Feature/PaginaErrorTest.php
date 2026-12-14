<?php

use App\Enums\Permiso;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

it('muestra la pagina de error del sistema en una direccion que no existe', function () {
    $this->get('/esta-pagina-no-existe')
        ->assertNotFound()
        // Con «nosniff», sin el tipo el navegador mostraria el HTML como texto.
        ->assertHeader('Content-Type', 'text/html; charset=utf-8')
        ->assertInertia(fn (Assert $pagina) => $pagina->component('error')->where('estado', 404));
});

it('muestra la pagina de error a quien no tiene el permiso de una pantalla', function () {
    $usuario = Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::UsuariosVer])]);

    $this->actingAs($usuario)
        ->get(route('seguridad.roles'))
        ->assertForbidden()
        ->assertInertia(fn (Assert $pagina) => $pagina->component('error')->where('estado', 403));
});

it('muestra la pagina de error en los demas estados que ve el usuario', function (int $estado) {
    Route::middleware('web')->get('/prueba-error', fn () => abort($estado));

    $this->get('/prueba-error')
        ->assertStatus($estado)
        ->assertInertia(fn (Assert $pagina) => $pagina->component('error')->where('estado', $estado));
})->with([419, 429, 503]);

it('muestra la pagina de error ante una falla si no se esta depurando', function () {
    config(['app.debug' => false]);
    Route::middleware('web')->get('/prueba-error', fn () => throw new RuntimeException('falla interna'));

    $this->get('/prueba-error')
        ->assertInternalServerError()
        ->assertInertia(fn (Assert $pagina) => $pagina->component('error')->where('estado', 500))
        ->assertDontSee('falla interna');
});

it('deja la pantalla de depuracion de laravel ante una falla en desarrollo', function () {
    config(['app.debug' => true]);
    Route::middleware('web')->get('/prueba-error', fn () => throw new RuntimeException('falla interna'));

    $respuesta = $this->get('/prueba-error')->assertInternalServerError();

    expect($respuesta->headers->get('X-Inertia'))->toBeNull()
        ->and($respuesta->getContent())->toContain('falla interna');
});

it('responde en json cuando lo que se pide es json', function () {
    $this->getJson('/esta-pagina-no-existe')
        ->assertNotFound()
        ->assertJsonStructure(['message']);
});
