# Guía de uso

## Requisitos

- pnpm `>= 11.20`
- Node `24.15.0` recomendado (`.node-version`)

## Instalación

```bash
pnpm install
```

## Desarrollo

```bash
pnpm run dev
```

## Validación

```bash
pnpm run check
pnpm run test
pnpm run coverage
pnpm run build
pnpm run check:deadcode
```

## Flujo funcional

1. Carga una imagen PNG/JPG/WEBP.
2. Espera la detección automática inicial.
3. Ajusta filas/columnas si la heurística falla.
4. Usa `Auto Crop` y `Padding` para recortar bordes.
5. Activa `Chroma Key` si necesitas eliminar fondo.
6. Activa `Pixel Snapping` si necesitas una estética retro o cuantización.
7. Descarga piezas individuales o exporta todo el lote.

## Logs

Cada script importante deja log en `logs/`:

- `build.latest.log`
- `check.latest.log`
- `test.latest.log`
- `coverage.latest.log`

## Coverage

- Resumen JSON: `coverage/coverage-summary.json`
- Reporte HTML: `coverage/index.html`

## Tareas de VS Code

En `.vscode/tasks.json` se incluyen:

- `🚀 dev`
- `🏗️ build`
- `🔎 check`
- `🧹 lint`
- `🎨 format`
- `🧠 typecheck`
- `🧪 test`
- `📊 coverage`
- `🧹 Dead code`
- `🚦 CI`

## Troubleshooting rápido

### `vp` no existe en PATH

No hace falta instalarlo globalmente para el flujo normal del proyecto, porque los scripts usan el binario local desde `node_modules/.bin`.

### `pnpm run check` falla por formato

Ejecuta:

```bash
pnpm run format
pnpm run check
```

### Quiero abrir el reporte de cobertura

Abre `coverage/index.html` en tu navegador.
