<?php

use App\Enums\EventoAuditoria;
use App\Enums\Permiso;
use App\Models\Auditoria;
use App\Models\Descalificacion;
use App\Models\Examen;
use App\Models\Inscripcion;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Evaluacion\ResultadoService;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * La ultima fila de la bitacora para un evento.
 */
function ultimaAuditoria(EventoAuditoria $evento): ?Auditoria
{
    return Auditoria::where('evento_aud', $evento)->latest('id_aud')->first();
}

beforeEach(function () {
    $this->admin = Usuario::factory()->superAdministrador()->create(['nombre_usu' => 'Ana Torres']);
});

it('registra quien creo un usuario, sin guardar su contrasena', function () {
    $this->actingAs($this->admin)
        ->post(route('seguridad.usuarios.store'), [
            'nombre' => 'Luis Pérez',
            'correo' => 'lperez@pj.gob.pe',
            'rol' => Rol::factory()->create()->id_rol,
            'clave' => 'secreta123',
            'clave_confirmation' => 'secreta123',
        ])
        ->assertSessionHasNoErrors();

    $fila = ultimaAuditoria(EventoAuditoria::Crear);

    expect($fila->id_usu)->toBe($this->admin->id_usu)
        ->and($fila->tabla_aud)->toBe('tbl_usuario')
        ->and($fila->descripcion_aud)->toBe('Luis Pérez')
        ->and($fila->nuevos_aud)->toMatchArray(['usuario_usu' => 'lperez@pj.gob.pe'])
        ->and($fila->nuevos_aud)->not->toHaveKey('clave_usu')
        ->and(json_encode($fila->getAttributes()))->not->toContain('secreta123');
});

it('registra solo los campos que cambiaron, con su valor anterior', function () {
    $usuario = Usuario::factory()->create(['nombre_usu' => 'Nombre original']);

    $this->actingAs($this->admin)
        ->put(route('seguridad.usuarios.update', $usuario), [
            'nombre' => 'Nombre cambiado',
            'correo' => $usuario->usuario_usu,
            'rol' => $usuario->id_rol,
        ])
        ->assertSessionHasNoErrors();

    $fila = ultimaAuditoria(EventoAuditoria::Actualizar);

    expect($fila->anteriores_aud)->toBe(['nombre_usu' => 'Nombre original'])
        ->and($fila->nuevos_aud)->toBe(['nombre_usu' => 'Nombre cambiado'])
        ->and($fila->id_usu)->toBe($this->admin->id_usu)
        ->and($fila->ip_aud)->toBe('127.0.0.1');
});

it('anota que se cambio la contrasena de un usuario, sin su valor', function () {
    $usuario = Usuario::factory()->create();

    $this->actingAs($this->admin)
        ->put(route('seguridad.usuarios.update', $usuario), [
            'nombre' => $usuario->nombre_usu,
            'correo' => $usuario->usuario_usu,
            'rol' => $usuario->id_rol,
            'clave' => 'nuevaclave99',
            'clave_confirmation' => 'nuevaclave99',
        ])
        ->assertSessionHasNoErrors();

    $fila = ultimaAuditoria(EventoAuditoria::Actualizar);

    expect($fila->nuevos_aud)->toBe(['clave_usu' => '(modificada)'])
        ->and(json_encode($fila->getAttributes()))->not->toContain('nuevaclave99');
});

it('no anota nada cuando un guardado no cambia ningun dato', function () {
    $usuario = Usuario::factory()->create();
    $antes = Auditoria::count();

    $usuario->forceFill(['remember_token' => 'otro-token'])->save();
    $usuario->touch();

    expect(Auditoria::count())->toBe($antes);
});

it('registra los permisos de un rol antes y despues del cambio', function () {
    $rol = Rol::factory()->con([Permiso::UsuariosVer])->create();

    $rol->update(['permisos_rol' => [Permiso::UsuariosVer->value, Permiso::RolesVer->value]]);

    $fila = ultimaAuditoria(EventoAuditoria::Actualizar);

    expect($fila->anteriores_aud)->toBe(['permisos_rol' => ['usuarios.ver']])
        ->and($fila->nuevos_aud)->toBe(['permisos_rol' => ['usuarios.ver', 'roles.ver']]);
});

it('registra la eliminacion con los datos que tenia el registro', function () {
    $usuario = Usuario::factory()->create(['nombre_usu' => 'Por Borrar']);

    $this->actingAs($this->admin)
        ->delete(route('seguridad.usuarios.destroy', $usuario))
        ->assertSessionHasNoErrors();

    $fila = ultimaAuditoria(EventoAuditoria::Eliminar);

    expect($fila->id_registro_aud)->toBe($usuario->id_usu)
        ->and($fila->anteriores_aud)->toMatchArray(['nombre_usu' => 'Por Borrar'])
        ->and($fila->nuevos_aud)->toBeNull();
});

it('registra la restauracion de un registro eliminado', function () {
    $rol = Rol::factory()->create(['nombre_rol' => 'COMITE']);
    $rol->delete();

    $rol->restore();

    expect(ultimaAuditoria(EventoAuditoria::Restaurar)->descripcion_aud)->toBe('COMITE')
        ->and(Auditoria::where('evento_aud', EventoAuditoria::Actualizar)->count())->toBe(0);
});

it('registra que se quito una descalificacion', function () {
    $descalificacion = Descalificacion::factory()->create();
    $inscripcion = $descalificacion->inscripcion;

    $this->actingAs($this->admin);
    app(ResultadoService::class)->quitarDescalificacion($inscripcion);

    $fila = ultimaAuditoria(EventoAuditoria::Eliminar);

    expect($fila->tabla_aud)->toBe('tbl_descalificacion')
        ->and($fila->descripcion_aud)->toBe($inscripcion->apellidos_nombres_ins);
});

