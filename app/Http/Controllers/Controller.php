<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

abstract class Controller
{
    /**
     * Vuelve a la página con un aviso emergente (<Avisos /> en el layout).
     *
     * @param  'exito'|'error'|'info'  $tipo
     */
    protected function avisar(string $mensaje, string $tipo = 'exito'): RedirectResponse
    {
        Inertia::flash('aviso', ['tipo' => $tipo, 'mensaje' => $mensaje]);

        return back();
    }
}
