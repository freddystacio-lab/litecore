# Checklist de code review

Revisa el diff completo y el contexto necesario de cada archivo. Prioriza defectos accionables; no conviertas la revision en una lista de preferencias estilisticas.

## Correctitud y alcance

- El cambio cumple el requisito y no introduce comportamiento lateral no solicitado.
- Maneja estados vacios, limites, concurrencia, errores y compatibilidad relevante.
- No hay codigo, imports, flags, rutas o archivos huerfanos; verifica con busqueda antes de afirmarlo.

## Seguridad, datos y API

- Autenticacion y permisos se aplican en backend; no se filtran secretos ni datos sensibles.
- Entradas validadas, errores acotados, operaciones sensibles auditadas sin payloads completos.
- Migraciones compatibles con despliegue, reversibles cuando sea viable y sin perdida silenciosa.
- Consultas evitan N+1, lecturas sin limite y operaciones que debieron ser transaccionales.
- Verbos, estados, rutas, respuestas e idempotencia son coherentes con el contrato existente.

## Mantenibilidad y operacion

- Nombres explican intencion; no hay duplicacion, complejidad accidental ni abstracciones prematuras.
- Configuracion dependiente del entorno no esta hardcodeada.
- Logs ayudan a depurar sin ruido ni datos sensibles; llamadas externas tienen timeout y estrategia de fallo.
- Dependencias, imagenes y acciones de CI tienen version/procedencia revisables.

## Pruebas e higiene

- Tests cubren comportamiento nuevo, caso feliz y al menos un fallo significativo; no prueban solo mocks.
- No se debilitaron tests, lint, permisos ni validaciones para obtener PASS.
- El PR no mezcla refactors o formato ajenos, no contiene artefactos generados y documenta riesgos pendientes.

## Formato del resultado

Presenta primero hallazgos ordenados por severidad, cada uno con archivo/linea, impacto y evidencia. Separa dudas o supuestos. Si no hay hallazgos, dilo y menciona brevemente los riesgos o pruebas que no pudieron verificarse.
