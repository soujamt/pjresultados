<?php

use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * @return list<string>
 */
function correosEnviados(): array
{
    return collect(app('mailer')->getSymfonyTransport()->messages())
        ->flatMap(fn ($mensaje) => $mensaje->getEnvelope()->getRecipients())
        ->map(fn ($destinatario) => $destinatario->getAddress())
        ->all();
}

beforeEach(function () {
    // Disco vacio: la revision lo da por atrasado, sin ningun respaldo.
    Storage::fake('respaldos');
});

it('programa cada madrugada la limpieza, el respaldo de la base y la revision', function () {
    $tareas = collect(app(Schedule::class)->events())
        ->mapWithKeys(fn (Event $tarea) => [trim(strstr($tarea->command, 'backup:')) => $tarea->expression]);

    expect($tareas->all())->toMatchArray([
        'backup:clean' => '0 1 * * *',
        'backup:run --only-db' => '30 1 * * *',
        'backup:monitor' => '0 8 * * *',
    ]);
});

it('deja en el log un respaldo atrasado aunque no haya correo configurado', function () {
    Log::spy();

    $this->artisan('backup:monitor')->assertFailed();

    Log::shouldHaveReceived('error')
        ->once()
        ->withArgs(fn (string $mensaje, array $contexto = []) => $mensaje === 'Los respaldos de la base necesitan atención.'
            && $contexto['respaldo'] === 'pjresultados'
            && $contexto['problemas'] !== []);
    expect(correosEnviados())->toBe([]);
});

it('avisa por correo a RESPALDOS_CORREO de un respaldo atrasado', function () {
    config(['backup.notifications.mail.to' => ['sistemas@pj.gob.pe']]);

    $this->artisan('backup:monitor')->assertFailed();

    expect(correosEnviados())->toBe(['sistemas@pj.gob.pe']);
});

it('no manda correo cuando los respaldos estan al dia', function () {
    config(['backup.notifications.mail.to' => ['sistemas@pj.gob.pe']]);
    Storage::disk('respaldos')->put('pjresultados/respaldo-2026-12-14-01-30-00.zip', 'zip');

    $this->artisan('backup:monitor')->assertSuccessful();

    expect(correosEnviados())->toBe([]);
});
