# Fixtures para regresión visual

Esta carpeta almacena imágenes de prueba para validar:

- Recorte correcto de la grilla
- Detección automática de columnas/filas
- Cuantización por paleta
- Chroma key con spill

## Cómo agregar un fixture

1. Coloca la imagen en `src/test/fixtures/`
2. Nómbrala descriptivamente: `grid_3x3_green_bg.png`
3. Agrega el test correspondiente en `src/test/regression/`

## Convenciones

| Nombre                     | Descripción                           |
| -------------------------- | ------------------------------------- |
| `grid_3x3_green_bg.png`    | Grilla 3×3 con fondo verde chroma     |
| `grid_2x4_transparent.png` | Grilla 2×4 con canal alpha            |
| `pixel_art_16x16.png`      | Sprite pixel-art 16×16 para snap test |
| `single_asset.png`         | Imagen sin grilla (1×1 esperado)      |
