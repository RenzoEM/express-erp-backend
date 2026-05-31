import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EstadoPedido, EstadoCobro, TipoMovBidon } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async resumenGeneral() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(manana.getDate() + 1);

    // Pedidos del día
    const pedidosHoy = await this.prisma.pedido.count({
      where: { createdAt: { gte: hoy, lt: manana } },
    });

    // Pedidos pendientes
    const pedidosPendientes = await this.prisma.pedido.count({
      where: {
        estado: {
          in: [EstadoPedido.PENDIENTE, EstadoPedido.PROGRAMADO],
        },
      },
    });

    // Pedidos en ruta
    const pedidosEnRuta = await this.prisma.pedido.count({
      where: { estado: EstadoPedido.EN_RUTA },
    });

    // Pedidos entregados hoy
    const entregadosHoy = await this.prisma.pedido.count({
      where: {
        estado: EstadoPedido.ENTREGADO,
        createdAt: { gte: hoy, lt: manana },
      },
    });

    // Ventas del día
    const ventasHoy = await this.prisma.cobro.aggregate({
      where: {
        estado: EstadoCobro.PAGADO,
        registradoEn: { gte: hoy, lt: manana },
      },
      _sum: { monto: true },
    });

    // Cobranzas pendientes
    const cobranzasPendientes = await this.prisma.pedido.aggregate({
      where: { estado: EstadoPedido.ENTREGADO, cobro: null },
      _sum: { total: true },
      _count: true,
    });

    // Clientes activos
    const clientesActivos = await this.prisma.cliente.count({
      where: { estadoCuenta: 'ACTIVO' },
    });

    // Rutas activas hoy
    const rutasActivas = await this.prisma.ruta.count({
      where: {
        fecha: { gte: hoy, lt: manana },
        estado: 'EN_CURSO',
      },
    });

    // Bidones en calle
    const prestados = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.PRESTADO },
      _sum: { cantidad: true },
    });
    const devueltos = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.DEVUELTO },
      _sum: { cantidad: true },
    });
    const bidonesEnCalle =
      (prestados._sum.cantidad ?? 0) - (devueltos._sum.cantidad ?? 0);

    // Stock crítico
    const lotes = await this.prisma.lote.groupBy({
      by: ['productoId'],
      _sum: { cantidadActual: true },
    });
    const stockCritico = lotes.filter(
      (l) => (l._sum.cantidadActual ?? 0) <= 10,
    ).length;

    return {
      pedidos: {
        hoy: pedidosHoy,
        pendientes: pedidosPendientes,
        enRuta: pedidosEnRuta,
        entregadosHoy,
      },
      ventas: {
        hoy: ventasHoy._sum.monto ?? 0,
        cobranzasPendientes: cobranzasPendientes._sum.total ?? 0,
        pedidosSinCobrar: cobranzasPendientes._count,
      },
      operaciones: {
        clientesActivos,
        rutasActivas,
        bidonesEnCalle,
        stockCritico,
      },
    };
  }

  async ventasPorDia(dias = 7) {
    const fechaInicio = new Date();
    fechaInicio.setDate(fechaInicio.getDate() - dias);
    fechaInicio.setHours(0, 0, 0, 0);

    const cobros = await this.prisma.cobro.findMany({
      where: {
        estado: EstadoCobro.PAGADO,
        registradoEn: { gte: fechaInicio },
      },
      select: { monto: true, registradoEn: true },
    });

    // Agrupar por día
    const porDia: Record<string, number> = {};
    cobros.forEach((c) => {
      const dia = c.registradoEn.toISOString().split('T')[0];
      porDia[dia] = (porDia[dia] ?? 0) + Number(c.monto);
    });

    return Object.entries(porDia)
      .map(([fecha, total]) => ({ fecha, total }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  async productosMasVendidos(limite = 5) {
    const detalles = await this.prisma.detallePedido.groupBy({
      by: ['productoId'],
      _sum: { cantidad: true },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: limite,
    });

    const productos = await Promise.all(
      detalles.map(async (d) => {
        const producto = await this.prisma.producto.findUnique({
          where: { id: d.productoId },
          select: { nombre: true, precio: true },
        });
        return {
          producto,
          totalVendido: d._sum.cantidad ?? 0,
        };
      }),
    );

    return productos;
  }

  async rendimientoRepartidores() {
    const repartidores = await this.prisma.usuario.findMany({
      where: { rol: 'REPARTIDOR', activo: true },
      select: { id: true, nombre: true },
    });

    return Promise.all(
      repartidores.map(async (r) => {
        const entregados = await this.prisma.pedido.count({
          where: {
            repartidorId: r.id,
            estado: EstadoPedido.ENTREGADO,
          },
        });

        const cobrado = await this.prisma.cobro.aggregate({
          where: {
            repartidorId: r.id,
            estado: EstadoCobro.PAGADO,
          },
          _sum: { monto: true },
        });

        const ultimaUbicacion = await this.prisma.trackingGps.findFirst({
          where: { repartidorId: r.id },
          orderBy: { registradoEn: 'desc' },
          select: { latitud: true, longitud: true, registradoEn: true },
        });

        return {
          ...r,
          entregados,
          totalCobrado: cobrado._sum.monto ?? 0,
          ultimaUbicacion,
        };
      }),
    );
  }
}
