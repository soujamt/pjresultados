# Guía de desarrollo · Resultados PJ

Sistema de resultados de la evaluación técnica de los procesos de selección de personal de la
**Corte Superior de Justicia de Ucayali** (Poder Judicial del Perú). Esta guía sirve para instalar el
proyecto en otra computadora y continuar el desarrollo con las mismas convenciones.

---

## 1. Estado actual

| Módulo | Estado |
| --- | --- |
| Acceso (login, bloqueo tras 5 intentos) | ✅ Operativo |
| Seguridad: usuarios, roles y permisos por acción | ✅ Operativo |
| Procesos de selección | ✅ Operativo |
| Unidades de organización | ✅ Operativo |
| Puestos (importación desde el Anexo 06-A) | ✅ Operativo |
| Inscripciones (importación con DNI, filtros, Excel para la lectora óptica) | ✅ Operativo |
| Exámenes (carga del .txt de la lectora óptica, verificación por DNI, hoja de respuestas) | ✅ Operativo |
| Resultados (Anexo 07: orden de mérito, aptos, descalificaciones, PDF y Excel) | ✅ Operativo |
| Respaldo diario de la base, con limpieza y aviso si se atrasa | ✅ Operativo |

Datos cargados en la base de desarrollo original: proceso **002-2026-UE-UCAYALI**, 27 puestos, 18 unidades de
organización y 682 postulantes. **Esos datos no están en el repositorio** (ver sección 4).

---

## 2. Tecnologías

| Capa | Tecnología |
| --- | --- |
| Backend | PHP 8.4 · Laravel 13 |
| Interfaz | Inertia 3 · React 19 · TypeScript · componentes de shadcn/ui (Radix) · Tailwind CSS 4 |
| Excel | `maatwebsite/excel` 4 para exportar · `App\Services\Excel\LectorXlsx` propio para importar |
| PDF | `barryvdh/laravel-dompdf` 3 (Anexo 07 de resultados, en Arial) |
| Íconos | Keyline Icons (MIT), estilos *fill* y *duotone* |
| Tipografía | IBM Plex Sans (paquete `@fontsource/ibm-plex-sans`), servida por el propio servidor |
| Pruebas y calidad | Pest 4 · PHPStan (Larastan) · Pint · TypeScript · Prettier |
| Base de datos | SQLite en desarrollo (compatible con MySQL/MariaDB) |

---

## 3. Instalación en una computadora nueva

### Requisitos

