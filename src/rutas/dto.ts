import {
  IsString,
  IsOptional,
  IsInt,
  IsNumber,
  IsArray,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CrearRutaDto {
  @IsString()
  nombre: string;

  @IsString()
  repartidorId: string;

  @IsString()
  vehiculoId: string;

  @IsString()
  fecha: string;

  @IsArray()
  @IsString({ each: true })
  pedidoIds: string[];
}

export class CrearVehiculoDto {
  @IsString()
  placa: string;

  @IsString()
  modelo: string;

  @IsString()
  tipo: string;
}

export class RegistrarTrackingDto {
  @IsNumber()
  @Type(() => Number)
  latitud: number;

  @IsNumber()
  @Type(() => Number)
  longitud: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  velocidadKmh?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  precisionM?: number;

  @IsOptional()
  @IsString()
  rutaId?: string;
}

export class RegistrarEntregaDto {
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  latEntrega?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  lonEntrega?: number;

  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @IsOptional()
  @IsString()
  firmaUrl?: string;

  @IsOptional()
  @IsString()
  notas?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  bidonesDevueltos?: number;
}
