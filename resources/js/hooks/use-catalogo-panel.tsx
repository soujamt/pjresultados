import { IconoEditar, IconoInterruptor, IconoPapelera } from '@/components/iconos';
import type { AccionFila } from '@/components/panel/acciones-fila';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import type { EstadoRegistro, PermisosCatalogo, RutasFilaCatalogo } from '@/types/panel';
import { type ComponentProps, useState } from 'react';
import type { DialogoConfirmacion } from '@/components/panel/dialogo-confirmacion';

/** Lo mínimo de una fila de catálogo. */
export interface RegistroCatalogo {
    id: number;
    nombre: string;
    estado: EstadoRegistro;
    rutas: RutasFilaCatalogo;
}

/** Cómo se nombra lo que guarda el catálogo, para los textos de las confirmaciones. */
export interface EntidadCatalogo {
    /** «el órgano emisor», «la categoría» */
    conArticulo: string;
    /** Para concordar: «quedará habilitada». */
    femenino?: boolean;
    /** Qué impide eliminarlo: «No se puede eliminar si tiene resoluciones.» */
    alEliminar?: string;
    /** Qué pasa al deshabilitarlo: «Dejará de ofrecerse en el formulario.» */
    alDeshabilitar?: string;
    /** Qué pasa al habilitarlo. */
    alHabilitar?: string;
}

type Confirmacion<T> = { tipo: 'estado' | 'eliminar'; registro: T };

type PropsDialogo = ComponentProps<typeof DialogoConfirmacion>;

/** Mayúscula inicial: «el órgano emisor» → «El órgano emisor». */
const capital = (texto: string) => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

/**
 * Estado de una página de catálogo: el panel lateral de alta y edición, la
 * confirmación de cambiar el estado o eliminar, y el menú de cada fila con
 * solo las acciones que el usuario puede.
 *
 * El formulario se vuelve a montar cada vez que se abre (`claveFormulario`):
 * empieza limpio, o con los datos del registro, sin efectos que lo sincronicen.
 */
export function useCatalogoPanel<T extends RegistroCatalogo>(permisos: PermisosCatalogo, entidad: EntidadCatalogo) {
    const [formulario, setFormulario] = useState<{ abierto: boolean; registro: T | null; vez: number }>({
        abierto: false,
        registro: null,
        vez: 0,
    });
    const [confirmacion, setConfirmacion] = useState<Confirmacion<T> | null>(null);
    const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);
    const { enviando, enviar } = useEnvioPanel();

    const abrirFormulario = (registro: T | null = null) =>
        setFormulario((actual) => ({ abierto: true, registro, vez: actual.vez + 1 }));

    const confirmar = (tipo: Confirmacion<T>['tipo'], registro: T) => {
        setConfirmacion({ tipo, registro });
        setConfirmacionAbierta(true);
    };

    /**
     * Acciones de la fila: Editar, Habilitar/Deshabilitar y Eliminar, según
     * los permisos. `antes` va primero (acciones propias del catálogo).
     */
    const acciones = (registro: T, antes: AccionFila[] = []): AccionFila[] => [
        ...antes,
        ...(permisos.modificar
            ? [{ texto: 'Editar', icono: IconoEditar, alElegir: () => abrirFormulario(registro) }]
            : []),
        ...(permisos.estado && registro.rutas.estado
            ? [
                  {
                      texto: registro.estado === 'HABILITADO' ? 'Deshabilitar' : 'Habilitar',
                      icono: IconoInterruptor,
                      alElegir: () => confirmar('estado', registro),
                  },
              ]
            : []),
        ...(permisos.eliminar && registro.rutas.eliminar
            ? [
                  {
                      texto: 'Eliminar',
                      icono: IconoPapelera,
                      peligro: true,
                      alElegir: () => confirmar('eliminar', registro),
                  },
              ]
            : []),
    ];

    const ejecutar = () => {
        if (!confirmacion) {
            return;
        }

        const { tipo, registro } = confirmacion;
        const url = tipo === 'estado' ? registro.rutas.estado : registro.rutas.eliminar;

        if (!url) {
            return;
        }

        enviar(
            tipo === 'estado' ? 'patch' : 'delete',
            url,
            {},
            {
                alTerminar: () => setConfirmacionAbierta(false),
            },
        );
    };

    const textos = (): Pick<PropsDialogo, 'titulo' | 'descripcion' | 'sujeto' | 'textoConfirmar' | 'tono'> => {
        if (!confirmacion) {
            return { titulo: '', descripcion: '', textoConfirmar: '', tono: 'info' };
        }

        const { tipo, registro } = confirmacion;

        if (tipo === 'eliminar') {
            return {
                titulo: `¿Eliminar ${entidad.conArticulo}?`,
                sujeto: registro.nombre,
                descripcion: ['Se quitará de la lista de forma definitiva.', entidad.alEliminar]
                    .filter(Boolean)
                    .join(' '),
                textoConfirmar: 'Eliminar',
                tono: 'peligro',
            };
        }

        const habilitar = registro.estado !== 'HABILITADO';
        const efecto = habilitar ? entidad.alHabilitar : entidad.alDeshabilitar;
        const estadoNuevo = `${habilitar ? 'habilitad' : 'deshabilitad'}${entidad.femenino ? 'a' : 'o'}`;

        return {
            titulo: `¿${habilitar ? 'Habilitar' : 'Deshabilitar'} ${entidad.conArticulo}?`,
            sujeto: registro.nombre,
            descripcion: efecto ?? `${capital(entidad.conArticulo)} quedará ${estadoNuevo}.`,
            textoConfirmar: habilitar ? 'Habilitar' : 'Deshabilitar',
            tono: habilitar ? 'exito' : 'advertencia',
        };
    };

    return {
        abrirFormulario,
        acciones,
        /**
         * `key` del formulario: lo vuelve a montar al abrirlo. Va aparte de sus
         * props porque React no admite `key` dentro de un spread.
         */
        // Con prefijo: suele ir junto a otros paneles con su propio contador (Ordenar), y dos `key` 0 chocan.
        claveFormulario: `formulario-${formulario.vez}`,
        /** Props del formulario. */
        formulario: {
            abierto: formulario.abierto,
            registro: formulario.registro,
            onCambiar: (abierto: boolean) => setFormulario((actual) => ({ ...actual, abierto })),
        },
        /** Props de <DialogoConfirmacion>. */
        dialogo: {
            abierto: confirmacionAbierta,
            onCambiar: setConfirmacionAbierta,
            cargando: enviando,
            onConfirmar: ejecutar,
            ...textos(),
        } satisfies PropsDialogo,
    };
}