- **PHP 8.4** con las extensiones `zip`, `gd`, `xml`, `mbstring`, `fileinfo` y `pdo_sqlite`.
  En Windows lo más simple es [Laravel Herd](https://herd.laravel.com), que ya las trae.
- **Composer 2**
- **Node 22** y **npm**
- **Git** con acceso por SSH al repositorio `git@github.com:soujamt/pjresultados.git`

### Pasos

```bash
git clone git@github.com:soujamt/pjresultados.git
cd pjresultados

composer install
cp .env.example .env
php artisan key:generate

# Base de datos SQLite (en Windows PowerShell: New-Item database/database.sqlite)
touch database/database.sqlite
php artisan migrate --seed

npm install
npm run build

# Chromium para las pruebas de navegador (tests/Browser), una sola vez
npx playwright install chromium
```

`migrate --seed` crea el rol **Super Administrador**, la cuenta inicial y el proceso 002-2026-UE-UCAYALI.

- Usuario: `admin@pj.gob.pe`
- Contraseña: `admin1234`

Para no dejar esa contraseña, define antes de sembrar `ADMIN_USUARIO` y `ADMIN_CLAVE` en el `.env`, o cámbiala
desde **Seguridad › Usuarios** después de entrar. En producción `ADMIN_CLAVE` es obligatoria: sin ella, o con
`admin1234`, el seeder se detiene sin crear la cuenta.

### Levantar el proyecto

- **Con Herd:** si la carpeta está dentro de una ruta enlazada por Herd, el sitio queda en
  `http://pjresultados.test`.
- **Sin Herd:** `php artisan serve` y entra a `http://localhost:8000`.
- **Desarrollo de interfaz:** `npm run dev` (o `composer run dev`) recarga la interfaz al guardar.

> Si detienes `npm run dev` y la página queda en blanco o sin estilos, borra el archivo `public/hot` y ejecuta
> `npm run build`: ese archivo le dice a Laravel que pida la interfaz al servidor de Vite.

### Respaldos de la base

Cada madrugada el sistema respalda la base de datos en el mismo servidor (spatie/laravel-backup,
`config/backup.php`). Solo la base: no hay archivos subidos que guardar, y el `.env` queda fuera a propósito
porque lleva las claves.

| Hora | Tarea | Qué hace |
| --- | --- | --- |
| 01:00 | `backup:clean` | Borra los viejos: guarda todos los de 7 días, luego uno por día, semana, mes y año |
| 01:30 | `backup:run --only-db` | Vuelca la base con `mysqldump`, la comprime y comprueba el zip |
| 08:00 | `backup:monitor` | Avisa si el último respaldo tiene más de un día o si ocupan más de 5 GB |

Los zip quedan en `storage/app/respaldos/pjresultados`, fuera de la carpeta pública. Para que corran, el
servidor debe ejecutar el programador de Laravel cada minuto:

- **Linux (cron):** `* * * * * cd /ruta/del/sistema && php artisan schedule:run >> /dev/null 2>&1`
- **Windows:** una tarea del Programador de tareas que corra `php artisan schedule:run` en la carpeta del
  sistema cada minuto.

En el `.env` del servidor (todas opcionales):

| Variable | Para qué |
| --- | --- |
| `RESPALDOS_CORREO` | Correos que reciben el aviso de un respaldo fallido o atrasado, separados por comas. Requiere el correo configurado (`MAIL_*`) |
| `RESPALDOS_CLAVE` | Cifra los zip con AES-256. Guardarla aparte: sin ella no se pueden abrir |
| `RESPALDOS_RUTA` | Otra carpeta o partición para los respaldos |
| `DB_DUMP_RUTA` | Carpeta de `mysqldump` si no está en el PATH del servidor |

Haya correo o no, un respaldo fallido o atrasado queda como `ERROR` en `storage/logs/laravel.log`.

- **Ver los respaldos:** `php artisan backup:list`.
- **Respaldar ahora**, por ejemplo antes de una importación grande: `php artisan backup:run --only-db`.
- **Restaurar:** descomprimir el zip (con `RESPALDOS_CLAVE` si está cifrado). Dentro, en `db-dumps`, está el
  `.sql.gz`, que se carga con `gunzip -c archivo.sql.gz | mysql -u usuario -p base`.

> Al estar en el mismo servidor, protegen de un error o un borrado en la base, no de perder el servidor o su
> disco. Conviene copiar de vez en cuando la carpeta de respaldos a otro equipo.

---

## 4. Cargar los datos de postulantes

Los listados con DNI son **datos personales** y no se suben al repositorio. Copia el Excel por un medio
seguro (no por correo ni chat) y cárgalo con el comando o desde la pantalla:

```bash
# Carga postulantes, crea los puestos que falten y les registra su unidad de organización
php artisan pj:importar-inscripciones "C:\ruta\DATA GENERAL - POSTULANTES PESP PJ.xlsx"

# Solo puestos (acepta también el Anexo 06-A sin DNI)
php artisan pj:importar-puestos "C:\ruta\Anexo 06-A.xlsx"
```

Ambos comandos usan el proceso habilitado más reciente; para otro, agrega `--proceso=002-2026-UE-UCAYALI`.
Desde la interfaz: **Inscripciones › Importar desde Excel**.

Formato que se reconoce (la cabecera puede estar en cualquier fila entre las primeras 40 y empezar en
cualquier columna): `Nº`, `DNI` o `DOCUMENTO NACIONAL DE IDENTIDAD (DNI)`, `APELLIDOS Y NOMBRES`,
`CÓDIGO DE PUESTO`, `PUESTO` y `UNIDAD DE ORGANIZACIÓN`. Las columnas `PABELLÓN`, `PISO` y `AULA` se ignoran
a propósito. Si hay una sola observación no se guarda nada y se informa la fila exacta.

### Exámenes de la lectora óptica

```bash
php artisan pj:importar-examenes "C:\ruta\23-09-2026_11-41-28.txt"
```

Desde la interfaz: **Exámenes › Importar desde la lectora**. Al elegir el archivo se muestra una vista previa
sin guardar nada (hojas, quiénes quedarán sin examen, nombres distintos, puntajes y observaciones) y solo se
escribe al confirmar. El .txt viene en Windows-1252, separado por punto
y coma, con la cabecera `NRO DE DNI;APELLIDOS Y NOMBRES;Nota 30;Aciertos;Errores;Blancos;Dobles;RESPUESTAS;`
y una columna por pregunta después de `RESPUESTAS`. El puntaje es el número de aciertos. Se rechaza todo el
archivo si un DNI no está inscrito o se repite, si la nota no es igual a los aciertos o si una hoja suma un
total de preguntas distinto al de las demás. Un nombre distinto al del padrón no detiene la carga: queda
marcado para revisarlo con el filtro «Nombre distinto». Volver a subir un archivo actualiza por DNI, así que
los lotes se pueden cargar uno tras otro; **Vaciar exámenes** borra las hojas de prueba antes de las reales.

Para ensayar sin hojas reales hay un generador de archivos ficticios con el mismo formato (30 preguntas, nota
igual a los aciertos). No se ejecuta en producción y por defecto escribe en `storage/app/private/lectora/`, que
no se sube al repositorio porque lleva los DNI del padrón:

```bash
php artisan pj:generar-examenes-ficticios --faltantes=3            # 3 inscritos al azar no se presentan
php artisan pj:generar-examenes-ficticios --faltantes=3 --semilla=7 # siempre el mismo archivo
```

### Resultados (Anexo 07)

Se calculan al momento con los exámenes cargados (`app/Services/Evaluacion/ResultadoService.php`):

| Columna | Cálculo |
| --- | --- |
| Nota obtenida | aciertos de la hoja (sobre 30) |
| Nota parcial | nota × 20 / 30, se muestra con 2 decimales |
| Puntaje de evaluación técnica | nota parcial exacta × 0,3 (= nota × 0,2), con 2 decimales |
| Condición | APTO si el puntaje ≥ puntaje mínimo del proceso (3,9 por defecto: hacen falta 20 aciertos) |

El orden es de mayor a menor puntaje y los empates van por orden alfabético (la Ñ después de la N, sin
depender de la extensión intl). Observaciones automáticas: «NO ALCANZÓ EL PUNTAJE MÍNIMO APROBATORIO» y «NO SE
PRESENTÓ» (sin hoja). Las demás (se retiró de la sala, etc.) se registran con **Descalificar** y dejan al
postulante NO APTO con puntaje 0. El pie del anexo necesita los **Datos de la publicación** (fecha límite y
correo para los documentos, fecha, ciudad y comité); sin ellos no se descarga nada.

El PDF (`app/Services/Reportes/PdfDeResultados.php` con la vista `resources/views/reportes/resultados-tecnica.blade.php`)
y el Excel (`app/Exports/ResultadosTecnicaExport.php`, una sola hoja) replican el Anexo 07 como lo publica la
Corte: la cabecera (logo, proceso, entidad, régimen) una sola vez, los puestos uno tras otro con su tabla y, al
final, una sola vez el párrafo de los aptos, la fecha y el comité. El Excel lleva «Página N de M» abajo a la
derecha; el PDF no muestra número de página. Ambos usan las medidas del Excel guardado como PDF (márgenes
amplios, tabla a 6 pt). El logo de los reportes es
`public/img/pj-logo-reporte.jpg`, sin transparencia: Dompdf procesa lento los PNG con canal alfa.

**El PDF se descarga de dos formas** (menú del botón PDF, parámetro `repetir_titulos`): con la fila de títulos
de cada tabla solo al inicio del puesto (`0`: si la tabla sigue en otra página, continúan solo las filas) o
repetida en cada página por la que sigue la tabla (`1`, lo que se usa si no se indica). En la vista la
diferencia es dónde va la fila de títulos (`resultados-tecnica-titulos.blade.php`): en `<thead>` Dompdf la
repite; como primera fila de `<tbody>` sale una sola vez.

**El Excel también se descarga de dos formas** (menú del botón Excel cuando hay más de un puesto, parámetro
`hoja_por_puesto`): todo en una hoja como el PDF (`0`, lo que se usa si no se indica) o una hoja por puesto
(`1`, `app/Exports/ResultadosTecnicaPorPuestoExport.php`), donde cada hoja es un anexo completo con su cabecera
y su cierre, lleva por nombre el código del puesto y repite la fila de títulos al imprimir. Las hojas las
dibuja el mismo `ResultadosTecnicaExport` con un solo puesto, así que un cambio de formato vale para las dos.

**Los dos van en Arial.** Arial es de Microsoft y no se puede redistribuir, así que no está en el repositorio:
`app/Services/Reportes/FuenteArial.php` registra la del sistema la primera vez y Dompdf la copia a
`storage/fonts` (fuera de git). En Windows ya está; en un servidor Linux hay que instalarla
(`sudo apt install ttf-mscorefonts-installer`) o indicar la carpeta con `PDF_FUENTE_ARIAL`. Si no la
encuentra, el PDF sale en Helvetica, que tiene las mismas medidas.

**Saltos de página del PDF** (reglas `tr.inicio`, `tr.final` y `.cierre` de la vista): los datos del puesto
no se separan de su tabla, cada tabla empieza con al menos tres filas y termina con al menos cuatro en su
última página, y el cierre va dentro del último puesto para que, si no entra, pase a la página siguiente con
las últimas filas. El test «no deja nada suelto al cortar las páginas» cubre, con Arial y con Helvetica, los
documentos en los que fallaría sin esas reglas; si se cambian medidas o márgenes, conviene revisar que sigan
siendo casos críticos. En el Excel los saltos los decide Excel al imprimir.

---

## 5. Estructura del proyecto

```
app/
├─ Console/Commands/      pj:importar-puestos, pj:importar-inscripciones, pj:importar-examenes,
│                         pj:generar-examenes-ficticios
├─ Enums/                 Permiso (recurso.accion), EstadoRegistro, TipoImportacion, CondicionResultado,
│                         ComiteSeleccion
├─ Exports/               Exportaciones de maatwebsite/excel (PostulantesLectoraExport, ResultadosTecnicaExport)
├─ Http/
│  ├─ Controllers/        Un controlador por pantalla (Inertia::render y sus acciones), descargas y cierre de sesión
│  ├─ Middleware/         HandleInertiaRequests: la cuenta y el menú que reciben todas las páginas
│  └─ Requests/           Form Requests: permiso, reglas y mensajes de cada formulario
├─ Models/ (+ Concerns/)  Eloquent; trait TieneEstado para habilitar/deshabilitar
└─ Services/
   ├─ Auth/               Autenticación y permisos (AccesoService, cacheado por rol)
   ├─ Evaluacion/         Lector del .txt de la lectora, importador y consultas de exámenes
   ├─ Excel/              LectorXlsx (lee .xlsx por streaming, sin librerías)
   ├─ Panel/              Menú (NavegacionService), filtros de la URL y paginación de las tablas
   ├─ Seguridad/          Usuarios y roles
   └─ Seleccion/          Procesos, unidades, puestos, inscripciones e importadores
resources/js/
├─ app.tsx                Arranque de Inertia
├─ pages/<modulo>/<pagina>.tsx   Una página por pantalla (auth/acceder, seleccion/puestos, …)
├─ layouts/               panel-layout: menú lateral y encabezado del sistema interno
├─ components/ui/         Componentes de shadcn/ui adaptados (botón, campos flotantes, combobox, menús…)
├─ components/panel/      Piezas del panel: tablas, filtros, panel lateral, confirmaciones, descargas, avisos
├─ components/evaluacion/ Importación de la lectora y hoja de respuestas
├─ components/iconos.tsx  Íconos del sistema
├─ hooks/                 Tablas con filtros en la URL, envío de formularios, descargas, tema
└─ lib/ · types/          Utilidades, peticiones y tipos de las props
resources/views/
├─ app.blade.php          Vista raíz de Inertia (aplica el tema antes del primer pintado)
└─ reportes/              Vistas del PDF del Anexo 07
tests/Feature/            Pruebas por módulo; tests/Support arma Excel de prueba (Anexo06A, ConstructorXlsx)
```

---

## 6. Convenciones del código

**Base de datos**
- Tablas `tbl_<entidad>` en singular; cada columna con el sufijo de su tabla: `id_pue`, `codigo_pue`,
  `estado_pue`. La clave foránea se llama igual que la primaria referida (`tbl_puesto.id_uni`).
- Estado lógico `estado_<sufijo>` con el enum `EstadoRegistro` y `SoftDeletes` para borrar.
- **Nunca editar una migración ya subida**: crear una nueva con `php artisan make:migration`.

**Capas**
- El controlador solo **autoriza, valida, llama a un servicio y responde**: `Inertia::render` con las props de
  la página o, tras una acción, `$this->avisar('Mensaje.')`, que vuelve atrás con un aviso. La lógica vive en
  `app/Services`.
- La validación y sus mensajes van en un Form Request (`app/Http/Requests`); el formulario muestra cada error
  junto a su campo.
- Los servicios lanzan `RuntimeException` con un mensaje para el usuario; el controlador lo muestra con
  `$this->avisar($error->getMessage(), 'error')`. El detalle técnico va a `report()`.
- Los importadores validan todo antes de escribir y guardan en `DB::transaction(..., 3)`, por lotes de 500.
  Cada archivo cargado queda registrado en `tbl_importacion` (usuario, sha256, filas, errores).
- Las relaciones que se usan en una lista se piden de antemano con `with()` o `load()`. En desarrollo y en
  los tests una carga perezosa lanza `LazyLoadingViolationException`; en producción la pantalla sigue y
  queda un aviso en el log (`AvisoDeCargaPerezosa`). Laravel solo la detecta cuando la consulta trajo más
  de un registro: un test con una sola fila no la ve.
- Todo modelo que el usuario crea, modifica o elimina lleva el trait `Auditable` y su
  `etiquetaDeAuditoria()`: cada cambio queda en `tbl_auditoria` (Seguridad › Auditoría) con quién, cuándo,
  desde qué IP y los valores de antes y después, sin los atributos ocultos. Solo ve lo que pasa por Eloquent:
  un `delete()` o `update()` sobre la consulta no deja rastro, así que se borra registro por registro o, si es
  masivo, se anota a mano con `Auditoria::registrar()` (como el vaciado de exámenes). Los ingresos, salidas e
  intentos fallidos los registra `App\Listeners\AuditarAccesos`.

**Permisos**
- Cada acción es un caso de `App\Enums\Permiso` con valor `recurso.accion`; se publica como Gate.
  En el controlador: `Gate::authorize(Permiso::X->value)`; en un Form Request, su `authorize()`. La página
  recibe en la prop `permisos` lo que el usuario puede hacer para mostrar u ocultar botones; el servidor lo
  vuelve a comprobar en cada acción.
- El rol con `es_super_rol` tiene acceso a todo, incluidos los permisos que se agreguen después.
- Al crear un módulo: agrega sus casos al enum, su etiqueta y el nombre del recurso en `nombreDelRecurso()`.

**Idioma**
- PHP: identificadores y comentarios en español **sin tildes**; las tildes solo en textos visibles.
- React: identificadores en español sin tildes; los comentarios y los textos visibles sí las llevan.

**Excel**
- Una columna que cruza otro sistema (como el DNI para la lectora) se escribe **siempre como texto** con
  `WithCustomValueBinder`: PhpSpreadsheet guarda «87654321» como número y «01234567» como texto.

---

## 7. Diseño de la interfaz

- **Color:** rojo institucional `pj-50…pj-950` (`resources/css/app.css`); `pj-700` es el rojo del logo
  (#a82214) y es el `--primary` del tema claro. Se usa en la acción principal y en la sección activa del menú.
- **Temas:** claro y oscuro, con el botón del encabezado. La preferencia queda en el navegador y la vista raíz la
  aplica antes del primer pintado, sin parpadeo.
- **Botones:** `<Button>` con relieve en la acción principal (`boton-relieve`); además `outline`, `ghost`,
  `destructive`, `advertencia` y `exito` (verde, para las descargas en Excel).
- **Pantallas nuevas:** una página en `resources/js/pages`, su controlador con `Inertia::render` y la ruta en
  `routes/web.php`. El esqueleto de un catálogo:

```tsx
export default function Registros({ filtros, registros, permisos, rutas }: RegistrosProps) {
    const catalogo = useCatalogoPanel<Registro>(permisos, { conArticulo: 'el registro' });

    return (
        <ContenidoPagina>
            <EncabezadoPagina descripcion="Una línea de contexto." />
            <TablaCatalogo ruta={rutas.indice} filtros={filtros} paginado={registros} prop="registros" … />
            <FormularioRegistro key={catalogo.claveFormulario} {...catalogo.formulario} />
            <DialogoConfirmacion {...catalogo.dialogo} />
        </ContenidoPagina>
    );
}

Registros.layout = (pagina: ReactNode) => <PanelLayout>{pagina}</PanelLayout>;
```

- **Piezas a reutilizar:**
  - Catálogos (procesos, unidades, usuarios, roles): `TablaCatalogo` + `useCatalogoPanel` (buscador, filtro de
    estado, acciones de cada fila y confirmaciones).
  - Tablas con más filtros: `TablaPanel` + `useTablaPanel`, que guarda los filtros en la URL.
  - Formularios: `PanelLateral` con `InputFlotante`, `SelectFlotante` o `Combobox`, y `useEnvioPanel`.
  - Descargas: `BotonDescarga` (un botón o un menú de formas) con `useDescarga`, que avisa si falla.
  - Pantallas que dependen del proceso: `SelectorProceso` en el encabezado (`?proceso=CODIGO`).
- **Rendimiento:** las tablas paginan en el servidor (`PaginadoPanel`) y un cambio de filtro recarga solo las
  props de la tabla, sin perder el desplazamiento.
- **Cifras:** usa `tabular-nums` en DNI, códigos y totales para que se alineen en columna.
- **Fuentes:** se descargan al compilar con el plugin de fuentes de `vite.config.js` y las sirve el propio
  servidor, sin depender de un CDN (la red de la Corte puede bloquearlos).

### Íconos (Keyline)

Los íconos son de [Keyline Icons](https://keylineicons.com) (licencia MIT). Cada uno se declara una sola vez en
`resources/js/components/iconos.tsx`, con su dibujo *fill* y su dibujo *duotone*:

```tsx
import { Search as SearchR } from '@keyline-icons/react/fill';
import { Search as SearchD } from '@keyline-icons/react/duotone';

export const IconoBuscar = icono(SearchR, SearchD, 'Buscar');
```

- `<IconoBuscar />` usa el relleno: botones, campos y menús.
- `<IconoBuscar duotono />` usa los dos tonos: módulos del menú, encabezados, tarjetas y estados vacíos.
- Toman el color del texto; el tamaño va con clases como `size-4`.

---

## 8. Calidad antes de cada commit

```bash
php artisan test --compact          # todas las pruebas
vendor/bin/pint --dirty             # formato del código PHP
vendor/bin/phpstan analyse          # análisis estático
npm run types                       # tipos de TypeScript
npm run format                      # formato del código React (Prettier)
npm run build                       # compila la interfaz
```

El CI de GitHub (`.github/workflows/tests.yml`) corre lo mismo en cada push a `main` y en cada pull request.

### Pruebas de navegador

`tests/Browser` abre el sistema en un Chromium real (pestphp/pest-plugin-browser): ingresar, salir, recorrer
cada pantalla sin errores de JavaScript, buscar, la página de error. Corren junto con las demás en
`php artisan test`; solas, con `vendor/bin/pest tests/Browser`. Usan siempre lo compilado con
`npm run build`, no el servidor de Vite. Si una falla, deja una captura en `tests/Browser/Screenshots`.

Playwright está fijado en **1.59.1**, la versión que pide el plugin: desde versiones posteriores (al menos la
1.66) su servidor se cierra apenas arranca cuando lo lanza PHP, y las pruebas no llegan a abrir el navegador.
Por lo mismo el CI corre en `ubuntu-24.04`: la 1.59.1 no tiene Chromium para Ubuntu 26.04. Antes de subir
Playwright, comprobar que `vendor/bin/pest tests/Browser` siga pasando.

### Commits

Mensajes en español con [Conventional Commits](https://www.conventionalcommits.org/es/):
`feat(modulo):`, `fix(modulo):`, `refactor:`, `add:`, `build:`, `test:`, `docs:`, `chore:`.
Un commit por tema; nunca subir `.env`, la base SQLite ni Excel con datos de postulantes.

---

## 9. Asistentes de IA (Claude Code)

Los archivos de agentes no se versionan (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `boost.json`, `.mcp.json`).
En una computadora nueva:

```bash
# Guías y herramientas de Laravel Boost (pregunta qué agentes y skills instalar)
php artisan boost:install

# Skills de pulido de interfaz usadas en el rediseño
npx skills add https://github.com/jakubkrehel/skills -s better-ui -s better-typography -s better-layout -a claude-code --copy -y
```

> **Windows + Composer de Herd:** `composer.bat` pasa por `cmd`, que se come el `^` de las versiones
> (`composer require paquete:^4.0` instala una versión fija equivocada). Si necesitas instalar un paquete,
> llama directo al PHP de Herd:
> `& "$env:USERPROFILE\.config\herd\bin\php84\php.exe" "$env:USERPROFILE\.config\herd\bin\composer.phar" require 'vendor/paquete:^4.0'`

---

## 10. Próximos pasos sugeridos

1. **Cierre de resultados:** hoy se recalculan al momento. Si el comité lo pide, agregar un «cerrar
   resultados» que congele lo publicado para que una recarga de exámenes no lo cambie.
2. **Rendimiento del PDF completo:** el de un puesto sale en menos de 1 s; el de los 27 puestos, en unos 7 s
   (Dompdf es lento con tablas grandes). Si molesta, generarlo en una cola.
