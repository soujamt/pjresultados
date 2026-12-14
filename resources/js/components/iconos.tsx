import {
    Alert as AlertR,
    ArrowLeft as ArrowLeftR,
    ArrowRight as ArrowRightR,
    ArrowUpDown as ArrowUpDownR,
    Bin as BinR,
    Briefcase as BriefcaseR,
    Building as BuildingR,
    Calendar as CalendarR,
    CalendarDays as CalendarDaysR,
    ChartColumn as ChartColumnR,
    Check as CheckR,
    ChevronDown as ChevronDownR,
    ChevronLeft as ChevronLeftR,
    ChevronRight as ChevronRightR,
    ChevronUp as ChevronUpR,
    CircleAlert as CircleAlertR,
    CircleCheck as CircleCheckR,
    ClipboardCheck as ClipboardCheckR,
    ClipboardList as ClipboardListR,
    Clock as ClockR,
    Download as DownloadR,
    Eraser as EraserR,
    Eye as EyeR,
    EyeOff as EyeOffR,
    File as FileR,
    FilePdf as FilePdfR,
    FileSearch as FileSearchR,
    FileSpreadsheet as FileSpreadsheetR,
    FileText as FileTextR,
    FileTxt as FileTxtR,
    FileXls as FileXlsR,
    Filter as FilterR,
    Folder as FolderR,
    Gavel as GavelR,
    Grid2x2 as Grid2x2R,
    History as HistoryR,
    Home as HomeR,
    type IconProps,
    Info as InfoR,
    KeyRound as KeyRoundR,
    Landmark as LandmarkR,
    ListChecks as ListChecksR,
    LoaderCircle as LoaderCircleR,
    Lock as LockR,
    LogIn as LogInR,
    LogOut as LogOutR,
    Mail as MailR,
    MapPin as MapPinR,
    Menu as MenuR,
    Monitor as MonitorR,
    Moon as MoonR,
    MoreVertical as MoreVerticalR,
    PanelLeftClose as PanelLeftCloseR,
    Pen as PenR,
    Plus as PlusR,
    Podium as PodiumR,
    RotateCcw as RotateCcwR,
    Save as SaveR,
    Scale as ScaleR,
    Search as SearchR,
    ShieldCheck as ShieldCheckR,
    ShieldUser as ShieldUserR,
    SquareArrowOutUpRight as SquareArrowOutUpRightR,
    SquareCheck as SquareCheckR,
    SquarePen as SquarePenR,
    SquareX as SquareXR,
    Sun as SunR,
    Table as TableR,
    ToggleOn as ToggleOnR,
    Trophy as TrophyR,
    Undo as UndoR,
    Upload as UploadR,
    User as UserR,
    UserList as UserListR,
    UserX as UserXR,
    Users as UsersR,
    X as XR,
    UserCheck as UserCheckR,
    UserAlert as UserAlertR,
    ScanLine as ScanLineR,
} from '@keyline-icons/react/fill';
import {
    Alert as AlertD,
    ArrowLeft as ArrowLeftD,
    ArrowRight as ArrowRightD,
    ArrowUpDown as ArrowUpDownD,
    Bin as BinD,
    Briefcase as BriefcaseD,
    Building as BuildingD,
    Calendar as CalendarD,
    CalendarDays as CalendarDaysD,
    ChartColumn as ChartColumnD,
    Check as CheckD,
    ChevronDown as ChevronDownD,
    ChevronLeft as ChevronLeftD,
    ChevronRight as ChevronRightD,
    ChevronUp as ChevronUpD,
    CircleAlert as CircleAlertD,
    CircleCheck as CircleCheckD,
    ClipboardCheck as ClipboardCheckD,
    ClipboardList as ClipboardListD,
    Clock as ClockD,
    Download as DownloadD,
    Eraser as EraserD,
    Eye as EyeD,
    EyeOff as EyeOffD,
    File as FileD,
    FilePdf as FilePdfD,
    FileSearch as FileSearchD,
    FileSpreadsheet as FileSpreadsheetD,
    FileText as FileTextD,
    FileTxt as FileTxtD,
    FileXls as FileXlsD,
    Filter as FilterD,
    Folder as FolderD,
    Gavel as GavelD,
    Grid2x2 as Grid2x2D,
    History as HistoryD,
    Home as HomeD,
    Info as InfoD,
    KeyRound as KeyRoundD,
    Landmark as LandmarkD,
    ListChecks as ListChecksD,
    LoaderCircle as LoaderCircleD,
    Lock as LockD,
    LogIn as LogInD,
    LogOut as LogOutD,
    Mail as MailD,
    MapPin as MapPinD,
    Menu as MenuD,
    Monitor as MonitorD,
    Moon as MoonD,
    MoreVertical as MoreVerticalD,
    PanelLeftClose as PanelLeftCloseD,
    Pen as PenD,
    Plus as PlusD,
    Podium as PodiumD,
    RotateCcw as RotateCcwD,
    Save as SaveD,
    Scale as ScaleD,
    Search as SearchD,
    ShieldCheck as ShieldCheckD,
    ShieldUser as ShieldUserD,
    SquareArrowOutUpRight as SquareArrowOutUpRightD,
    SquareCheck as SquareCheckD,
    SquarePen as SquarePenD,
    SquareX as SquareXD,
    Sun as SunD,
    Table as TableD,
    ToggleOn as ToggleOnD,
    Trophy as TrophyD,
    Undo as UndoD,
    Upload as UploadD,
    User as UserD,
    UserList as UserListD,
    UserX as UserXD,
    Users as UsersD,
    X as XD,
    UserCheck as UserCheckD,
    UserAlert as UserAlertD,
    ScanLine as ScanLineD,
} from '@keyline-icons/react/duotone';
import type { ComponentType } from 'react';

