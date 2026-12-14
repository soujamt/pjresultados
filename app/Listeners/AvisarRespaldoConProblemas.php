<?php

namespace App\Listeners;

use Illuminate\Support\Facades\Log;
use Spatie\Backup\Events\UnhealthyBackupWasFound;

/**
 * Deja en el log un respaldo atrasado o que ocupa de mas, al hallarlo la
 * revision diaria (backup:monitor). El paquete solo lo avisa por correo y en
 * la consola de la tarea programada, que nadie mira: sin esto, un servidor sin
 * RESPALDOS_CORREO no dejaria rastro. Los fallos del respaldo y de la limpieza
 * ya los escribe el paquete.
 */
class AvisarRespaldoConProblemas
{
    public function handle(UnhealthyBackupWasFound $evento): void
    {
        Log::error('Los respaldos de la base necesitan atención.', [
            'respaldo' => $evento->backupName,
            'disco' => $evento->diskName,
            'problemas' => $evento->failureMessages->pluck('message')->all(),
        ]);
    }
}
