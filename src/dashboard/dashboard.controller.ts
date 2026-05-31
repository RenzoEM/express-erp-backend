import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol } from '@prisma/client';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMINISTRADOR)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get()
  resumenGeneral() {
    return this.dashboardService.resumenGeneral();
  }

  @Get('ventas')
  ventasPorDia(@Query('dias') dias?: string) {
    return this.dashboardService.ventasPorDia(dias ? parseInt(dias) : 7);
  }

  @Get('productos-top')
  productosMasVendidos(@Query('limite') limite?: string) {
    return this.dashboardService.productosMasVendidos(
      limite ? parseInt(limite) : 5,
    );
  }

  @Get('repartidores')
  rendimientoRepartidores() {
    return this.dashboardService.rendimientoRepartidores();
  }
}
