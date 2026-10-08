---
name: verify-change
description: Selecciona y ejecuta verificacion proporcional para cambios en VetLite/LiteCore, incluyendo tipos, build, QA de backend y pruebas de navegador. Usar antes de cerrar o entregar cambios funcionales, de UI, API o configuracion; no usar para una consulta sin cambios.
---

# Verificar un cambio

Identifica primero las superficies modificadas y usa la matriz minima aplicable. Lee [references/verification-matrix.md](references/verification-matrix.md) para escoger comandos y condiciones.

No ejecutes migraciones, seeds, pruebas destructivas ni servicios compartidos sin confirmar que el entorno es aislado. No conviertas una comprobacion omitida en un resultado exitoso.

Entrega evidencia compacta usando [assets/evidence-report.md](assets/evidence-report.md): comandos, resultado, omisiones, riesgos residuales y ubicacion de artefactos. Para UI, prefiere aserciones observables y guarda trazas o capturas solo al fallar.
