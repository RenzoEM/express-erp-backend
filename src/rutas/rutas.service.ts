import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CrearRutaDto,
  CrearVehiculoDto,
  RegistrarTrackingDto,
  RegistrarEntregaDto,
} from './dto';
import { EstadoPedido } from '@prisma/client';

@Injectable()
export class RutasService {
  constructor(private prisma: PrismaService) {}

  // ─── VEHÍCULOS ────────────────────────────
  async listarVehiculos() {
    return this.prisma.vehiculo.findMany({
      where: { activo: true },
      include: {
        rutas: {
          where: { estado: 'EN_CURSO' },
          select: { id: true, nombre: true, fecha: true },
        },
      },
    });
  }

  async crearVehiculo(dto: CrearVehiculoDto) {
    return this.prisma.vehiculo.create({ data: dto });
  }

  // ─── RUTAS ────────────────────────────────
  async listar(fecha?: string) {
    return this.prisma.ruta.findMany({
      where: fecha ? { fecha: new Date(fecha) } : undefined,
      include: {
        repartidor: { select: { id: true, nombre: true } },
        vehiculo: true,
        entregas: {
          include: {
            pedido: {
              include: {
                cliente: { select: { nombre: true, direccion: true } },
                detalles: { include: { producto: true } },
              },
            },
          },
          orderBy: { ordenParada: 'asc' },
        },
      },
      orderBy: { fecha: 'desc' },
    });
  }

  async buscarPorId(id: string) {
    const ruta = await this.prisma.ruta.findUnique({
      where: { id },
      include: {
        repartidor: { select: { id: true, nombre: true } },
        vehiculo: true,
        entregas: {
          include: {
            pedido: {
              include: {
                cliente: true,
                detalles: { include: { producto: true } },
              },
            },
          },
          orderBy: { ordenParada: 'asc' },
        },
      },
    });
    if (!ruta) throw new NotFoundException('Ruta no encontrada');
    return ruta;
  }

  async misRutas(repartidorId: string) {
    return this.prisma.ruta.findMany({
      where: { repartidorId },
      include: {
        vehiculo: true,
        entregas: {
          include: {
            pedido: {
              include: {
                cliente: {
                  select: {
                    nombre: true,
                    direccion: true,
                    latitud: true,
                    longitud: true,
                  },
                },
                detalles: { include: { producto: true } },
              },
            },
          },
          orderBy: { ordenParada: 'asc' },
        },
      },
      orderBy: { fecha: 'desc' },
      take: 10,
    });
  }

  async crear(dto: CrearRutaDto) {
    // Verificar que los pedidos existen y están pendientes
    const pedidos = await this.prisma.pedido.findMany({
      where: {
        id: { in: dto.pedidoIds },
        estado: {
          in: [EstadoPedido.PENDIENTE, EstadoPedido.PROGRAMADO],
        },
      },
    });

    if (pedidos.length !== dto.pedidoIds.length) {
      throw new BadRequestException(
        'Algunos pedidos no existen o no están en estado pendiente',
      );
    }

    // Crear ruta con entregas
    const ruta = await this.prisma.ruta.create({
      data: {
        nombre: dto.nombre,
        repartidorId: dto.repartidorId,
        vehiculoId: dto.vehiculoId,
        fecha: new Date(dto.fecha),
        estado: 'PENDIENTE',
        totalParadas: dto.pedidoIds.length,
        entregas: {
          create: dto.pedidoIds.map((pedidoId, index) => ({
            pedidoId,
            ordenParada: index + 1,
            estado: 'PENDIENTE',
          })),
        },
      },
      include: {
        entregas: true,
        repartidor: { select: { nombre: true } },
        vehiculo: true,
      },
    });

    // Actualizar pedidos con rutaId y repartidorId
    await this.prisma.pedido.updateMany({
      where: { id: { in: dto.pedidoIds } },
      data: {
        rutaId: ruta.id,
        repartidorId: dto.repartidorId,
        estado: EstadoPedido.PREPARANDO,
      },
    });

    return ruta;
  }

