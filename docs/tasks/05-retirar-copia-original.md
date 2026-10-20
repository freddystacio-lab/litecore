# 05 · Retirar la copia original en Documents\Codex

- Estado: pendiente (requiere autorización del usuario: actúa fuera del repositorio)
- Fase: base (secuencial)
- Ejecutor: codex-high
- Depende de: 02
- Rama: no aplica
- SHA base: no aplica
- Asignada a: coordinador

## Objetivo
Solo existe una copia de trabajo de LiteCore (`~/projects/verificacion-litecore-20260909`), sin perder nada útil de la copia original.

## Alcance
- Carpeta original: `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te` (en WSL: `/mnt/c/Users/jorge/Documents/Codex/2026-05-28/hola-codex-soy-freddy-gusto-te`).
- Inventario de lo que solo existe allí.
- Respaldo de lo útil y nota de retiro.

## Fuera de alcance (no tocar)
- Borrar la carpeta: solo se renombra o se marca; el borrado lo decide el usuario.
- Los respaldos de `Protected_Backups_2026-08-27` y `OneDrive_Respaldo_Protegido_2026-08-27`.
- El archivo `.env` de la copia original: no leerlo ni copiarlo.

## Criterios de aceptación
- [ ] Inventario registrado aquí: cambios sin commit (ignorando fin de línea), archivos no rastreados y elementos fuera de Git. Conocidos al 2026-10-20: `docs/VetLite_QA_Test_Cases.xlsx` (modificado, no versionado en WSL), `landing/` (repositorio Git propio), logs `.codex-*`/`qa-*`, `Docker Desktop Installer.exe` (660 MB).
- [ ] Los cambios del 2026-10-05 están en `main` de WSL (tarjeta 02); confirmarlo con `git diff --ignore-cr-at-eol` contra los archivos de WSL.
- [ ] El usuario decide dónde guardar el Excel de QA y `landing/` (por defecto: dejarlos donde están y referenciarlos desde `docs/SESSION_HANDOFF.md`).
- [ ] Se crea `LEEME_COPIA_RETIRADA.md` en la carpeta original indicando la ruta de la copia vigente y la fecha.
- [ ] Ningún archivo se elimina sin autorización explícita.

## Pruebas requeridas
- No aplica.

## Recursos exclusivos
- Carpeta original (fuera del repositorio).

## Contexto
- Memoria de la sesión del 2026-10-20: la copia original tenía una estabilización sin commit que se portó en `fix/disable-unimplemented-2fa-captcha`.

## Entrega (la completa el trabajador)
- SHA final: no aplica
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
