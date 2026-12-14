<?php

use App\Enums\Permiso;
use App\Models\Inscripcion;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Rol;
use App\Models\Unidad;
use App\Models\Usuario;
use App\Services\Excel\LectorXlsx;
use Illuminate\Testing\TestResponse;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;

/**
 * Filas del Excel descargado, indexadas por el titulo de su columna.
 *
 * @return list<array<string, string>>
 */
function filasDelExcel(TestResponse $respuesta): array
{
    $lector = new LectorXlsx($respuesta->baseResponse->getFile()->getPathname());

    return array_values(iterator_to_array($lector->filas('Postulantes')));
}

beforeEach(function () {
    $this->proceso = Proceso::factory()->create(['codigo_pro' => '002-2026-UE-UCAYALI']);
    $this->admin = Usuario::factory()->superAdministrador()->create();
});

it('descarga el DNI y los apellidos y nombres para la lectora', function () {
    $puesto = Puesto::factory()->create(['id_pro' => $this->proceso->id_pro]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'numero_ins' => 2, 'documento_ins' => '71234567', 'apellidos_nombres_ins' => 'SEGURA CAMPOS DELIA']);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'numero_ins' => 1, 'documento_ins' => '01234567', 'apellidos_nombres_ins' => 'BRAVO PEÑA LIDIA']);

    $respuesta = $this->actingAs($this->admin)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI']))
        ->assertOk()
        ->assertDownload('postulantes-002-2026-ue-ucayali.xlsx');

    expect(filasDelExcel($respuesta))->toBe([
        ['DNI' => '01234567', 'APELLIDOS Y NOMBRES' => 'BRAVO PEÑA LIDIA'],
        ['DNI' => '71234567', 'APELLIDOS Y NOMBRES' => 'SEGURA CAMPOS DELIA'],
    ]);
});

it('guarda todos los DNI como texto, empiecen o no en cero', function () {
    $puesto = Puesto::factory()->create(['id_pro' => $this->proceso->id_pro]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'documento_ins' => '01234567']);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'documento_ins' => '71234567']);

    $respuesta = $this->actingAs($this->admin)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI']));

    $zip = new ZipArchive;
    $zip->open($respuesta->baseResponse->getFile()->getPathname());
    $hoja = (string) $zip->getFromName('xl/worksheets/sheet1.xml');
    $zip->close();

    /*
     * Un valor escrito como numero aparece literal en la hoja («<v>71234567</v>»);
     * uno escrito como texto vive en las cadenas compartidas.
     */
    preg_match_all('/<c r="A\d+"[^>]*>/', $hoja, $celdasDni);

    expect($celdasDni[0])->toHaveCount(3)
        ->each->toContain('t="s"')
        ->and($hoja)->not->toContain('<v>71234567</v>');
});

it('escribe como texto un nombre que empieza con igual, sin volverlo formula', function () {
    $puesto = Puesto::factory()->create(['id_pro' => $this->proceso->id_pro]);
    Inscripcion::factory()->create(['id_pue' => $puesto->id_pue, 'apellidos_nombres_ins' => '=HYPERLINK("https://malo.example","VER")']);

    $respuesta = $this->actingAs($this->admin)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI']));

    $celda = IOFactory::load($respuesta->baseResponse->getFile()->getPathname())->getActiveSheet()->getCell('B2');

    expect($celda->getDataType())->toBe(DataType::TYPE_STRING)
        ->and($celda->getValue())->toBe('=HYPERLINK("https://malo.example","VER")');
});

it('exporta solo la unidad de organizacion filtrada', function () {
    $sala = Unidad::factory()->create(['nombre_uni' => 'SALA CIVIL - CALLERIA']);
    $deLaSala = Puesto::factory()->create(['id_pro' => $this->proceso->id_pro, 'id_uni' => $sala->id_uni]);
    $otro = Puesto::factory()->create(['id_pro' => $this->proceso->id_pro, 'id_uni' => Unidad::factory()]);
    Inscripcion::factory()->create(['id_pue' => $deLaSala->id_pue, 'documento_ins' => '71234567']);
    Inscripcion::factory()->create(['id_pue' => $otro->id_pue, 'documento_ins' => '72345678']);

    $respuesta = $this->actingAs($this->admin)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI', 'unidad' => $sala->id_uni]))
        ->assertOk()
        ->assertDownload('postulantes-002-2026-ue-ucayali-sala-civil-calleria.xlsx');

    expect(array_column(filasDelExcel($respuesta), 'DNI'))->toBe(['71234567']);
});

it('no acepta un puesto de otro proceso', function () {
    $ajeno = Puesto::factory()->create();

    $this->actingAs($this->admin)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI', 'puesto' => $ajeno->id_pue]))
        ->assertNotFound();
});

it('niega la descarga a quien no tiene el permiso de exportar', function () {
    $usuario = Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::InscripcionesVer])]);

    $this->actingAs($usuario)
        ->get(route('seleccion.inscripciones.excel', ['proceso' => '002-2026-UE-UCAYALI']))
        ->assertForbidden();
});
