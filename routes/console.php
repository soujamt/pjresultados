<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * Respaldos de la base (config/backup.php), de madrugada, cuando nadie usa el
 * sistema. Primero se borran los viejos para dejar espacio; la revision de la
 * mañana avisa si el de la noche no se hizo. El servidor debe correr
 * «php artisan schedule:run» cada minuto (ver GUIA-DESARROLLO.md).
 */
Schedule::command('backup:clean')->dailyAt('01:00');
Schedule::command('backup:run --only-db')->dailyAt('01:30')->withoutOverlapping();
Schedule::command('backup:monitor')->dailyAt('08:00');
