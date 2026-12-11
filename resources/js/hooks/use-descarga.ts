import { router } from '@inertiajs/react';
import { useState } from 'react';

/** Mensaje legible de una descarga que el servidor rechazó. */
async function mensajeDeError(respuesta: Response): Promise<string> {
    if (respuesta.status === 403) {
        return 'No tienes permiso para descargar este archivo.';
    }

    if (respuesta.status === 419 || respuesta.status === 401) {
        return 'Tu sesión expiró. Vuelve a ingresar para descargar el archivo.';
    }

    try {
        const { message } = (await respuesta.json()) as { message?: string };

        if (message && respuesta.status < 500) {
            return message;
        }
    } catch {
        // La respuesta no era JSON: se usa el mensaje general.
    }

    return 'No se pudo generar el archivo. Inténtalo otra vez en unos minutos.';
}

/** «attachment; filename=resultados.pdf» o «filename*=utf-8''resultados%20t%C3%A9cnica.pdf». */
function nombreDelArchivo(disposicion: string | null): string {
    const codificado = disposicion?.match(/filename\*=(?:UTF-8|utf-8)''([^;]+)/);

    if (codificado) {
        return decodeURIComponent(codificado[1]);
    }

    return disposicion?.match(/filename="?([^";]+)"?/)?.[1] ?? 'descarga';
}

function guardarArchivo(contenido: Blob, nombre: string) {
    const direccion = URL.createObjectURL(contenido);
    const enlace = Object.assign(document.createElement('a'), { href: direccion, download: nombre });

    document.body.append(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(() => URL.revokeObjectURL(direccion), 10_000);
}

/**
 * Descarga un archivo (PDF, Excel) mostrando que se está generando.
 *
 * Con un enlace normal el navegador no avisa nada hasta que el servidor
 * termina, y el PDF de todos los puestos tarda varios segundos. Con fetch se
 * sabe cuándo empieza y cuándo termina, y si el servidor responde con un
 * error (sin permiso, faltan datos) se muestra en un aviso en vez de abrir
 * una página de error.
 */
export function useDescarga() {
    const [descargando, setDescargando] = useState<string | null>(null);

    const descargar = async (url: string) => {
        if (descargando !== null) {
            return;
        }

        setDescargando(url);

        try {
            const respuesta = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });

            if (!respuesta.ok) {
                router.flash('aviso', { tipo: 'error', mensaje: await mensajeDeError(respuesta) });

                return;
            }

            guardarArchivo(await respuesta.blob(), nombreDelArchivo(respuesta.headers.get('Content-Disposition')));
        } catch {
            router.flash('aviso', {
                tipo: 'error',
                mensaje: 'No se pudo descargar el archivo. Revisa tu conexión e inténtalo otra vez.',
            });
        } finally {
            setDescargando(null);
        }
    };

    /** Si se está descargando: cualquier archivo o, con `url`, ese. */
    const estaDescargando = (url?: string) => (url === undefined ? descargando !== null : descargando === url);

    return { descargar, estaDescargando };
}
