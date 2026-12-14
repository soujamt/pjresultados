<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Bitacora de quien hizo que: cambios en los datos e ingresos al sistema.
     *
     * id_usu no lleva llave foranea a proposito: la bitacora no debe impedir
     * borrar un usuario ni perder filas si alguna vez se borra uno de verdad.
     */
    public function up(): void
    {
        Schema::create('tbl_auditoria', function (Blueprint $table) {
            $table->id('id_aud');
            $table->unsignedBigInteger('id_usu')->nullable();
            $table->string('evento_aud', 30);
            $table->string('tabla_aud', 60)->nullable();
            $table->unsignedBigInteger('id_registro_aud')->nullable();
            $table->string('descripcion_aud', 255)->nullable();
            $table->json('anteriores_aud')->nullable();
            $table->json('nuevos_aud')->nullable();
            $table->string('ip_aud', 45)->nullable();
            $table->string('agente_aud', 255)->nullable();
            $table->timestamp('creado_aud')->useCurrent();

            $table->index('creado_aud');
            $table->index(['tabla_aud', 'id_registro_aud']);
            $table->index('id_usu');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tbl_auditoria');
    }
};
