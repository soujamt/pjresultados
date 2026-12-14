<?php

namespace App\Models\Concerns;

use App\Enums\EventoAuditoria;
use App\Models\Auditoria;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;

/**
 * Deja en la bitacora cada alta, cambio, baja y restauracion del modelo, con
 * los valores de antes y de despues.
 *
 * Solo ve lo que pasa por Eloquent: un insert, update o delete hecho sobre la
 * consulta (`Modelo::where(...)->delete()`, `upsert`) no dispara eventos. Las
 * cargas masivas ya quedan en tbl_importacion, y el vaciado de examenes se
 * registra a mano en ExamenService.
 *
 * El valor de los atributos ocultos ($hidden, como la clave del usuario) nunca
 * se guarda: de un cambio de clave queda solo que se modifico.
 *
 * @mixin Model
 */
trait Auditable
{
    /**
     * Fechas que cambian solas en cada guardado: no dicen quien cambio que.
     */
    private const SIN_AUDITAR = ['created_at', 'updated_at', 'deleted_at'];

    /**
     * Lo que se anota en lugar del valor de un atributo oculto que cambio.
     */
    private const OCULTO_MODIFICADO = '(modificada)';

    /**
     * Lo que nombra al registro en la bitacora: «SEGURA CAMPOS DELIA»,
     * «002-2026-UE-UCAYALI». Se guarda tal como era en ese momento.
     */
    abstract public function etiquetaDeAuditoria(): string;

    public static function bootAuditable(): void
    {
        static::created(function (self $modelo): void {
            $modelo->auditar(EventoAuditoria::Crear, null, $modelo->valoresAuditables($modelo));
        });

        static::updated(function (self $modelo): void {
            $cambiados = array_keys($modelo->getChanges());
            $visibles = array_diff($cambiados, self::SIN_AUDITAR, $modelo->getHidden());

            // Un oculto que cambio (la clave) se anota sin su valor. El token
            // de «recordarme» cambia solo al ingresar: no es un cambio de datos.
            $ocultos = array_diff(array_intersect($cambiados, $modelo->getHidden()), ['remember_token']);

            if ($visibles === [] && $ocultos === []) {
                return;
            }

            $modelo->auditar(
                EventoAuditoria::Actualizar,
                Arr::only($modelo->valoresAuditables($modelo->comoEraAntes()), $visibles),
                [
                    ...Arr::only($modelo->valoresAuditables($modelo), $visibles),
                    ...array_fill_keys($ocultos, self::OCULTO_MODIFICADO),
                ],
            );
        });

        static::deleted(function (self $modelo): void {
            $modelo->auditar(EventoAuditoria::Eliminar, $modelo->valoresAuditables($modelo), null);
        });

        // Solo los modelos con SoftDeletes disparan «restored»; en el resto no pasa nunca.
        static::registerModelEvent('restored', function (self $modelo): void {
            $modelo->auditar(EventoAuditoria::Restaurar, null, $modelo->valoresAuditables($modelo));
        });
    }

    /**
     * @param  ?array<string, mixed>  $anteriores
     * @param  ?array<string, mixed>  $nuevos
     */
    protected function auditar(EventoAuditoria $evento, ?array $anteriores, ?array $nuevos): void
    {
        Auditoria::registrar(
            evento: $evento,
            tabla: $this->getTable(),
            idRegistro: (int) $this->getKey(),
            descripcion: $this->etiquetaDeAuditoria(),
            anteriores: $anteriores,
            nuevos: $nuevos,
        );
    }

    /**
     * Los atributos como los mostraria la aplicacion (enums por su valor,
     * listas como listas), sin ocultos ni fechas automaticas.
     *
     * @return array<string, mixed>
     */
    protected function valoresAuditables(Model $modelo): array
    {
        return Arr::except($modelo->attributesToArray(), self::SIN_AUDITAR);
    }

    /**
     * Una copia con los valores que tenia en la base antes de guardarse, para
     * que lo de antes y lo de despues se serialicen igual.
     */
    protected function comoEraAntes(): Model
    {
        return (clone $this)->setRawAttributes($this->getRawOriginal());
    }
}
