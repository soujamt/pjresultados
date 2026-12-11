<?php

use App\Enums\ComiteSeleccion;
use App\Enums\Permiso;
use App\Models\Descalificacion;
use App\Models\Examen;
use App\Models\Inscripcion;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Rol;
use App\Models\Unidad;
use App\Models\Usuario;
use App\Services\Evaluacion\ExamenService;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\Anexo06A;
use Tests\Support\ArchivoLectora;

dataset('pantallas', [
    'inicio' => ['inicio', 'inicio', null],
    'procesos' => ['seleccion.procesos', 'seleccion/procesos', Permiso::ProcesosVer],
    'unidades' => ['seleccion.unidades', 'seleccion/unidades', Permiso::UnidadesVer],
    'puestos' => ['seleccion.puestos', 'seleccion/puestos', Permiso::PuestosVer],
    'inscripciones' => ['seleccion.inscripciones', 'seleccion/inscripciones', Permiso::InscripcionesVer],
    'exámenes' => ['evaluacion.examenes', 'evaluacion/examenes', Permiso::ExamenesVer],
    'resultados' => ['evaluacion.resultados', 'evaluacion/resultados', Permiso::ResultadosVer],
    'usuarios' => ['seguridad.usuarios', 'seguridad/usuarios', Permiso::UsuariosVer],
    'roles' => ['seguridad.roles', 'seguridad/roles', Permiso::RolesVer],
]);

/**
 * Un Excel del Anexo 06-A listo para subir.
 *
 * @param  list<list<mixed>>  $filas
 */
function anexoParaSubir(array $filas): UploadedFile
{
    return UploadedFile::fake()->createWithContent('Anexo 06-A.xlsx', file_get_contents(Anexo06A::archivo($filas)));
}

/**
 * Un archivo de la lectora listo para subir.
 *
 * @param  list<string>  $hojas
 */
function lectoraParaSubir(array $hojas): UploadedFile
{
    return UploadedFile::fake()->createWithContent('lote-1.txt', file_get_contents(ArchivoLectora::archivo($hojas)));
}

it('abre cada pantalla para el super administrador', function (string $ruta, string $pagina) {
    Inscripcion::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route($ruta))
        ->assertOk()
        ->assertInertia(fn (Assert $respuesta) => $respuesta->component($pagina));
})->with('pantallas');

it('niega la pantalla a quien no tiene el permiso', function (string $ruta, string $pagina, ?Permiso $permiso) {
    $this->actingAs(Usuario::factory()->create(['id_rol' => Rol::factory()->con([])]))
        ->get(route($ruta))
        ->assertStatus($permiso === null ? 200 : 403);
})->with('pantallas');

it('pliega la columna del menu solo en Inicio', function () {
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('inicio'))
        ->assertInertia(fn (Assert $pagina) => $pagina->where('panel.columna', false));

    $this->get(route('seleccion.puestos'))
        ->assertInertia(fn (Assert $pagina) => $pagina->where('panel.columna', true));
});

it('lista los puestos del proceso con sus inscritos', function () {
    $puesto = Puesto::factory()->create(['codigo_pue' => '00340-1', 'nombre_pue' => 'ASISTENTE JUDICIAL']);
    Inscripcion::factory()->count(2)->create(['id_pue' => $puesto->id_pue]);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route('seleccion.puestos', ['proceso' => $puesto->proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->component('seleccion/puestos')
            ->where('grupos.0.puestos.0.codigo', '00340-1')
            ->where('grupos.0.puestos.0.nombre', 'ASISTENTE JUDICIAL')
            ->where('grupos.0.puestos.0.inscritos', 2)
            ->where('resumen', ['puestos' => 1, 'inscritos' => 2]));
});

it('importa los puestos subiendo el anexo desde la pantalla', function () {
    $proceso = Proceso::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seleccion.puestos.importar'), [
            'proceso' => $proceso->codigo_pro,
            'archivo' => anexoParaSubir([
                Anexo06A::fila(1, 'GALVEZ DORADO LUCIA', '00312', 'ANALISTA II'),
                Anexo06A::fila(2, 'ALARCON SIERRA MATEO', '00301', 'ASISTENTE ADMINISTRATIVO II'),
            ]),
        ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJson(['aplicada' => true, 'creados' => 2]);

    expect(Puesto::delProceso($proceso->id_pro)->pluck('nombre_pue')->sort()->values()->all())
        ->toBe(['ANALISTA II', 'ASISTENTE ADMINISTRATIVO II']);
});

it('no importa sin permiso ni sin el archivo', function () {
    $proceso = Proceso::factory()->create();

    $this->actingAs(Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::PuestosVer])]))
        ->post(route('seleccion.puestos.importar'), [
            'proceso' => $proceso->codigo_pro,
            'archivo' => anexoParaSubir([Anexo06A::fila(1, 'GALVEZ DORADO LUCIA', '00312', 'ANALISTA II')]),
        ], ['Accept' => 'application/json'])
        ->assertForbidden();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seleccion.puestos.importar'), ['proceso' => $proceso->codigo_pro], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['archivo' => 'Elige el archivo Excel del Anexo 06-A.']);

    expect(Puesto::count())->toBe(0);
});