export interface PropsIcono extends IconProps {
    /**
     * Dibujo en dos tonos (el cuerpo al 40 % y el detalle entero) en vez del
     * relleno. Va en lo decorativo: los módulos del menú, los encabezados de
     * página, las tarjetas y los estados vacíos. Los controles (botones,
     * campos, menús) usan el relleno.
     */
    duotono?: boolean;
}

export type Icono = ComponentType<PropsIcono>;

/**
 * Los íconos son de Keyline Icons (licencia MIT), en sus estilos «fill» y
 * «duotone». Toman el color del texto (currentColor) y el tamaño se da con
 * clases (size-4, size-5...). Se envuelven aquí para que el resto del código
 * no dependa del paquete: cambiar un dibujo es cambiar una línea.
 */
function icono(Relleno: ComponentType<IconProps>, Duotono: ComponentType<IconProps>, nombre: string): Icono {
    function IconoKeyline({ duotono = false, ...props }: PropsIcono) {
        const Dibujo = duotono ? Duotono : Relleno;

        return <Dibujo aria-hidden="true" focusable="false" {...props} />;
    }

    IconoKeyline.displayName = `Icono${nombre}`;

    return IconoKeyline;
}

/* Controles y acciones comunes. */
export const IconoBuscar = icono(SearchR, SearchD, 'Buscar');
export const IconoBuscarDocumento = icono(FileSearchR, FileSearchD, 'BuscarDocumento');
export const IconoFiltro = icono(FilterR, FilterD, 'Filtro');
export const IconoOrdenar = icono(ArrowUpDownR, ArrowUpDownD, 'Ordenar');
export const IconoBorrador = icono(EraserR, EraserD, 'Borrador');
export const IconoCerrar = icono(XR, XD, 'Cerrar');
export const IconoCheck = icono(CheckR, CheckD, 'Check');
export const IconoCheckCirculo = icono(CircleCheckR, CircleCheckD, 'CheckCirculo');
export const IconoCheckCuadro = icono(SquareCheckR, SquareCheckD, 'CheckCuadro');
export const IconoEquisCuadro = icono(SquareXR, SquareXD, 'EquisCuadro');
export const IconoAlerta = icono(CircleAlertR, CircleAlertD, 'Alerta');
export const IconoAdvertencia = icono(AlertR, AlertD, 'Advertencia');
export const IconoInfo = icono(InfoR, InfoD, 'Info');
export const IconoCargando = icono(LoaderCircleR, LoaderCircleD, 'Cargando');
export const IconoGuardar = icono(SaveR, SaveD, 'Guardar');
export const IconoMas = icono(PlusR, PlusD, 'Mas');
export const IconoEditar = icono(PenR, PenD, 'Editar');
export const IconoEditarDatos = icono(SquarePenR, SquarePenD, 'EditarDatos');
export const IconoPapelera = icono(BinR, BinD, 'Papelera');
export const IconoPuntos = icono(MoreVerticalR, MoreVerticalD, 'Puntos');
export const IconoInterruptor = icono(ToggleOnR, ToggleOnD, 'Interruptor');
export const IconoDeshacer = icono(UndoR, UndoD, 'Deshacer');
export const IconoReintentar = icono(RotateCcwR, RotateCcwD, 'Reintentar');
export const IconoOjo = icono(EyeR, EyeD, 'Ojo');
export const IconoOjoTachado = icono(EyeOffR, EyeOffD, 'OjoTachado');
export const IconoDescargar = icono(DownloadR, DownloadD, 'Descargar');
export const IconoSubir = icono(UploadR, UploadD, 'Subir');
export const IconoEnlaceExterno = icono(SquareArrowOutUpRightR, SquareArrowOutUpRightD, 'EnlaceExterno');
export const IconoFlechaDerecha = icono(ArrowRightR, ArrowRightD, 'FlechaDerecha');
export const IconoFlechaIzquierda = icono(ArrowLeftR, ArrowLeftD, 'FlechaIzquierda');
export const IconoChevronAbajo = icono(ChevronDownR, ChevronDownD, 'ChevronAbajo');
export const IconoChevronArriba = icono(ChevronUpR, ChevronUpD, 'ChevronArriba');
export const IconoChevronIzquierda = icono(ChevronLeftR, ChevronLeftD, 'ChevronIzquierda');
export const IconoChevronDerecha = icono(ChevronRightR, ChevronRightD, 'ChevronDerecha');

