<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\AutenticacionService;
use Illuminate\Http\RedirectResponse;

class SalirController extends Controller
{
    public function __construct(private readonly AutenticacionService $autenticacion) {}

    /**
     * Cierra la sesion (la invalida y regenera el token CSRF) y vuelve a la
     * pantalla de acceso.
     */
    public function __invoke(): RedirectResponse
    {
        $this->autenticacion->cerrarSesion();

        return redirect()->route('auth.login');
    }
}
