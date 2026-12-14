<?php

use App\Http\Middleware\CabecerasSeguridadMiddleware;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Vite;
use Illuminate\Testing\TestResponse;

function politicaCsp(TestResponse $respuesta): string
{
    return (string) $respuesta->headers->get('Content-Security-Policy');
}

beforeEach(function () {
    Route::middleware('web')->get('/prueba-cabeceras', fn () => 'ok');
});

it('agrega las cabeceras de seguridad a las respuestas web', function () {
    $respuesta = $this->get('/prueba-cabeceras');

    $respuesta->assertOk()
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', CabecerasSeguridadMiddleware::PERMISSIONS_POLICY);

    expect(politicaCsp($respuesta))->toContain("default-src 'self'")
        ->toContain("frame-ancestors 'none'")
        ->toContain("object-src 'none'")
        ->toContain("base-uri 'self'")
        ->toContain("form-action 'self'");
});

it('no fija HSTS, que es una decision de despliegue', function () {
    expect($this->get('/prueba-cabeceras')->headers->has('Strict-Transport-Security'))->toBeFalse();
});

it('solo deja correr los scripts con el nonce de la respuesta, sin eval', function () {
    preg_match('/script-src ([^;]+)/', politicaCsp($this->get('/prueba-cabeceras')), $scriptSrc);

    expect($scriptSrc[1] ?? '')->toMatch("/'nonce-[A-Za-z0-9]+'/")
        ->not->toContain("'unsafe-inline'")
        ->not->toContain("'unsafe-eval'");
});

it('pone en el script del tema el mismo nonce de la cabecera, y otro en cada respuesta', function () {
    $respuesta = $this->get(route('auth.login'));
    preg_match("/'nonce-([A-Za-z0-9]+)'/", politicaCsp($respuesta), $nonce);

    expect($nonce[1] ?? null)->not->toBeNull()
        ->and($respuesta->getContent())->toContain('<script nonce="'.$nonce[1].'">')
        ->and(politicaCsp($this->get(route('auth.login'))))->not->toContain($nonce[1]);
});

it('admite el servidor de vite en desarrollo dentro de la csp', function () {
    $archivoHot = tempnam(sys_get_temp_dir(), 'hot');
    file_put_contents($archivoHot, 'http://[::1]:5174');
    Vite::useHotFile($archivoHot);

    try {
        $csp = politicaCsp($this->get('/prueba-cabeceras'));
    } finally {
        @unlink($archivoHot);
    }

    expect($csp)->toMatch("/script-src 'self' 'nonce-[A-Za-z0-9]+' http:\\/\\/\\[::1\\]:5174/")
        ->toContain('ws://[::1]:5174')
        ->toContain("worker-src 'self' blob:");
});

it('no admite workers desde blob fuera del desarrollo con vite', function () {
    // Que no dependa de un `composer run dev` corriendo en la maquina.
    Vite::useHotFile(storage_path('framework/testing/sin-vite-hot'));

    expect(politicaCsp($this->get('/prueba-cabeceras')))->toContain("worker-src 'self';");
});

it('agrega las cabeceras tambien al 404 de una ruta que no existe', function () {
    $respuesta = $this->get('/esta-ruta-no-existe');

    $respuesta->assertNotFound()
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    expect(politicaCsp($respuesta))->toContain("default-src 'self'");
});

it('no duplica las cabeceras en las rutas del grupo web', function () {
    $respuesta = $this->get('/prueba-cabeceras');

    expect($respuesta->headers->all('x-frame-options'))->toHaveCount(1)
        ->and($respuesta->headers->all('content-security-policy'))->toHaveCount(1);
});