it('muestra por que no se pudieron importar las inscripciones', function () {
    $puesto = Puesto::factory()->create(['codigo_pue' => '00312']);

    $respuesta = $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seleccion.inscripciones.importar'), [
            'proceso' => $puesto->proceso->codigo_pro,
            'archivo' => anexoParaSubir([Anexo06A::fila(1, 'GALVEZ DORADO LUCIA', '00312', 'ANALISTA II')]),
        ], ['Accept' => 'application/json'])
        ->assertUnprocessable();

    expect($respuesta->json('errors.archivo.0'))->toContain('columna del DNI')
        ->and(Inscripcion::count())->toBe(0);
});

it('crea un puesto normalizando su codigo', function () {
    $proceso = Proceso::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seleccion.puestos.store'), [
            'proceso' => $proceso->codigo_pro,
            'codigo' => '00306_1',
            'nombre' => 'especialista  judicial de juzgado',
        ])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('aviso.mensaje', 'El puesto fue registrado.');

    expect(Puesto::sole()->only('codigo_pue', 'nombre_pue', 'id_pro'))->toBe([
        'codigo_pue' => '00306-1',
        'nombre_pue' => 'ESPECIALISTA JUDICIAL DE JUZGADO',
        'id_pro' => $proceso->id_pro,
    ]);
});

it('no repite el codigo de un puesto en el mismo proceso', function () {
    $puesto = Puesto::factory()->create(['codigo_pue' => '00306-1']);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seleccion.puestos.store'), [
            'proceso' => $puesto->proceso->codigo_pro,
            'codigo' => '00306_1',
            'nombre' => 'OTRO PUESTO',
        ])
        ->assertSessionHasErrors(['codigo' => 'El proceso ya tiene un puesto con ese código.']);

    expect(Puesto::count())->toBe(1);
});

it('no elimina un proceso que ya tiene puestos', function () {
    $puesto = Puesto::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->delete(route('seleccion.procesos.destroy', $puesto->id_pro))
        ->assertInertiaFlash('aviso.tipo', 'error');

    expect(Proceso::find($puesto->id_pro))->not->toBeNull();
});

it('agrupa los puestos y filtra las inscripciones por unidad de organizacion', function () {
    $proceso = Proceso::factory()->create();
    $sala = Unidad::factory()->create(['nombre_uni' => 'SALA CIVIL - CALLERIA']);
    $modulo = Unidad::factory()->create(['nombre_uni' => 'MÓDULO PENAL CENTRAL']);
    $deLaSala = Puesto::factory()->create(['id_pro' => $proceso->id_pro, 'id_uni' => $sala->id_uni, 'codigo_pue' => '00340-3']);
    $delModulo = Puesto::factory()->create(['id_pro' => $proceso->id_pro, 'id_uni' => $modulo->id_uni, 'codigo_pue' => '00335-2']);
    Inscripcion::factory()->create(['id_pue' => $deLaSala->id_pue, 'apellidos_nombres_ins' => 'GALVEZ DORADO LUCIA']);
    Inscripcion::factory()->create(['id_pue' => $delModulo->id_pue, 'apellidos_nombres_ins' => 'ALARCON SIERRA MATEO']);
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('seleccion.puestos', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('grupos.0.unidad', 'MÓDULO PENAL CENTRAL')
            ->where('grupos.1.unidad', 'SALA CIVIL - CALLERIA'));

    $this->get(route('seleccion.puestos', ['proceso' => $proceso->codigo_pro, 'unidad' => $sala->id_uni]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->has('grupos', 1)
            ->where('grupos.0.puestos.0.codigo', '00340-3'));

    $this->get(route('seleccion.inscripciones', ['proceso' => $proceso->codigo_pro, 'unidad' => $modulo->id_uni]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->has('inscripciones.data', 1)
            ->where('inscripciones.data.0.nombre', 'ALARCON SIERRA MATEO'));

    $this->get(route('seleccion.unidades', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('resumen.inscritos', 2)
            ->where('unidades.data.1.nombre', 'SALA CIVIL - CALLERIA'));
});

it('no elimina una unidad que tiene puestos', function () {
    $puesto = Puesto::factory()->create(['id_uni' => Unidad::factory()]);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->delete(route('seleccion.unidades.destroy', $puesto->id_uni))
        ->assertInertiaFlash('aviso.tipo', 'error');

    expect(Unidad::find($puesto->id_uni))->not->toBeNull();
});

it('filtra las inscripciones por DNI o nombre', function () {
    $puesto = Puesto::factory()->create();
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'documento_ins' => '71234567', 'apellidos_nombres_ins' => 'GALVEZ DORADO LUCIA']);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'documento_ins' => '72345678', 'apellidos_nombres_ins' => 'ALARCON SIERRA MATEO']);
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('seleccion.inscripciones', ['proceso' => $puesto->proceso->codigo_pro, 'q' => 'galvez']))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->has('inscripciones.data', 1)
            ->where('inscripciones.data.0.nombre', 'GALVEZ DORADO LUCIA'));

    $this->get(route('seleccion.inscripciones', ['proceso' => $puesto->proceso->codigo_pro, 'q' => '7234']))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->has('inscripciones.data', 1)
            ->where('inscripciones.data.0.nombre', 'ALARCON SIERRA MATEO'));
});

