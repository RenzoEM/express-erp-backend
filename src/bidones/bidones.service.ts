import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegistrarMovimientoDto } from './dto';
import { TipoMovBidon, EstadoBidon } from '@prisma/client';

@Injectable()
export class BidonesService {
  constructor(private prisma: PrismaService) {}

  // ─── SALDO POR CLIENTE ────────────────────
  async saldoPorCliente(clienteId: string) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id: clienteId },
      select: { id: true, nombre: true, limiteBidones: true },
    });
    if (!cliente) throw new NotFoundException('Cliente no encontrado');

    const saldo = await this.prisma.saldoBidon.findUnique({
      where: { clienteId },
    });

    return {
      cliente,
      saldo: saldo ?? {
        totalPrestados: 0,
        totalDevueltos: 0,
        saldoActual: 0,
      },
      excedeLimite: (saldo?.saldoActual ?? 0) >= cliente.limiteBidones,
    };
  }

  // ─── LISTAR TODOS LOS SALDOS ──────────────
  async listarSaldos() {
    return this.prisma.saldoBidon.findMany({
      include: {
        cliente: {
          select: {
            id: true,
            nombre: true,
            telefono: true,
            direccion: true,
            limiteBidones: true,
          },
        },
      },
      orderBy: { saldoActual: 'desc' },
    });
  }

  // ─── CLIENTES CON EXCESO ──────────────────
  async clientesConExceso() {
    const saldos = await this.prisma.saldoBidon.findMany({
      include: {
        cliente: {
          select: {
            id: true,
            nombre: true,
            telefono: true,
            direccion: true,
            limiteBidones: true,
          },
        },
      },
    });

    return saldos.filter((s) => s.saldoActual >= s.cliente.limiteBidones);
  }

  // ─── HISTORIAL DE MOVIMIENTOS ─────────────
  async historial(clienteId?: string) {
    return this.prisma.movimientoBidon.findMany({
      where: clienteId ? { clienteId } : undefined,
      include: {
        cliente: { select: { id: true, nombre: true } },
        repartidor: { select: { id: true, nombre: true } },
      },
      orderBy: { registradoEn: 'desc' },
      take: 100,
    });
  }

  // ─── REGISTRAR MOVIMIENTO ─────────────────
  async registrarMovimiento(dto: RegistrarMovimientoDto, repartidorId: string) {
    // Verificar cliente existe
    const saldoData = await this.saldoPorCliente(dto.clienteId);

    // Validar devolución no exceda prestados
    if (dto.tipo === TipoMovBidon.DEVUELTO) {
      if (dto.cantidad > saldoData.saldo.saldoActual) {
        throw new BadRequestException(
          `No se pueden devolver ${dto.cantidad} bidones. Saldo actual: ${saldoData.saldo.saldoActual}`,
        );
      }
    }

    // Crear movimiento
    const movimiento = await this.prisma.movimientoBidon.create({
      data: {
        clienteId: dto.clienteId,
        repartidorId,
        pedidoId: dto.pedidoId,
        tipo: dto.tipo,
        cantidad: dto.cantidad,
        estadoBidon: dto.estadoBidon ?? EstadoBidon.BUENO,
        fotoUrl: dto.fotoUrl,
        lat: dto.lat,
        lon: dto.lon,
      },
    });

    // Actualizar saldo
    await this.actualizarSaldo(dto.clienteId, dto.tipo, dto.cantidad);

    // Verificar si excede límite y retornar alerta
    const saldoActualizado = await this.saldoPorCliente(dto.clienteId);

    return {
      movimiento,
      saldo: saldoActualizado.saldo,
      alerta: saldoActualizado.excedeLimite
        ? `⚠️ Cliente ${saldoActualizado.cliente.nombre} excede el límite de bidones (${saldoActualizado.saldo.saldoActual}/${saldoActualizado.cliente.limiteBidones})`
        : null,
    };
  }

  // ─── ACTUALIZAR SALDO (privado) ───────────
  private async actualizarSaldo(
    clienteId: string,
    tipo: TipoMovBidon,
    cantidad: number,
  ) {
    const saldo = await this.prisma.saldoBidon.findUnique({
      where: { clienteId },
    });

    if (!saldo) {
      await this.prisma.saldoBidon.create({
        data: {
          clienteId,
          totalPrestados: tipo === TipoMovBidon.PRESTADO ? cantidad : 0,
          totalDevueltos: tipo === TipoMovBidon.DEVUELTO ? cantidad : 0,
          saldoActual: tipo === TipoMovBidon.PRESTADO ? cantidad : -cantidad,
        },
      });
      return;
    }

    const incrementoPrestados = tipo === TipoMovBidon.PRESTADO ? cantidad : 0;
    const incrementoDevueltos =
      tipo === TipoMovBidon.DEVUELTO ||
      tipo === TipoMovBidon.DANADO ||
      tipo === TipoMovBidon.PERDIDO
        ? cantidad
        : 0;
    const incrementoSaldo =
      tipo === TipoMovBidon.PRESTADO ? cantidad : -cantidad;

    await this.prisma.saldoBidon.update({
      where: { clienteId },
      data: {
        totalPrestados: { increment: incrementoPrestados },
        totalDevueltos: { increment: incrementoDevueltos },
        saldoActual: { increment: incrementoSaldo },
      },
    });
  }

  // ─── RESUMEN GENERAL ──────────────────────
  async resumen() {
    const totalPrestados = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.PRESTADO },
      _sum: { cantidad: true },
    });

    const totalDevueltos = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.DEVUELTO },
      _sum: { cantidad: true },
    });

    const totalDanados = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.DANADO },
      _sum: { cantidad: true },
    });

    const totalPerdidos = await this.prisma.movimientoBidon.aggregate({
      where: { tipo: TipoMovBidon.PERDIDO },
      _sum: { cantidad: true },
    });

    const clientesConExceso = await this.clientesConExceso();

    return {
      totalPrestados: totalPrestados._sum.cantidad ?? 0,
      totalDevueltos: totalDevueltos._sum.cantidad ?? 0,
      totalDanados: totalDanados._sum.cantidad ?? 0,
      totalPerdidos: totalPerdidos._sum.cantidad ?? 0,
      saldoEnCalle:
        (totalPrestados._sum.cantidad ?? 0) -
        (totalDevueltos._sum.cantidad ?? 0),
      clientesConExceso: clientesConExceso.length,
    };
  }
}
