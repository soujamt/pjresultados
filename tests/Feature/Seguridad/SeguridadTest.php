<?php

use App\Enums\EstadoRegistro;
use App\Enums\Permiso;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Seguridad\RolService;
use App\Services\Seguridad\UsuarioService;
use Inertia\Testing\AssertableInertia as Assert;

it('crea un usuario desde la pantalla', function () {
    $admin = Usuario::factory()->superAdministrador()->create();
    $rol = Rol::factory()->create();

    $this->actingAs($admin)
        ->post(route('seguridad.usuarios.store'), [
            'nombre' => 'Luis Pérez',
            'correo' => 'LPEREZ@pj.gob.pe',
            'rol' => $rol->id_rol,
            'clave' => 'secreta123',
            'clave_confirmation' => 'secreta123',
        ])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('aviso.mensaje', 'El usuario fue registrado.');

    $usuario = Usuario::where('usuario_usu', 'lperez@pj.gob.pe')->sole();

    expect($usuario->id_rol)->toBe($rol->id_rol)
        ->and($usuario->estaHabilitado())->toBeTrue()
        ->and(Hash::check('secreta123', $usuario->clave_usu))->toBeTrue();
});

it('pide la contrasena confirmada al crear un usuario', function () {
    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seguridad.usuarios.store'), [
            'nombre' => 'Luis Pérez',
            'correo' => 'lperez@pj.gob.pe',
            'rol' => Rol::factory()->create()->id_rol,
            'clave' => 'secreta123',
            'clave_confirmation' => 'otra-clave',
        ])
        ->assertSessionHasErrors(['clave' => 'Las contraseñas no coinciden.']);

    expect(Usuario::where('usuario_usu', 'lperez@pj.gob.pe')->exists())->toBeFalse();
});

it('exige diez caracteres con letras y numeros en la contrasena', function (string $clave, string $error) {
    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seguridad.usuarios.store'), [
            'nombre' => 'Luis Pérez',
            'correo' => 'lperez@pj.gob.pe',
            'rol' => Rol::factory()->create()->id_rol,
            'clave' => $clave,
            'clave_confirmation' => $clave,
        ])
        ->assertSessionHasErrors(['clave' => $error]);

    expect(Usuario::where('usuario_usu', 'lperez@pj.gob.pe')->exists())->toBeFalse();
})->with([
    'corta' => ['clave1234', 'El campo contraseña debe contener al menos 10 caracteres.'],
    'sin numeros' => ['solamenteletras', 'La contraseña debe contener al menos un número.'],
    'sin letras' => ['1234567890', 'La contraseña debe contener al menos una letra.'],
]);

it('conserva la contrasena si se edita sin escribir una nueva', function () {
    $admin = Usuario::factory()->superAdministrador()->create();
    $usuario = Usuario::factory()->create(['clave_usu' => 'original123']);

    $this->actingAs($admin)
        ->put(route('seguridad.usuarios.update', $usuario), [
            'nombre' => 'Nombre cambiado',
            'correo' => $usuario->usuario_usu,
            'rol' => $usuario->id_rol,
        ])
        ->assertSessionHasNoErrors();

    expect($usuario->fresh()->nombre_usu)->toBe('Nombre cambiado')
        ->and(Hash::check('original123', $usuario->fresh()->clave_usu))->toBeTrue();
});

it('no ofrece deshabilitar ni eliminar la propia cuenta', function () {
    $admin = Usuario::factory()->superAdministrador()->create(['nombre_usu' => 'A ADMIN']);
    Usuario::factory()->create(['nombre_usu' => 'B OTRO']);

    $this->actingAs($admin)
        ->get(route('seguridad.usuarios'))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('usuarios.data.0.esTuyo', true)
            ->where('usuarios.data.0.rutas.estado', null)
            ->where('usuarios.data.0.rutas.eliminar', null)
            ->where('usuarios.data.1.rutas.eliminar', fn (?string $url) => $url !== null));

    $this->delete(route('seguridad.usuarios.destroy', $admin))
        ->assertInertiaFlash('aviso.tipo', 'error');

    expect($admin->fresh())->not->toBeNull();
});

it('muestra junto al rol por que no se puede quitar al unico super administrador', function () {
    $admin = Usuario::factory()->superAdministrador()->create();

    $this->actingAs($admin)
        ->put(route('seguridad.usuarios.update', $admin), [
            'nombre' => $admin->nombre_usu,
            'correo' => $admin->usuario_usu,
            'rol' => Rol::factory()->create()->id_rol,
        ])
        ->assertSessionHasErrors('rol');

    expect($admin->fresh()->rol->esSuperAdministrador())->toBeTrue();
});

