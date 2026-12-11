import type { AvisoFlash } from '@/components/panel/avisos';
import type { MarcoPanel } from '@/types/panel';

/**
 * Cuenta con sesión iniciada, tal como la comparte HandleInertiaRequests: solo
 * lo que la interfaz muestra, sin ids ni claves.
 */
export interface UsuarioSesion {
    nombre: string;
    correo: string;
    iniciales: string;
    rol: string;
    esSuper: boolean;
}

/** Props que HandleInertiaRequests::share() manda a todas las páginas. */
export interface SharedProps {
    auth: {
        usuario: UsuarioSesion | null;
    };
    /** Menú y migas del sistema; sin sesión vale null. */
    panel: MarcoPanel | null;
    [key: string]: unknown;
}

/** Listado paginado tal como lo arma PaginadoPanel en el servidor. */
export interface Paginado<T> {
    data: T[];
    total: number;
    desde: number | null;
    hasta: number | null;
    paginaActual: number;
    ultimaPagina: number;
}

/** Opción de un selector: el proceso, la unidad, el puesto. */
export interface Opcion {
    valor: string;
    etiqueta: string;
    detalle?: string;
    cantidad?: number;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: {
            aviso?: AvisoFlash;
        };
    }
}
