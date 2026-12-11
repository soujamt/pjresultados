/**
 * Curva de salida fuerte de los portales para Motion: la misma que --ease-out
 * de tokens.css, que usan las utilidades ease-out y las animaciones en CSS.
 */
export const curvaSalida = [0.23, 1, 0.32, 1] as const;

/**
 * Desplazamiento suave, salvo con «reducir movimiento». La regla global de
 * portal.css apaga el scroll-behavior del CSS, pero no frena un scrollTo() o
 * un scrollIntoView() que piden behavior: 'smooth' desde JavaScript.
 *
 * Lee matchMedia: se llama desde efectos y eventos, nunca al renderizar.
 */
export function desplazamiento(): ScrollBehavior {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}
