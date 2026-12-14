<?php

use App\Models\Descalificacion;
use App\Models\Examen;
use App\Models\Usuario;

beforeEach(function () {
    $this->actingAs(Usuario::factory()->superAdministrador()->create(['nombre_usu' => 'Ana Torres']));
});

it('abre cada pantalla del panel sin errores de javascript ni avisos en la consola', function () {
    // Datos en todas las tablas, para que se dibujen filas y no solo el vacío.
    $examen = Examen::factory()->create();
    Descalificacion::factory()->create(['id_pro' => $examen->id_pro]);

    /*
     * Falla con un error de JavaScript o un console.log. Lo que bloquea la CSP
     * lo avisa el navegador y no la pagina, asi que no llega aqui: el nonce lo
     * prueba CabecerasSeguridadTest.
     */
    visit([
        '/inicio',
        '/procesos',
        '/unidades',
        '/puestos',
        '/inscripciones',
        '/examenes',
        '/resultados',
        '/seguridad/usuarios',
        '/seguridad/roles',
        '/seguridad/auditoria',
    ])->assertNoSmoke();
});

it('filtra los usuarios al escribir en el buscador', function () {
    Usuario::factory()->create(['nombre_usu' => 'Luis Pérez']);
    Usuario::factory()->create(['nombre_usu' => 'Carla Ríos']);

    visit('/seguridad/usuarios')
        ->assertSee('Carla Ríos')
        ->type('[aria-label="Buscar usuarios"]', 'Luis')
        ->assertQueryStringHas('q', 'Luis')
        ->assertSee('Luis Pérez')
        ->assertDontSee('Carla Ríos');
});

it('muestra la pagina de error del sistema en una direccion que no existe', function () {
    visit('/esta-pagina-no-existe')
        ->assertSee('No encontramos esta página')
        ->click('Ir al inicio')
        ->assertPathIs('/inicio')
        ->assertNoJavaScriptErrors();
});
