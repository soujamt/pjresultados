import { router } from '@inertiajs/react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

/** La salida que espera respuesta: qué se pierde y cómo seguir si el usuario acepta. */
export interface SalidaPendiente {
    mensaje: string;
    continuar: () => void;
}

let pendiente: SalidaPendiente | null = null;
const oyentes = new Set<() => void>();

function fijarPendiente(siguiente: SalidaPendiente | null) {
    pendiente = siguiente;
    oyentes.forEach((oyente) => oyente());
}

const suscribir = (oyente: () => void) => {
    oyentes.add(oyente);

    return () => oyentes.delete(oyente);
};

/**
 * La salida pendiente, para <DialogoSalida> del layout del panel: el diálogo
 * vive allí y no en cada página para no repetirlo.
 */
export function useSalidaPendiente() {
    const salida = useSyncExternalStore(
        suscribir,
        () => pendiente,
        () => null,
    );

    return {
        salida,
        cancelar: () => fijarPendiente(null),
        confirmar: () => {
            const actual = pendiente;

            fijarPendiente(null);
            actual?.continuar();
        },
    };
}

/**
 * Pregunta antes de salir si hay cambios sin guardar. En las visitas de
 * Inertia que cambian de página (no en las recargas parciales ni en el
 * prefetch) detiene la visita y abre el diálogo del panel; si el usuario
 * acepta, la repite. Al cerrar o recargar la pestaña solo queda el aviso
 * nativo del navegador, que no se puede cambiar.
 *
 * `mensaje` dice qué se pierde: «Los cambios del documento se perderán.»
 *
 * Devuelve `guardando`: póngalo en true al enviar el formulario (y en false
 * al terminar) para que el envío propio no pregunte.
 */
export function useAvisoSalida(hayCambios: boolean, mensaje: string) {
    const guardando = useRef(false);

    useEffect(() => {
        if (!hayCambios) {
            return;
        }

        const alDescargar = (evento: BeforeUnloadEvent) => evento.preventDefault();
        window.addEventListener('beforeunload', alDescargar);

        const quitarAviso = router.on('before', (evento) => {
            const { visit } = evento.detail;

            if (guardando.current || visit.prefetch || visit.only.length > 0 || visit.except.length > 0) {
                return;
            }

            evento.preventDefault();
            fijarPendiente({
                mensaje,
                continuar: () => {
                    // La visita repetida no vuelve a preguntar.
                    guardando.current = true;
                    router.visit(visit.url, {
                        method: visit.method,
                        data: visit.data,
                        replace: visit.replace,
                        preserveScroll: visit.preserveScroll,
                        preserveState: visit.preserveState,
                        headers: visit.headers,
                        forceFormData: visit.forceFormData,
                        queryStringArrayFormat: visit.queryStringArrayFormat,
                        showProgress: visit.showProgress,
                        viewTransition: visit.viewTransition,
                        onFinish: () => (guardando.current = false),
                    });
                },
            });
        });

        return () => {
            window.removeEventListener('beforeunload', alDescargar);
            quitarAviso();
        };
    }, [hayCambios, mensaje]);

    // Si la página se va (por ejemplo, tras guardar), no deja el diálogo abierto.
    useEffect(() => () => fijarPendiente(null), []);

    return guardando;
}
