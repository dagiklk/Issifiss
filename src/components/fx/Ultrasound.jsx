import { useRef } from "react";
import { useLoop } from "./hooks.js";

/** Recreación animada de una ecografía musculoesquelética (sonda convexa). */
export default function Ultrasound({ className = "" }) {
  const ref = useRef(null);
  useLoop(ref, (canvas) => {
    const W = (canvas.width = 300);
    const H = (canvas.height = 240);
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(W, H);
    const N = 256;
    const ruido = new Float32Array(N * N);
    let s = 11;
    for (let i = 0; i < ruido.length; i++) ruido[i] = (s = (s * 16807) % 2147483647) / 2147483647;
    const n = (x, y) => ruido[((y & 255) << 8) | (x & 255)];
    // Geometría polar precalculada
    const cx = W / 2, cy = -70, r0 = 84, r1 = 300, am = 0.62;
    const mapa = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const dx = x - cx, dy = y - cy;
        const r = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
        if (r > r0 && r < r1 && Math.abs(a) < am) mapa.push([(y * W + x) * 4, (r - r0) / (r1 - r0), a / am]);
        img.data[(y * W + x) * 4 + 3] = 0;
      }
    let ultimo = -1;
    return {
      frame(t) {
        if (t - ultimo < 1 / 18 && ultimo >= 0) return; // 18 fps, como un ecógrafo real
        ultimo = t;
        const mov = Math.sin(t * 0.9) * 0.02;
        const tick = Math.floor(t * 18);
        for (const [i, d, a] of mapa) {
          const D = d + mov * (1 - d);
          const onda = Math.sin(a * 3.1 + t * 0.4) * 0.012;
          let v = 0.17 + 0.16 * (1 - d);
          // piel y fascias (líneas hiperecoicas)
          for (const [p, w, f] of [[0.05, 0.02, 0.75], [0.19, 0.012, 0.6], [0.4, 0.014, 0.7]]) {
            const q = (D - p - onda - a * a * 0.03) / w;
            v += f * Math.exp(-q * q);
          }
          // fibras del tendón
          if (D > 0.2 && D < 0.39) v += 0.16 + 0.2 * Math.sin((D + onda + a * 0.05) * 230 + a * 6);
          // cortical ósea y sombra acústica
          const hueso = 0.63 + a * a * 0.22 - 0.05 * Math.cos(a * 5);
          const qb = (D - hueso) / 0.022;
          v += 0.95 * Math.exp(-qb * qb);
          if (D > hueso + 0.03) v *= 0.22;
          const gr = n((a * 190 + 400) | 0, (d * 330 + mov * 900) | 0) * 0.75 + n((a * 90 + 300 + tick) | 0, (d * 200) | 0) * 0.25;
          const e = Math.max(0, Math.min(1, v * (0.35 + gr * 1.15))) * 255;
          const borde = Math.min(1, (1 - Math.abs(a)) * 14) * Math.min(1, (1 - d) * 7);
          img.data[i] = e * 0.86;
          img.data[i + 1] = e;
          img.data[i + 2] = e * 0.99;
          img.data[i + 3] = 255 * borde;
        }
        ctx.putImageData(img, 0, 0);
      },
    };
  });
  return <canvas ref={ref} aria-hidden className={"block h-full w-full object-contain " + className} />;
}
