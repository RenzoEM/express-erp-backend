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
import { RutasService } from './rutas.service';
import {
  CrearRutaDto,
  CrearVehiculoDto,
  RegistrarTrackingDto,
  RegistrarEntregaDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol } from '@prisma/client';

@Controller('rutas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RutasController {
  constructor(private rutasService: RutasService) {}

  // ─── VEHÍCULOS ────────────────────────────
  @Roles(Rol.ADMINISTRADOR)
  @Get('vehiculos')
  listarVehiculos() {
    return this.rutasService.listarVehiculos();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post('vehiculos')
  crearVehiculo(@Body() dto: CrearVehiculoDto) {
    return this.rutasService.crearVehiculo(dto);
  }

  // ─── GPS ──────────────────────────────────
  @Roles(Rol.ADMINISTRADOR)
  @Get('gps/repartidores')
  ubicacionesRepartidores() {
    return this.rutasService.ubicacionesRepartidores();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('gps/:repartidorId')
  ultimaUbicacion(@Param('repartidorId') repartidorId: string) {
    return this.rutasService.ultimaUbicacion(repartidorId);
  }

  @Roles(Rol.REPARTIDOR)
  @Post('gps/tracking')
  registrarTracking(
    @Body() dto: RegistrarTrackingDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.rutasService.registrarTracking(dto, req.user.id);
  }

  // ─── RUTAS ────────────────────────────────
  @Roles(Rol.ADMINISTRADOR)
  @Get()
  listar(@Query('fecha') fecha?: string) {
    return this.rutasService.listar(fecha);
  }

  @Roles(Rol.REPARTIDOR)
  @Get('mis-rutas')
  misRutas(@Request() req: { user: { id: string } }) {
    return this.rutasService.misRutas(req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.rutasService.buscarPorId(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CrearRutaDto) {
    return this.rutasService.crear(dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Patch(':id/iniciar')
  iniciarRuta(@Param('id') id: string) {
    return this.rutasService.iniciarRuta(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.REPARTIDOR)
  @Patch(':id/finalizar')
  finalizarRuta(@Param('id') id: string) {
    return this.rutasService.finalizarRuta(id);
  }

  // ─── ENTREGAS ─────────────────────────────
  @Roles(Rol.REPARTIDOR, Rol.ADMINISTRADOR)
  @Patch('entregas/:entregaId/completar')
  registrarEntrega(
    @Param('entregaId') entregaId: string,
    @Body() dto: RegistrarEntregaDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.rutasService.registrarEntrega(entregaId, dto, req.user.id);
  }
}