it('muestra la vista previa del archivo y lo importa al confirmar', function () {
    $inscripcion = Inscripcion::factory()->create(['documento_ins' => '71234567', 'apellidos_nombres_ins' => 'GALVEZ DORADO LUCIA']);
    Inscripcion::factory()->create(['id_pue' => $inscripcion->id_pue, 'documento_ins' => '72345678', 'apellidos_nombres_ins' => 'ALARCON SIERRA MATEO']);
    $hojas = [ArchivoLectora::hoja('71234567', 'GALVEZ DORADO, LUCIA', aciertos: 27, errores: 3)];
    $codigo = $inscripcion->proceso->codigo_pro;
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->post(route('evaluacion.examenes.revisar'), ['proceso' => $codigo, 'archivo' => lectoraParaSubir($hojas)], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJson(['importable' => true, 'validas' => 1, 'total_faltantes' => 1, 'archivo' => 'lote-1.txt'])
        ->assertJsonPath('faltantes.0.nombres', 'ALARCON SIERRA MATEO');

    expect(Examen::count())->toBe(0);

    $respuesta = $this->post(route('evaluacion.examenes.importar'), ['proceso' => $codigo, 'archivo' => lectoraParaSubir($hojas)], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJson(['aplicada' => true]);

    expect($respuesta->json('mensaje'))->toContain('Ya tienen examen 1 de 2 inscritos.')
        ->and($inscripcion->examen->aciertos_exa)->toBe(27);

    $this->get(route('evaluacion.examenes', ['proceso' => $codigo]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('resumen', ['inscritos' => 2, 'con_examen' => 1, 'sin_examen' => 1, 'nombre_distinto' => 0]));
});

it('no deja confirmar un archivo con observaciones', function () {
    $inscripcion = Inscripcion::factory()->create(['documento_ins' => '71234567']);

    $respuesta = $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('evaluacion.examenes.revisar'), [
            'proceso' => $inscripcion->proceso->codigo_pro,
            'archivo' => lectoraParaSubir([ArchivoLectora::hoja('79999999', 'REVILLA PAREDES JUAN', aciertos: 20, errores: 10)]),
        ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJson(['importable' => false, 'total_errores' => 1]);

    expect($respuesta->json('errores.0'))->toContain('el DNI 79999999 no está inscrito');
});

it('explica que el archivo subido no es el de la lectora', function () {
    $inscripcion = Inscripcion::factory()->create();

    $respuesta = $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('evaluacion.examenes.revisar'), [
            'proceso' => $inscripcion->proceso->codigo_pro,
            'archivo' => UploadedFile::fake()->createWithContent('lote-1.txt', file_get_contents(Anexo06A::archivo([]))),
        ], ['Accept' => 'application/json'])
        ->assertUnprocessable();

    expect($respuesta->json('errors.archivo.0'))->toContain('no tiene la cabecera de la lectora óptica')
        ->and(Examen::count())->toBe(0);
});

it('filtra a los inscritos por la situacion de su hoja', function () {
    $puesto = Puesto::factory()->create();
    $conExamen = Examen::factory()->create([
        'id_ins' => Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'apellidos_nombres_ins' => 'GALVEZ DORADO LUCIA']),
    ]);
    Examen::factory()->conOtroNombre('REVILLA PAREDES JUAN')->create([
        'id_ins' => Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'apellidos_nombres_ins' => 'ALARCON SIERRA MATEO']),
    ]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'apellidos_nombres_ins' => 'SEGURA CAMPOS DELIA']);
    $codigo = $puesto->proceso->codigo_pro;
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $nombres = fn (?string $estado): array => collect(
        $this->get(route('evaluacion.examenes', array_filter(['proceso' => $codigo, 'estado' => $estado])))
            ->viewData('page')['props']['inscripciones']['data']
    )->pluck('nombre')->sort()->values()->all();

    $this->get(route('evaluacion.examenes', ['proceso' => $codigo]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('resumen', ['inscritos' => 3, 'con_examen' => 2, 'sin_examen' => 1, 'nombre_distinto' => 1]));

    expect($nombres(ExamenService::SIN_EXAMEN))->toBe(['SEGURA CAMPOS DELIA'])
        ->and($nombres(ExamenService::NOMBRE_DISTINTO))->toBe(['ALARCON SIERRA MATEO'])
        ->and($nombres(ExamenService::CON_EXAMEN))->toBe(['ALARCON SIERRA MATEO', 'GALVEZ DORADO LUCIA']);

    $this->get(route('evaluacion.examenes', ['proceso' => $codigo, 'estado' => ExamenService::NOMBRE_DISTINTO]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('inscripciones.data.0.examen.nombreEnHoja', 'REVILLA PAREDES JUAN'));

    $this->getJson(route('evaluacion.examenes.hoja', $conExamen))
        ->assertOk()
        ->assertJsonPath('nombre', 'GALVEZ DORADO LUCIA')
        ->assertJsonPath('nombreEnHoja', null);
});

