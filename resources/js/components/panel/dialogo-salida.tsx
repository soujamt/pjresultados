import { IconoSalir } from '@/components/iconos';
import { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';
import { useSalidaPendiente } from '@/hooks/use-aviso-salida';
import { useEffect, useState } from 'react';

/**
 * «¿Salir sin guardar?» de las páginas con useAvisoSalida, en lugar del
 * confirm() del navegador. Va una sola vez en el layout del panel.
 *
 * Guarda el último mensaje para que el texto no desaparezca mientras el
 * diálogo se cierra con su animación.
 */
export function DialogoSalida() {
    const { salida, cancelar, confirmar } = useSalidaPendiente();
    const [mensaje, setMensaje] = useState('');

    useEffect(() => {
        if (salida) {
            setMensaje(salida.mensaje);
        }
    }, [salida]);

    return (
        <DialogoConfirmacion
            abierto={salida !== null}
            onCambiar={(abierto) => !abierto && cancelar()}
            titulo="¿Salir sin guardar?"
            descripcion={mensaje}
            textoConfirmar="Salir sin guardar"
            textoCancelar="Seguir editando"
            tono="advertencia"
            icono={IconoSalir}
            onConfirmar={confirmar}
        />
    );
}
