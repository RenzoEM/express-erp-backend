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
import { PedidosService } from './pedidos.service';
import {
  CrearPedidoRapidoDto,
  CrearPreventaDto,
  ActualizarEstadoDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol, EstadoPedido, TipoPedido } from '@prisma/client';

@Controller('pedidos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PedidosController {
  constructor(private pedidosService: PedidosService) {}

  @Roles(Rol.ADMINISTRADOR)
  @Get()
  listar(
    @Query('estado') estado?: EstadoPedido,
    @Query('tipo') tipo?: TipoPedido,
  ) {
    return this.pedidosService.listar(estado, tipo);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('hoy')
  pendientesHoy() {
    return this.pedidosService.pendientesHoy();
  }

  @Roles(Rol.REPARTIDOR)
  @Get('mis-pedidos')
  misPedidos(
    @Request() req: { user: { id: string } },
    @Query('estado') estado?: EstadoPedido,
  ) {
    return this.pedidosService.misPedidos(req.user.id, estado);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.pedidosService.buscarPorId(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post('rapido')
  crearPedidoRapido(
    @Body() dto: CrearPedidoRapidoDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.pedidosService.crearPedidoRapido(dto, req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR)
  @Post('preventa')
  crearPreventa(
    @Body() dto: CrearPreventaDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.pedidosService.crearPreventa(dto, req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Patch(':id/estado')
  actualizarEstado(@Param('id') id: string, @Body() dto: ActualizarEstadoDto) {
    return this.pedidosService.actualizarEstado(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id/cancelar')
  cancelar(@Param('id') id: string) {
    return this.pedidosService.cancelar(id);
  }
}
