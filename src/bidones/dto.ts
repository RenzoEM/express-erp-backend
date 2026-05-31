import {
  IsString,
  IsInt,
  IsEnum,
  IsOptional,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TipoMovBidon, EstadoBidon } from '@prisma/client';

export class RegistrarMovimientoDto {
  @IsString()
  clienteId: string;

  @IsOptional()
  @IsString()
  pedidoId?: string;

  @IsEnum(TipoMovBidon)
  tipo: TipoMovBidon;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  cantidad: number;

  @IsOptional()
  @IsEnum(EstadoBidon)
  estadoBidon?: EstadoBidon;

  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  lon?: number;
}
