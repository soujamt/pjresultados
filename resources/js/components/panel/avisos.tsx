import { IconoAlerta, IconoCerrar, IconoCheckCirculo, IconoInfo, type Icono } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { curvaSalida } from '@/lib/movimiento';
import { cn } from '@/lib/utils';
import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

export type TipoAviso = 'exito' | 'error' | 'info';

/**
 * Lo que llega en la clave `aviso` del flash de Inertia. El controlador lo
 * pone con Inertia::flash('aviso', ['tipo' => 'exito', 'mensaje' => '…'])
 * antes de redirigir; una página puede lanzarlo sin servidor con
 * router.flash('aviso', { tipo: 'error', mensaje: '…' }).
 */
export interface AvisoFlash {
    tipo: TipoAviso;
    mensaje: string;
}

interface AvisoEnPantalla extends AvisoFlash {
    id: number;
}

const TIPOS: readonly TipoAviso[] = ['exito', 'error', 'info'];

/** Los errores duran más: piden leerlos y, a veces, hacer algo. */
const DURACION_MS: Record<TipoAviso, number> = { exito: 5000, info: 5000, error: 8000 };

/** Más de tres a la vez tapan la página: al llegar el cuarto se va el más antiguo. */
const MAXIMO_EN_PANTALLA = 3;

const ESTILOS: Record<TipoAviso, { Icono: Icono; color: string }> = {
    exito: { Icono: IconoCheckCirculo, color: 'text-emerald-600 dark:text-emerald-400' },
    error: { Icono: IconoAlerta, color: 'text-red-600 dark:text-red-400' },
    info: { Icono: IconoInfo, color: 'text-sky-600 dark:text-sky-400' },
};

/** Un flash mal armado (otro tipo, sin mensaje) se ignora en vez de romper el layout. */
export function esAvisoFlash(valor: unknown): valor is AvisoFlash {
    if (typeof valor !== 'object' || valor === null) {
        return false;
    }

    const { tipo, mensaje } = valor as Record<string, unknown>;

    return TIPOS.includes(tipo as TipoAviso) && typeof mensaje === 'string' && mensaje.trim() !== '';
}

/**
 * Avisos emergentes del sistema, alimentados por el flash de
 * Inertia v3 (usePage().flash.aviso).
 *
 * Se lee la página y no el evento router.on('flash'): en una carga completa
 * ese evento sale en una microtarea antes de que corran los efectos, así que
 * un aviso que llega con la página (después del ingreso, por ejemplo) se
 * perdería. La página trae el flash tanto en la carga inicial como tras cada
 * visita, y el historial lo guarda vacío: volver atrás no repite avisos.
 * Cada aviso se reconoce por su objeto: una respuesta nueva trae uno nuevo
 * (aunque diga lo mismo) y una recarga de props diferidas reutiliza el mismo.
 *
 * Para los lectores de pantalla hay dos regiones vivas que existen desde el
 * HTML del SSR, vacías: role="status" (éxito, información) y role="alert"
 * (errores). Al llegar un aviso solo su texto entra en la región que toca;
 * una región que aparece ya con texto no siempre se anuncia, y dentro de la
 * tarjeta visible se leería también el botón de cerrar.
 */
export function Avisos() {
    const aviso = usePage().flash?.aviso;
    const [avisos, setAvisos] = useState<AvisoEnPantalla[]>([]);
    const [anunciados, setAnunciados] = useState<{ estado: number | null; alerta: number | null }>({
        estado: null,
        alerta: null,
    });
    const ultimoFlash = useRef<unknown>(undefined);
    const siguienteId = useRef(0);

    // En un efecto y no al renderizar: así el SSR nunca pinta un aviso y la
    // animación de entrada corre en el navegador.
    useEffect(() => {
        if (aviso === ultimoFlash.current) {
            return;
        }

        ultimoFlash.current = aviso;

        if (!esAvisoFlash(aviso)) {
            return;
        }

        siguienteId.current += 1;
        const nuevo: AvisoEnPantalla = { id: siguienteId.current, tipo: aviso.tipo, mensaje: aviso.mensaje.trim() };

        setAvisos((actuales) => [...actuales, nuevo].slice(-MAXIMO_EN_PANTALLA));
        setAnunciados((actuales) =>
            nuevo.tipo === 'error' ? { ...actuales, alerta: nuevo.id } : { ...actuales, estado: nuevo.id },
        );
    }, [aviso]);

    const cerrar = useCallback((id: number) => {
        setAvisos((actuales) => actuales.filter((actual) => actual.id !== id));
    }, []);

    // Cada región repite solo el último aviso que le llegó, mientras siga en
    // pantalla: al cerrarlo se vacía y no vuelve a leer uno anterior.
    const anuncioEstado = avisos.find((actual) => actual.id === anunciados.estado);
    const anuncioAlerta = avisos.find((actual) => actual.id === anunciados.alerta);

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center px-4 pb-4 sm:items-end sm:px-6 sm:pb-6 print:hidden">
            <div role="status" className="sr-only">
                {anuncioEstado && <span key={anuncioEstado.id}>{anuncioEstado.mensaje}</span>}
            </div>
            <div role="alert" className="sr-only">
                {anuncioAlerta && <span key={anuncioAlerta.id}>{anuncioAlerta.mensaje}</span>}
            </div>

            <ol aria-label="Avisos" className="relative flex w-full max-w-sm flex-col gap-2">
                <AnimatePresence initial={false} mode="popLayout">
                    {avisos.map((visible) => (
                        <motion.li
                            key={visible.id}
                            layout="position"
                            initial={{ opacity: 0, y: 16, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.15, ease: curvaSalida } }}
                            transition={{ duration: 0.25, ease: curvaSalida }}
                            className="pointer-events-auto"
                        >
                            <TarjetaAviso aviso={visible} onCerrar={cerrar} />
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ol>
        </div>
    );
}

/**
 * Un aviso con su cierre automático. Se detiene mientras el puntero o el
 * foco están encima (da tiempo a leerlo, WCAG 2.2.1) y vuelve a contar
 * completo al salir, como los avisos del panel.
 */
function TarjetaAviso({ aviso, onCerrar }: { aviso: AvisoEnPantalla; onCerrar: (id: number) => void }) {
    const [pausado, setPausado] = useState(false);
    const { Icono, color } = ESTILOS[aviso.tipo];

    useEffect(() => {
        if (pausado) {
            return;
        }

        const temporizador = window.setTimeout(() => onCerrar(aviso.id), DURACION_MS[aviso.tipo]);

        return () => window.clearTimeout(temporizador);
    }, [pausado, aviso.id, aviso.tipo, onCerrar]);

    return (
        <div
            onPointerEnter={() => setPausado(true)}
            onPointerLeave={() => setPausado(false)}
            onFocus={() => setPausado(true)}
            onBlur={(evento) => {
                if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
                    setPausado(false);
                }
            }}
            className="flex items-start gap-3 rounded-xl border bg-popover py-3 pr-2.5 pl-3.5 text-sm text-popover-foreground sombra-elevada dark:border-white/10"
        >
            <Icono className={cn('mt-px size-5 shrink-0', color)} />
            <p className="min-w-0 flex-1 py-px leading-5 text-pretty">{aviso.mensaje}</p>
            {/* 32px de área para el dedo, con márgenes negativos para no agrandar la tarjeta. */}
            <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onCerrar(aviso.id)}
                aria-label="Cerrar aviso"
                className="-my-1.5 -mr-1 text-muted-foreground hover:text-foreground"
            >
                <IconoCerrar className="size-4" />
            </Button>
        </div>
    );
}
