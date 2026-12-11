import { IconoCerrar } from '@/components/iconos';
import { Button } from '@/components/ui/button';
import { curvaSalida } from '@/lib/movimiento';
import { motion } from 'motion/react';

interface FiltroActivoProps {
    etiqueta: string;
    valor: string;
    onQuitar: () => void;
}

/**
 * Chip de un filtro aplicado, con su botón para quitarlo. Va dentro de un
 * AnimatePresence para entrar y salir con una escala corta.
 */
export function FiltroActivo({ etiqueta, valor, onQuitar }: FiltroActivoProps) {
    return (
        <motion.span
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.18, ease: curvaSalida }}
            className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-md border bg-card ps-2.5 pe-1 text-sm boton-superficie"
        >
            <span className="text-muted-foreground">{etiqueta}:</span>
            <span className="max-w-48 truncate font-medium text-foreground">{valor}</span>
            <Button
                variant="ghost"
                size="icon-xs"
                onClick={onQuitar}
                aria-label={`Quitar el filtro ${etiqueta}: ${valor}`}
                className="size-6 rounded-sm text-muted-foreground hover:text-foreground"
            >
                <IconoCerrar className="size-3.5" />
            </Button>
        </motion.span>
    );
}
