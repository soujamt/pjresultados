<?php

use App\Models\Proceso;
use App\Models\Puesto;
use App\Support\AvisoDeCargaPerezosa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\LazyLoadingViolationException;
use Illuminate\Support\Facades\Log;

afterEach(function () {
    Model::handleLazyLoadingViolationUsing(null);
});

beforeEach(function () {
    $proceso = Proceso::factory()->create();
    Puesto::factory()->count(3)->create(['id_pro' => $proceso->id_pro]);
});

it('corta la carga perezosa fuera de produccion para corregirla antes de subirla', function () {
    expect(fn () => Puesto::all()->each(fn (Puesto $puesto) => $puesto->proceso))
        ->toThrow(LazyLoadingViolationException::class);
});

it('en produccion carga la relacion igual y avisa una sola vez en el log', function () {
    Log::spy();
    Model::handleLazyLoadingViolationUsing(new AvisoDeCargaPerezosa);

    $procesos = Puesto::all()->map(fn (Puesto $puesto) => $puesto->proceso?->id_pro);

    expect($procesos->filter())->toHaveCount(3);
    Log::shouldHaveReceived('warning')
        ->once()
        ->withArgs(fn (string $mensaje) => str_contains($mensaje, Puesto::class.'::proceso'));
});
