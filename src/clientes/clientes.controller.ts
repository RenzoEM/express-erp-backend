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
import { ClientesService } from './clientes.service';
import { CrearClienteDto, EditarClienteDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol } from '@prisma/client';

@Controller('clientes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientesController {
  constructor(private clientesService: ClientesService) {}

  // Admin ve todos los clientes
  @Roles(Rol.ADMINISTRADOR)
  @Get()
  listar() {
    return this.clientesService.listar();
  }

  // Vendedor busca clientes cercanos por GPS
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR)
  @Get('cercanos')
  cercanos(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
    @Query('radio') radio?: string,
  ) {
    return this.clientesService.buscarCercanos(
      parseFloat(lat),
      parseFloat(lon),
      radio ? parseFloat(radio) : 2,
    );
  }

  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.clientesService.buscarPorId(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get(':id/historial')
  historial(@Param('id') id: string) {
    return this.clientesService.historial(id);
  }

  // Vendedor registra cliente — el vendedorId se toma del token
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR)
  @Post()
  crear(
    @Body() dto: CrearClienteDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.clientesService.crear(dto, req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  editar(@Param('id') id: string, @Body() dto: EditarClienteDto) {
    return this.clientesService.editar(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() body: { estado: string }) {
    return this.clientesService.cambiarEstado(id, body.estado);
  }
}
