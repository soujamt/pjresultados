import { Button } from '@/components/ui/button';

interface AvisoErrorProps {
    mensaje: string;
    onReintentar: () => void;
}

/**
 * Aviso de que la última recarga no llegó (sin red o error del servidor): la
 * lista que se ve no corresponde a los filtros elegidos hasta reintentar.
 */
export function AvisoError({ mensaje, onReintentar }: AvisoErrorProps) {
    return (
        <div
            role="alert"
            className="mb-3 flex animate-in flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 duration-200 fade-in slide-in-from-top-1 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
        >
            <p>{mensaje}</p>
            <Button variant="outline" size="sm" onClick={onReintentar} className="bg-card">
                Reintentar
            </Button>
        </div>
    );
}
