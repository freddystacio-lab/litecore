# 05 · Retirar la copia original en Documents\Codex

- Estado: integrada (propuesta 1–3 aplicada el 2026-10-21 con autorización del usuario; el borrado de la carpeta original sigue a decisión del usuario)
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
- [x] Inventario registrado aquí: cambios sin commit (ignorando fin de línea), archivos no rastreados y elementos fuera de Git. Conocidos al 2026-10-20: `docs/VetLite_QA_Test_Cases.xlsx` (modificado, no versionado en WSL), `landing/` (repositorio Git propio), logs `.codex-*`/`qa-*`, `Docker Desktop Installer.exe` (660 MB).
- [x] Los cambios del 2026-10-05 están en `main` de WSL (tarjeta 02); confirmarlo con `git diff --ignore-cr-at-eol` contra los archivos de WSL.
- [x] El usuario decide dónde guardar el Excel de QA y `landing/` (por defecto: dejarlos donde están y referenciarlos desde `docs/SESSION_HANDOFF.md`). Decidido: Excel versionado en WSL `docs/`; `landing/` movida a `~/projects/litecore-landing`.
- [x] Se crea `LEEME_COPIA_RETIRADA.md` en la carpeta original indicando la ruta de la copia vigente y la fecha.
- [x] Ningún archivo se elimina sin autorización explícita.

## Pruebas requeridas
- No aplica.

## Recursos exclusivos
- Carpeta original (fuera del repositorio).

## Contexto
- Memoria de la sesión del 2026-10-20: la copia original tenía una estabilización sin commit que se portó en `fix/disable-unimplemented-2fa-captcha`.

## Entrega (la completa el trabajador)
- SHA final: no aplica
- Archivos tocados: solo esta tarjeta (inventario de solo lectura; no se leyeron `.env` ni adjuntos).
- Comandos ejecutados y resultado (2026-10-20):

  | Elemento en la copia original | Tamaño | ¿Está en WSL `main`? | ¿Está en el zip del 2026-08-27? | Propuesta |
  | --- | --- | --- | --- | --- |
  | Historial Git: 152 commits (`e49851e` 2026-05-31 → `f28361f` 2026-07-16), rama `master`, sin remoto | 7.6 MB | No: WSL parte de un commit base único (`b2182cc`, 2026-10-08) | Sí (`.git/` incluido; HEAD no cambió desde 2026-07-16) | Importarlo a WSL como etiqueta `archive/original-master-2026-07-16` (aditivo, no toca `main`) |
  | Árbol de `f28361f` | — | Sí, salvo `.gitignore`, `backend/src/main.ts`, `docs/CHAT_HANDOFF.md`, `docs/DOCUMENTATION_GUIDE.md` (WSL más nuevo: p. ej. `listen(port, '127.0.0.1')`) y el Excel | Sí | Nada que respaldar |
  | Estabilización 2026-10-05 sin commit (13 archivos + 3 docs nuevos) | — | Sí (`e30fa6c`) | No (posterior) | Ya respaldado en WSL |
  | `docs/VetLite_QA_Test_Cases.xlsx` (modificado 2026-07-05; 68 KB) | 68 KB | No, pero el README de WSL lo menciona | Sí | Copiarlo a WSL `docs/` y versionarlo (decisión del usuario) |
  | `landing/`: repo Git propio, 1 commit (`e606ac2`), sin remoto; cambios solo de fin de línea + `litecore-site.tar.gz` sin rastrear | 740 MB (728 MB `node_modules`) | Movido el 2026-10-20 a `~/projects/litecore-landing` (clon con historial, contenido idéntico; rama `feat/wsl-project-setup`, commit `370fbc4`) | Sí (sin `node_modules`) | Nada más que respaldar; el original quedó intacto |
  | `.env`, `backend/.env` (no leídos) | — | No (WSL usa `.env.example`) | Sí | No copiar. Ojo: el zip contiene esos `.env` |
  | `backend/uploads/`: 8 adjuntos de QA (7 PDF + 1 PNG, jun–jul) | 28 KB | No | Sí | Nada que respaldar |
  | 32 logs en la raíz + `logs/` + logs en `backend/` | ~650 KB | No | Parcial | Desechables |
  | `Docker Desktop Installer.exe` | 631 MB | No | No | Desechable (se descarga de nuevo) |
  | `backend/node_modules`, `frontend/node_modules`, `backend/dist` | ~745 MB | No | No | Desechables (`npm ci`) |
  | **Total carpeta** | **2.1 GB** | | | |

- Propuesta (pendiente de autorización; nada se borra):
  1. Etiqueta `archive/original-master-2026-07-16` en el repositorio de WSL con `git fetch <copia original> master` → permite `git log archive/original-master-2026-07-16` sin depender del zip.
  2. Copiar `docs/VetLite_QA_Test_Cases.xlsx` a WSL y versionarlo, para que la referencia del README sea válida.
  3. Crear `LEEME_COPIA_RETIRADA.md` en la carpeta original con la ruta de la copia vigente, la etiqueta de archivo y la fecha.
  4. Borrar la carpeta original queda para después, como decisión del usuario: todo lo que no es desechable está cubierto por WSL (`main` + etiqueta) y por el zip del 2026-08-27. `landing/` ya se movió a `~/projects/litecore-landing`.
- Ejecución (2026-10-21, autorizada por el usuario: propuesta 1–3, sin borrar nada):
  1. `git fetch --no-tags <copia original> refs/heads/master:refs/tags/archive/original-master-2026-07-16`: la etiqueta apunta a `f28361f`, con 152 commits (`e49851e` 2026-05-31 → `f28361f` 2026-07-16). `main` no cambió. La etiqueta es local (no se publicó).
  2. `docs/VetLite_QA_Test_Cases.xlsx` copiado byte a byte (68.207 bytes, `cmp` idéntico) y versionado. Revisión previa de su contenido: sin claves, tokens ni RUT; el único email es el de demo `admin@vetlite.local`.
  3. `LEEME_COPIA_RETIRADA.md` creado en la carpeta original, con la ruta de la copia vigente, la etiqueta, el destino del Excel y de `landing/`, y los respaldos.
- Riesgos, dudas y decisiones pendientes:
  - Borrar la carpeta original (2.1 GB) queda a decisión del usuario; lo que solo vive allí es regenerable o desechable.
  - El zip del 2026-08-27 incluye `.env` locales; si contienen algo distinto de valores de desarrollo, habría que tratarlos como secretos.
  - `landing/` ya tiene copia en `~/projects/litecore-landing` (sin remoto).
  - La etiqueta `archive/*` y el Excel solo existen en este computador hasta que haya un remoto real (GitHub privado pendiente).
