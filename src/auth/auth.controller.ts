import {
  Controller,
  Post,
  Get,
  Body,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto';
import { Public, Roles } from './decorators';
import { RolesGuard } from './roles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Rol } from '@prisma/client';

@Controller('auth')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('perfil')
  perfil(@Request() req: { user: { id: string } }) {
    return this.authService.perfil(req.user.id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Get('admin-test')
  adminTest() {
    return { mensaje: '✅ Eres administrador' };
  }
}
