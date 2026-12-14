<?php

namespace App\Exports;

use Maatwebsite\Excel\DefaultValueBinder;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;

/**
 * Tipo de cada celda de los Excel que se descargan: como siempre, salvo el
 * texto que empieza con «=». PhpSpreadsheet lo guardaria como formula y Excel
 * la ejecutaria al abrir el archivo, y ese texto puede venir de los datos
 * importados (un nombre en el Anexo 06-A). Aqui queda como texto, tal cual.
 */
abstract class ValoresSinFormulas extends DefaultValueBinder
{
    public function bindValue(Cell $cell, mixed $value): bool
    {
        if (is_string($value) && str_starts_with($value, '=')) {
            $cell->setValueExplicit($value, DataType::TYPE_STRING);

            return true;
        }

        return parent::bindValue($cell, $value);
    }
}
