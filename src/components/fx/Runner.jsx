import { useEffect, useRef } from "react";
import { useLoop } from "./hooks.js";

// Figura humana hecha de puntos en 3D, animada por cinemática (cadera,
// rodilla, hombro, codo). No es un vídeo: se calcula en cada fotograma.
const RAD = Math.PI / 180;
const rot = (len, deg) => [Math.sin(deg * RAD) * len, -Math.cos(deg * RAD) * len];
const mix = (a, b, k) => a + (b - a) * k;

function pierna(phase, run) {
  const muslo = mix(3, 14 + 40 * Math.sin(phase), run);
  const flex = mix(5, 16 + 88 * Math.pow(Math.max(0, Math.cos(phase + 0.3)), 1.15), run);
  const pie = mix(86, 80 + 18 * Math.sin(phase) - flex * 0.25, run);
  return { muslo, tibia: muslo - flex, pie: muslo - flex + pie };
}

function esqueleto(phase, run, resp) {
  const lean = mix(0, 11, run);
  const bob = run * 0.035 * Math.abs(Math.sin(phase + 0.5));
  const J = {};
  const pelvis = [0, 0.96 + bob, 0];
  J.pelvis = pelvis;
  const [tx, ty] = [Math.sin(lean * RAD), Math.cos(lean * RAD)];
  const up = (d, z = 0) => [pelvis[0] + tx * d, pelvis[1] + ty * d, z];
  J.lumbar = up(0.16);
  J.pecho = up(0.38 + resp * 0.006);
  J.cuello = up(0.53);
  J.nuca = up(0.6);
  J.cabeza = [up(0.72)[0] + 0.02, up(0.72)[1], 0];
  for (const [s, off] of [[1, 0], [-1, Math.PI]]) {
    const k = s === 1 ? "D" : "I";
    const tw = run * 0.07 * Math.sin(phase + off);
    const cadera = [pelvis[0] + tw * 0.6, pelvis[1] - 0.02, s * 0.095];
    const p = pierna(phase + off, run);
    const a = rot(0.44, p.muslo);
    const rodilla = [cadera[0] + a[0], cadera[1] + a[1], s * 0.1];
    const b = rot(0.43, p.tibia);
    const tobillo = [rodilla[0] + b[0], rodilla[1] + b[1], s * 0.1];
    const c = rot(0.17, p.pie);
    Object.assign(J, {
      ["cadera" + k]: cadera, ["rodilla" + k]: rodilla, ["tobillo" + k]: tobillo,
      ["punta" + k]: [tobillo[0] + c[0], tobillo[1] + c[1], s * 0.11],
    });
    const h0 = up(0.49, s * mix(0.185, 0.18, run));
    const hombro = [h0[0] - tw, h0[1], h0[2]];
    const br = mix(4, -48 * Math.sin(phase + off) - 6, run);
    const d = rot(0.29, br);
    const codo = [hombro[0] + d[0], hombro[1] + d[1], s * mix(0.25, 0.23, run)];
    const e = rot(0.26, br + mix(12, 98, run));
    Object.assign(J, {
      ["hombro" + k]: hombro, ["codo" + k]: codo,
      ["mano" + k]: [codo[0] + e[0], codo[1] + e[1], s * mix(0.27, 0.15, run)],
    });
  }
  return J;
}

// [desde, hasta, radio inicial, radio final, achatado en profundidad]
const HUESOS = [
  ["pelvis", "lumbar", 0.125, 0.105, 0.72], ["lumbar", "pecho", 0.105, 0.155, 0.66], ["pecho", "cuello", 0.155, 0.085, 0.62],
  ["cuello", "nuca", 0.055, 0.05, 1], ["cabeza", "cabeza", 0.095, 0.095, 1],
  ...["D", "I"].flatMap((k) => [
    ["cadera" + k, "rodilla" + k, 0.088, 0.052, 1], ["rodilla" + k, "tobillo" + k, 0.057, 0.034, 1],
    ["tobillo" + k, "punta" + k, 0.036, 0.024, 1], ["hombro" + k, "codo" + k, 0.055, 0.037, 1],
    ["codo" + k, "mano" + k, 0.038, 0.026, 1],
  ]),
];

