// Reservas en memoria: se pierden al reiniciar el servidor (no hay base de datos).
// Las reglas y los mensajes están en docs/specs/001-crear-reserva.md.
const { buscarSala } = require('./salas');

const reservas = [];
let ultimoId = 0;

const MINUTO = 60 * 1000;
const DIA = 24 * 60 * MINUTO;
const DESFASE_BOGOTA = -5 * 60 * MINUTO; // UTC-5 todo el año: Colombia no cambia de hora.

const APERTURA = 8 * 60; // en minutos desde las 00:00
const CIERRE = 18 * 60;
const BLOQUE = 30;
const DURACION_MAXIMA = 4 * 60;
const DIAS_DE_ANTICIPACION = 30;
const LARGO_NOMBRE = 100;
const LARGO_CORREO = 254;

// Las pruebas llaman a esto para empezar cada caso sin reservas.
function limpiarReservas() {
  reservas.length = 0;
  ultimoId = 0;
}

function esTexto(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

// AAAA-MM-DD y que exista en el calendario (2026-02-30 no existe).
function esFecha(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor);
}

function esHora(valor) {
  return typeof valor === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
}

function datosValidos(datos) {
  return (
    datos !== null &&
    typeof datos === 'object' &&
    Number.isInteger(datos.salaId) &&
    esFecha(datos.fecha) &&
    esHora(datos.inicio) &&
    esHora(datos.fin) &&
    esTexto(datos.nombre) &&
    datos.nombre.length <= LARGO_NOMBRE &&
    typeof datos.correo === 'string' &&
    datos.correo.length <= LARGO_CORREO &&
    /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(datos.correo) &&
    Number.isInteger(datos.asistentes) &&
    datos.asistentes >= 1
  );
}

function aMinutos(hora) {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

function bloquesValidos(inicio, fin) {
  const duracion = fin - inicio;
  return inicio % BLOQUE === 0 && fin % BLOQUE === 0 && duracion >= BLOQUE && duracion <= DURACION_MAXIMA;
}

function enHorario(fecha, inicio, fin) {
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay(); // 0 = domingo, 6 = sábado
  return dia !== 0 && dia !== 6 && inicio >= APERTURA && fin <= CIERRE;
}

// Desde este momento y hasta 30 días después de hoy, en hora de Bogotá.
function enPlazo(fecha, inicio) {
  const ahora = Date.now();
  const ultimoDia = new Date(ahora + DESFASE_BOGOTA + DIAS_DE_ANTICIPACION * DIA).toISOString().slice(0, 10);
  return new Date(`${fecha}T${inicio}:00-05:00`).getTime() >= ahora && fecha <= ultimoDia;
}

// Se cruzan si cada una empieza antes de que termine la otra (10:00 a 10:00 no es cruce).
function hayCruce({ salaId, fecha, inicio, fin }) {
  return reservas.some((r) => r.salaId === salaId && r.fecha === fecha && inicio < r.fin && r.inicio < fin);
}

// Devuelve { reserva } si se creó o { estado, error } con el primer problema encontrado.
function crearReserva(datos) {
  if (!datosValidos(datos)) return { estado: 400, error: 'Faltan datos o no son válidos' };

  const sala = buscarSala(datos.salaId);
  if (!sala) return { estado: 404, error: 'La sala no existe' };

  const inicio = aMinutos(datos.inicio);
  const fin = aMinutos(datos.fin);
  if (!bloquesValidos(inicio, fin)) {
    return { estado: 400, error: 'La reserva debe ir en bloques de 30 minutos y durar entre 30 minutos y 4 horas' };
  }
  if (!enHorario(datos.fecha, inicio, fin)) {
    return { estado: 400, error: 'Solo se puede reservar de lunes a viernes, de 08:00 a 18:00' };
  }
  if (!enPlazo(datos.fecha, datos.inicio)) {
    return { estado: 400, error: 'Solo se puede reservar desde ahora y hasta 30 días de anticipación' };
  }
  if (datos.asistentes > sala.capacidad) {
    return { estado: 400, error: `La sala tiene capacidad para ${sala.capacidad} personas` };
  }
  if (hayCruce(datos)) return { estado: 409, error: 'La sala ya está reservada en ese horario' };

  const reserva = {
    id: ++ultimoId,
    salaId: datos.salaId,
    fecha: datos.fecha,
    inicio: datos.inicio,
    fin: datos.fin,
    nombre: datos.nombre,
    correo: datos.correo,
    asistentes: datos.asistentes,
  };
  reservas.push(reserva);

  // El correo se guarda, pero no sale en la respuesta.
  const { correo, ...visible } = reserva;
  return { reserva: visible };
}

module.exports = { reservas, limpiarReservas, crearReserva };
