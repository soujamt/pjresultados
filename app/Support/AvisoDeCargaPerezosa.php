<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;

/**
 * En produccion, que hacer con una carga perezosa (AppServiceProvider): no
 * cortar la pantalla, solo dejar un aviso en el log para corregirla. Eloquent
 * carga la relacion igual despues de llamar aqui.
 *
 * Avisa una vez por relacion: en un bucle de cientos de filas, la misma
 * carga perezosa se repite en cada una.
 */
class AvisoDeCargaPerezosa
{
    /** @var array<string, true> */
    private array $avisadas = [];

    public function __invoke(Model $modelo, string $relacion): void
    {
        $clave = $modelo::class.'::'.$relacion;

        if (isset($this->avisadas[$clave])) {
            return;
        }

        $this->avisadas[$clave] = true;

        Log::warning("Carga perezosa de {$clave}: pedir la relacion con with() o load().", [
            'url' => app()->runningInConsole() ? null : request()->fullUrl(),
        ]);
    }
}
