import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CrearProductoDto,
  EditarProductoDto,
  CrearLoteDto,
  MovimientoInventarioDto,
} from './dto';

@Injectable()
export class ProductosService {
  constructor(private prisma: PrismaService) {}

  // ─── CATEGORÍAS ───────────────────────────
  async listarCategorias() {
    return this.prisma.categoriaProducto.findMany({
      include: { _count: { select: { productos: true } } },
    });
  }

  async crearCategoria(dto: { nombre: string; descripcion?: string }) {
    return this.prisma.categoriaProducto.create({
      data: dto,
    });
  }

  async editarCategoria(
    id: string,
    dto: {
      nombre?: string;
      descripcion?: string;
    },
  ) {
    return this.prisma.categoriaProducto.update({
      where: { id },
      data: dto,
    });
  }

  // ─── PRODUCTOS ────────────────────────────
  async listar() {
    return this.prisma.producto.findMany({
      include: {
        categoria: true,
        lotes: {
          where: { cantidadActual: { gt: 0 } },
          select: {
            id: true,
            codigoLote: true,
            cantidadActual: true,
            fechaVencimiento: true,
          },
        },
      },
      orderBy: { nombre: 'asc' },
    });
  }

  async buscarPorId(id: string) {
    const producto = await this.prisma.producto.findUnique({
      where: { id },
      include: {
        categoria: true,
        lotes: true,
      },
    });

    if (!producto) {
      throw new NotFoundException('Producto no encontrado');
    }

    return producto;
  }

  async crear(dto: CrearProductoDto) {
    return this.prisma.producto.create({
      data: {
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        categoriaId: dto.categoriaId,
        precio: dto.precio,
        esBidonRetornable: dto.esBidonRetornable ?? false,
      },
      include: {
        categoria: true,
      },
    });
  }

  async editar(id: string, dto: EditarProductoDto) {
    await this.buscarPorId(id);

    return this.prisma.producto.update({
      where: { id },
      data: dto,
      include: {
        categoria: true,
      },
    });
  }

  // ─── LOTES ────────────────────────────────
  async listarLotes(productoId?: string) {
    return this.prisma.lote.findMany({
      where: productoId ? { productoId } : undefined,
      include: {
        producto: {
          select: {
            nombre: true,
          },
        },
      },
      orderBy: {
        fechaVencimiento: 'asc',
      },
    });
  }

  async crearLote(dto: CrearLoteDto) {
    await this.buscarPorId(dto.productoId);

    const lote = await this.prisma.lote.create({
      data: {
        productoId: dto.productoId,
        codigoLote: dto.codigoLote,
        cantidadInicial: dto.cantidadInicial,
        cantidadActual: dto.cantidadInicial,
        fechaProduccion: new Date(dto.fechaProduccion),
        fechaVencimiento: new Date(dto.fechaVencimiento),
      },
    });

    await this.prisma.inventario.create({
      data: {
        productoId: dto.productoId,
        loteId: lote.id,
        tipoMovimiento: 'ENTRADA',
        cantidad: dto.cantidadInicial,
      },
    });

    return lote;
  }

  // ─── INVENTARIO ───────────────────────────
  async stockActual() {
    const lotes = await this.prisma.lote.groupBy({
      by: ['productoId'],
      _sum: {
        cantidadActual: true,
      },
    });

    const productos = await this.prisma.producto.findMany({
      where: {
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
      },
    });

    return productos.map((p) => ({
      ...p,
      stockTotal:
        lotes.find((l) => l.productoId === p.id)?._sum.cantidadActual ?? 0,
    }));
  }

  async stockCritico(minimo = 10) {
    const stock = await this.stockActual();
    return stock.filter((p) => (p.stockTotal ?? 0) <= minimo);
  }

  async registrarMovimiento(dto: MovimientoInventarioDto) {
    if (dto.loteId) {
      const lote = await this.prisma.lote.findUnique({
        where: {
          id: dto.loteId,
        },
      });

      if (!lote) {
        throw new NotFoundException('Lote no encontrado');
      }

      if (dto.tipoMovimiento === 'SALIDA') {
        if (lote.cantidadActual < dto.cantidad) {
          throw new BadRequestException('Stock insuficiente en el lote');
        }

        await this.prisma.lote.update({
          where: {
            id: dto.loteId,
          },
          data: {
            cantidadActual: {
              decrement: dto.cantidad,
            },
          },
        });
      }
    }

    return this.prisma.inventario.create({
      data: {
        productoId: dto.productoId,
        loteId: dto.loteId,
        tipoMovimiento: dto.tipoMovimiento,
        cantidad: dto.cantidad,
        referenciaId: dto.referenciaId,
      },
    });
  }

  async historialMovimientos(productoId?: string) {
    return this.prisma.inventario.findMany({
      where: productoId ? { productoId } : undefined,
      include: {
        lote: {
          select: {
            codigoLote: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });
  }
}
