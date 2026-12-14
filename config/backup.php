<?php

use Spatie\Backup\Notifications\Notifiable;
use Spatie\Backup\Notifications\Notifications\BackupHasFailedNotification;
use Spatie\Backup\Notifications\Notifications\BackupWasSuccessfulNotification;
use Spatie\Backup\Notifications\Notifications\CleanupHasFailedNotification;
use Spatie\Backup\Notifications\Notifications\CleanupWasSuccessfulNotification;
use Spatie\Backup\Notifications\Notifications\HealthyBackupWasFoundNotification;
use Spatie\Backup\Notifications\Notifications\UnhealthyBackupWasFoundNotification;
use Spatie\Backup\Tasks\Cleanup\Strategies\DefaultStrategy;
use Spatie\Backup\Tasks\Monitor\HealthChecks\MaximumAgeInDays;
use Spatie\Backup\Tasks\Monitor\HealthChecks\MaximumStorageInMegabytes;
use Spatie\DbDumper\Compressors\GzipCompressor;

/*
 * Respaldos de la base de datos (spatie/laravel-backup), guardados en el mismo
 * servidor, en el disco «respaldos» de config/filesystems.php. Se programan en
 * routes/console.php: limpieza 01:00, respaldo 01:30 y revision 08:00.
 *
 * Solo la base: el sistema no guarda archivos subidos (las importaciones se
 * leen y se descartan) y el codigo esta en git. Tampoco el .env, que tiene la
 * APP_KEY y las claves: un respaldo no debe llevar secretos.
 */
return [

    'backup' => [
        /*
         * Carpeta dentro del disco y nombre que se revisa en monitor_backups.
         */
        'name' => 'pjresultados',

        'source' => [
            'files' => [
                'include' => [],
                'exclude' => [],
                'follow_links' => false,
                'ignore_unreadable_directories' => false,
                'relative_path' => null,
            ],

            /*
             * La conexion en uso. Las opciones de mysqldump (useSingleTransaction,
             * dump_binary_path) estan en config/database.php, clave «dump».
             */
            'databases' => [
                env('DB_CONNECTION', 'mysql'),
            ],
        ],

        'database_dump_compressor' => GzipCompressor::class,

        'database_dump_file_timestamp_format' => null,

        'database_dump_filename_base' => 'database',

        'database_dump_file_extension' => '',

        'destination' => [
            /*
             * El volcado ya va en gzip: el zip solo lo guarda.
             */
            'compression_method' => ZipArchive::CM_STORE,

            'compression_level' => 0,

            'filename_prefix' => 'respaldo-',

            'disks' => [
                'respaldos',
            ],

            'continue_on_failure' => false,
        ],

        'temporary_directory' => storage_path('app/respaldos-temp'),

        /*
         * Con RESPALDOS_CLAVE el zip se cifra (AES-256). Sin ella queda sin
         * cifrar, protegido solo por los permisos de la carpeta.
         */
        'password' => env('RESPALDOS_CLAVE'),

        'encryption' => 'default',

        /*
         * Abre el zip recien creado y comprueba que tenga el volcado.
         */
        'verify_backup' => true,

        'tries' => 2,

        'retry_delay' => 60,
    ],

    /*
     * Correo solo para lo que pide atencion: un respaldo o una limpieza que
     * fallan, o un respaldo atrasado. Va a RESPALDOS_CORREO (varias direcciones
     * separadas por comas); sin ella no se envia nada. Haya correo o no, el
     * fallo queda en el log (el paquete lo escribe, y AvisarRespaldoConProblemas
     * lo hace con la revision).
     */
    'notifications' => [
        'notifications' => [
            BackupHasFailedNotification::class => ['mail'],
            UnhealthyBackupWasFoundNotification::class => ['mail'],
            CleanupHasFailedNotification::class => ['mail'],
            BackupWasSuccessfulNotification::class => [],
            HealthyBackupWasFoundNotification::class => [],
            CleanupWasSuccessfulNotification::class => [],
        ],

        'notifiable' => Notifiable::class,

        'mail' => [
            'to' => array_values(array_filter(array_map(
                'trim',
                explode(',', (string) env('RESPALDOS_CORREO', '')),
            ))),

            'from' => [
                'address' => env('MAIL_FROM_ADDRESS', 'hello@example.com'),
                'name' => env('MAIL_FROM_NAME', 'Example'),
            ],
        ],

        'slack' => [
            'webhook_url' => '',
            'channel' => null,
            'username' => null,
            'icon' => null,
        ],

        'discord' => [
            'webhook_url' => '',
            'username' => '',
            'avatar_url' => '',
        ],

        'webhook' => [
            'url' => '',
        ],
    ],

    'log_channel' => null,

    /*
     * La revision diaria (backup:monitor) da por atrasado un respaldo de mas
     * de un dia, y avisa si los respaldos ocupan mas de 5 GB.
     */
    'monitor_backups' => [
        [
            'name' => 'pjresultados',
            'disks' => ['respaldos'],
            'health_checks' => [
                MaximumAgeInDays::class => 1,
                MaximumStorageInMegabytes::class => 5000,
            ],
        ],
    ],

    /*
     * Se guardan todos los de la ultima semana; despues uno por dia hasta los
     * 16 dias, uno por semana hasta las 8 semanas, uno por mes hasta los 4
     * meses y uno por año hasta los 2 años. El mas reciente nunca se borra.
     */
    'cleanup' => [
        'strategy' => DefaultStrategy::class,

        'default_strategy' => [
            'keep_all_backups_for_days' => 7,
            'keep_daily_backups_for_days' => 16,
            'keep_weekly_backups_for_weeks' => 8,
            'keep_monthly_backups_for_months' => 4,
            'keep_yearly_backups_for_years' => 2,
            'delete_oldest_backups_when_using_more_megabytes_than' => 5000,
        ],

        'tries' => 1,

        'retry_delay' => 0,
    ],

];
