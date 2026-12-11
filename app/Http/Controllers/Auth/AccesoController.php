<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AccederRequest;
use App\Services\Auth\AutenticacionService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AccesoController extends Controller
{
    public function __construct(private readonly AutenticacionService $autenticacion) {}

    public function create(): Response
    {
        return Inertia::render('auth/acceder', [
            'anio' => now()->year,
        ]);
    }

    /**
     * Las credenciales que no pasan (o la cuenta bloqueada por intentos)
     * vuelven como error de validación del campo `usuario`: AutenticacionService
     * lanza la ValidationException y Inertia la muestra bajo el correo.
     */
    public function store(AccederRequest $request): RedirectResponse
    {
        $this->autenticacion->autenticar(
            $request->string('usuario')->value(),
            $request->string('clave')->value(),
            $request->boolean('recordarme'),
        );

        return redirect()->intended(route('inicio'));
    }
}
