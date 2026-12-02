import {
  enmascararHistorial,
  MARCA_PERSONAL,
  MARCA_SECRETO,
  MARCA_SENSIBLE,
} from './auditoria.utils.js';

describe('enmascararHistorial', () => {
  it('redacta campos secretos incluso para admin', () => {
    const resultado = enmascararHistorial(
      'Usuario',
      { id: 'u-1', nombre: 'Admin', password: '$2b$hash' },
      'admin',
    ) as Record<string, unknown>;

    expect(resultado.password).toBe(MARCA_SECRETO);
    expect(resultado.nombre).toBe('Admin');
    expect(resultado.id).toBe('u-1');
  });

  it('enmascara campos sensibles para roles distintos de admin', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      { sexoId: 'sexo-1', orientacionSexualId: 'orientacion-1' },
      'calidad',
    ) as Record<string, unknown>;

    expect(resultado.sexoId).toBe(MARCA_SENSIBLE);
    expect(resultado.orientacionSexualId).toBe(MARCA_SENSIBLE);
  });

  it('muestra campos sensibles completos para admin', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      { sexoId: 'sexo-1' },
      'admin',
    ) as Record<string, unknown>;

    expect(resultado.sexoId).toBe('sexo-1');
  });

  it('aplica máscaras parciales a campos personales', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      {
        numeroDocumento: '109989001',
        correoPersonal: 'ana@example.com',
        telefono: '3001234567',
        fechaNacimiento: '2000-05-10',
        contactoEmergenciaNombre: 'Luis',
      },
      'direccion_regional',
    ) as Record<string, unknown>;

    expect(resultado.numeroDocumento).toBe('10*****01');
    expect(resultado.correoPersonal).toBe('a***@example.com');
    expect(resultado.telefono).toBe('30*****567');
    expect(resultado.fechaNacimiento).toBe('2000-**-**');
    expect(resultado.contactoEmergenciaNombre).toBe('L***');
  });

  it('enmascara la dirección registrada en localización', () => {
    const resultado = enmascararHistorial(
      'Localizacion',
      { direccion: 'Calle 15 # 22-30' },
      'calidad',
    ) as Record<string, unknown>;

    expect(resultado.direccion).toBe('Calle ** # **-**');
  });

  it('conserva campos públicos y enmascara campos desconocidos por defecto', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      { nombreCompleto: 'Ana Pérez', campoNuevo: 'valor' },
      'calidad',
    ) as Record<string, unknown>;

    expect(resultado.nombreCompleto).toBe('Ana Pérez');
    expect(resultado.campoNuevo).toBe(MARCA_SENSIBLE);
  });

  it('trata un modelo desconocido con nivel sensible por defecto', () => {
    const resultado = enmascararHistorial(
      'ModeloNuevo',
      { id: 'x', dato: 'valor' },
      'calidad',
    ) as Record<string, unknown>;

    expect(resultado.id).toBe(MARCA_SENSIBLE);
    expect(resultado.dato).toBe(MARCA_SENSIBLE);
  });

  it('enmascara arrays de objetos sin perder la estructura', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      [{ numeroDocumento: '109989001' }, { numeroDocumento: '80123456' }],
      'calidad',
    ) as Array<Record<string, unknown>>;

    expect(resultado).toHaveLength(2);
    expect(resultado[0].numeroDocumento).toBe('10*****01');
    expect(resultado[1].numeroDocumento).toBe('80****56');
  });

  it('usa la marca genérica cuando el valor personal es demasiado corto', () => {
    const resultado = enmascararHistorial(
      'Aprendiz',
      { numeroDocumento: '123' },
      'calidad',
    ) as Record<string, unknown>;

    expect(resultado.numeroDocumento).toBe(MARCA_PERSONAL);
    expect(MARCA_PERSONAL).toBe('[PERSONAL]');
  });
});