const CABEZA = 4;

function sembrar(total) {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const largo = [0.16, 0.22, 0.15, 0.07, 0.16, ...Array(2).fill([0.44, 0.43, 0.17, 0.29, 0.26]).flat()];
  const area = HUESOS.map((h, i) => (h[2] + h[3]) * largo[i]);
  const suma = area.reduce((a, b) => a + b, 0);
  const pts = [];
  HUESOS.forEach((h, i) => {
    const n = Math.round((area[i] / suma) * total);
    for (let k = 0; k < n; k++) pts.push({ h: i, u: rnd(), a: rnd() * Math.PI * 2, r: 0.82 + rnd() * 0.2, j: rnd() });
  });
  return pts;
}

/** modo: 0 = molestia en la rodilla · 1 = exploración · 2 = corriendo */
export default function Runner({ modo = 2, className = "" }) {
  const ref = useRef(null);
  const estado = useRef({ modo });
  const redraw = useLoop(ref, (canvas) => {
    const ctx = canvas.getContext("2d");
    const movil = window.innerWidth < 768;
    const pts = sembrar(movil ? 2300 : 4600);
    const v = { run: modo === 2 ? 1 : 0, dolor: modo === 0 ? 1 : 0, scan: modo === 1 ? 1 : 0, phase: 0.9, yaw: 0.6, px: 0 };
    let W, H, dpr;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    };
    resize();
    const move = (e) => (v.px = (e.clientX / window.innerWidth - 0.5) * 0.7);
    window.addEventListener("pointermove", move, { passive: true });
    const estelas = Array.from({ length: 16 }, (_, i) => ({ y: 0.2 + ((i * 0.618) % 1) * 1.5, o: (i * 0.37) % 1, l: 0.25 + ((i * 0.29) % 1) * 0.5 }));

    return {
      resize,
      dispose: () => window.removeEventListener("pointermove", move),
      frame(t, dt) {
        const M = estado.current.modo;
        const k = dt ? 1 - Math.exp(-dt * 4.5) : 1;
        v.run += ((M === 2 ? 1 : 0) - v.run) * k;
        v.dolor += ((M === 0 ? 1 : 0) - v.dolor) * k;
        v.scan += ((M === 1 ? 1 : 0) - v.scan) * k;
        v.phase += dt * (2 + 6.2 * v.run);
        const yawObj = (M === 2 ? 0.42 : M === 1 ? 0.95 + Math.sin(t * 0.5) * 0.35 : 0.8) + v.px;
        v.yaw += (yawObj - v.yaw) * (dt ? 1 - Math.exp(-dt * 3) : 1);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const esc = Math.min(H / 2.02, W / 1.2);
        const cx = W * (W < 560 ? 0.29 : 0.38);
        const suelo = H * 0.94;
        const [cy, sy] = [Math.cos(v.yaw), Math.sin(v.yaw)];
        const proj = (x, y, z) => {
          const X = x * cy - z * sy;
          const Z = x * sy + z * cy;
          const f = 3.4 / (3.4 - Z);
          return [cx + X * esc * f, suelo - (y * f + (1 - f) * 0.9) * esc, Z, f];
        };
        const J = esqueleto(v.phase, v.run, Math.sin(t * 1.6));

        // sombra
        const g = ctx.createRadialGradient(cx, suelo + 2, 0, cx, suelo + 2, esc * 0.4);
        g.addColorStop(0, "rgba(11,77,81,.24)");
        g.addColorStop(1, "rgba(11,77,81,0)");
        ctx.save();
        ctx.translate(0, suelo * 0.9);
        ctx.scale(1, 0.1);
        ctx.fillStyle = g;
        ctx.fillRect(0, suelo - esc * 0.6, W, esc * 1.2);
        ctx.restore();

        // estelas de velocidad
        if (v.run > 0.05) {
          ctx.lineCap = "round";
          for (const e of estelas) {
            const x = 1.3 - ((t * 0.9 + e.o * 2.6) % 2.6);
            const a = proj(x, e.y * 0.95, 0.5);
            const b = proj(x - e.l, e.y * 0.95, 0.5);
            const al = v.run * 0.4 * Math.max(0, 1 - Math.abs(x) / 1.3);
            ctx.strokeStyle = `rgba(47,150,149,${al})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          }
        }

        const barrido = 0.9 + 0.95 * Math.cos(t * 1.1);
        const R = J.rodillaD;
        for (const p of pts) {
          const [A, B, r0, r1, fl] = HUESOS[p.h];
          const a = J[A];
          const b = J[B];
          const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
          const L = Math.hypot(dx, dy) || 1;
          // músculo: ensancha el primer tercio de cada segmento
          const bulto = 1 + 0.2 * Math.sin(Math.min(1, p.u * 1.5) * Math.PI);
          const rad = mix(r0, r1, p.u) * bulto * p.r;
          const c = Math.cos(p.a) * rad * fl;
          const s = Math.sin(p.a) * rad;
          let x = a[0] + dx * p.u - (dy / L) * c;
          let y = a[1] + dy * p.u + (dx / L) * c;
          let z = a[2] + dz * p.u + s;
          if (p.h === CABEZA) {
            // la cabeza es un elipsoide, no un segmento
            const lat = Math.acos(1 - 2 * p.u);
            x = a[0] + Math.sin(lat) * Math.cos(p.a) * 0.098;
            y = a[1] - 0.015 + Math.cos(lat) * 0.128;
            z = a[2] + Math.sin(lat) * Math.sin(p.a) * 0.08;
          }
          const [X, Y, Z] = proj(x, y, z);
          const luz = (Z + 0.35) / 0.7;
          let size = 1.05 + luz * 1.25;
          let col = luz > 0.62 ? "#0b4d51" : luz > 0.4 ? "#137a7b" : "#69aead";
          let al = 0.4 + luz * 0.6;
          const dr = Math.hypot(x - R[0], y - R[1], z - R[2]);
          if (v.dolor > 0.04 && dr < 0.14) {
            const pul = 0.6 + 0.4 * Math.sin(t * 4 - dr * 30);
            col = v.dolor * (1 - dr / 0.14) > 0.25 ? "#d9545e" : col;
            size += v.dolor * 1.5 * pul;
            al = 1;
          }
          if (v.scan > 0.04) {
            const d = Math.abs(y - barrido);
            if (d < 0.07) {
              size += v.scan * 2.2 * (1 - d / 0.07);
              col = "#2f9695";
              al = 1;
            } else if (dr < 0.11) {
              col = "#d9952b";
              al = 1;
            }
          }
          ctx.globalAlpha = Math.max(0.15, Math.min(1, al));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(X, Y, Math.max(0.4, size * esc * 0.0026), 0, 6.3);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // anillo sobre la rodilla
        const foco = Math.max(v.dolor, v.scan);
        if (foco > 0.05) {
          const [X, Y] = proj(...R);
          for (let i = 0; i < 2; i++) {
            const q = (t * 0.6 + i * 0.5) % 1;
            ctx.strokeStyle = v.dolor > v.scan ? `rgba(217,84,94,${foco * (1 - q) * 0.8})` : `rgba(19,122,123,${foco * (1 - q) * 0.8})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(X, Y, esc * (0.07 + q * 0.13), 0, 6.3);
            ctx.stroke();
          }
        }
        // haz del escáner
        if (v.scan > 0.05) {
          const [, Y] = proj(0, barrido, 0);
          const lg = ctx.createLinearGradient(cx - esc * 0.4, 0, cx + esc * 0.4, 0);
          lg.addColorStop(0, "rgba(47,150,149,0)");
          lg.addColorStop(0.5, `rgba(47,150,149,${0.75 * v.scan})`);
          lg.addColorStop(1, "rgba(47,150,149,0)");
          ctx.fillStyle = lg;
          ctx.fillRect(cx - esc * 0.4, Y - 1, esc * 0.8, 2);
        }
      },
    };
  });
  useEffect(() => {
    estado.current.modo = modo;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) redraw.current?.(0.5, 0);
  }, [modo, redraw]);
  return <canvas ref={ref} aria-hidden className={"block h-full w-full " + className} />;
}
