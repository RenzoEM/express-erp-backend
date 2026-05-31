import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ClientesModule } from './clientes/clientes.module';
import { ProductosModule } from './productos/productos.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { BidonesModule } from './bidones/bidones.module';
import { RutasModule } from './rutas/rutas.module';
import { CobranzaModule } from './cobranza/cobranza.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { GatewayModule } from './gateway/gateway.module';

@Module({
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    ClientesModule,
    ProductosModule,
    PedidosModule,
    BidonesModule,
    RutasModule,
    CobranzaModule,
    DashboardModule,
    GatewayModule,
  ],
})
export class AppModule {}
