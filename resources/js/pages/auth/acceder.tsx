import {
    IconoAcceder,
    IconoCandado,
    IconoCargando,
    IconoCorreo,
    IconoExamenes,
    IconoInfo,
    IconoInscripciones,
    IconoOjo,
    IconoOjoTachado,
    IconoPdf,
    type Icono,
} from '@/components/iconos';
import { Isologo, LogoPj } from '@/components/marca';
import { Avisos } from '@/components/panel/avisos';
import { BotonTema } from '@/components/panel/boton-tema';
import { Button } from '@/components/ui/button';
import { InputFlotante } from '@/components/ui/campo-flotante';
import { Checkbox } from '@/components/ui/checkbox';
import { useEnvioPanel } from '@/hooks/use-envio-panel';
import { Head } from '@inertiajs/react';
import { type CSSProperties, type FormEvent, useState } from 'react';

interface AccederProps {
    anio: number;
}

type Campo = 'usuario' | 'clave';

/** Entrada en cascada de los bloques, en CSS (tw-animate-css). */
const ENTRADA = 'animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 ease-out';

const retraso = (milisegundos: number): CSSProperties => ({ animationDelay: `${milisegundos}ms` });

const VENTAJAS: { icono: Icono; titulo: string; detalle: string }[] = [
    {
        icono: IconoInscripciones,
        titulo: 'Padrón de postulantes',
        detalle: 'Puestos e inscritos desde el Excel de la convocatoria.',
    },
    {
        icono: IconoExamenes,
        titulo: 'Lectora de fichas ópticas',
        detalle: 'Las hojas de respuestas se cargan y se verifican al instante.',
    },
    {
        icono: IconoPdf,
        titulo: 'Anexo 07 listo para publicar',
        detalle: 'Orden de mérito en PDF y Excel con el formato oficial.',
    },
];

/** Panel institucional (desde lg): el guinda del Poder Judicial con su trama. */
function PanelInstitucional({ anio }: { anio: number }) {
    return (
        <aside className="relative hidden w-[46%] max-w-3xl shrink-0 flex-col justify-between overflow-hidden bg-pj-900 p-12 lg:flex xl:p-14">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        'radial-gradient(70rem 55rem at 100% -15%, var(--color-pj-600) 0%, transparent 58%), radial-gradient(50rem 50rem at -25% 115%, var(--color-pj-950) 0%, transparent 62%)',
                }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 trama-diagonal text-white opacity-[0.07]"
            />
            <Isologo
                alt=""
                className="pointer-events-none absolute -right-20 -bottom-20 h-[24rem] w-auto opacity-[0.06] brightness-0 invert"
            />

            {/* El logo oficial va sobre blanco, como en sus piezas impresas: sus rojos se pierden sobre el guinda. */}
            <div className={`relative ${ENTRADA}`}>
                <div className="inline-flex rounded-2xl bg-white px-6 py-5 shadow-xl shadow-black/25">
                    <LogoPj soloClaro className="h-24" />
                </div>
                <p className="mt-5 text-sm font-semibold tracking-tight text-white">
                    Corte Superior de Justicia de Ucayali
                </p>
                <p className="mt-0.5 text-xs text-white/60">Pucallpa · Ucayali</p>
            </div>

            <div className="relative max-w-md">
                <div className={ENTRADA} style={retraso(80)}>
                    <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 ring-1 ring-white/15">
                        <span className="size-1.5 rounded-full bg-pj-300" />
                        Comité de Selección de Personal
                    </p>
                    <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-white">
                        Sistema de Resultados de Evaluación
                    </h1>
                    <p className="mt-5 text-sm leading-relaxed text-pretty text-white/70">
                        Registro de procesos de selección, puestos y postulantes, carga de las evaluaciones técnicas y
                        publicación de resultados.
                    </p>
                </div>

                <ul className="mt-9 space-y-4">
                    {VENTAJAS.map(({ icono: IconoVentaja, titulo, detalle }, indice) => (
                        <li
                            key={titulo}
                            className={`flex items-start gap-3.5 ${ENTRADA}`}
                            style={retraso(160 + indice * 70)}
                        >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
                                <IconoVentaja duotono className="size-[18px]" />
                            </span>
                            <span className="min-w-0 pt-0.5">
                                <span className="block text-sm font-medium text-white">{titulo}</span>
                                <span className="block text-[13px] leading-snug text-white/60">{detalle}</span>
                            </span>
                        </li>
                    ))}
                </ul>

                <p className="mt-12 text-xs text-white/45">© {anio} Corte Superior de Justicia de Ucayali</p>
            </div>
        </aside>
    );
}

/**
 * Ingreso al sistema. No hay registro público: las cuentas las crea el
 * administrador desde Seguridad › Usuarios. Las credenciales que no pasan (o
 * el bloqueo tras cinco intentos) vuelven como error del correo.
 */
