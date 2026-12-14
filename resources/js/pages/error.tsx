import { IconoFlechaIzquierda, IconoInicio, IconoReintentar } from '@/components/iconos';
import { LogoPj } from '@/components/marca';
import { BotonTema } from '@/components/panel/boton-tema';
import { Button } from '@/components/ui/button';
import { Head } from '@inertiajs/react';

type Estado = 403 | 404 | 419 | 429 | 500 | 503;

interface ErrorProps {
    estado: Estado;
}

/** Qué pasó y qué puede hacer la persona, sin jerga técnica. */
const MENSAJES: Record<Estado, { titulo: string; descripcion: string }> = {
    403: {
        titulo: 'No tienes acceso a esta página',
        descripcion: 'Tu rol no incluye este permiso. Si lo necesitas, pídelo al administrador del sistema.',
    },
    404: {
        titulo: 'No encontramos esta página',
        descripcion: 'La dirección no existe o el registro que buscas ya no está disponible.',
    },
    419: {
        titulo: 'Tu sesión expiró',
        descripcion: 'Por seguridad, la sesión se cierra tras un tiempo sin uso. Vuelve a ingresar para continuar.',
    },
    429: {
        titulo: 'Demasiadas solicitudes',
        descripcion: 'Hiciste muchos intentos seguidos. Espera un minuto y vuelve a intentarlo.',
    },
    500: {
        titulo: 'Algo salió mal',
        descripcion: 'Ocurrió un error inesperado y quedó registrado para revisarlo. Intenta de nuevo en unos minutos.',
    },
    503: {
        titulo: 'Sistema en mantenimiento',
        descripcion: 'Estamos haciendo ajustes. Vuelve a intentarlo en unos minutos.',
    },
};

/**
 * Página de los errores que ve el usuario (bootstrap/app.php). Va sin el marco
 * del panel: un 404 de una dirección que no existe llega sin sesión ni menú.
 * «Ir al inicio» lleva al login si la sesión ya no está.
 */
export default function PaginaError({ estado }: ErrorProps) {
    const { titulo, descripcion } = MENSAJES[estado] ?? MENSAJES[500];
    const reintentable = estado === 429 || estado === 500 || estado === 503;

    return (
        <>
            <Head title={titulo} />

            <div className="flex min-h-dvh flex-col px-6 py-6 sm:px-10">
                <div className="flex justify-end">
                    <BotonTema className="rounded-full border-0 bg-transparent text-muted-foreground shadow-none" />
                </div>

                <main className="flex flex-1 items-center justify-center py-10">
                    <div className="flex w-full max-w-md flex-col items-center text-center">
                        <LogoPj className="h-20" />

                        <p className="mt-10 text-sm font-semibold text-acento tabular-nums">Error {estado}</p>
                        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-balance text-foreground">
                            {titulo}
                        </h1>
                        <p className="mt-3 text-sm text-pretty text-muted-foreground">{descripcion}</p>

                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                            {reintentable ? (
                                <Button variant="outline" onClick={() => window.location.reload()}>
                                    <IconoReintentar />
                                    Reintentar
                                </Button>
                            ) : (
                                <Button variant="outline" onClick={() => window.history.back()}>
                                    <IconoFlechaIzquierda />
                                    Volver
                                </Button>
                            )}
                            <Button asChild>
                                {/* Enlace normal y no de Inertia: vuelve a cargar el panel completo. */}
                                <a href="/inicio">
                                    <IconoInicio />
                                    Ir al inicio
                                </a>
                            </Button>
                        </div>
                    </div>
                </main>

                <p className="text-center text-xs text-muted-foreground">
                    Corte Superior de Justicia de Ucayali · Sistema de Resultados de Evaluación
                </p>
            </div>
        </>
    );
}
