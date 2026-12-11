import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import {
  MSG_ADMIN_SELF_DESACTIVAR,
  MSG_ADMIN_SELF_ELIMINAR,
  MSG_ULTIMO_ADMIN_DESACTIVAR,
  MSG_ULTIMO_ADMIN_ELIMINAR,
  MSG_ULTIMO_ADMIN_ROL,
} from './usuarios.service.js';

const adminBase = {
  id: 'admin-1',
  nombre: 'Admin Uno',
  correo: 'admin@sena.edu.co',
  password: 'hash',
  rol: 'admin',
  telefono: null,
  activo: true,
  debeRestablecerPassword: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  deletedBy: null,
};

const currentUser: JwtPayload = {
  sub: 'admin-otro',
  nombre: 'Otro Admin',
  correo: 'otro@sena.edu.co',
  rol: 'admin',
  tipo: 'funcionario',
};

function buildService(over: {
  findUnique?: unknown;
  count?: number;
  update?: (args: { data: Record<string, unknown> }) => unknown;
}) {
  const historialRegistrar = vi.fn().mockResolvedValue(undefined);
  const usuarioUpdate = vi
    .fn()
    .mockImplementation(over.update ?? (({ data }: { data: Record<string, unknown> }) => ({ ...adminBase, ...data })));
  const usuarioFindUnique = vi.fn().mockResolvedValue(over.findUnique === undefined ? { ...adminBase } : over.findUnique);
  const usuarioCount = vi.fn().mockResolvedValue(over.count ?? 0);

  const tx = {
    usuario: { findUnique: usuarioFindUnique, count: usuarioCount, update: usuarioUpdate },
  };

  const prisma = {
    $transaction: vi.fn(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx)),
    auditoriaAcceso: { create: vi.fn().mockResolvedValue({ id: 'a-1' }) },
  };

  const auditoria = { registrar: historialRegistrar };

  const service = new UsuariosService(prisma as never, auditoria as never);
  return { service, usuarioUpdate, usuarioCount, historialRegistrar };
}

describe('UsuariosService protección del último administrador activo', () => {
  it('no permite desactivar al último administrador activo', async () => {
    const { service } = buildService({ count: 0 });
    await expect(service.actualizar('admin-1', { activo: false }, currentUser)).rejects.toThrow(MSG_ULTIMO_ADMIN_DESACTIVAR);
    await expect(service.actualizar('admin-1', { activo: false }, currentUser)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite quitar el rol al último administrador activo', async () => {
    const { service } = buildService({ count: 0 });
    await expect(service.actualizar('admin-1', { rol: 'coordinacion' }, currentUser)).rejects.toThrow(MSG_ULTIMO_ADMIN_ROL);
  });

  it('no permite eliminar al último administrador activo', async () => {
    const { service } = buildService({ count: 0 });
    await expect(service.eliminar('admin-1', currentUser)).rejects.toThrow(MSG_ULTIMO_ADMIN_ELIMINAR);
  });

  it('no permite toggle-activo desactivar al último administrador activo', async () => {
    const { service } = buildService({ count: 0 });
    await expect(service.toggleActivo('admin-1', currentUser)).rejects.toThrow(MSG_ULTIMO_ADMIN_DESACTIVAR);
  });

  it('un administrador no puede desactivarse a sí mismo', async () => {
    const { service } = buildService({ count: 5 });
    const self: JwtPayload = { ...currentUser, sub: 'admin-1' };
    await expect(service.actualizar('admin-1', { activo: false }, self)).rejects.toThrow(MSG_ADMIN_SELF_DESACTIVAR);
    await expect(service.toggleActivo('admin-1', self)).rejects.toThrow(MSG_ADMIN_SELF_DESACTIVAR);
  });

  it('un administrador no puede eliminarse a sí mismo', async () => {
    const { service } = buildService({ count: 5 });
    const self: JwtPayload = { ...currentUser, sub: 'admin-1' };
    await expect(service.eliminar('admin-1', self)).rejects.toThrow(MSG_ADMIN_SELF_ELIMINAR);
  });

  it('si hay otro administrador activo, sí se puede quitar el rol (con auditoría)', async () => {
    const { service, usuarioUpdate, historialRegistrar } = buildService({ count: 1 });
    const res = await service.actualizar('admin-1', { rol: 'coordinacion' }, currentUser);
    expect(res.rol).toBe('coordinacion');
    expect(usuarioUpdate).toHaveBeenCalledTimes(1);
    expect(historialRegistrar).toHaveBeenCalledTimes(1);
  });

  it('si hay otro administrador activo, sí se puede desactivar (con auditoría)', async () => {
    const { service, historialRegistrar } = buildService({ count: 1 });
    await service.toggleActivo('admin-1', currentUser); // active -> inactive
    expect(historialRegistrar).toHaveBeenCalledTimes(1);
  });

  it('cambiar otros datos del último administrador no está bloqueado', async () => {
    const { service } = buildService({ count: 0 });
    const res = await service.actualizar('admin-1', { nombre: 'Admin Uno Editado' }, currentUser);
    expect(res.nombre).toBe('Admin Uno Editado');
  });

  it('activar un administrador inactivo no está bloqueado', async () => {
    const { service } = buildService({ findUnique: { ...adminBase, activo: false }, count: 0 });
    await service.toggleActivo('admin-1', currentUser); // inactive -> active
    // no lanza
  });
});