export default function Acceder({ anio }: AccederProps) {
    const [usuario, setUsuario] = useState('');
    const [clave, setClave] = useState('');
    const [recordarme, setRecordarme] = useState(false);
    const [claveVisible, setClaveVisible] = useState(false);
    const { enviando, errores, enviar, limpiarError } = useEnvioPanel<Campo>();

    const ingresar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();

        if (enviando) {
            return;
        }

        enviar(
            'post',
            '/acceder',
            { usuario, clave, recordarme },
            {
                alTerminar: () => {
                    // Si volvió con errores, el foco va al primer campo que falló.
                    window.requestAnimationFrame(() => {
                        const conError = document.querySelector<HTMLInputElement>('form [aria-invalid="true"]');
                        conError?.focus();
                    });
                },
            },
        );
    };

    return (
        <>
            <Head title="Acceder" />

            <div className="flex min-h-dvh">
                <PanelInstitucional anio={anio} />

                <main className="relative flex flex-1 flex-col px-6 py-6 sm:px-10">
                    <div className="flex justify-end">
                        <BotonTema className="rounded-full border-0 bg-transparent text-muted-foreground shadow-none" />
                    </div>

                    <div className="flex flex-1 items-center justify-center py-8">
                        <div className="w-full max-w-sm">
                            {/* La marca se repite aquí solo donde el panel no se ve. */}
                            <div className={`mb-10 flex flex-col items-center gap-4 lg:hidden ${ENTRADA}`}>
                                <LogoPj className="h-28" />
                                <div className="text-center">
                                    <p className="text-sm font-semibold text-foreground">
                                        Corte Superior de Justicia de Ucayali
                                    </p>
                                    <p className="text-xs text-muted-foreground">Sistema de Resultados de Evaluación</p>
                                </div>
                            </div>

                            <div className={ENTRADA} style={retraso(60)}>
                                <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                                    Iniciar sesión
                                </h2>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Ingresa con el correo asociado a tu cuenta.
                                </p>
                            </div>

                            <form
                                method="post"
                                action="/acceder"
                                onSubmit={ingresar}
                                noValidate
                                className={`mt-8 flex flex-col gap-4 ${ENTRADA}`}
                                style={retraso(120)}
                            >
                                <InputFlotante
                                    id="usuario"
                                    name="usuario"
                                    type="email"
                                    etiqueta="Correo"
                                    ayuda="correo@pj.gob.pe"
                                    icono={IconoCorreo}
                                    autoComplete="username"
                                    autoFocus
                                    value={usuario}
                                    onChange={(evento) => {
                                        setUsuario(evento.target.value);
                                        limpiarError('usuario');
                                    }}
                                    error={errores.usuario}
                                />

                                <InputFlotante
                                    id="clave"
                                    name="clave"
                                    type={claveVisible ? 'text' : 'password'}
                                    etiqueta="Contraseña"
                                    icono={IconoCandado}
                                    autoComplete="current-password"
                                    value={clave}
                                    onChange={(evento) => {
                                        setClave(evento.target.value);
                                        limpiarError('clave');
                                    }}
                                    error={errores.clave}
                                    fin={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => setClaveVisible((visible) => !visible)}
                                            aria-label={
                                                claveVisible ? 'Ocultar la contraseña' : 'Mostrar la contraseña'
                                            }
                                            aria-pressed={claveVisible}
                                            className="text-muted-foreground hover:text-foreground"
                                        >
                                            {claveVisible ? (
                                                <IconoOjoTachado className="size-[18px]" />
                                            ) : (
                                                <IconoOjo className="size-[18px]" />
                                            )}
                                        </Button>
                                    }
                                />

                                <label className="flex w-fit cursor-pointer items-center gap-2.5 py-1 text-sm text-foreground select-none">
                                    <Checkbox
                                        name="recordarme"
                                        checked={recordarme}
                                        onCheckedChange={(marcado) => setRecordarme(marcado === true)}
                                    />
                                    Mantener la sesión iniciada
                                </label>

                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={enviando}
                                    className="mt-1 h-11 w-full text-[15px]"
                                >
                                    {enviando ? (
                                        <IconoCargando className="size-[18px] animate-spin" />
                                    ) : (
                                        <IconoAcceder className="size-[18px]" />
                                    )}
                                    {enviando ? 'Ingresando…' : 'Ingresar'}
                                </Button>
                            </form>

                            <div
                                className={`mt-8 flex gap-3 rounded-xl border bg-muted/50 px-4 py-3 ${ENTRADA}`}
                                style={retraso(180)}
                            >
                                <IconoInfo className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                <p className="text-xs leading-relaxed text-pretty text-muted-foreground">
                                    Las cuentas de acceso las crea el administrador del sistema. Si aún no tienes una o
                                    perdiste el acceso, comunícate con el Comité de Selección.
                                </p>
                            </div>
                        </div>
                    </div>

                    <p className="text-center text-xs text-muted-foreground lg:hidden">
                        © {anio} Corte Superior de Justicia de Ucayali
                    </p>
                </main>
            </div>

            <Avisos />
        </>
    );
}
