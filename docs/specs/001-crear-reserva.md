# Especificación: crear una reserva

- **Función:** 1 · Crear una reserva (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

Hoy las salas se reservan en una planilla compartida y dos equipos llegan a la misma sala a la misma hora. Esta función permite reservar una sala y rechaza las reservas que se cruzan.

## Decisiones (preguntas abiertas resueltas)

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| Si una reserva termina a las 10:00, ¿otra puede empezar a las 10:00 en la misma sala? | Sí, se permite. | Usuario |
| ¿Hay horario laboral? | De lunes a viernes, de 08:00 a 18:00. Puede terminar a las 18:00 en punto. | Usuario |
| ¿Cuánto puede durar una reserva? | Bloques de 30 minutos (en punto o y media), mínimo 30 minutos y máximo 4 horas. | Usuario |
| ¿Qué pasa si los asistentes superan la capacidad? | Se rechaza. Los asistentes son un número entero de 1 o más. | Usuario |
| ¿Se puede reservar en el pasado? ¿Con cuánta anticipación? | No en el pasado. Como máximo, 30 días después de hoy. | Usuario |
| ¿En qué zona horaria están las horas? | Hora de Bogotá (`America/Bogota`, UTC-5), sin importar dónde corra el servidor. | Usuario |
| ¿Cómo se escriben la fecha y la hora? | Fecha `2026-12-22` y hora `09:00`, en 24 horas. | Usuario |
| ¿Qué se muestra del correo al crear la reserva? | Nada: se guarda, pero no aparece en la respuesta. | Usuario |
| ¿Qué mensaje ve la persona cuando algo no se puede hacer? | Un solo mensaje por vez, el del primer problema encontrado (ver «Mensajes»). | Usuario |
| Si hay varios problemas, ¿cuál se muestra primero? | El orden de la tabla «Mensajes», de arriba hacia abajo. | Usuario |
| ¿Cómo se llaman los datos que recibe la API? | `salaId`, `fecha`, `inicio`, `fin`, `nombre`, `correo` y `asistentes`. Todos son obligatorios. | Usuario |
| ¿Se puede reservar un bloque que ya empezó? | No. A las 10:00 en punto se puede reservar desde las 10:00; a las 10:01, solo desde las 10:30. | Usuario |
| ¿Se aceptan otras formas de escribir los datos? | No. La hora lleva dos cifras (`09:00`, no `9:00`); `salaId` y `asistentes` son números, no texto. | Usuario |
| ¿Cuándo son válidos el nombre y el correo? | El nombre no está vacío; el correo tiene la forma `algo@dominio.algo`. No se comprueba que el correo exista. | Usuario |
| ¿Hay límite de tamaño? | Nombre de hasta 100 caracteres, correo de hasta 254 y solicitud de hasta 10 KB. Si se pasa: «Faltan datos o no son válidos». | Usuario |
| ¿En qué formato se envía la solicitud? | Solo `Content-Type: application/json`. Con otro: «Faltan datos o no son válidos». | Usuario |
| ¿Cómo se muestra el nombre en una página? | Como texto (`textContent`), nunca como HTML. | Usuario |

### Mensajes

Todos responden con la forma `{ "error": "mensaje" }`.

| Orden | Caso | Código | Mensaje |
|---|---|---|---|
| 1 | Faltan datos o no son válidos | 400 | Faltan datos o no son válidos |
| 2 | La sala no existe | 404 | La sala no existe |
| 3 | Bloques o duración no válidos | 400 | La reserva debe ir en bloques de 30 minutos y durar entre 30 minutos y 4 horas |
| 4 | Fin de semana o fuera de horario | 400 | Solo se puede reservar de lunes a viernes, de 08:00 a 18:00 |
| 5 | En el pasado o a más de 30 días | 400 | Solo se puede reservar desde ahora y hasta 30 días de anticipación |
| 6 | Supera la capacidad (el número es el de la sala) | 400 | La sala tiene capacidad para 4 personas |
| 7 | Se cruza con otra reserva | 409 | La sala ya está reservada en ese horario |

## Criterios de aceptación

En todos los criterios, la hora actual es el lunes 2026-12-21 a las 10:00 en Bogotá. Salvo lo que indique cada uno, se envía a `POST /api/reservas` esta **solicitud base**, sin reservas previas:

```json
{ "salaId": 1, "fecha": "2026-12-22", "inicio": "10:00", "fin": "11:00", "nombre": "Ana Prueba", "correo": "ana@ejemplo.com", "asistentes": 4 }
```

- **CA-01** · Dada la sala 1 con una única reserva, la número 1, el 2026-12-22 de 09:00 a 10:00, cuando se envía la solicitud base (de 10:00 a 11:00), entonces responde 201 con exactamente `{ "id": 2, "salaId": 1, "fecha": "2026-12-22", "inicio": "10:00", "fin": "11:00", "nombre": "Ana Prueba", "asistentes": 4 }`, sin el correo.
- **CA-02** · Dada la sala 1 reservada el 2026-12-22 de 10:00 a 11:00, cuando se pide la misma sala y fecha de 10:30 a 11:30, entonces responde 409 con `{ "error": "La sala ya está reservada en ese horario" }`.
- **CA-03** · Dada la solicitud base, cuando se pide el sábado 2026-12-26, el domingo 2026-12-27, de 07:30 a 08:30 o de 17:30 a 18:30, entonces cada una responde 400 con `{ "error": "Solo se puede reservar de lunes a viernes, de 08:00 a 18:00" }`.
- **CA-04** · Dada la solicitud base, cuando se pide de 09:10 a 10:00, de 09:00 a 13:30 o de 10:00 a 10:00, entonces cada una responde 400 con `{ "error": "La reserva debe ir en bloques de 30 minutos y durar entre 30 minutos y 4 horas" }`.
- **CA-05** · Dada la sala 3 (capacidad 4), cuando se envía la solicitud base con `salaId` 3 y 5 asistentes, entonces responde 400 con `{ "error": "La sala tiene capacidad para 4 personas" }`.
- **CA-06** · Dada la solicitud base, cuando se pide el 2026-12-21 de 09:00 a 09:30 (ya pasó) o el 2027-01-21 de 10:00 a 11:00 (31 días después), entonces cada una responde 400 con `{ "error": "Solo se puede reservar desde ahora y hasta 30 días de anticipación" }`.

Los casos «Faltan datos o no son válidos» y «La sala no existe» también se construyen, según la tabla «Mensajes», pero no tienen criterio propio por el máximo de 6.

## Fuera de alcance

- Ver las reservas de una sala (función 2), cancelar (función 3) y la página para reservar (función 4).
- Feriados: se tratan como cualquier otro día.
- Guardar las reservas al reiniciar el servidor: siguen en memoria.
- Iniciar sesión, comprobar que el correo exista o enviar correos.
- Reservas que se repiten y cambios a una reserva ya creada.

## Cómo se comprueba

- Pruebas: `tests/reservas.test.js`, una por criterio, con el criterio en el nombre (`CA-01` a `CA-06`). Fijan la hora actual para dar el mismo resultado cualquier día.
- Pruebas de seguridad, en el mismo archivo: límites de tamaño y formato de la solicitud. No tienen criterio propio por el máximo de 6.
- Comando: `npm test` termina con `fail 0`.
