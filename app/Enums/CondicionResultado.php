<?php

namespace App\Enums;

/**
 * Columna «CONDICIÓN (APTO - NO APTO)» del Anexo 07.
 */
enum CondicionResultado: string
{
    case Apto = 'apto';
    case NoApto = 'no_apto';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Apto => 'APTO',
            self::NoApto => 'NO APTO',
        };
    }
}
