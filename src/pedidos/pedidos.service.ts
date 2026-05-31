import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CrearPedidoRapidoDto,
  CrearPreventaDto,
  ActualizarEstadoDto,
  DetallePedidoDto,
} from './dto';
import { EstadoPedido, TipoPedido } from '@prisma/client';

@Injectable()
export class PedidosService {
  constructor(private prisma: PrismaService) {}

  // ─── HELPERS ──────────────────────────────
  private calcularTotal(detalles: DetallePedidoDto[]): number {
    return detalles.reduce((acc, d) => acc + d.cantidad * d.precioUnitario, 0);
  }

  private async verificarStock(detalles: DetallePedidoDto[]) {
    for (const detalle of detalles) {
      if (detalle.loteId) {
        const lote = await this.prisma.lote.findUnique({
          where: { id: detalle.loteId },
        });
        if (!lote)
          throw new NotFoundException(`Lote ${detalle.loteId} no encontrado`);
        if (lote.cantidadActual < detalle.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente en lote ${lote.codigoLote}: disponible ${lote.cantidadActual}`,
          );
        }
      }
    }
  }

  // ─── LISTAR ───────────────────────────────
  async listar(estado?: EstadoPedido, tipo?: TipoPedido) {
    return this.prisma.pedido.findMany({
      where: {
        ...(estado && { estado }),
        ...(tipo && { tipo }),
      },
      include: {
        cliente: { select: { id: true, nombre: true, direccion: true } },
        repartidor: { select: { id: true, nombre: true } },
        detalles: { include: { producto: true } },
        preventa: true,
        cobro: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async buscarPorId(id: string) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: true,
        repartidor: { select: { id: true, nombre: true } },
        detalles: { include: { producto: true, lote: true } },
        preventa: true,
        entrega: true,
        cobro: true,
      },
    });
    if (!pedido) throw new NotFoundException('Pedido no encontrado');
    return pedido;
  }

  async misPedidos(repartidorId: string, estado?: EstadoPedido) {
    return this.prisma.pedido.findMany({
      where: {
        repartidorId,
        ...(estado && { estado }),
      },
      include: {
        cliente: true,
        detalles: { include: { producto: true } },
        entrega: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── PEDIDO RÁPIDO ────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async crearPedidoRapido(dto: CrearPedidoRapidoDto, _adminId: string) {
    await this.verificarStock(dto.detalles);
    const total = this.calcularTotal(dto.detalles);

    const pedido = await this.prisma.pedido.create({
      data: {
        clienteId: dto.clienteId,
        repartidorId: dto.repartidorId,
        tipo: TipoPedido.RAPIDO,
        estado: dto.repartidorId
          ? EstadoPedido.PREPARANDO
          : EstadoPedido.PENDIENTE,
        total,
        detalles: {
          create: dto.detalles.map((d) => ({
            productoId: d.productoId,
            loteId: d.loteId,
            cantidad: d.cantidad,
            precioUnit: d.precioUnitario,
            subtotal: d.cantidad * d.precioUnitario,
          })),
        },
      },
      include: {
        cliente: true,
        detalles: { include: { producto: true } },
      },
    });

    // Descontar stock de lotes
    for (const detalle of dto.detalles) {
      if (detalle.loteId) {
        await this.prisma.lote.update({
          where: { id: detalle.loteId },
          data: { cantidadActual: { decrement: detalle.cantidad } },
        });
        await this.prisma.inventario.create({
          data: {
            productoId: detalle.productoId,
            loteId: detalle.loteId,
            tipoMovimiento: 'SALIDA',
            cantidad: detalle.cantidad,
            referenciaId: pedido.id,
          },
        });
      }
    }

    return pedido;
  }

  // ─── PREVENTA ─────────────────────────────
  async crearPreventa(dto: CrearPreventaDto, vendedorId: string) {
    const total = this.calcularTotal(dto.detalles);

    const pedido = await this.prisma.pedido.create({
      data: {
        clienteId: dto.clienteId,
        tipo: TipoPedido.PREVENTA,
        estado: EstadoPedido.PROGRAMADO,
        total,
        fechaProg: new Date(dto.fechaEntregaProg),
        detalles: {
          create: dto.detalles.map((d) => ({
            productoId: d.productoId,
            loteId: d.loteId,
            cantidad: d.cantidad,
            precioUnit: d.precioUnitario,
            subtotal: d.cantidad * d.precioUnitario,
          })),
        },
        preventa: {
          create: {
            vendedorId,
            clienteId: dto.clienteId,
            fechaVisita: new Date(),
            fechaEntregaProg: new Date(dto.fechaEntregaProg),
            latVisita: dto.latVisita,
            lonVisita: dto.lonVisita,
            fotoVisitaUrl: dto.fotoVisitaUrl,
            sincronizado: true,
            syncedAt: new Date(),
          },
        },
      },
      include: {
        cliente: true,
        detalles: { include: { producto: true } },
        preventa: true,
      },
    });

    return pedido;
  }

  // ─── ACTUALIZAR ESTADO ────────────────────
  async actualizarEstado(id: string, dto: ActualizarEstadoDto) {
    await this.buscarPorId(id);
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: dto.estado,
        ...(dto.repartidorId && { repartidorId: dto.repartidorId }),
      },
      include: {
        cliente: { select: { nombre: true } },
        repartidor: { select: { nombre: true } },
      },
    });
  }

  // ─── CANCELAR ─────────────────────────────
  async cancelar(id: string) {
    const pedido = await this.buscarPorId(id);
    if (pedido.estado === EstadoPedido.ENTREGADO) {
      throw new BadRequestException('No se puede cancelar un pedido entregado');
    }
    return this.prisma.pedido.update({
      where: { id },
      data: { estado: EstadoPedido.CANCELADO },
    });
  }

  // ─── PENDIENTES DEL DÍA ───────────────────
  async pendientesHoy() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(manana.getDate() + 1);

    return this.prisma.pedido.findMany({
      where: {
        estado: { in: [EstadoPedido.PENDIENTE, EstadoPedido.PROGRAMADO] },
        createdAt: { gte: hoy, lt: manana },
      },
      include: {
        cliente: { select: { nombre: true, direccion: true } },
        detalles: { include: { producto: true } },
      },
    });
  }
}
