import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductosService } from './productos.service';
import {
  CrearProductoDto,
  EditarProductoDto,
  CrearLoteDto,
  MovimientoInventarioDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators';
import { Rol } from '@prisma/client';

@Controller('productos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductosController {
  constructor(private productosService: ProductosService) {}

  // ─── CATEGORÍAS ───────────────────────────
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get('categorias')
  listarCategorias() {
    return this.productosService.listarCategorias();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post('categorias')
  crearCategoria(@Body() dto: { nombre: string; descripcion?: string }) {
    return this.productosService.crearCategoria(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch('categorias/:id')
  editarCategoria(
    @Param('id') id: string,
    @Body() dto: { nombre?: string; descripcion?: string },
  ) {
    return this.productosService.editarCategoria(id, dto);
  }

  // ─── PRODUCTOS ────────────────────────────
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get()
  listar() {
    return this.productosService.listar();
  }

  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.REPARTIDOR)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.productosService.buscarPorId(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CrearProductoDto) {
    return this.productosService.crear(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  editar(@Param('id') id: string, @Body() dto: EditarProductoDto) {
    return this.productosService.editar(id, dto);
  }

  // ─── LOTES ────────────────────────────────
  @Roles(Rol.ADMINISTRADOR)
  @Get('lotes/todos')
  listarLotes(@Query('productoId') productoId?: string) {
    return this.productosService.listarLotes(productoId);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post('lotes')
  crearLote(@Body() dto: CrearLoteDto) {
    return this.productosService.crearLote(dto);
  }

  // ─── INVENTARIO ───────────────────────────
  @Roles(Rol.ADMINISTRADOR)
  @Get('inventario/stock')
  stockActual() {
    return this.productosService.stockActual();
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('inventario/critico')
  stockCritico(@Query('minimo') minimo?: string) {
    return this.productosService.stockCritico(minimo ? parseInt(minimo) : 10);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post('inventario/movimiento')
  registrarMovimiento(@Body() dto: MovimientoInventarioDto) {
    return this.productosService.registrarMovimiento(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('inventario/historial')
  historialMovimientos(@Query('productoId') productoId?: string) {
    return this.productosService.historialMovimientos(productoId);
  }
}
