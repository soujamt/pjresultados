<?php

namespace App\Http\Middleware;

use App\Models\Usuario;
use App\Services\Auth\AccesoService;
use App\Services\Panel\NavegacionService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * Vista raiz de todas las paginas (resources/views/app.blade.php).
     *
     * @var string
     */
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Lo que reciben todas las paginas: la cuenta con sesion y el marco del
     * sistema (menu y migas). Van en closures para que las recargas parciales
     * de una tabla (only: [...]) no vuelvan a armar el menu.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'usuario' => fn (): ?array => $this->usuarioDeSesion($request->user()),
            ],
            'panel' => fn (): ?array => $this->marco($request),
        ];
    }

    /**
     * Solo lo que la interfaz muestra de la cuenta: nada de ids ni claves.
     *
     * @return ?array{nombre: string, correo: string, iniciales: string, rol: ?string, esSuper: bool}
     */
    private function usuarioDeSesion(mixed $usuario): ?array
    {
        if (! $usuario instanceof Usuario) {
            return null;
        }

        return [
            'nombre' => $usuario->nombre_usu,
            'correo' => $usuario->usuario_usu,
            'iniciales' => $usuario->iniciales(),
            'rol' => $usuario->rol->nombre_rol,
            'esSuper' => app(AccesoService::class)->esSuperAdministrador($usuario),
        ];
    }

    /**
     * @return ?array{modulos: list<array<string, mixed>>, migas: list<array{nombre: string}>, columna: bool, rutas: array{inicio: string, salir: string}}
     */
    private function marco(Request $request): ?array
    {
        $usuario = $request->user();

        if (! $usuario instanceof Usuario) {
            return null;
        }

        $navegacion = app(NavegacionService::class);
        $ruta = $request->route()?->getName();

        return [
            'modulos' => $navegacion->modulos($usuario, $ruta),
            'migas' => $navegacion->migas($ruta),
            'columna' => $navegacion->conColumna($ruta),
            'rutas' => [
                'inicio' => route('inicio'),
                'salir' => route('auth.salir'),
            ],
        ];
    }
}
