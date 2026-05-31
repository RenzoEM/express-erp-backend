import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CobranzaService, RegistrarCobroDto } from './cobranza.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol, EstadoCobro } from '@prisma/client';

@Controller('cobranza')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CobranzaController {
  constructor(private cobranzaService: CobranzaService) {}

  @Roles(Rol.ADMINISTRADOR)
  @Get('resumen')
  resumen() {
    return this.cobranzaService.resumen();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('por-cobrar')
  cuentasPorCobrar() {
    return this.cobranzaService.cuentasPorCobrar();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('morosos')
  clientesMorosos() {
    return this.cobranzaService.clientesMorosos();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get()
  listar(@Query('estado') estado?: EstadoCobro) {
    return this.cobranzaService.listar(estado);
  }

  @Roles(Rol.REPARTIDOR)
  @Get('mis-cobros')
  misCobros(@Request() req: { user: { id: string } }) {
    return this.cobranzaService.misCobros(req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.cobranzaService.buscarPorId(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Post()
  registrar(
    @Body() dto: RegistrarCobroDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.cobranzaService.registrar(dto, req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id/anular')
  anular(@Param('id') id: string) {
    return this.cobranzaService.anular(id);
  }
}
