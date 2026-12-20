import { CanvasTexture, SRGBColorSpace } from "three";
import { drawLettering } from "./lettering.js";

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const xCorners = [
  [-2.38, 2.04],
  [-0.78, 2.04],
  [0, 1.02],
  [0.78, 2.04],
  [2.38, 2.04],
  [2.38, 0.76],
  [1.5, 0],
  [2.38, -0.76],
];
export const xOutline = [...xCorners, ...xCorners.map(([x, y]) => [-x, -y])];
export const xHalves = [
  xOutline.slice(0, 9),
  [...xOutline.slice(8), xOutline[0]],
];

export function wordmarkTexture(word = "XERO") {
  return canvasTexture(1024, 260, (ctx, width, height) => {
    if (word !== "XERO") {
      ctx.fillStyle = "#fff";
      ctx.font = '800 194px "Archivo", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(word, width / 2, height / 2, width * 0.96);
      return;
    }
    ctx.fillStyle = "#fff";
    ctx.scale(width / 920, height / 212);
    ctx.save();
    ctx.translate(109, 106);
    ctx.scale(44.7, 47.5);
    ctx.beginPath();
    xOutline.forEach(([x, y], index) =>
      index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y),
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.translate(233, 0);
    drawLettering(ctx);
  });
}

let artwork;
function loadArtwork() {
  if (!artwork) {
    const image = new Image();
    image.src = new URL("/project-art.jpg", location.href).href;
    artwork = image
      .decode()
      .then(() => image)
      .catch(() => null);
  }
  return artwork;
}

export function panelTexture({
  name,
  artwork: { tile, layout, serif, palette, lines },
}) {
  const width = 960;
  const height = 540;
  const fullImage = layout !== "split";
  const bottomCaption = layout === "caption";
  const service = tile === undefined;
  function draw(ctx, image) {
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, width, height);
    if (service) {
      drawService(ctx, layout, palette[1], name, lines);
      return;
    }
    if (image) {
      const w = image.naturalWidth / 4;
      const h = image.naturalHeight / 2;
      const targetWidth = fullImage ? width : 545;
      const targetHeight = fullImage ? height : 471;
      const cropHeight = Math.min(h, (w * targetHeight) / targetWidth);
      const sx = (tile % 4) * w;
      const sy = Math.floor(tile / 4) * h + (h - cropHeight) / 2;
      ctx.drawImage(
        image,
        sx,
        sy,
        w,
        cropHeight,
        width - targetWidth,
        fullImage ? 0 : 50,
        targetWidth,
        targetHeight,
      );
    }
    const shade = ctx.createLinearGradient(
      0,
      0,
      fullImage ? width * 0.82 : width * 0.66,
      0,
    );
    shade.addColorStop(0, fullImage ? "#08040bb5" : palette[0]);
    shade.addColorStop(1, "#00000000");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = fullImage ? "#0a080d80" : "#090d13";
    ctx.fillRect(0, 0, width, 61);
    ctx.fillStyle = "#fff";
    ctx.font = '700 19px "Inter", sans-serif';
    ctx.fillText(name, 40, 37);
    ctx.font = '12px "IBM Plex Mono", monospace';
    ctx.fillText("Studio     Projects     Contact", 650, 38);
    ctx.fillStyle = "#fff";
    ctx.font = serif
      ? "700 71px Georgia, serif"
      : '800 77px "Archivo", sans-serif';
    const y = bottomCaption ? 378 : 198;
    lines
      .slice(0, 2)
      .forEach((line, i) => ctx.fillText(line, 44, y + i * 72, width * 0.75));
    ctx.fillStyle = palette[1];
    ctx.beginPath();
    ctx.roundRect(44, bottomCaption ? 474 : 301, 146, 37, 12);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillText(lines[2] + "  ↗", 57, bottomCaption ? 498 : 325);
  }
  const texture = canvasTexture(width, height, (ctx) => draw(ctx));
  if (service) return texture;
  let disposed = false;
  texture.addEventListener("dispose", () => {
    disposed = true;
  });
  loadArtwork().then((image) => {
    if (!image || disposed) return;
    draw(texture.image.getContext("2d"), image);
    texture.needsUpdate = true;
  });
  return texture;
}

function drawService(ctx, layout, accent, name, lines) {
  const signal = layout === "signal";
  function rect(x, y, w, h, color, radius = 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(text, x, y, size, color, mono = false) {
    ctx.font = mono
      ? `500 ${size}px monospace`
      : `700 ${size}px Inter, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  const glow = ctx.createRadialGradient(730, 290, 12, 730, 290, 480);
  glow.addColorStop(0, signal ? "#8dcfe3" : accent + "4c");
  glow.addColorStop(1, "#0000");
  rect(0, 0, 960, 540, glow);
  line(name.toUpperCase(), 58, 139, 14, signal ? "#126c87" : accent, true);
  const ink = signal ? "#103042" : "#f1f6fa";
  lines.slice(0, 2).forEach((text, i) => line(text, 58, 215 + i * 60, 52, ink));
  if (signal) {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(690, 275, 170 - i * 16, 94 + i * 12, -0.48, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 ? "#18769685" : "#ffffffb3";
      ctx.stroke();
    }
    rect(678, 262, 24, 24, accent, 12);
    return;
  }
  function screen(x, y, w, h, heading, subheading) {
    rect(x - 4, y - 4, w + 8, h + 8, "#566575", 12);
    rect(x, y, w, h, "#101720", 10);
    rect(x + 12, y + 12, w - 24, 16, "#223748", 4);
    rect(x + 13, y + 13, 16, 14, accent, 4);
    line(heading, x + 18, y + 66, w > 220 ? 24 : 15, ink);
    if (w > 220) line(subheading, x + 18, y + 92, 13, "#b3c7d7");
    for (let i = 0; i < 3; i++) {
      const top = y + 114 + 30 * i;
      rect(x + 18, top, (w - 36) * (i % 2 ? 0.72 : 1), 7, "#354c60", 3);
    }
    rect(x + 18, y + h - 38, Math.min(w - 36, 102), 23, accent, 5);
  }
  if (layout === "devices") {
    screen(
      442,
      98,
      403,
      276,
      "Precision in every build.",
      "Engineering services and project enquiries",
    );
    screen(798, 224, 112, 210, "Get a quote", "");
  } else {
    screen(
      443,
      109,
      448,
      288,
      "Where can I find a local specialist?",
      "AI ANSWER  ·  FEATURED SOURCE",
    );
    line("01   YOUR BUSINESS", 465, 253, 15, accent, true);
  }
}
