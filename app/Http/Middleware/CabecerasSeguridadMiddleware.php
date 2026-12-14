<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cabeceras de seguridad para todas las respuestas, igual que en oti-app.
 *
 * Es global y no del grupo web: un 404 de una ruta que no existe no pasa por
 * ese grupo y tambien tiene que llevarlas.
 *
 * No se incluye Strict-Transport-Security a proposito. HSTS lo cachea el
 * navegador durante meses y es dificil de revertir: activarlo es una decision
 * de despliegue (en el servidor web), cuando el sitio ya tenga HTTPS.
 */
class CabecerasSeguridadMiddleware
{
    public const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), '
        .'bluetooth=(), hid=(), midi=(), accelerometer=(), gyroscope=(), magnetometer=(), browsing-topics=()';

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Un nonce por respuesta, antes de armar la vista: Vite lo pone en sus
        // <script> y app.blade.php en el del tema con Vite::cspNonce(). Es lo
        // que deja correr un script escrito en la pagina sin 'unsafe-inline'.
        $nonce = Vite::useCspNonce();

        $response = $next($request);

        // Ninguna pantalla se muestra dentro de un iframe, ni siquiera propio.
        // X-Frame-Options queda para navegadores viejos: los actuales siguen
        // frame-ancestors de la CSP.
        $response->headers->set('X-Frame-Options', 'DENY', false);

        // Que el navegador no adivine el tipo de los PDF y Excel descargados.
        $response->headers->set('X-Content-Type-Options', 'nosniff', false);

        // No filtrar la ruta completa (con el codigo del proceso) a sitios externos.
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin', false);

        // Ninguna pantalla usa camara, microfono, ubicacion ni pagos.
        $response->headers->set('Permissions-Policy', self::PERMISSIONS_POLICY, false);

        $response->headers->set('Content-Security-Policy', $this->politicaCsp($nonce), false);

        return $response;
    }

    /**
     * Todo sale del propio sitio: un script, estilo, fuente o imagen de un
     * dominio ajeno se bloquea. Los scripts escritos en la pagina solo corren
     * con el nonce de la respuesta y no hay eval: un HTML inyectado no puede
     * ejecutar nada. Los estilos en linea siguen permitidos, porque React y
     * Radix los usan.
     */
    protected function politicaCsp(string $nonce): string
    {
        $vite = $this->origenViteEnDesarrollo();

        $directivas = [
            'default-src' => "'self'",
            'script-src' => trim("'self' 'nonce-{$nonce}' {$vite}"),
            'style-src' => trim("'self' 'unsafe-inline' {$vite}"),
            'img-src' => trim("'self' data: blob: {$vite}"),
            'font-src' => trim("'self' data: {$vite}"),
            'connect-src' => trim("'self' {$vite} ".str_replace(['http://', 'https://'], ['ws://', 'wss://'], $vite)),
            // El cliente de Vite en desarrollo levanta un worker desde blob:.
            'worker-src' => $vite === '' ? "'self'" : "'self' blob:",
            'object-src' => "'none'",
            'frame-ancestors' => "'none'",
            'base-uri' => "'self'",
            'form-action' => "'self'",
        ];

        return collect($directivas)
            ->map(fn (string $valor, string $directiva): string => "{$directiva} {$valor}")
            ->implode('; ');
    }

    /**
     * En local, con `composer run dev`, los assets salen del servidor de Vite
     * (otro puerto, otro origen).
     */
    protected function origenViteEnDesarrollo(): string
    {
        $archivoHot = Vite::hotFile();

        if (! is_file($archivoHot)) {
            return '';
        }

        $url = parse_url(trim((string) file_get_contents($archivoHot)));

        return isset($url['scheme'], $url['host'])
            ? $url['scheme'].'://'.$url['host'].(isset($url['port']) ? ':'.$url['port'] : '')
            : '';
    }
}
