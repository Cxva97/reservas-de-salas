// La aplicación: recibe cada petición y decide qué responder.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { listarSalas } = require('./salas');
const { crearReserva } = require('./reservas');

const CARPETA_PUBLICA = path.join(__dirname, '..', 'public');
const MAXIMO_CUERPO = 10 * 1024; // bytes
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function responderJson(res, estado, datos) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos));
}

// Lee el cuerpo JSON de un POST o PUT. Devuelve null si no es application/json,
// si pasa de 10 KB o si no es JSON válido.
async function leerCuerpo(req) {
  const tipo = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const partes = [];
  let bytes = 0;
  for await (const parte of req) {
    bytes += parte.length;
    if (bytes <= MAXIMO_CUERPO) partes.push(parte); // lo que pasa del límite no se guarda
  }
  if (tipo !== 'application/json' || bytes > MAXIMO_CUERPO) return null;
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8') || '{}');
  } catch {
    return null;
  }
}

function servirArchivo(res, ruta) {
  const archivo = path.join(CARPETA_PUBLICA, ruta === '/' ? 'index.html' : ruta);
  if (!archivo.startsWith(CARPETA_PUBLICA) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    return responderJson(res, 404, { error: 'Ruta no encontrada' });
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
  fs.createReadStream(archivo).pipe(res);
}

async function manejar(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const ruta = url.pathname;

  if (req.method === 'GET' && ruta === '/api/salud') {
    return responderJson(res, 200, { estado: 'ok' });
  }
  if (req.method === 'GET' && ruta === '/api/salas') {
    return responderJson(res, 200, listarSalas());
  }
  if (req.method === 'POST' && ruta === '/api/reservas') {
    const { reserva, estado, error } = crearReserva(await leerCuerpo(req));
    return reserva ? responderJson(res, 201, reserva) : responderJson(res, estado, { error });
  }
  if (ruta.startsWith('/api/')) {
    return responderJson(res, 404, { error: 'Ruta no encontrada' });
  }
  if (req.method === 'GET') {
    return servirArchivo(res, ruta);
  }
  return responderJson(res, 405, { error: 'Método no permitido' });
}

function crearApp() {
  return http.createServer((req, res) => {
    manejar(req, res).catch(() => responderJson(res, 500, { error: 'Error interno' }));
  });
}

module.exports = { crearApp, leerCuerpo, responderJson };
