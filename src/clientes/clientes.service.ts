import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CrearClienteDto, EditarClienteDto } from './dto';

@Injectable()
export class ClientesService {
  constructor(private prisma: PrismaService) {}

  async listar() {
    return this.prisma.cliente.findMany({
      include: {
        vendedor: {
          select: { id: true, nombre: true, email: true },
        },
        saldoBidon: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async buscarPorId(id: string) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: {
        vendedor: {
          select: { id: true, nombre: true, email: true },
        },
        saldoBidon: true,
        pedidos: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            tipo: true,
            estado: true,
            total: true,
            createdAt: true,
          },
        },
      },
    });
    if (!cliente) throw new NotFoundException('Cliente no encontrado');
    return cliente;
  }

  async buscarCercanos(lat: number, lon: number, radioKm = 2) {
    // Búsqueda por radio aproximado con bounding box
    const gradosPorKm = 0.009;
    const delta = radioKm * gradosPorKm;

    return this.prisma.cliente.findMany({
      where: {
        latitud: { gte: lat - delta, lte: lat + delta },
        longitud: { gte: lon - delta, lte: lon + delta },
        estadoCuenta: 'ACTIVO',
      },
      include: {
        saldoBidon: true,
      },
    });
  }

  async crear(dto: CrearClienteDto, vendedorId: string) {
    const cliente = await this.prisma.cliente.create({
      data: {
        nombre: dto.nombre,
        telefono: dto.telefono,
        direccion: dto.direccion,
        latitud: dto.latitud,
        longitud: dto.longitud,
        fotoLocalUrl: dto.fotoLocalUrl,
        limiteBidones: dto.limiteBidones ?? 5,
        vendedorId,
      },
    });

    // Crear saldo de bidones inicial
    await this.prisma.saldoBidon.create({
      data: {
        clienteId: cliente.id,
        totalPrestados: 0,
        totalDevueltos: 0,
        saldoActual: 0,
      },
    });

    return cliente;
  }

  async editar(id: string, dto: EditarClienteDto) {
    await this.buscarPorId(id);
    return this.prisma.cliente.update({
      where: { id },
      data: dto,
    });
  }

  async cambiarEstado(id: string, estado: string) {
    await this.buscarPorId(id);
    return this.prisma.cliente.update({
      where: { id },
      data: { estadoCuenta: estado },
      select: { id: true, nombre: true, estadoCuenta: true },
    });
  }

  async historial(id: string) {
    await this.buscarPorId(id);
    return this.prisma.pedido.findMany({
      where: { clienteId: id },
      include: {
        detalles: {
          include: { producto: true },
        },
        cobro: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
