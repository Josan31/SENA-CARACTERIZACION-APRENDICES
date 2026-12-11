import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './database/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogosModule } from './modules/catalogos/catalogos.module.js';
import { FormulariosModule } from './modules/formularios/formularios.module.js';
import { FichasModule } from './modules/fichas/fichas.module.js';
import { AprendicesModule } from './modules/aprendices/aprendices.module.js';
import { CaracterizacionesModule } from './modules/caracterizaciones/caracterizaciones.module.js';
import { SaludModule } from './modules/salud/salud.module.js';
import { ReportesModule } from './modules/reportes/reportes.module.js';
import { EstadisticasModule } from './modules/estadisticas/estadisticas.module.js';
import { UsuariosModule } from './modules/usuarios/usuarios.module.js';
import { RegionalCentroModule } from './modules/regional-centro/regional-centro.module.js';
import { AuditoriaModule } from './modules/auditoria/auditoria.module.js';
import { HistorialModule } from './modules/historial/historial.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuditoriaModule,
    HistorialModule,
    AuthModule,
    CatalogosModule,
    FormulariosModule,
    FichasModule,
    AprendicesModule,
    CaracterizacionesModule,
    SaludModule,
    ReportesModule,
    EstadisticasModule,
    UsuariosModule,
    RegionalCentroModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
