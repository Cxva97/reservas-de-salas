// Pruebas de docs/specs/001-crear-reserva.md: una por criterio de aceptación.
const test = require('node:test');
const assert = require('node:assert');
const { crearApp } = require('../src/app');
const { limpiarReservas } = require('../src/reservas');

// La hora actual queda fija: lunes 2026-12-21 a las 10:00 en Bogotá (UTC-5).
const AHORA = new Date('2026-12-21T10:00:00-05:00');

// Solicitud base de la especificación (datos inventados).
const BASE = {
  salaId: 1,
  fecha: '2026-12-22',
  inicio: '10:00',
  fin: '11:00',
  nombre: 'Ana Prueba',
  correo: 'ana@ejemplo.com',
  asistentes: 4,
};

let servidor;
let base;
test.before(async () => {
  test.mock.timers.enable({ apis: ['Date'], now: AHORA });
  servidor = crearApp().listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => {
  servidor.close();
  test.mock.timers.reset();
});
test.beforeEach(() => limpiarReservas());

// Envía la solicitud base con los cambios indicados.
async function reservar(cambios = {}) {
  const res = await fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...BASE, ...cambios }),
  });
  return { estado: res.status, cuerpo: await res.json() };
}

// Comprueba que cada solicitud se rechaza con el mismo código y mensaje.
async function comprobarRechazos(casos, estado, error) {
  for (const cambios of casos) {
    assert.deepStrictEqual(await reservar(cambios), { estado, cuerpo: { error } }, JSON.stringify(cambios));
  }
}

test('CA-01: una reserva que empieza cuando termina otra responde 201 sin el correo', async () => {
  const previa = await reservar({ inicio: '09:00', fin: '10:00' });
  assert.strictEqual(previa.estado, 201);

  assert.deepStrictEqual(await reservar(), {
    estado: 201,
    cuerpo: {
      id: 2,
      salaId: 1,
      fecha: '2026-12-22',
      inicio: '10:00',
      fin: '11:00',
      nombre: 'Ana Prueba',
      asistentes: 4,
    },
  });
});

test('CA-02: una reserva que se cruza con otra responde 409', async () => {
  const previa = await reservar();
  assert.strictEqual(previa.estado, 201);

  await comprobarRechazos([{ inicio: '10:30', fin: '11:30' }], 409, 'La sala ya está reservada en ese horario');
});

test('CA-03: en fin de semana o fuera de 08:00 a 18:00 responde 400', async () => {
  await comprobarRechazos(
    [
      { fecha: '2026-12-26' },
      { fecha: '2026-12-27' },
      { inicio: '07:30', fin: '08:30' },
      { inicio: '17:30', fin: '18:30' },
    ],
    400,
    'Solo se puede reservar de lunes a viernes, de 08:00 a 18:00'
  );
});

test('CA-04: fuera de bloques de 30 minutos o de la duración permitida responde 400', async () => {
  await comprobarRechazos(
    [
      { inicio: '09:10', fin: '10:00' },
      { inicio: '09:00', fin: '13:30' },
      { inicio: '10:00', fin: '10:00' },
    ],
    400,
    'La reserva debe ir en bloques de 30 minutos y durar entre 30 minutos y 4 horas'
  );
});

test('CA-05: con más asistentes que la capacidad de la sala responde 400', async () => {
  await comprobarRechazos([{ salaId: 3, asistentes: 5 }], 400, 'La sala tiene capacidad para 4 personas');
});

test('CA-06: en el pasado o a más de 30 días responde 400', async () => {
  await comprobarRechazos(
    [
      { fecha: '2026-12-21', inicio: '09:00', fin: '09:30' },
      { fecha: '2027-01-21' },
    ],
    400,
    'Solo se puede reservar desde ahora y hasta 30 días de anticipación'
  );
});

test('Seguridad: un nombre, un correo o una solicitud demasiado largos responden 400', async () => {
  const correoDe = (largo) => `${'a'.repeat(largo - '@ejemplo.com'.length)}@ejemplo.com`;
  const enElLimite = await reservar({ nombre: 'a'.repeat(100), correo: correoDe(254) });
  assert.strictEqual(enElLimite.estado, 201);

  await comprobarRechazos(
    [{ nombre: 'a'.repeat(101) }, { correo: correoDe(255) }, { relleno: 'a'.repeat(10 * 1024) }],
    400,
    'Faltan datos o no son válidos'
  );
});

test('Seguridad: una solicitud que no es application/json responde 400', async () => {
  const res = await fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(BASE),
  });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'Faltan datos o no son válidos' });
});
