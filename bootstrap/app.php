<?php

use App\Http\Middleware\CabecerasSeguridadMiddleware;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            HandleInertiaRequests::class,
        ]);

        // Global y no del grupo web: tambien las lleva el 404 de una ruta que no existe.
        $middleware->append(CabecerasSeguridadMiddleware::class);

        $middleware->redirectGuestsTo(fn () => route('auth.login'));
        $middleware->redirectUsersTo(fn () => route('inicio'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Los errores que ve el usuario salen con la pagina «error» del sistema y
        // no con la generica de Laravel. El 500 solo fuera de depuracion: en
        // local hace falta la pantalla con la traza. Lo que pide JSON sigue en JSON.
        Inertia::handleExceptionsUsing(function (ExceptionResponse $respuesta): ?Response {
            $estado = $respuesta->statusCode();
            $conPagina = in_array($estado, [403, 404, 419, 429, 503], true)
                || ($estado === 500 && ! config('app.debug'));

            if (! $conPagina || $respuesta->request->expectsJson()) {
                return null;
            }

            // prepare() pone el Content-Type, que la respuesta de un error no trae:
            // sin el, y con «nosniff», el navegador muestra el HTML como texto.
            return $respuesta->usingMiddleware(HandleInertiaRequests::class)
                ->render('error', ['estado' => $estado])
                ->toResponse($respuesta->request)
                ->prepare($respuesta->request);
        });
    })->create();
