import { IsString, IsOptional, IsNumber, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CrearClienteDto {
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsString()
  direccion: string;

  @IsNumber()
  @Type(() => Number)
  latitud: number;

  @IsNumber()
  @Type(() => Number)
  longitud: number;

  @IsOptional()
  @IsString()
  fotoLocalUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limiteBidones?: number;
}

export class EditarClienteDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  latitud?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  longitud?: number;

  @IsOptional()
  @IsString()
  fotoLocalUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limiteBidones?: number;
}
