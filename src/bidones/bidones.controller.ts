import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { BidonesService } from './bidones.service';
import { RegistrarMovimientoDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol } from '@prisma/client';

@Controller('bidones')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BidonesController {
  constructor(private bidonesService: BidonesService) {}

  @Roles(Rol.ADMINISTRADOR)
  @Get('resumen')
  resumen() {
    return this.bidonesService.resumen();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('saldos')
  listarSaldos() {
    return this.bidonesService.listarSaldos();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('exceso')
  clientesConExceso() {
    return this.bidonesService.clientesConExceso();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('historial')
  historial(@Query('clienteId') clienteId?: string) {
    return this.bidonesService.historial(clienteId);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Get('cliente/:clienteId')
  saldoPorCliente(@Param('clienteId') clienteId: string) {
    return this.bidonesService.saldoPorCliente(clienteId);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Post('movimiento')
  registrarMovimiento(
    @Body() dto: RegistrarMovimientoDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.bidonesService.registrarMovimiento(dto, req.user.id);
  }
}
