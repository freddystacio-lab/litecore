## ADDED Requirements

### Requirement: Rutas canónicas neutrales
La API SHALL exponer los recursos de cliente, sujeto, reserva y registro del sujeto con nombres neutrales:
`/customers`, `/subjects`, `/bookings` y `/subject-records`. Los cuerpos y respuestas MUST usar `customerId`,
`subjectId` y `bookingId` en lugar de `tutorId`, `petId` y `appointmentId`.

#### Scenario: Crear un sujeto por la ruta canónica
- **WHEN** un usuario autorizado envía un sujeto válido a `/subjects` con `customerId`
- **THEN** el sujeto se crea y la respuesta usa `customerId` y `subjectId`

### Requirement: Alias temporales durante la migración
Durante la F2, las rutas `/tutors`, `/pets`, `/appointments` y `/clinical-records` SHALL seguir respondiendo con el
mismo comportamiento que su ruta canónica. Al cerrar la F2, estos alias MUST retirarse y responder 404.

#### Scenario: Alias activo durante la F2
- **WHEN** durante la F2 un cliente llama a `/pets`
- **THEN** recibe el mismo resultado que en `/subjects`

#### Scenario: Alias retirado al cerrar la F2
- **WHEN** después de cerrar la F2 un cliente llama a `/tutors`
- **THEN** recibe 404

### Requirement: Códigos de error neutrales
Los errores de la API SHALL identificarse con códigos neutrales al rubro (por ejemplo `CUSTOMER_NOT_FOUND`,
`SUBJECT_HAS_DEPENDENCIES`). El texto final para el usuario MUST armarse en el frontend con las etiquetas del
preset de la organización.

#### Scenario: Cliente inexistente en una organización SERVICES
- **WHEN** se pide un cliente que no existe en una organización SERVICES
- **THEN** la API responde 404 con un código neutral y la pantalla muestra el mensaje con la etiqueta de cliente de SERVICES, sin la palabra tutor