it('no deja que un usuario se deshabilite o elimine a si mismo', function () {
    $admin = Usuario::factory()->superAdministrador()->create();
    $servicio = app(UsuarioService::class);

    expect(fn () => $servicio->alternarEstado($admin, $admin))->toThrow(RuntimeException::class)
        ->and(fn () => $servicio->eliminar($admin, $admin))->toThrow(RuntimeException::class);
});

it('no deja al sistema sin super administradores activos', function () {
    $admin = Usuario::factory()->superAdministrador()->create();
    $otroRol = Rol::factory()->create();
    $servicio = app(UsuarioService::class);
    $actor = Usuario::factory()->create(['id_rol' => Rol::factory()->con([Permiso::UsuariosEditar])]);

    expect(fn () => $servicio->guardar([
        'id_rol' => $otroRol->id_rol,
        'nombre_usu' => $admin->nombre_usu,
        'usuario_usu' => $admin->usuario_usu,
        'estado_usu' => EstadoRegistro::Habilitado,
    ], $admin, $actor))->toThrow(RuntimeException::class, 'único super administrador');

    expect(fn () => $servicio->alternarEstado($admin, $actor))->toThrow(RuntimeException::class, 'único super administrador');

    Usuario::factory()->create(['id_rol' => $admin->id_rol]);

    $servicio->alternarEstado($admin, $actor);

    expect($admin->fresh()->estaHabilitado())->toBeFalse();
});

it('guarda solo permisos que existen en el enum', function () {
    $rol = app(RolService::class)->guardar([
        'nombre_rol' => 'Comité',
        'permisos_rol' => [Permiso::ResultadosVer->value, 'inventado.accion'],
        'estado_rol' => EstadoRegistro::Habilitado,
    ]);

    expect($rol->permisos_rol)->toBe([Permiso::ResultadosVer->value]);
});

it('protege al rol super administrador', function () {
    $rol = Rol::factory()->superAdministrador()->create();
    $servicio = app(RolService::class);

    $servicio->guardar(['nombre_rol' => 'Super Admin', 'permisos_rol' => [], 'estado_rol' => EstadoRegistro::Deshabilitado], $rol);

    expect($rol->fresh()->es_super_rol)->toBeTrue()
        ->and($rol->fresh()->estaHabilitado())->toBeTrue()
        ->and($rol->fresh()->nombre_rol)->toBe('Super Admin')
        ->and(fn () => $servicio->eliminar($rol))->toThrow(RuntimeException::class)
        ->and(fn () => $servicio->alternarEstado($rol))->toThrow(RuntimeException::class);
});

it('no elimina un rol con usuarios asignados', function () {
    $rol = Rol::factory()->create();
    Usuario::factory()->create(['id_rol' => $rol]);

    app(RolService::class)->eliminar($rol);
})->throws(RuntimeException::class, 'usuario(s) asignado(s)');

it('ofrece la matriz por modulo y guarda el rol con las acciones marcadas', function () {
    $delModulo = array_column(Permiso::agrupados()['puestos'], 'value');
    $this->actingAs(Usuario::factory()->superAdministrador()->create());

    $this->get(route('seguridad.roles'))
        ->assertInertia(fn (Assert $pagina) => $pagina
            ->where('totalPermisos', count(Permiso::cases()))
            ->where('modulos', fn ($modulos) => collect($modulos)->firstWhere('clave', 'puestos')['permisos'] !== []
                && array_column(collect($modulos)->firstWhere('clave', 'puestos')['permisos'], 'valor') === $delModulo));

    $this->post(route('seguridad.roles.store'), ['nombre' => 'Comité de puestos', 'permisos' => $delModulo])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('aviso.mensaje', 'El rol fue registrado.');

    expect(Rol::where('nombre_rol', 'Comité de puestos')->sole()->permisos_rol)->toBe($delModulo);
});

it('rechaza un permiso que no existe al guardar un rol', function () {
    $this->actingAs(Usuario::factory()->superAdministrador()->create())
        ->post(route('seguridad.roles.store'), ['nombre' => 'Comité', 'permisos' => ['inventado.accion']])
        ->assertSessionHasErrors('permisos.0');

    expect(Rol::where('nombre_rol', 'Comité')->exists())->toBeFalse();
});
