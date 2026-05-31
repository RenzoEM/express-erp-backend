import { Module } from '@nestjs/common';
import { BidonesService } from './bidones.service';
import { BidonesController } from './bidones.controller';

@Module({
  controllers: [BidonesController],
  providers: [BidonesService],
  exports: [BidonesService],
})
export class BidonesModule {}