it('registra el vaciado de examenes en una sola fila con cuantas hojas eran', function () {
    $examen = Examen::factory()->create();
    Examen::factory()->create(['id_pro' => $examen->id_pro]);
    $codigo = $examen->inscripcion->proceso->codigo_pro;

    $this->actingAs($this->admin)
        ->delete(route('evaluacion.examenes.vaciar'), ['proceso' => $codigo]);

    expect(Auditoria::where('evento_aud', EventoAuditoria::Vaciar)->count())->toBe(1)
        ->and(ultimaAuditoria(EventoAuditoria::Vaciar)->anteriores_aud)->toBe(['proceso' => $codigo, 'hojas' => 2]);
});

it('registra el ingreso y la salida del sistema', function () {
    $usuario = Usuario::factory()->create(['usuario_usu' => 'lperez@pj.gob.pe', 'clave_usu' => 'clave-correcta']);

    $this->post(route('auth.acceder'), ['usuario' => 'lperez@pj.gob.pe', 'clave' => 'clave-correcta']);
    $this->post(route('auth.salir'));

    foreach ([EventoAuditoria::IniciarSesion, EventoAuditoria::CerrarSesion] as $evento) {
        expect(ultimaAuditoria($evento))
            ->id_usu->toBe($usuario->id_usu)
            ->descripcion_aud->toBe('lperez@pj.gob.pe');
    }
});

it('registra el intento fallido con el correo escrito y nunca la clave', function () {
    Usuario::factory()->create(['usuario_usu' => 'lperez@pj.gob.pe', 'clave_usu' => 'clave-correcta']);

    $this->post(route('auth.acceder'), ['usuario' => 'lperez@pj.gob.pe', 'clave' => 'clave-equivocada']);

    $fila = ultimaAuditoria(EventoAuditoria::AccesoFallido);

    expect($fila->id_usu)->toBeNull()
        ->and($fila->descripcion_aud)->toBe('lperez@pj.gob.pe')
        ->and(json_encode($fila->getAttributes()))->not->toContain('clave-equivocada');
});

it('registra el bloqueo por demasiados intentos', function () {
    foreach (range(1, 6) as $intento) {
        $this->post(route('auth.acceder'), ['usuario' => 'nadie@pj.gob.pe', 'clave' => 'cualquiera']);
    }

    expect(ultimaAuditoria(EventoAuditoria::AccesoBloqueado)->descripcion_aud)->toBe('nadie@pj.gob.pe');
});

it('muestra la bitacora de lo mas reciente a lo mas antiguo, con lo que cambio en texto', function () {
    $usuario = Usuario::factory()->create(['nombre_usu' => 'Luis Pérez']);
    $usuario->update(['estado_usu' => 0]);

    $this->actingAs($this->admin)
        ->get(route('seguridad.auditoria'))
        ->assertOk()
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->component('seguridad/auditoria')
            ->where('registros.data.0.evento.valor', 'ACTUALIZAR')
            ->where('registros.data.0.registro', 'Luis Pérez')
            ->where('registros.data.0.modulo', 'Usuarios')
            ->where('registros.data.0.cambios', [['campo' => 'Estado', 'antes' => 'Habilitado', 'despues' => 'Deshabilitado']])
            ->where('registros.data.1.evento.valor', 'CREAR'));
});

it('filtra la bitacora por accion, modulo y usuario', function (array $filtro, int $cantidad) {
    $otro = Usuario::factory()->create();
    $this->actingAs($otro);
    Inscripcion::factory()->create()->delete();

    $this->actingAs($this->admin)
        ->get(route('seguridad.auditoria', $filtro))
        ->assertInertia(fn (Assert $pagina) => $pagina->where('registros.total', $cantidad));
})->with([
    // La inscripcion borrada; su puesto, proceso y unidad tambien se crean, pero no se eliminan.
    'por accion' => [['evento' => 'ELIMINAR'], 1],
    // Alta y baja de la inscripcion.
    'por modulo' => [['modulo' => 'tbl_inscripcion'], 2],
    'un modulo que no existe se ignora' => [['modulo' => 'tbl_cualquiera', 'evento' => 'ELIMINAR'], 1],
]);

it('muestra los permisos de un rol por su nombre', function () {
    Rol::factory()->con([Permiso::UsuariosVer, Permiso::AuditoriaVer])->create();

    $this->actingAs($this->admin)
        ->get(route('seguridad.auditoria', ['modulo' => 'tbl_rol', 'evento' => 'CREAR']))
        ->assertInertia(fn (Assert $pagina) => $pagina->where(
            'registros.data.0.cambios',
            fn ($cambios) => collect($cambios)->firstWhere('campo', 'Permisos')['despues'] === 'Ver usuarios, Ver la bitácora de auditoría',
        ));
});

it('filtra la bitacora por el usuario que hizo el cambio', function () {
    $otro = Usuario::factory()->create();
    $this->actingAs($otro);
    Rol::factory()->create();

    $this->actingAs($this->admin)
        ->get(route('seguridad.auditoria', ['usuario' => $otro->id_usu]))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('registros.total', 1)
            ->where('registros.data.0.modulo', 'Roles'));
});

it('solo deja ver la bitacora con su permiso', function () {
    $sinPermiso = Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::UsuariosVer])]);
    $conPermiso = Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::AuditoriaVer])]);

    $this->actingAs($sinPermiso)->get(route('seguridad.auditoria'))->assertForbidden();
    $this->actingAs($conPermiso)->get(route('seguridad.auditoria'))->assertOk();
});
