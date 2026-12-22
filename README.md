# Reservas de salas

API para reservar salas de reunión sin que se crucen las reservas. Es mi proyecto integrador del curso «Desarrollo con agentes de código (Claude Code)», hecho en Node.js y sin dependencias.

## Qué construí

La función 1 del [requerimiento](docs/requerimiento.md): **crear una reserva**, con `POST /api/reservas`. Las reglas y los criterios de aceptación están en la [especificación](docs/specs/001-crear-reserva.md):

- De lunes a viernes, de 08:00 a 18:00, hora de Bogotá.
- En bloques de 30 minutos, con un máximo de 4 horas.
- Desde ahora y hasta 30 días de anticipación.
- Sin superar la capacidad de la sala ni cruzarse con otra reserva.
- El correo de quien reserva se guarda, pero no aparece en la respuesta.

**Qué no incluye:** ver las reservas, cancelarlas ni una página para reservar. La página actual solo muestra la lista de salas. Las reservas están en memoria: se pierden al reiniciar el servidor. No hay inicio de sesión, así que no está lista para publicarse en internet.

## Cómo se corre

Necesitas Node.js 20 o más nuevo. No hace falta `npm install`.

```
git clone https://github.com/Cxva97/reservas-de-salas.git
cd reservas-de-salas
npm start
```

La lista de salas queda en http://localhost:3000. Detén el servidor con `Ctrl+C`.

### Crear una reserva

Envía a `POST /api/reservas`, con `Content-Type: application/json`, una solicitud como esta (cambia la fecha por un día hábil de los próximos 30 días):

```json
{ "salaId": 1, "fecha": "2026-12-22", "inicio": "10:00", "fin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }
```

Si se crea, responde 201 con la reserva, sin el correo. Si no, responde `{ "error": "mensaje" }` con el código 400, 404 o 409.

## Cómo se prueba

```
npm test
```

Debe terminar con `# fail 0`. GitHub también corre estas pruebas en cada push (pestaña **Actions**).

Cada criterio tiene una prueba con su nombre en [`tests/reservas.test.js`](tests/reservas.test.js):

| Prueba | Qué comprueba | Respuesta |
|---|---|---|
| CA-01 | Una reserva puede empezar cuando termina otra, y no se muestra el correo | 201 |
| CA-02 | Dos reservas de la misma sala no se cruzan | 409 |
| CA-03 | No se reserva en fin de semana ni fuera de horario | 400 |
| CA-04 | Se respetan los bloques y la duración | 400 |
| CA-05 | No se supera la capacidad de la sala | 400 |
| CA-06 | No se reserva en el pasado ni a más de 30 días | 400 |
| Seguridad | Se rechazan los textos demasiado largos | 400 |
| Seguridad | Se rechaza lo que no es `application/json` | 400 |

[`tests/salas.test.js`](tests/salas.test.js) trae las 3 pruebas de la plantilla del curso.

## Dónde está cada cosa

| Archivo | Para qué |
|---|---|
| [`docs/proyecto-final.md`](docs/proyecto-final.md) | La entrega: evidencia, revisión y lo que aprendí |
| [`docs/specs/001-crear-reserva.md`](docs/specs/001-crear-reserva.md) | La especificación, con las decisiones tomadas |
| [`src/reservas.js`](src/reservas.js) | Las reglas para crear una reserva |
| [`src/app.js`](src/app.js) | Las rutas de la API |
| [`data/salas.json`](data/salas.json) | Las salas y su capacidad |

Todos los datos de personas en las pruebas y los ejemplos son inventados.
