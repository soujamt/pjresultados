{{--
    Vista raíz de las páginas Inertia + React. El <title> lo pone <Head> en
    cada página.
--}}
<!DOCTYPE html>
<html lang="es">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {{-- Color de la barra del navegador en el celular: el fondo de la página (use-tema.ts lo cambia con el tema). --}}
        <meta name="theme-color" content="#fafafa" />

        {{--
            Tema antes del primer pintado, con la misma clave que usaba Flux
            (flux.appearance): la preferencia que ya tenía cada persona se
            conserva. Claro por defecto.
        --}}
        <script nonce="{{ Vite::cspNonce() }}">
            (function () {
                try {
                    var tema = localStorage.getItem('flux.appearance') || 'light';
                    var oscuro =
                        tema === 'dark' ||
                        (tema === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                    document.documentElement.classList.toggle('dark', oscuro);
                    document.querySelector('meta[name="theme-color"]').setAttribute('content', oscuro ? '#0a0a0a' : '#fafafa');
                    // Menú lateral plegado (use-menu-plegado.ts): siempre en Inicio y, en el resto, si así
                    // lo dejó la persona. Sin esto se vería abierto un instante.
                    if (@json(($page['props']['panel']['columna'] ?? true) === false) || localStorage.getItem('panel.menu') === 'plegado') {
                        document.documentElement.setAttribute('data-menu-panel', 'plegado');
                    }
                } catch (e) {}
            })();
        </script>

        <link rel="icon" href="{{ asset('favicon.ico') }}" sizes="16x16 32x32 48x48" />
        <link rel="icon" type="image/png" href="{{ asset('img/pj-isologo.png') }}" />
        <link rel="apple-touch-icon" href="{{ asset('apple-touch-icon.png') }}" />

        @fonts
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
