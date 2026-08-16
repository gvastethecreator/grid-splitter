# Visual regression fixtures

This folder stores test images for validating:

- correct grid trimming
- automatic row and column detection
- palette quantization
- chroma key and spill removal

## Add a fixture

1. Place the image in `src/test/fixtures/`.
2. Use a descriptive name such as `grid_3x3_green_bg.png`.
3. Add the matching test under `src/test/regression/`.

## Conventions

| Name                       | Description                                |
| -------------------------- | ------------------------------------------ |
| `grid_3x3_green_bg.png`    | 3x3 grid with a green chroma background    |
| `grid_2x4_transparent.png` | 2x4 grid with an alpha channel             |
| `pixel_art_16x16.png`      | 16x16 pixel-art sprite for snapping tests  |
| `single_asset.png`         | Image with no grid; expected output is 1x1 |
