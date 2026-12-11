<?php

namespace App\Enums;

/**
 * Estado logico de cualquier registro del sistema. Se guarda como entero
 * porque asi lo esperan los reportes que ya existen en la universidad.
 */
enum EstadoRegistro: int
{
    case Deshabilitado = 0;
    case Habilitado = 1;

    public function etiqueta(): string
    {
        return match ($this) {
            self::Habilitado => 'Habilitado',
            self::Deshabilitado => 'Deshabilitado',
        };
    }

    /**
     * Como viaja a las paginas React: «HABILITADO» o «DESHABILITADO»
     * (EstadoRegistro en resources/js/types/panel.ts).
     */
    public function clave(): string
    {
        return mb_strtoupper($this->name);
    }

    /**
     * El estado de una clave de la URL o de un formulario; null si no es una
     * de las dos (el filtro «todos»).
     */
    public static function desdeClave(?string $clave): ?self
    {
        foreach (self::cases() as $estado) {
            if ($estado->clave() === $clave) {
                return $estado;
            }
        }

        return null;
    }
}
