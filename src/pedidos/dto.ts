import {
  IsString,
  IsOptional,
  IsNumber,
  IsInt,
  IsEnum,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoPedido } from '@prisma/client';

export class DetallePedidoDto {
  @IsString()
  productoId: string;

  @IsOptional()
  @IsString()
  loteId?: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  cantidad: number;

  @IsNumber()
  @Type(() => Number)
  precioUnitario: number;
}

export class CrearPedidoRapidoDto {
  @IsString()
  clienteId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DetallePedidoDto)
  detalles: DetallePedidoDto[];

  @IsOptional()
  @IsString()
  repartidorId?: string;
}

export class CrearPreventaDto {
  @IsString()
  clienteId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DetallePedidoDto)
  detalles: DetallePedidoDto[];

  @IsString()
  fechaEntregaProg: string;

  @IsNumber()
  @Type(() => Number)
  latVisita: number;

  @IsNumber()
  @Type(() => Number)
  lonVisita: number;

  @IsOptional()
  @IsString()
  fotoVisitaUrl?: string;
}

export class ActualizarEstadoDto {
  @IsEnum(EstadoPedido)
  estado: EstadoPedido;

  @IsOptional()
  @IsString()
  repartidorId?: string;
}
