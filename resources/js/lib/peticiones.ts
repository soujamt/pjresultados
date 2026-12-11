/**
 * Peticiones JSON y subidas fuera de las visitas de Inertia (búsqueda de DNI,
 * adjuntos). Laravel deja el token CSRF en la cookie XSRF-TOKEN y lo acepta
 * en la cabecera X-XSRF-TOKEN.
 */

function tokenXsrf(): string {
    const cookie = document.cookie.split('; ').find((parte) => parte.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : '';
}

const cabeceras = () => ({
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'X-XSRF-TOKEN': tokenXsrf(),
});

export class ErrorDePeticion extends Error {
    constructor(
        message: string,
        public estado: number,
        public errores: Record<string, string[]> = {},
    ) {
        super(message);
    }
}

/** Mensaje legible de una respuesta de error de Laravel (validación, cupo, servidor). */
function mensajeDe(estado: number, cuerpo: { message?: string; errors?: Record<string, string[]> } | null): string {
    const primerError = cuerpo?.errors ? Object.values(cuerpo.errors)[0]?.[0] : undefined;

    if (primerError) return primerError;
    if (estado === 429) return cuerpo?.message || 'Demasiados intentos seguidos. Espera un momento.';
    if (estado === 413) return 'El archivo es demasiado grande.';
    if (estado >= 500 || !cuerpo?.message) return 'El servidor no respondió. Inténtalo de nuevo en un momento.';

    return cuerpo.message;
}

export async function getJson<T>(url: string): Promise<T> {
    let respuesta: Response;

    try {
        respuesta = await fetch(url, { headers: cabeceras(), credentials: 'same-origin' });
    } catch {
        throw new ErrorDePeticion('No se pudo conectar. Revisa tu conexión.', 0);
    }

    const cuerpo = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
        throw new ErrorDePeticion(mensajeDe(respuesta.status, cuerpo), respuesta.status, cuerpo?.errors ?? {});
    }

    return cuerpo as T;
}

export async function postJson<T>(url: string, datos: Record<string, unknown>): Promise<T> {
    let respuesta: Response;

    try {
        respuesta = await fetch(url, {
            method: 'POST',
            headers: { ...cabeceras(), 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(datos),
        });
    } catch {
        throw new ErrorDePeticion('No se pudo conectar. Revisa tu conexión.', 0);
    }

    const cuerpo = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
        throw new ErrorDePeticion(mensajeDe(respuesta.status, cuerpo), respuesta.status, cuerpo?.errors ?? {});
    }

    return cuerpo as T;
}

/**
 * Sube un archivo con XMLHttpRequest (fetch no informa el avance de la
 * subida). `alAvanzar` recibe de 0 a 100; `abortar` cancela la subida.
 */
export function subirArchivo<T>(
    url: string,
    campos: Record<string, string | Blob>,
    alAvanzar: (porcentaje: number) => void,
): { promesa: Promise<T>; abortar: () => void } {
    const xhr = new XMLHttpRequest();

    const promesa = new Promise<T>((resolver, rechazar) => {
        const datos = new FormData();
        Object.entries(campos).forEach(([clave, valor]) => datos.append(clave, valor));

        xhr.open('POST', url);
        xhr.withCredentials = true;
        Object.entries(cabeceras()).forEach(([clave, valor]) => xhr.setRequestHeader(clave, valor));

        xhr.upload.onprogress = (evento) => {
            if (evento.lengthComputable) {
                alAvanzar(Math.round((evento.loaded / evento.total) * 100));
            }
        };

        xhr.onload = () => {
            let cuerpo = null;

            try {
                cuerpo = JSON.parse(xhr.responseText);
            } catch {
                // Sin JSON: un error del servidor o del proxy.
            }

            if (xhr.status >= 200 && xhr.status < 300) {
                resolver(cuerpo as T);
            } else {
                rechazar(new ErrorDePeticion(mensajeDe(xhr.status, cuerpo), xhr.status, cuerpo?.errors ?? {}));
            }
        };
        xhr.onerror = () => rechazar(new ErrorDePeticion('No se pudo subir el archivo. Revisa tu conexión.', 0));
        xhr.onabort = () => rechazar(new ErrorDePeticion('Subida cancelada.', -1));

        xhr.send(datos);
    });

    return { promesa, abortar: () => xhr.abort() };
}