it('vacia los examenes del proceso solo con el permiso', function () {
    $examen = Examen::factory()->create();
    $codigo = $examen->inscripcion->proceso->codigo_pro;

    $this->actingAs(Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::ExamenesVer, Permiso::ExamenesImportar])]))
        ->delete(route('evaluacion.examenes.vaciar'), ['proceso' => $codigo])
        ->assertForbidden();

    expect(Examen::count())->toBe(1);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->delete(route('evaluacion.examenes.vaciar'), ['proceso' => $codigo])
        ->assertInertiaFlash('aviso.mensaje', "Se borraron 1 examen(es) del proceso {$codigo}.");

    expect(Examen::count())->toBe(0);
});

it('no elimina la inscripcion de quien ya tiene su examen', function () {
    $examen = Examen::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->delete(route('seleccion.inscripciones.destroy', $examen->id_ins))
        ->assertInertiaFlash('aviso.tipo', 'error');

    expect(Inscripcion::find($examen->id_ins))->not->toBeNull();
});

it('muestra el orden de merito de un puesto y descalifica a un postulante', function () {
    $examen = Examen::factory()->create([
        'id_ins' => Inscripcion::factory()->create(['apellidos_nombres_ins' => 'GALVEZ DORADO LUCIA']),
        'puntaje_exa' => 26,
        'aciertos_exa' => 26,
        'errores_exa' => 4,
    ]);
    $inscripcion = $examen->inscripcion;
    $filtros = ['proceso' => $inscripcion->proceso->codigo_pro, 'puesto' => $inscripcion->id_pue];
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('evaluacion.resultados', $filtros))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('elegido.filas.0.nombre', 'GALVEZ DORADO LUCIA')
            ->where('elegido.filas.0.notaParcial', '17.33')
            ->where('elegido.filas.0.puntaje', '5.20')
            ->where('elegido.filas.0.condicion', 'APTO'));

    $this->post(route('evaluacion.resultados.descalificar', $inscripcion), ['motivo' => 'otro'])
        ->assertSessionHasErrors(['otroMotivo' => 'Escribe el motivo tal como se publicará.']);

    $this->post(route('evaluacion.resultados.descalificar', $inscripcion), [
        'motivo' => 'otro',
        'otroMotivo' => 'descalificado/a - suplantación de identidad',
    ])->assertSessionHasNoErrors();

    expect($inscripcion->descalificacion?->motivo_des)->toBe('DESCALIFICADO/A - SUPLANTACIÓN DE IDENTIDAD');

    $this->get(route('evaluacion.resultados', $filtros))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('elegido.filas.0.observacion', 'DESCALIFICADO/A - SUPLANTACIÓN DE IDENTIDAD')
            ->where('elegido.filas.0.condicion', 'NO APTO'));

    $this->delete(route('evaluacion.resultados.quitar', $inscripcion))->assertSessionHasNoErrors();

    expect($inscripcion->descalificacion()->exists())->toBeFalse();
});

