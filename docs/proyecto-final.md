# Proyecto final

Completa este archivo en tu repositorio, en `main` (sin ramas), y guárdalo con un commit (o edítalo en la web de GitHub). Es tu entrega: si no te toca mostrar en vivo, el instructor lo revisa por escrito.

## Función elegida

Número y título en `docs/requerimiento.md`: 1 · Crear una reserva

## Especificación

- Enlace a la especificación (`docs/specs/NNN-nombre.md`): [docs/specs/001-crear-reserva.md](specs/001-crear-reserva.md)
- Criterios de aceptación medibles (uno por línea, como máximo 6). Los datos exactos de cada uno están en la especificación:
  - **CA-01** · Con la sala 1 reservada de 09:00 a 10:00, reservarla de 10:00 a 11:00 responde 201 con los datos de la reserva, sin el correo.
  - **CA-02** · Con la sala 1 reservada de 10:00 a 11:00, pedirla de 10:30 a 11:30 responde 409 con «La sala ya está reservada en ese horario».
  - **CA-03** · Pedir un sábado, un domingo, de 07:30 a 08:30 o de 17:30 a 18:30 responde 400 con «Solo se puede reservar de lunes a viernes, de 08:00 a 18:00».
  - **CA-04** · Pedir de 09:10 a 10:00, de 09:00 a 13:30 o de 10:00 a 10:00 responde 400 con «La reserva debe ir en bloques de 30 minutos y durar entre 30 minutos y 4 horas».
  - **CA-05** · Pedir la sala 3 (capacidad 4) para 5 asistentes responde 400 con «La sala tiene capacidad para 4 personas».
  - **CA-06** · Pedir una hora que ya pasó o una fecha a 31 días responde 400 con «Solo se puede reservar desde ahora y hasta 30 días de anticipación».
- Preguntas abiertas que resolviste y cómo (o supuestos que tomaste):
  - Reservas seguidas: si una termina a las 10:00, otra puede empezar a las 10:00.
  - Horario: de lunes a viernes, de 08:00 a 18:00.
  - Duración: bloques de 30 minutos, mínimo 30 minutos y máximo 4 horas.
  - Capacidad: si los asistentes la superan, se rechaza.
  - Anticipación: no en el pasado y como máximo 30 días después de hoy.
  - Zona horaria y formato: hora de Bogotá, fecha `2026-12-22` y hora `09:00`, en 24 horas.
  - Correo: se guarda, pero no aparece en la respuesta.
  - Mensajes: uno por vez, el del primer problema encontrado.
- Qué queda fuera de alcance: ver reservas, cancelar y la página (funciones 2, 3 y 4); feriados; guardar las reservas al reiniciar; iniciar sesión, comprobar que el correo exista o enviar correos; reservas que se repiten y cambios a una reserva ya creada.

## Evidencia

- Pruebas nuevas (archivo y nombre de cada una): en [tests/reservas.test.js](../tests/reservas.test.js), una por criterio y dos de seguridad:
  - `CA-01: una reserva que empieza cuando termina otra responde 201 sin el correo`
  - `CA-02: una reserva que se cruza con otra responde 409`
  - `CA-03: en fin de semana o fuera de 08:00 a 18:00 responde 400`
  - `CA-04: fuera de bloques de 30 minutos o de la duración permitida responde 400`
  - `CA-05: con más asistentes que la capacidad de la sala responde 400`
  - `CA-06: en el pasado o a más de 30 días responde 400`
  - `Seguridad: un nombre, un correo o una solicitud demasiado largos responden 400`
  - `Seguridad: una solicitud que no es application/json responde 400`
- Pruebas primero: antes de implementar, `npm test` terminó con `# pass 3` y `# fail 6` (las 6 de los criterios en rojo, con 404 porque la ruta no existía). Antes de corregir la seguridad, terminó con `# pass 9` y `# fail 2`.
- Salida de `npm test` (pega las últimas líneas), con las 8 pruebas nuevas y las 3 de la plantilla:

  ```
  # tests 11
  # suites 0
  # pass 11
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  ```

- Si una parte no es código (plan de pruebas, documentación): no aplica, la función está construida en código.

## Revisión

- Algo que Claude propuso y rechazaste o corregiste, y por qué: Claude recomendó corregir solo el límite de tamaño y dejar anotado lo demás. Le pedí que también aceptara únicamente solicitudes `application/json`, porque el arreglo era pequeño y no quería dejar abierto un problema que ya conocíamos.
- Revisión de seguridad: ¿tu cambio expone datos de personas o secretos? ¿Cómo lo comprobaste? Mi cambio no expone correos ni secretos: el correo se guarda en memoria, pero no aparece en la respuesta ni en los errores, y las pruebas usan datos inventados. Lo comprobé pidiéndole a Claude que revisara el commit y probara la API; además, la prueba CA-01 verifica que la respuesta no trae el correo. Queda un riesgo conocido: no hay inicio de sesión, así que cualquiera puede reservar a nombre de otro. Lo dejé fuera de alcance porque el servidor solo funciona en mi máquina, pero haría falta antes de publicarlo.

## Qué aprendí

Aprendí que si no decido las reglas antes de programar, las decide Claude por mí. También aprendí que pruebas en verde no significa seguro: todo pasaba y aun así se podía guardar un nombre de 20 millones de letras.
