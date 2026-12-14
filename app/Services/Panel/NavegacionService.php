<?php

namespace App\Services\Panel;

use App\Enums\Permiso;
use App\Models\Usuario;
use App\Services\Auth\AccesoService;

/**
 * Menu del sistema: los modulos de la barra lateral con sus paginas, ya
 * filtrados por los permisos del usuario, y la ruta de navegacion de la
 * cabecera. Es la unica lista de pantallas: el menu, el buscador de paginas
 * y las tarjetas de Inicio salen de aqui.
 *
 * Los iconos se envian por nombre ('procesos', 'usuarios'...) y el frontend
 * los traduce a su componente (iconoDelMenu en resources/js/components/iconos.tsx).
 */
class NavegacionService
{
    public function __construct(private readonly AccesoService $accesos) {}

    /**
     * Modulos con las paginas que el usuario puede ver. Un modulo sin paginas
     * visibles no se envia; Inicio siempre va.
     *
     * @return list<array{id: string, nombre: string, descripcion: string, icono: string, href: string, activo: bool, paginas: list<array{id: string, nombre: string, descripcion: string, icono: string, href: string, activo: bool}>}>
     */
    public function modulos(Usuario $usuario, ?string $rutaActual): array
    {
        $modulos = [];

        foreach ($this->definicion() as $modulo) {
            $paginas = [];

            foreach ($modulo['paginas'] as $pagina) {
                if (! $this->accesos->puede($usuario, $pagina['permiso'])) {
                    continue;
                }

                $paginas[] = [
                    'id' => $pagina['ruta'],
                    'nombre' => $pagina['nombre'],
                    'descripcion' => $pagina['descripcion'],
                    'icono' => $pagina['icono'],
                    'href' => route($pagina['ruta']),
                    'activo' => $pagina['ruta'] === $rutaActual,
                ];
            }

            if ($modulo['paginas'] !== [] && $paginas === []) {
                continue;
            }

            $modulos[] = [
                'id' => $modulo['id'],
                'nombre' => $modulo['nombre'],
                'descripcion' => $modulo['descripcion'],
                'icono' => $modulo['icono'],
                'href' => $paginas[0]['href'] ?? route('inicio'),
                'activo' => $modulo['id'] === 'inicio'
                    ? $rutaActual === 'inicio'
                    : in_array(true, array_column($paginas, 'activo'), true),
                'paginas' => $paginas,
            ];
        }

        return $modulos;
    }

    /**
     * Si la pantalla lleva la columna con las paginas de su modulo. Inicio, el
     * unico modulo sin paginas, va a lo ancho: solo el riel, con la columna
     * plegada.
     */
    public function conColumna(?string $rutaActual): bool
    {
        return $rutaActual !== 'inicio';
    }

    /**
     * «Modulo / Pagina» de la pantalla actual. En Inicio no hay migas: la
     * cabecera muestra solo el titulo.
     *
     * @return list<array{nombre: string}>
     */
    public function migas(?string $rutaActual): array
    {
        foreach ($this->definicion() as $modulo) {
            foreach ($modulo['paginas'] as $pagina) {
                if ($pagina['ruta'] === $rutaActual) {
                    return [['nombre' => $modulo['nombre']], ['nombre' => $pagina['nombre']]];
                }
            }
        }

        return [];
    }

    /**
     * @return list<array{id: string, nombre: string, descripcion: string, icono: string, paginas: list<array{ruta: string, nombre: string, descripcion: string, icono: string, permiso: Permiso}>}>
     */
    private function definicion(): array
    {
        return [
            [
                'id' => 'inicio',
                'nombre' => 'Inicio',
                'descripcion' => 'Resumen del proceso vigente.',
                'icono' => 'inicio',
                'paginas' => [],
            ],
            [
                'id' => 'seleccion',
                'nombre' => 'Proceso de selección',
                'descripcion' => 'Convocatorias, puestos y postulantes.',
                'icono' => 'seleccion',
                'paginas' => [
                    [
                        'ruta' => 'seleccion.procesos',
                        'nombre' => 'Procesos',
                        'descripcion' => 'Convocatorias y datos del Anexo 06-A.',
                        'icono' => 'procesos',
                        'permiso' => Permiso::ProcesosVer,
                    ],
                    [
                        'ruta' => 'seleccion.unidades',
                        'nombre' => 'Unidades',
                        'descripcion' => 'Juzgados, salas y módulos de la Corte.',
                        'icono' => 'unidades',
                        'permiso' => Permiso::UnidadesVer,
                    ],
                    [
                        'ruta' => 'seleccion.puestos',
                        'nombre' => 'Puestos',
                        'descripcion' => 'Puestos convocados por unidad.',
                        'icono' => 'puestos',
                        'permiso' => Permiso::PuestosVer,
                    ],
                    [
                        'ruta' => 'seleccion.inscripciones',
                        'nombre' => 'Inscripciones',
                        'descripcion' => 'Postulantes de la evaluación técnica.',
                        'icono' => 'inscripciones',
                        'permiso' => Permiso::InscripcionesVer,
                    ],
                ],
            ],
            [
                'id' => 'evaluacion',
                'nombre' => 'Evaluación',
                'descripcion' => 'Hojas de la lectora y resultados del Anexo 07.',
                'icono' => 'evaluacion',
                'paginas' => [
                    [
                        'ruta' => 'evaluacion.examenes',
                        'nombre' => 'Exámenes',
                        'descripcion' => 'Carga de la lectora óptica.',
                        'icono' => 'examenes',
                        'permiso' => Permiso::ExamenesVer,
                    ],
                    [
                        'ruta' => 'evaluacion.resultados',
                        'nombre' => 'Resultados',
                        'descripcion' => 'Orden de mérito, PDF y Excel.',
                        'icono' => 'resultados',
                        'permiso' => Permiso::ResultadosVer,
                    ],
                ],
            ],
            [
                'id' => 'seguridad',
                'nombre' => 'Seguridad',
                'descripcion' => 'Cuentas de acceso, permisos y auditoría.',
                'icono' => 'seguridad',
                'paginas' => [
                    [
                        'ruta' => 'seguridad.usuarios',
                        'nombre' => 'Usuarios',
                        'descripcion' => 'Cuentas con acceso al sistema.',
                        'icono' => 'usuarios',
                        'permiso' => Permiso::UsuariosVer,
                    ],
                    [
                        'ruta' => 'seguridad.roles',
                        'nombre' => 'Roles y permisos',
                        'descripcion' => 'Lo que puede hacer cada rol.',
                        'icono' => 'roles',
                        'permiso' => Permiso::RolesVer,
                    ],
                    [
                        'ruta' => 'seguridad.auditoria',
                        'nombre' => 'Auditoría',
                        'descripcion' => 'Quién cambió qué, y quién ingresó.',
                        'icono' => 'auditoria',
                        'permiso' => Permiso::AuditoriaVer,
                    ],
                ],
            ],
        ];
    }
}