it('guarda los datos de la publicacion del anexo 07', function () {
    $proceso = Proceso::factory()->create();
    $datos = [
        'proceso' => $proceso->codigo_pro,
        'puntajeMinimo' => '3.9',
        'fechaLimite' => '2026-09-28',
        'correo' => 'no-es-un-correo',
        'fechaResultados' => '2026-09-27',
        'ciudad' => 'Pucallpa',
        'comite' => 'ad_hoc',
    ];
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('evaluacion.resultados', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('publicacion.completa', false)
            ->where('publicacion.datos.puntajeMinimo', '3.9'));

    $this->put(route('evaluacion.resultados.publicacion'), $datos)
        ->assertSessionHasErrors('correo');

    $this->put(route('evaluacion.resultados.publicacion'), ['correo' => 'Convocatorias@Ejemplo.gob.pe'] + $datos)
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('aviso.mensaje', 'Se guardaron los datos de la publicación.');

    $proceso->refresh();

    expect($proceso->publicacionCompleta())->toBeTrue()
        ->and($proceso->correo_documentos_pro)->toBe('convocatorias@ejemplo.gob.pe')
        ->and($proceso->comite_pro)->toBe(ComiteSeleccion::AdHoc);
});

it('solo descalifica quien tiene el permiso', function () {
    $inscripcion = Inscripcion::factory()->create();

    $this->actingAs(Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::ResultadosVer])]))
        ->post(route('evaluacion.resultados.descalificar', $inscripcion), ['motivo' => Descalificacion::MOTIVOS[0]])
        ->assertForbidden();

    expect($inscripcion->descalificacion()->exists())->toBeFalse();
});

it('ofrece el PDF con los titulos solo al inicio o en cada pagina', function () {
    $proceso = Proceso::factory()->conPublicacion()->create();
    $puesto = Puesto::factory()->create(['id_pro' => $proceso->id_pro]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue]);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route('evaluacion.resultados', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('descargas.pdf.0.etiqueta', 'Títulos solo al inicio')
            ->where('descargas.pdf.0.url', fn (string $url) => str_contains($url, 'repetir_titulos=0'))
            ->where('descargas.pdf.1.etiqueta', 'Títulos en cada página')
            ->where('descargas.pdf.1.url', fn (string $url) => str_contains($url, 'repetir_titulos=1')));
});

it('ofrece el Excel en una hoja o con una hoja por puesto cuando hay varios puestos', function () {
    $proceso = Proceso::factory()->conPublicacion()->create();

    foreach (Puesto::factory()->count(2)->create(['id_pro' => $proceso->id_pro]) as $puesto) {
        Inscripcion::factory()->create(['id_pue' => $puesto->id_pue]);
    }

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route('evaluacion.resultados', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('descargas.excel.0.etiqueta', 'Todo en una hoja')
            ->where('descargas.excel.0.url', fn (string $url) => str_contains($url, 'hoja_por_puesto=0'))
            ->where('descargas.excel.1.etiqueta', 'Una hoja por puesto')
            ->where('descargas.excel.1.url', fn (string $url) => str_contains($url, 'hoja_por_puesto=1')));
});

it('con un solo puesto descarga el Excel sin preguntar la forma', function () {
    $proceso = Proceso::factory()->conPublicacion()->create();
    $puesto = Puesto::factory()->create(['id_pro' => $proceso->id_pro]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue]);

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route('evaluacion.resultados', ['proceso' => $proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->has('descargas.excel', 1)
            ->where('descargas.excel.0.url', fn (string $url) => ! str_contains($url, 'hoja_por_puesto')));
});

it('no ofrece descargas hasta completar los datos de la publicacion', function () {
    $inscripcion = Inscripcion::factory()->create();

    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->get(route('evaluacion.resultados', ['proceso' => $inscripcion->proceso->codigo_pro]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('descargas', null)
            ->where('resumen.0.pdf', null));
});
