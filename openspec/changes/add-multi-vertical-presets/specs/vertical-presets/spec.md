## ADDED Requirements

### Requirement: Preset de rubro por organización
Cada organización SHALL tener exactamente un preset de rubro de la lista registrada (VET, STOCK, SERVICES),
asignado al crearla. La aplicación MUST NOT permitir cambiar el preset desde la interfaz ni desde la API de
configuración; un cambio de preset solo puede hacerse con una migración operada por soporte.

#### Scenario: Alta con preset
- **WHEN** se crea una organización indicando el preset STOCK
- **THEN** la organización queda con preset STOCK y sus etiquetas, módulos y datos iniciales son los de STOCK

#### Scenario: Preset no registrado
- **WHEN** se intenta crear una organización con un preset que no está en el registro
- **THEN** la operación se rechaza con un error de validación y no se crea la organización

#### Scenario: Intento de cambiar el preset desde la configuración
- **WHEN** un ADMIN envía un cambio de preset en la configuración del negocio
- **THEN** la API lo rechaza y el preset sigue siendo el original

### Requirement: Contenido de un preset
Un preset SHALL definir: etiquetas singulares y plurales de las entidades (cliente, sujeto, reserva, atención,
registro del sujeto y demás claves existentes), los módulos disponibles y los que vienen encendidos, la
navegación, los campos visibles y obligatorios del sujeto, los datos iniciales de una organización nueva y las
plantillas de documentos y recordatorios.

#### Scenario: Etiquetas del preset en pantalla
- **WHEN** un usuario de una organización SERVICES abre la lista de clientes
- **THEN** los títulos, botones y mensajes usan las etiquetas del preset SERVICES y no las de VET

#### Scenario: Datos iniciales por preset
- **WHEN** se crea una organización STOCK
- **THEN** no se crean servicios, plantillas ni recordatorios propios de veterinaria

### Requirement: Módulos permitidos por preset
El preset SHALL definir qué módulos existen para la organización y cuáles vienen encendidos. Un ADMIN MAY encender
o apagar los módulos que el preset permite. Un módulo que el preset no permite MUST permanecer apagado y sus rutas
MUST responder como módulo deshabilitado.

#### Scenario: ADMIN apaga un módulo permitido
- **WHEN** el ADMIN de una organización VET apaga el módulo de inventario
- **THEN** el módulo queda apagado y sus rutas responden como módulo deshabilitado

#### Scenario: ADMIN intenta encender un módulo no permitido
- **WHEN** el ADMIN de una organización STOCK intenta encender el registro del sujeto (fichas)
- **THEN** la API rechaza el cambio y el módulo sigue apagado

#### Scenario: Navegación sin módulos ajenos
- **WHEN** un usuario de una organización STOCK abre la aplicación
- **THEN** la navegación no muestra módulos que el preset STOCK no permite

### Requirement: Campos del sujeto según el preset
Los atributos especie, raza, sexo y peso SHALL ser opcionales en el modelo del sujeto. El preset SHALL decidir si se
muestran y si son obligatorios. En VET, especie MUST seguir siendo obligatoria; en los demás presets esos campos
MUST NOT mostrarse ni exigirse.

#### Scenario: Sujeto VET sin especie
- **WHEN** se crea un sujeto en una organización VET sin especie
- **THEN** la API responde con error de validación

#### Scenario: Sujeto SERVICES sin campos veterinarios
- **WHEN** se crea un sujeto en una organización SERVICES sin especie, raza, sexo ni peso
- **THEN** el sujeto se crea correctamente y el formulario no muestra esos campos

### Requirement: Textos visibles sin vocabulario de otro rubro
Los textos que ve el usuario (pantallas, mensajes de error, PDF y nuevos registros del historial) SHALL salir de las
etiquetas del preset o ser neutrales. El historial de actividad ya guardado MUST conservarse tal como se registró.

#### Scenario: Organización STOCK sin textos veterinarios
- **WHEN** se recorre el flujo principal de una organización STOCK (productos, inventario, ventas, caja, reportes)
- **THEN** ninguna pantalla, mensaje ni PDF muestra palabras veterinarias como mascota, tutor, ficha clínica o veterinaria

#### Scenario: Historial previo intacto
- **WHEN** se consulta una actividad registrada antes del cambio
- **THEN** su título se muestra tal como se guardó
