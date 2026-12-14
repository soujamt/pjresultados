<?php

use App\Http\Controllers\Auth\AccesoController;
use App\Http\Controllers\Auth\SalirController;
use App\Http\Controllers\Evaluacion\DescargarResultadosController;
use App\Http\Controllers\Evaluacion\ExamenController;
use App\Http\Controllers\Evaluacion\ResultadoController;
use App\Http\Controllers\InicioController;
use App\Http\Controllers\Seguridad\AuditoriaController;
use App\Http\Controllers\Seguridad\RolController;
use App\Http\Controllers\Seguridad\UsuarioController;
use App\Http\Controllers\Seleccion\ExportarInscripcionesController;
use App\Http\Controllers\Seleccion\InscripcionController;
use App\Http\Controllers\Seleccion\ProcesoController;
use App\Http\Controllers\Seleccion\PuestoController;
use App\Http\Controllers\Seleccion\UnidadController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/inicio');

/*
 * No hay registro publico: las cuentas las crea el super administrador desde
 * la pantalla de usuarios.
 */
Route::middleware('guest')->group(function () {
    Route::get('/acceder', [AccesoController::class, 'create'])->name('auth.login');
    Route::post('/acceder', [AccesoController::class, 'store'])->middleware('throttle:30,1')->name('auth.acceder');
});

Route::middleware('auth')->group(function () {
    Route::get('/inicio', InicioController::class)->name('inicio');

    Route::name('seleccion.')->group(function (): void {
        Route::get('/procesos', [ProcesoController::class, 'index'])->name('procesos');
        Route::post('/procesos', [ProcesoController::class, 'store'])->name('procesos.store');
        Route::put('/procesos/{proceso}', [ProcesoController::class, 'update'])->name('procesos.update');
        Route::patch('/procesos/{proceso}/estado', [ProcesoController::class, 'estado'])->name('procesos.estado');
        Route::delete('/procesos/{proceso}', [ProcesoController::class, 'destroy'])->name('procesos.destroy');
        Route::get('/unidades', [UnidadController::class, 'index'])->name('unidades');
        Route::post('/unidades', [UnidadController::class, 'store'])->name('unidades.store');
        Route::put('/unidades/{unidad}', [UnidadController::class, 'update'])->name('unidades.update');
        Route::patch('/unidades/{unidad}/estado', [UnidadController::class, 'estado'])->name('unidades.estado');
        Route::delete('/unidades/{unidad}', [UnidadController::class, 'destroy'])->name('unidades.destroy');
        Route::get('/puestos', [PuestoController::class, 'index'])->name('puestos');
        Route::post('/puestos', [PuestoController::class, 'store'])->name('puestos.store');
        Route::post('/puestos/importar', [PuestoController::class, 'importar'])->name('puestos.importar');
        Route::put('/puestos/{puesto}', [PuestoController::class, 'update'])->name('puestos.update');
        Route::patch('/puestos/{puesto}/estado', [PuestoController::class, 'estado'])->name('puestos.estado');
        Route::delete('/puestos/{puesto}', [PuestoController::class, 'destroy'])->name('puestos.destroy');
        Route::get('/inscripciones', [InscripcionController::class, 'index'])->name('inscripciones');
        Route::post('/inscripciones/importar', [InscripcionController::class, 'importar'])->name('inscripciones.importar');
        Route::delete('/inscripciones/{inscripcion}', [InscripcionController::class, 'destroy'])->name('inscripciones.destroy');
        Route::get('/inscripciones/{proceso:codigo_pro}/excel', ExportarInscripcionesController::class)->name('inscripciones.excel');
    });

    Route::name('evaluacion.')->group(function (): void {
        Route::get('/examenes', [ExamenController::class, 'index'])->name('examenes');
        Route::post('/examenes/revisar', [ExamenController::class, 'revisar'])->name('examenes.revisar');
        Route::post('/examenes/importar', [ExamenController::class, 'importar'])->name('examenes.importar');
        Route::delete('/examenes', [ExamenController::class, 'vaciar'])->name('examenes.vaciar');
        Route::get('/examenes/{examen}/hoja', [ExamenController::class, 'hoja'])->name('examenes.hoja');
        Route::get('/resultados', [ResultadoController::class, 'index'])->name('resultados');
        Route::put('/resultados/publicacion', [ResultadoController::class, 'publicacion'])->name('resultados.publicacion');
        Route::post('/resultados/descalificaciones/{inscripcion}', [ResultadoController::class, 'descalificar'])->name('resultados.descalificar');
        Route::delete('/resultados/descalificaciones/{inscripcion}', [ResultadoController::class, 'quitarDescalificacion'])->name('resultados.quitar');
        Route::get('/resultados/{proceso:codigo_pro}/{formato}', DescargarResultadosController::class)
            ->whereIn('formato', ['pdf', 'excel'])
            ->name('resultados.descargar');
    });

    Route::prefix('seguridad')->name('seguridad.')->group(function (): void {
        Route::get('/usuarios', [UsuarioController::class, 'index'])->name('usuarios');
        Route::post('/usuarios', [UsuarioController::class, 'store'])->name('usuarios.store');
        Route::put('/usuarios/{usuario}', [UsuarioController::class, 'update'])->name('usuarios.update');
        Route::patch('/usuarios/{usuario}/estado', [UsuarioController::class, 'estado'])->name('usuarios.estado');
        Route::delete('/usuarios/{usuario}', [UsuarioController::class, 'destroy'])->name('usuarios.destroy');
        Route::get('/roles', [RolController::class, 'index'])->name('roles');
        Route::post('/roles', [RolController::class, 'store'])->name('roles.store');
        Route::put('/roles/{rol}', [RolController::class, 'update'])->name('roles.update');
        Route::patch('/roles/{rol}/estado', [RolController::class, 'estado'])->name('roles.estado');
        Route::delete('/roles/{rol}', [RolController::class, 'destroy'])->name('roles.destroy');
        Route::get('/auditoria', AuditoriaController::class)->name('auditoria');
    });

    Route::post('/salir', SalirController::class)->name('auth.salir');
});
