import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Slot } from 'radix-ui';

const buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring active:not-disabled:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default: 'boton-relieve bg-primary text-primary-foreground hover:brightness-[1.04]',
                // Con el relieve del botón principal; --primary solo cambia el color de su borde.
                destructive:
                    'boton-relieve bg-destructive text-white [--primary:var(--destructive)] hover:brightness-[1.06] focus-visible:ring-destructive/40 dark:bg-destructive/80',
                // Acciones que se deshacen pero conviene pensar (deshabilitar). Texto oscuro: el blanco no contrasta sobre ámbar.
                advertencia:
                    'boton-relieve bg-amber-500 text-amber-950 [--primary:var(--color-amber-500)] hover:brightness-[1.05] focus-visible:ring-amber-500/40',
                // Archivos que salen del sistema (Excel): el verde de las hojas de cálculo, con el mismo relieve.
                exito: 'boton-relieve bg-emerald-600 text-white [--primary:var(--color-emerald-600)] hover:brightness-[1.06] focus-visible:ring-emerald-600/40',
                outline: 'border bg-card text-foreground boton-superficie hover:bg-accent hover:text-accent-foreground',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
                // El gris del hover sale de --accent-ghost (más tenue en oscuro): así un hover:bg-… propio lo reemplaza en los dos temas.
                ghost: 'hover:bg-accent-ghost hover:text-accent-foreground',
                // Acento y no primary: con paletas claras (lima, amarillo) primary no se lee como texto sobre blanco.
                link: 'text-acento underline-offset-4 hover:underline active:scale-100',
            },
            size: {
                default: 'h-9 px-4 py-2 has-[>svg]:px-3',
                xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
                sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5',
                lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
                icon: 'size-9',
                'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
                'icon-sm': 'size-8',
                'icon-lg': 'size-10',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

function Button({
    className,
    variant = 'default',
    size = 'default',
    asChild = false,
    ...props
}: React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
    }) {
    const Comp = asChild ? Slot.Root : 'button';

    return (
        <Comp
            data-slot="button"
            data-variant={variant}
            data-size={size}
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
        />
    );
}

export { Button, buttonVariants };
