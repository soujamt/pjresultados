import { cn } from '@/lib/utils';

/** Isologo del Poder Judicial: solo el símbolo, sin el nombre. */
export function Isologo({ className, alt = 'Poder Judicial del Perú' }: { className?: string; alt?: string }) {
    return (
        <img
            src="/img/pj-isologo.png"
            alt={alt}
            width={160}
            height={148}
            className={cn('object-contain', className)}
            draggable={false}
        />
    );
}

/**
 * Logo completo con el nombre «Poder Judicial del Perú». El gris original se
 * pierde sobre fondo oscuro, así que en el tema oscuro va una variante con los
 * grises aclarados; los rojos son los mismos. `soloClaro` lo deja siempre en
 * su versión original (sobre una placa blanca).
 */
export function LogoPj({ className, soloClaro = false }: { className?: string; soloClaro?: boolean }) {
    return (
        <span className={cn('inline-block', className)}>
            <img
                src="/img/pj-logo.png"
                alt="Poder Judicial del Perú"
                width={574}
                height={422}
                className={cn('h-full w-auto object-contain', !soloClaro && 'tema-oscuro:hidden')}
                draggable={false}
            />
            {!soloClaro && (
                <img
                    src="/img/pj-logo-oscuro.png"
                    alt="Poder Judicial del Perú"
                    width={574}
                    height={422}
                    className="hidden h-full w-auto object-contain tema-oscuro:block"
                    draggable={false}
                />
            )}
        </span>
    );
}
