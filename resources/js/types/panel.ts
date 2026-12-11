/** Una página del menú (NavegacionService). */
export interface PaginaPanel {
    id: string;
    nombre: string;
    descripcion: string;
    /** Nombre del ícono: lo traduce iconoDelMenu(). */
    icono: string;
    href: string;
    activo: boolean;
}

/** Un módulo de la barra lateral con sus páginas. Inicio no tiene páginas. */
export interface ModuloPanel {
    id: string;
    nombre: string;
    descripcion: string;
    icono: string;
    /** Su primera página (o Inicio). */
    href: string;
    activo: boolean;
    paginas: PaginaPanel[];
}

/** «Módulo / Página» de la cabecera. */
export interface MigaPanel {
    nombre: string;
}

/** Marco del sistema que comparte HandleInertiaRequests. */
export interface MarcoPanel {
    modulos: ModuloPanel[];
    migas: MigaPanel[];
    /** false en Inicio, que va a lo ancho: solo el riel, con la columna plegada. */
    columna: boolean;
    rutas: {
        inicio: string;
        /** Cierre de sesión: se llama con POST. */
        salir: string;
    };
}

/** Estado de un registro (App\Enums\EstadoRegistro), como texto. */
export type EstadoRegistro = 'HABILITADO' | 'DESHABILITADO';

/** Filtros comunes de las tablas de catálogo (los normaliza el servidor). */
export interface FiltrosCatalogo {
    q: string;
    estado: EstadoRegistro | null;
}

/** Proceso para los selectores de las pantallas que dependen de uno. */
export interface ProcesoOpcion {
    codigo: string;
    nombre: string;
    habilitado: boolean;
}

/** Qué puede hacer el usuario en una página de catálogo. */
export interface PermisosCatalogo {
    crear: boolean;
    modificar: boolean;
    estado: boolean;
    eliminar: boolean;
}

/** Direcciones de escritura de una fila de catálogo. */
export interface RutasFilaCatalogo {
    actualizar: string;
    /** null: la fila no se puede habilitar ni deshabilitar (tu propia cuenta, el super administrador). */
    estado: string | null;
    /** null: la fila no se puede eliminar. */
    eliminar: string | null;
}
