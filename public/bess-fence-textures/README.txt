BESS Planner — fence textures (file-based)

Replace the PNG files in this folder to change how fences look. Filenames must match exactly:

  diffuse.png   — RGB albedo / color map (optional; if missing, fences use the object color in Properties)
  opacity.png   — Grayscale cutout / alpha mask (optional; white = opaque, black = transparent)

No code changes are needed when you swap images; keep the same names. After replacing files, do a hard refresh in the browser (Ctrl+F5) so cached textures reload.

Optional: you can delete diffuse.png or opacity.png to fall back to solid color or no alpha cutout.
