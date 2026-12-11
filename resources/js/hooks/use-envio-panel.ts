import { router } from '@inertiajs/react';
import { useState } from 'react';

type Metodo = 'post' | 'put' | 'patch' | 'delete';

/** Lo que acepta router.visit como datos (objeto o FormData). */
type Datos = NonNullable<NonNullable<Parameters<typeof router.visit>[1]>['data']>;

interface OpcionesEnvio {
    /** Cuando el servidor aceptó (aunque el aviso que devuelva sea un rechazo, como «no se puede eliminar»). */
    alExito?: () => void;
    /** Al terminar, haya salido bien o no. */
    alTerminar?: () => void;
}

/** Mensaje de un fallo que no es de validación: sin permiso, cupo agotado o servidor caído. */
function mensajeDeEstado(estado: number): string {
    if (estado === 403) {
        return 'No tienes permiso para realizar esta acción.';
    }

    if (estado === 404) {
        return 'El registro ya no existe. Actualiza la página.';
    }

    if (estado === 429) {
        return 'Demasiados intentos seguidos. Espera un momento.';
    }

    return 'No se pudo completar la acción. Inténtalo de nuevo en un momento.';
}

function avisarError(mensaje: string) {
    router.flash('aviso', { tipo: 'error', mensaje });
}

/**
 * Escrituras de las páginas del panel (guardar, cambiar estado, eliminar):
 * el patrón de la casa (router.post/put/patch/delete) con lo que todas
 * repiten:
 *
 * - `enviando` mientras viaja y `errores` de validación por campo;
 * - conserva el scroll y el estado de la página (el servidor vuelve con back());
 * - 419 (la página caducó): recarga para traer un token nuevo;
 * - sin red, 403, 404, 429 o 500: un aviso de error en vez del modal de
 *   Inertia, y la página sigue como estaba.
 */
export function useEnvioPanel<C extends string = string>() {
    const [enviando, setEnviando] = useState(false);
    const [errores, setErrores] = useState<Partial<Record<C, string>>>({});

    const enviar = (metodo: Metodo, url: string, datos: Datos = {}, opciones: OpcionesEnvio = {}) => {
        const { alExito, alTerminar } = opciones;

        router.visit(url, {
            method: metodo,
            data: datos,
            preserveScroll: true,
            preserveState: true,
            onStart: () => setEnviando(true),
            onError: (recibidos) => setErrores(recibidos as Partial<Record<C, string>>),
            onSuccess: () => {
                setErrores({});
                alExito?.();
            },
            onHttpException: (respuesta) => {
                if (respuesta.status === 419) {
                    window.location.reload();

                    return false;
                }

                avisarError(mensajeDeEstado(respuesta.status));

                return false;
            },
            onNetworkError: () => {
                avisarError('No se pudo conectar. Revisa tu conexión.');

                return false;
            },
            onFinish: () => {
                setEnviando(false);
                alTerminar?.();
            },
        });
    };

    /** Quita el error de un campo al corregirlo. */
    const limpiarError = (campo: C) =>
        setErrores((actuales) => {
            if (!actuales[campo]) {
                return actuales;
            }

            const { [campo]: _quitado, ...resto } = actuales;

            return resto as Partial<Record<C, string>>;
        });

    return { enviando, errores, setErrores, enviar, limpiarError };
}
