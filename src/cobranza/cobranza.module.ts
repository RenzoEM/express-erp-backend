import { Module } from '@nestjs/common';
import { CobranzaService } from './cobranza.service';
import { CobranzaController } from './cobranza.controller';

@Module({
  controllers: [CobranzaController],
  providers: [CobranzaService],
  exports: [CobranzaService],
})
export class CobranzaModule {}