  async iniciarRuta(id: string) {
    await this.buscarPorId(id);
    return this.prisma.ruta.update({
      where: { id },
      data: {
        estado: 'EN_CURSO',
        horaInicio: new Date(),
      },
    });
  }

  async finalizarRuta(id: string) {
    await this.buscarPorId(id);
    return this.prisma.ruta.update({
      where: { id },
      data: {
        estado: 'COMPLETADA',
        horaFin: new Date(),
      },
    });
  }

  // ─── ENTREGAS ─────────────────────────────
  async registrarEntrega(
    entregaId: string,
    dto: RegistrarEntregaDto,
    repartidorId: string,
  ) {
    const entrega = await this.prisma.entrega.findUnique({
      where: { id: entregaId },
      include: { pedido: true, ruta: true },
    });
    if (!entrega) throw new NotFoundException('Entrega no encontrada');

    // Actualizar entrega
    const entregaActualizada = await this.prisma.entrega.update({
      where: { id: entregaId },
      data: {
        estado: 'ENTREGADO',
        latEntrega: dto.latEntrega,
        lonEntrega: dto.lonEntrega,
        fotoUrl: dto.fotoUrl,
        firmaUrl: dto.firmaUrl,
        notas: dto.notas,
        entregadoEn: new Date(),
      },
    });

    // Actualizar estado del pedido
    await this.prisma.pedido.update({
      where: { id: entrega.pedidoId },
      data: {
        estado: EstadoPedido.ENTREGADO,
        latEntrega: dto.latEntrega,
        lonEntrega: dto.lonEntrega,
        fotoEntregaUrl: dto.fotoUrl,
        firmaUrl: dto.firmaUrl,
      },
    });

    // Actualizar paradas completadas en la ruta
    await this.prisma.ruta.update({
      where: { id: entrega.rutaId },
      data: { paradasCompletadas: { increment: 1 } },
    });

    // Registrar devolución de bidones si aplica
    if (dto.bidonesDevueltos && dto.bidonesDevueltos > 0) {
      await this.prisma.movimientoBidon.create({
        data: {
          clienteId: entrega.pedido.clienteId,
          repartidorId,
          pedidoId: entrega.pedidoId,
          tipo: 'DEVUELTO',
          cantidad: dto.bidonesDevueltos,
          lat: dto.latEntrega,
          lon: dto.lonEntrega,
        },
      });

      await this.prisma.saldoBidon.update({
        where: { clienteId: entrega.pedido.clienteId },
        data: {
          totalDevueltos: { increment: dto.bidonesDevueltos },
          saldoActual: { decrement: dto.bidonesDevueltos },
        },
      });
    }

    return entregaActualizada;
  }

  // ─── GPS TRACKING ─────────────────────────
  async registrarTracking(dto: RegistrarTrackingDto, repartidorId: string) {
    return this.prisma.trackingGps.create({
      data: {
        repartidorId,
        rutaId: dto.rutaId,
        latitud: dto.latitud,
        longitud: dto.longitud,
        velocidadKmh: dto.velocidadKmh,
        precisionM: dto.precisionM,
      },
    });
  }

  async ultimaUbicacion(repartidorId: string) {
    return this.prisma.trackingGps.findFirst({
      where: { repartidorId },
      orderBy: { registradoEn: 'desc' },
    });
  }

  async ubicacionesRepartidores() {
    const repartidores = await this.prisma.usuario.findMany({
      where: { rol: 'REPARTIDOR', activo: true },
      select: { id: true, nombre: true },
    });

    const ubicaciones = await Promise.all(
      repartidores.map(async (r) => {
        const ultima = await this.prisma.trackingGps.findFirst({
          where: { repartidorId: r.id },
          orderBy: { registradoEn: 'desc' },
        });
        return { ...r, ubicacion: ultima };
      }),
    );

    return ubicaciones;
  }
}
