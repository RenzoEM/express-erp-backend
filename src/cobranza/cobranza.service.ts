import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EstadoCobro } from '@prisma/client';

export class RegistrarCobroDto {
  pedidoId: string;
  monto: number;
  metodoPago: string;
  comprobanteUrl?: string;
}

@Injectable()
export class CobranzaService {
  constructor(private prisma: PrismaService) {}

  async listar(estado?: EstadoCobro) {
    return this.prisma.cobro.findMany({
      where: estado ? { estado } : undefined,
      include: {
        pedido: {
          select: { id: true, tipo: true, total: true, createdAt: true },
        },
        cliente: {
          select: { id: true, nombre: true, telefono: true },
        },
        repartidor: {
          select: { id: true, nombre: true },
        },
      },
      orderBy: { registradoEn: 'desc' },
    });
  }

  async buscarPorId(id: string) {
    const cobro = await this.prisma.cobro.findUnique({
      where: { id },
      include: {
        pedido: true,
        cliente: true,
        repartidor: { select: { id: true, nombre: true } },
      },
    });
    if (!cobro) throw new NotFoundException('Cobro no encontrado');
    return cobro;
  }

  async misCobros(repartidorId: string) {
    return this.prisma.cobro.findMany({
      where: { repartidorId },
      include: {
        cliente: { select: { nombre: true } },
        pedido: { select: { total: true, tipo: true } },
      },
      orderBy: { registradoEn: 'desc' },
    });
  }

  async registrar(dto: RegistrarCobroDto, repartidorId: string) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id: dto.pedidoId },
      include: { cobro: true },
    });
    if (!pedido) throw new NotFoundException('Pedido no encontrado');
    if (pedido.cobro)
      throw new ConflictException('Este pedido ya tiene un cobro registrado');

    return this.prisma.cobro.create({
      data: {
        pedidoId: dto.pedidoId,
        clienteId: pedido.clienteId,
        repartidorId,
        monto: dto.monto,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        metodoPago: dto.metodoPago as any,
        estado: EstadoCobro.PAGADO,
        comprobanteUrl: dto.comprobanteUrl,
      },
      include: {
        cliente: { select: { nombre: true } },
        pedido: { select: { total: true } },
      },
    });
  }

  async anular(id: string) {
    await this.buscarPorId(id);
    return this.prisma.cobro.update({
      where: { id },
      data: { estado: EstadoCobro.ANULADO },
    });
  }

  async cuentasPorCobrar() {
    return this.prisma.pedido.findMany({
      where: { estado: 'ENTREGADO', cobro: null },
      include: {
        cliente: { select: { id: true, nombre: true, telefono: true } },
        detalles: { include: { producto: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async clientesMorosos() {
    const cuentas = await this.cuentasPorCobrar();
    const morosos = cuentas.reduce(
      (acc, pedido) => {
        const clienteId = pedido.cliente.id;
        if (!acc[clienteId]) {
          acc[clienteId] = {
            cliente: pedido.cliente,
            totalDeuda: 0,
            pedidosPendientes: 0,
          };
        }
        acc[clienteId].totalDeuda += Number(pedido.total);
        acc[clienteId].pedidosPendientes += 1;
        return acc;
      },
      {} as Record<
        string,
        {
          cliente: { id: string; nombre: string; telefono: string | null };
          totalDeuda: number;
          pedidosPendientes: number;
        }
      >,
    );
    return Object.values(morosos).sort((a, b) => b.totalDeuda - a.totalDeuda);
  }

  async resumen() {
    const totalCobrado = await this.prisma.cobro.aggregate({
      where: { estado: EstadoCobro.PAGADO },
      _sum: { monto: true },
      _count: true,
    });
    const totalPendiente = await this.prisma.pedido.aggregate({
      where: { estado: 'ENTREGADO', cobro: null },
      _sum: { total: true },
      _count: true,
    });
    const porMetodo = await this.prisma.cobro.groupBy({
      by: ['metodoPago'],
      where: { estado: EstadoCobro.PAGADO },
      _sum: { monto: true },
      _count: true,
    });
    return {
      totalCobrado: totalCobrado._sum.monto ?? 0,
      cantidadCobros: totalCobrado._count,
      totalPendiente: totalPendiente._sum.total ?? 0,
      pedidosPendientes: totalPendiente._count,
      porMetodoPago: porMetodo,
    };
  }
}
