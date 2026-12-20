const shapes = [
  "M6 5H207V49H54V83H176V126H54V162H207V206H6Z",
  "M5 5H211V118H146L219 206H164L89 118H54V206H5ZM54 48V79H164V48Z",
  "M4 5H216V206H4ZM53 49V162H167V49Z",
];

let paths;

export function drawLettering(
  ctx,
  draw = (ctx, path) => ctx.fill(path, "evenodd"),
) {
  paths ??= shapes.map((shape) => new Path2D(shape));
  paths.forEach((path, index) => {
    ctx.save();
    ctx.translate(index * 233, 0);
    draw(ctx, path, index);
    ctx.restore();
  });
}
