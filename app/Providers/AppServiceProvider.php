<?php

namespace App\Providers;

use App\Enums\Permiso;
use App\Listeners\AuditarAccesos;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Auth\AccesoService;
use App\Support\AvisoDeCargaPerezosa;
use Carbon\Translator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(AccesoService::class);
    }

    public function boot(): void
    {
        $this->registrarGates();
        $this->invalidarCacheDeAccesos();
        $this->nombrarLosMesesComoEnElPeru();
        $this->exigirClavesSeguras();
        $this->detectarConsultasNMasUno();

        // Ingresos, salidas e intentos fallidos a la bitacora de auditoria.
        Event::subscribe(AuditarAccesos::class);
    }

    /**
     * La misma regla que oti-app, para las claves que se fijan en Seguridad ›
     * Usuarios: diez caracteres con letras y numeros. En produccion, ademas,
     * se rechazan las que aparecen en filtraciones conocidas: uncompromised()
     * consulta HaveIBeenPwned con k-anonimato (nunca envia la clave), y si el
     * servidor no tiene salida a internet la regla se da por cumplida.
     */
    /**
     * Una relacion que se carga dentro de un bucle (`$puesto->unidad` fila por
     * fila) hace una consulta por registro: con cientos de postulantes, cientos
     * de consultas. Se piden de antemano con with() o load().
     *
     * En desarrollo y en los tests una carga perezosa lanza una excepcion, para
     * corregirla antes de subirla. En produccion no se corta la pantalla: la
     * relacion se carga igual y queda un aviso en el log, una vez por relacion
     * en cada peticion.
     */
    private function detectarConsultasNMasUno(): void
    {
        Model::preventLazyLoading();

        if ($this->app->isProduction()) {
            Model::handleLazyLoadingViolationUsing(new AvisoDeCargaPerezosa);
        }
    }

    private function exigirClavesSeguras(): void
    {
        Password::defaults(function (): Password {
            $regla = Password::min(10)->letters()->numbers();

            return $this->app->isProduction() ? $regla->uncompromised() : $regla;
        });
    }

    /**
     * Carbon traduce el noveno mes como «septiembre», pero los documentos
     * oficiales en el Peru escriben «setiembre». Se corrige el locale entero en
     * vez de cada vista, para que valga en cualquier fecha con el mes en letras.
     */
    private function nombrarLosMesesComoEnElPeru(): void
    {
        $traductor = Carbon::getTranslator();

        if (! $traductor instanceof Translator) {
            return;
        }

        $traductor->setMessages('es', [
            'months' => ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'],
            'months_short' => ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'set.', 'oct.', 'nov.', 'dic.'],
        ]);
    }

    /**
     * Cada caso del enum Permiso se publica como Gate, de modo que en rutas,
     * Form Requests y controladores baste con `can('usuarios.crear')`. El
     * super administrador pasa por AccesoService igual que el resto: ahi se
     * resuelve que lo puede todo.
     */
    private function registrarGates(): void
    {
        foreach (Permiso::cases() as $permiso) {
            Gate::define(
                $permiso->value,
                fn (Usuario $usuario) => app(AccesoService::class)->puede($usuario, $permiso)
            );
        }
    }

    /**
     * Los permisos se cachean por rol. Si se editan desde la pantalla de roles
     * y no se limpia la cache, el usuario sigue viendo el menu anterior hasta
     * que expire —y como se guarda para siempre, eso no pasa nunca.
     */
    private function invalidarCacheDeAccesos(): void
    {
        $olvidar = fn (Rol $rol) => app(AccesoService::class)->olvidar($rol->id_rol);

        Rol::saved($olvidar);
        Rol::deleted($olvidar);
    }
}
