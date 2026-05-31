import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CrearProductoDto {
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsString()
  categoriaId: string;

  @IsNumber()
  @Type(() => Number)
  precio: number;

  @IsOptional()
  @IsBoolean()
  esBidonRetornable?: boolean;
}

export class EditarProductoDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  categoriaId?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  precio?: number;

  @IsOptional()
  @IsBoolean()
  esBidonRetornable?: boolean;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class CrearLoteDto {
  @IsString()
  productoId: string;

  @IsString()
  codigoLote: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  cantidadInicial: number;

  @IsString()
  fechaProduccion: string;

  @IsString()
  fechaVencimiento: string;
}

export class MovimientoInventarioDto {
  @IsString()
  productoId: string;

  @IsOptional()
  @IsString()
  loteId?: string;

  @IsString()
  tipoMovimiento: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  cantidad: number;

  @IsOptional()
  @IsString()
  referenciaId?: string;
}