/* Marco del sistema: menú, tema y cuenta. */
export const IconoMenu = icono(MenuR, MenuD, 'Menu');
export const IconoPlegarMenu = icono(PanelLeftCloseR, PanelLeftCloseD, 'PlegarMenu');
export const IconoTodas = icono(Grid2x2R, Grid2x2D, 'Todas');
export const IconoSol = icono(SunR, SunD, 'Sol');
export const IconoLuna = icono(MoonR, MoonD, 'Luna');
export const IconoSistema = icono(MonitorR, MonitorD, 'Sistema');
export const IconoAcceder = icono(LogInR, LogInD, 'Acceder');
export const IconoSalir = icono(LogOutR, LogOutD, 'Salir');
export const IconoPersona = icono(UserR, UserD, 'Persona');
export const IconoCorreo = icono(MailR, MailD, 'Correo');
export const IconoCandado = icono(LockR, LockD, 'Candado');
export const IconoLlave = icono(KeyRoundR, KeyRoundD, 'Llave');

/* Módulos y páginas. */
export const IconoInicio = icono(HomeR, HomeD, 'Inicio');
export const IconoSeleccion = icono(ClipboardListR, ClipboardListD, 'Seleccion');
export const IconoProcesos = icono(CalendarDaysR, CalendarDaysD, 'Procesos');
export const IconoUnidades = icono(BuildingR, BuildingD, 'Unidades');
export const IconoPuestos = icono(BriefcaseR, BriefcaseD, 'Puestos');
export const IconoInscripciones = icono(UserListR, UserListD, 'Inscripciones');
export const IconoEvaluacion = icono(ClipboardCheckR, ClipboardCheckD, 'Evaluacion');
export const IconoExamenes = icono(ListChecksR, ListChecksD, 'Examenes');
export const IconoResultados = icono(PodiumR, PodiumD, 'Resultados');
export const IconoSeguridad = icono(ShieldCheckR, ShieldCheckD, 'Seguridad');
export const IconoUsuarios = icono(UsersR, UsersD, 'Usuarios');
export const IconoRoles = icono(ShieldUserR, ShieldUserD, 'Roles');

/* Datos del dominio. */
export const IconoCalendario = icono(CalendarR, CalendarD, 'Calendario');
export const IconoReloj = icono(ClockR, ClockD, 'Reloj');
export const IconoLugar = icono(MapPinR, MapPinD, 'Lugar');
export const IconoInstitucion = icono(LandmarkR, LandmarkD, 'Institucion');
export const IconoBalanza = icono(ScaleR, ScaleD, 'Balanza');
export const IconoMazo = icono(GavelR, GavelD, 'Mazo');
export const IconoTrofeo = icono(TrophyR, TrophyD, 'Trofeo');
export const IconoEstadistica = icono(ChartColumnR, ChartColumnD, 'Estadistica');
export const IconoTabla = icono(TableR, TableD, 'Tabla');
export const IconoHistorial = icono(HistoryR, HistoryD, 'Historial');
export const IconoDescalificar = icono(UserXR, UserXD, 'Descalificar');
export const IconoCarpeta = icono(FolderR, FolderD, 'Carpeta');
export const IconoArchivo = icono(FileR, FileD, 'Archivo');
export const IconoDocumento = icono(FileTextR, FileTextD, 'Documento');
export const IconoHojaCalculo = icono(FileSpreadsheetR, FileSpreadsheetD, 'HojaCalculo');
export const IconoExcel = icono(FileXlsR, FileXlsD, 'Excel');
export const IconoPdf = icono(FilePdfR, FilePdfD, 'Pdf');
export const IconoConHoja = icono(UserCheckR, UserCheckD, 'ConHoja');
export const IconoSinHoja = icono(UserXR, UserXD, 'SinHoja');
export const IconoNombreDistinto = icono(UserAlertR, UserAlertD, 'NombreDistinto');
export const IconoLectora = icono(ScanLineR, ScanLineD, 'Lectora');
export const IconoTxt = icono(FileTxtR, FileTxtD, 'Txt');

/**
 * Los módulos y páginas del menú llegan del servidor con el nombre de su
 * ícono (NavegacionService): aquí se traduce al componente. Lo que no esté en
 * la lista cae en la cuadrícula.
 */
const iconosDelMenu: Record<string, Icono> = {
    inicio: IconoInicio,
    seleccion: IconoSeleccion,
    procesos: IconoProcesos,
    unidades: IconoUnidades,
    puestos: IconoPuestos,
    inscripciones: IconoInscripciones,
    evaluacion: IconoEvaluacion,
    examenes: IconoExamenes,
    resultados: IconoResultados,
    seguridad: IconoSeguridad,
    usuarios: IconoUsuarios,
    roles: IconoRoles,
    auditoria: IconoHistorial,
};

export function iconoDelMenu(nombre: string | null | undefined): Icono {
    return (nombre && iconosDelMenu[nombre]) || IconoTodas;
}
