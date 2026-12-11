<?php

namespace App\Services\Panel;

use Closure;
use Illuminate\Contracts\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\LengthAwarePaginator as LengthAwarePaginatorConcreto;
use Illuminate\Pagination\Paginator;

/**
 * Pagina una consulta en el formato `Paginado` de las páginas React
 * (resources/js/types/index.ts).
 */
final class PaginadoPanel
{
    public const POR_PAGINA = 15;

    /**
     * Si la página pedida quedó vacía (se eliminó el último registro de la
     * última página, o el enlace es viejo) se muestra la última que tiene
     * registros en vez de una tabla vacía.
     *
     * @template TModelo
     *
     * @param  Closure(TModelo): array<string, mixed>  $fila
     * @return array{data: array<int, array<string, mixed>>, total: int, desde: ?int, hasta: ?int, paginaActual: int, ultimaPagina: int}
     */
    public static function de(Builder $consulta, Closure $fila, int $porPagina = self::POR_PAGINA): array
    {
        $paginador = (clone $consulta)->paginate($porPagina);

        if ($paginador->isEmpty() && $paginador->currentPage() > 1 && $paginador->total() > 0) {
            $paginador = (clone $consulta)->paginate($porPagina, page: $paginador->lastPage());
        }

        return self::formato($paginador, $fila);
    }

    /**
     * Una lista que ya está en memoria (las filas analizadas de un Excel),
     * paginada igual que una consulta: con `page` y, si la página pedida no
     * existe, la última.
     *
     * @template TElemento
     *
     * @param  list<TElemento>  $elementos
     * @param  Closure(TElemento): array<string, mixed>  $fila
     * @return array{data: array<int, array<string, mixed>>, total: int, desde: ?int, hasta: ?int, paginaActual: int, ultimaPagina: int}
     */
    public static function deLista(array $elementos, Closure $fila, int $porPagina = self::POR_PAGINA): array
    {
        $total = count($elementos);
        $pagina = min(Paginator::resolveCurrentPage(), max(1, (int) ceil($total / $porPagina)));

        return self::formato(
            new LengthAwarePaginatorConcreto(array_slice($elementos, ($pagina - 1) * $porPagina, $porPagina), $total, $porPagina, $pagina),
            $fila,
        );
    }

    /**
     * @param  LengthAwarePaginator<int, mixed>  $paginador
     * @param  Closure(mixed): array<string, mixed>  $fila
     * @return array{data: array<int, array<string, mixed>>, total: int, desde: ?int, hasta: ?int, paginaActual: int, ultimaPagina: int}
     */
    private static function formato(LengthAwarePaginator $paginador, Closure $fila): array
    {
        return [
            'data' => array_values(array_map($fila, $paginador->items())),
            'total' => $paginador->total(),
            'desde' => $paginador->firstItem(),
            'hasta' => $paginador->lastItem(),
            'paginaActual' => $paginador->currentPage(),
            'ultimaPagina' => $paginador->lastPage(),
        ];
    }
}
