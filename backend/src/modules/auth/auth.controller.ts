import { Controller, Post, Get, Patch, Body, Param, UseGuards, HttpCode, HttpStatus, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import { EditarPerfilDto } from './dto/editar-perfil.dto.js';
import { AuthResponseDto, AuthUserDto } from './dto/auth-response.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión (Aprendices o Funcionarios SENA)',
    description:
      'Valida credenciales de acceso para personal administrativo (correo institucional + contraseña) o aprendices (número de documento + credencial). Inicia tu sesión.',
  })
  @ApiResponse({
    status: 200,
    description: 'Autenticación exitosa',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Credenciales inválidas o cuenta no registrada',
  })
  async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(loginDto);
  }

  @Post('cambiar-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cambiar la contraseña del usuario autenticado',
    description:
      'Requiere tu sesión iniciada y la contraseña actual. El cambio queda auditado y desactiva la marca de restablecimiento obligatorio.',
  })
  @ApiResponse({
    status: 200,
    description: 'Contraseña actualizada correctamente',
  })
  @ApiResponse({
    status: 401,
    description: 'Contraseña actual incorrecta o sesión no válida',
  })
  async cambiarPassword(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CambiarPasswordDto,
  ): Promise<{ success: boolean; message: string }> {
    return this.authService.cambiarPassword(user, dto);
  }

  @Patch('perfil')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Editar mi propio perfil' })
  async editarPerfil(
    @CurrentUser() user: JwtPayload,
    @Body() dto: EditarPerfilDto,
  ): Promise<AuthUserDto> {
    return this.authService.editarPerfil(user, dto);
  }

  @Patch('perfil/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Editar mi propio perfil (id de sesión)',
    description:
      'Si :id no coincide con tu propio id de sesión, responde 403. El id nunca se toma del cuerpo.',
  })
  async editarPerfilConId(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: EditarPerfilDto,
  ): Promise<AuthUserDto> {
    if (id !== user.sub) {
      throw new ForbiddenException('No puedes editar el perfil de otra persona.');
    }
    return this.authService.editarPerfil(user, dto);
  }

  @Get('perfil')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar perfil del usuario autenticado',
    description:
      'Requiere tu sesión iniciada. Retorna la información actualizada del usuario, rol y ficha correspondiente.',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil obtenido exitosamente',
    type: AuthUserDto,
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado: sesión no válida o expirada',
  })
  async perfil(@CurrentUser() user: JwtPayload): Promise<AuthUserDto> {
    return this.authService.obtenerPerfil(user);
  }
}
