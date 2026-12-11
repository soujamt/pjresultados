<?php

namespace App\Services\Panel;

use App\Enums\EstadoRegistro;
use App\Models\Proceso;
use App\Models\Puesto;
use App\Models\Unidad;
use App\Services\Seleccion\ProcesoService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Filtros de las tablas del panel tal como llegan en la URL (?q=…&estado=…
 * &proceso=…). Un valor que no existe (un enlace viejo, una URL editada a
 * mano) se descarta en vez de responder con un error.
 */
final class FiltrosPanel
{
    /** Texto del buscador: sin espacios de sobra y de 100 caracteres como máximo. */
    public static function busqueda(Request $request): string
    {
        return Str::of($request->string('q')->value())->squish()->limit(100, '')->value();
    }

    public static function estado(Request $request): ?EstadoRegistro
    {
        return EstadoRegistro::desdeClave($request->string('estado')->value());
    }

    /**
     * Un id numérico de la URL (?unidad=3), o null si no lo es.
     */
    public static function id(Request $request, string $clave): ?int
    {
        $valor = $request->query($clave);

        return is_string($valor) && ctype_digit($valor) ? (int) $valor : null;
    }

    /**
     * El proceso de ?proceso=CODIGO o, sin él (o con uno que no existe), el
     * vigente: el habilitado más reciente.
     */
    public static function proceso(Request $request): ?Proceso
    {
        $codigo = $request->string('proceso')->trim()->value();

        $elegido = $codigo === '' ? null : Proceso::query()->where('codigo_pro', $codigo)->first();

        return $elegido ?? app(ProcesoService::class)->vigente();
    }

    /**
     * Opciones del selector de proceso: todos, del más reciente al más
     * antiguo, con su estado.
     *
     * @return list<array{codigo: string, nombre: string, habilitado: bool}>
     */
    public static function opcionesDeProceso(): array
    {
        return array_values(Proceso::query()
            ->latest('id_pro')
            ->get(['id_pro', 'codigo_pro', 'nombre_pro', 'estado_pro'])
            ->map(fn (Proceso $proceso): array => [
                'codigo' => $proceso->codigo_pro,
                'nombre' => $proceso->nombre_pro,
                'habilitado' => $proceso->estaHabilitado(),
            ])
            ->all());
    }

    /**
     * Opciones del filtro de unidad: las que tienen puestos en el proceso, con
     * cuántos puestos o cuántos inscritos del proceso tiene cada una.
     *
     * @param  'puestos'|'inscripciones'  $contar
     * @return list<array{valor: string, etiqueta: string, cantidad: int}>
     */
    public static function opcionesDeUnidad(Proceso $proceso, string $contar): array
    {
        $delProceso = fn (Builder $consulta) => $consulta->where($consulta->qualifyColumn('id_pro'), $proceso->id_pro);

        return array_values(Unidad::query()
            ->whereHas('puestos', $delProceso)
            ->withCount([$contar => $delProceso])
            ->orderBy('nombre_uni')
            ->get()
            ->map(fn (Unidad $unidad): array => [
                'valor' => (string) $unidad->id_uni,
                'etiqueta' => $unidad->nombre_uni,
                'cantidad' => (int) $unidad->getAttribute("{$contar}_count"),
            ])
            ->all());
    }

    /**
     * Opciones del filtro de puesto (solo los de la unidad elegida, si hay
     * una), con su código y cuántos inscritos tiene cada uno.
     *
     * @return list<array{valor: string, etiqueta: string, detalle: string, cantidad: int}>
     */
    public static function opcionesDePuesto(Proceso $proceso, ?int $unidad): array
    {
        return array_values(Puesto::query()
            ->delProceso($proceso->id_pro)
            ->when($unidad !== null, fn (Builder $consulta) => $consulta->deLaUnidad($unidad))
            ->withCount('inscripciones')
            ->orderBy('nombre_pue')
            ->orderBy('codigo_pue')
            ->get()
            ->map(fn (Puesto $puesto): array => [
                'valor' => (string) $puesto->id_pue,
                'etiqueta' => $puesto->nombre_pue,
                'detalle' => $puesto->codigo_pue,
                'cantidad' => (int) $puesto->inscripciones_count,
            ])
            ->all());
    }
}
