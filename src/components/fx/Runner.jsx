import { useEffect, useRef } from "react";
import { prefiereMenosMovimiento, useLoop } from "./hooks.js";

// Figura humana 3D dibujada por la tarjeta gráfica (WebGL). En cada fotograma
// JavaScript solo calcula ~20 articulaciones; los miles de puntos los coloca,
// ilumina y ordena la GPU de una sola vez, así que va fluida también en móvil.
const RAD = Math.PI / 180;
const rot = (len, deg) => [Math.sin(deg * RAD) * len, -Math.cos(deg * RAD) * len];
const mix = (a, b, k) => a + (b - a) * k;

const NOMBRES = ["pelvis", "lumbar", "pecho", "cuello", "nuca", "cabeza", ...["D", "I"].flatMap((s) => ["cadera", "rodilla", "tobillo", "punta", "hombro", "codo", "mano"].map((n) => n + s))];
const IDX = Object.fromEntries(NOMBRES.map((n, i) => [n, i]));

function pierna(phase, run) {
  const muslo = mix(3, 14 + 40 * Math.sin(phase), run);
  const flex = mix(5, 16 + 88 * Math.pow(Math.max(0, Math.cos(phase + 0.3)), 1.15), run);
  return { muslo, tibia: muslo - flex, pie: muslo - flex + mix(86, 80 + 18 * Math.sin(phase) - flex * 0.25, run) };
}

function esqueleto(phase, run, resp) {
  const lean = mix(0, 11, run);
  const J = {};
  const pelvis = [0, 0.96 + run * 0.035 * Math.abs(Math.sin(phase + 0.5)), 0];
  J.pelvis = pelvis;
  const [tx, ty] = [Math.sin(lean * RAD), Math.cos(lean * RAD)];
  const up = (d, z = 0) => [pelvis[0] + tx * d, pelvis[1] + ty * d, z];
  J.lumbar = up(0.17);
  J.pecho = up(0.37 + resp * 0.005);
  J.cuello = up(0.52);
  J.nuca = up(0.6);
  J.cabeza = [up(0.71)[0] + 0.015, up(0.71)[1], 0];
  for (const [s, off] of [[1, 0], [-1, Math.PI]]) {
    const k = s === 1 ? "D" : "I";
    const tw = run * 0.07 * Math.sin(phase + off);
    const cadera = [pelvis[0] + tw * 0.6, pelvis[1] - 0.03, s * 0.088];
    const p = pierna(phase + off, run);
    const a = rot(0.43, p.muslo);
    const rodilla = [cadera[0] + a[0], cadera[1] + a[1], s * 0.095];
    const b = rot(0.43, p.tibia);
    const tobillo = [rodilla[0] + b[0], rodilla[1] + b[1], s * 0.095];
    const c = rot(0.16, p.pie);
    const h0 = up(0.48, s * 0.17);
    const hombro = [h0[0] - tw, h0[1], h0[2]];
    const br = mix(4, -48 * Math.sin(phase + off) - 6, run);
    const d = rot(0.28, br);
    const codo = [hombro[0] + d[0], hombro[1] + d[1], s * mix(0.235, 0.22, run)];
    const e = rot(0.25, br + mix(12, 98, run));
    J["cadera" + k] = cadera; J["rodilla" + k] = rodilla; J["tobillo" + k] = tobillo;
    J["punta" + k] = [tobillo[0] + c[0], tobillo[1] + c[1] - 0.01, s * 0.105];
    J["hombro" + k] = hombro; J["codo" + k] = codo;
    J["mano" + k] = [codo[0] + e[0], codo[1] + e[1], s * mix(0.255, 0.14, run)];
  }
  return J;
}

// [desde, hasta, radio inicial, radio final, músculo, achatado, largo]
const HUESOS = [
  ["pelvis", "lumbar", 0.128, 0.112, 0, 0.74, 0.17], ["lumbar", "pecho", 0.112, 0.148, 0.02, 0.68, 0.2], ["pecho", "cuello", 0.148, 0.085, 0, 0.66, 0.15],
  ["hombroD", "hombroI", 0.066, 0.066, 0.03, 1, 0.34], ["caderaD", "caderaI", 0.104, 0.104, 0, 1, 0.18],
  ["cuello", "nuca", 0.056, 0.05, 0, 1, 0.08], ["cabeza", "cabeza", 0.1, 0.1, 0, 1, 0.13],
  ...["D", "I"].flatMap((k) => [
    ["cadera" + k, "rodilla" + k, 0.09, 0.054, 0.012, 1, 0.43], ["rodilla" + k, "tobillo" + k, 0.052, 0.034, 0.02, 1, 0.43],
    ["tobillo" + k, "punta" + k, 0.038, 0.026, 0, 1, 0.16], ["hombro" + k, "codo" + k, 0.056, 0.038, 0.01, 1, 0.28],
    ["codo" + k, "mano" + k, 0.039, 0.028, 0.008, 1, 0.25], ["mano" + k, "mano" + k, 0.042, 0.042, 0, 1, 0.05],
  ]),
];

function sembrar(total) {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const area = HUESOS.map((h) => ((h[2] + h[3]) / 2) * (h[6] + (h[2] + h[3]) * 0.9));
  const suma = area.reduce((a, b) => a + b, 0);
  const D = [];
  HUESOS.forEach((h, i) => {
    const n = Math.round((area[i] / suma) * total);
    const esfera = h[0] === h[1];
    const pTapa = esfera ? 1 : (h[2] + h[3]) / (h[2] + h[3] + h[6]);
    for (let k = 0; k < n; k++) {
      const tapa = rnd() < pTapa;
      // u: posición en el hueso; lat: latitud en la semiesfera del extremo
      const arriba = rnd() < 0.5;
      const u = tapa ? (arriba ? 0 : 1) : rnd();
      const lat = tapa ? Math.asin(rnd()) * (arriba ? -1 : 1) : 0;
      D.push(IDX[h[0]], IDX[h[1]], u, lat, rnd() * Math.PI * 2, mix(h[2], h[3], u) + h[4] * Math.sin(Math.min(1, u * 1.7) * Math.PI), h[0] === "cabeza" ? 2 : h[5], rnd());
    }
  });
  return new Float32Array(D);
}

const VERT = `
attribute vec4 a; attribute vec4 b;
uniform vec3 J[${NOMBRES.length}]; uniform vec4 V; uniform vec4 P; uniform vec4 M; uniform float S;
varying vec3 c; varying float al;
void main(){
  vec3 A=J[int(a.x+.5)], B=J[int(a.y+.5)];
  vec3 d=B-A; float L=length(d); d=L>.001?d/L:vec3(0.,1.,0.);
  vec3 e=abs(d.z)>.8?vec3(1.,0.,0.):vec3(0.,0.,1.);
  vec3 n1=normalize(cross(d,e)), n2=cross(n1,d);
  float r=b.y, fl=min(b.z,1.);
  vec3 n=(n1*cos(b.x)*fl+n2*sin(b.x))*cos(a.w)+d*sin(a.w);
  vec3 p=A+d*(a.z*L)+n*r;
  if(b.z>1.5){ p=A+vec3(n.x*.094,n.y*.124,n.z*.078); }
  float dr=distance(p,J[${IDX.rodillaD}]);
  vec3 q=vec3(p.x*V.x-p.z*V.y,p.y,p.x*V.y+p.z*V.x);
  vec3 N=normalize(vec3(n.x*V.x-n.z*V.y,n.y,n.x*V.y+n.z*V.x));
  float f=3.4/(3.4-q.z);
  gl_Position=vec4(P.x+q.x*f*P.z, P.y+(q.y*f+(1.-f)*.9)*P.w, -q.z*.5, 1.);
  float luz=clamp(dot(N,normalize(vec3(-.45,.55,.8)))*.5+.5,0.,1.);
  float borde=pow(1.-abs(N.z),2.);
  c=mix(vec3(.03,.24,.26),vec3(.10,.50,.51),smoothstep(.15,.6,luz));
  c=mix(c,vec3(.55,.82,.81),smoothstep(.62,1.,luz));
  c=mix(c,vec3(.45,.78,.80),borde*.55);
  float z=1.;
  float k=smoothstep(.15,.07,dr);
  float pul=.75+.25*sin(M.w*4.-dr*30.);
  c=mix(c,vec3(.90,.30,.35)*(.75+luz*.4),k*M.x*pul); z+=k*M.x*.5;
  c=mix(c,vec3(.90,.60,.18)*(.8+luz*.35),k*M.y);
  float h=smoothstep(.07,0.,abs(p.y-M.z))*M.y;
  c=mix(c,vec3(.72,.97,.95),h); z+=h*.9;
  al=smoothstep(-.35,.1,N.z)*.88+.12;
  gl_PointSize=S*(.75+b.w*.5)*f*z*mix(.55,1.,al);
}`;
const FRAG = `precision mediump float; varying vec3 c; varying float al;
void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(c*al,al)*smoothstep(.25,.16,d); }`;

/** modo: 0 = molestia en la rodilla · 1 = exploración · 2 = corriendo */
export default function Runner({ modo = 2 }) {
  const lienzo = useRef(null);
  const anillo = useRef(null);
  const haz = useRef(null);
  const estado = useRef(modo);

  const redraw = useLoop(lienzo, (canvas) => {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(t);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const datos = sembrar(window.innerWidth < 768 ? 17000 : 24000);
    const n = datos.length / 8;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
    for (const [k, off] of [["a", 0], ["b", 16]]) {
      const l = gl.getAttribLocation(pr, k);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, off);
    }
    const U = Object.fromEntries(["J", "V", "P", "M", "S"].map((k) => [k, gl.getUniformLocation(pr, k)]));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const plano = new Float32Array(NOMBRES.length * 3);
    const v = { run: modo === 2 ? 1 : 0, dolor: modo === 0 ? 1 : 0, scan: modo === 1 ? 1 : 0, phase: 0.9, yaw: 0.7, px: 0 };
    let W = 1, H = 1, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth || 1;
      H = canvas.clientHeight || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const raton = (e) => e.pointerType !== "touch" && (v.px = (e.clientX / window.innerWidth - 0.5) * 0.7);
    window.addEventListener("pointermove", raton, { passive: true });

    return {
      resize,
      dispose() {
        window.removeEventListener("pointermove", raton);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      },
      frame(t, dt) {
        const Mo = estado.current;
        const k = dt ? 1 - Math.exp(-dt * 4.5) : 1;
        v.run += ((Mo === 2 ? 1 : 0) - v.run) * k;
        v.dolor += ((Mo === 0 ? 1 : 0) - v.dolor) * k;
        v.scan += ((Mo === 1 ? 1 : 0) - v.scan) * k;
        v.phase += dt * (2 + 6.4 * v.run);
        const yo = (Mo === 2 ? 0.42 : Mo === 1 ? 0.95 + Math.sin(t * 0.5) * 0.35 : 0.8) + v.px;
        v.yaw += (yo - v.yaw) * (dt ? 1 - Math.exp(-dt * 3) : 1);

        const J = esqueleto(v.phase, v.run, Math.sin(t * 1.6));
        NOMBRES.forEach((nm, i) => plano.set(J[nm], i * 3));
        const [cy, sy] = [Math.cos(v.yaw), Math.sin(v.yaw)];
        const esc = Math.min(H / 1.95, W / 1.35);
        const cx = W < 560 ? 0.4 : 0.38;
        const suelo = 0.95;
        const barrido = 0.9 + 0.95 * Math.cos(t * 1.1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform3fv(U.J, plano);
        gl.uniform4f(U.V, cy, sy, 0, 0);
        gl.uniform4f(U.P, cx * 2 - 1, 1 - suelo * 2, (esc / W) * 2, (esc / H) * 2);
        gl.uniform4f(U.M, v.dolor, v.scan, barrido, t);
        gl.uniform1f(U.S, Math.max(1.6, esc * 0.0088) * dpr);
        gl.drawArrays(gl.POINTS, 0, n);

        const R = J.rodillaD;
        const z = R[0] * sy + R[2] * cy;
        const f = 3.4 / (3.4 - z);
        const X = cx * W + (R[0] * cy - R[2] * sy) * f * esc;
        const Y = suelo * H - (R[1] * f + (1 - f) * 0.9) * esc;
        anillo.current.style.transform = `translate3d(${X}px,${Y}px,0) scale(${esc / 400})`;
        anillo.current.style.opacity = Math.max(v.dolor, v.scan);
        haz.current.style.transform = `translate3d(${cx * W}px,${suelo * H - barrido * esc}px,0) scaleX(${esc / 400})`;
        haz.current.style.opacity = v.scan;
      },
    };
  });

  useEffect(() => {
    estado.current = modo;
    if (prefiereMenosMovimiento()) redraw.current?.(0.5, 0);
  }, [modo, redraw]);

  return (
    <div aria-hidden className="relative h-full w-full">
      <div className="sombra-suelo" />
      <div className={"estelas " + (modo === 2 ? "on" : "")}><i /><i /><i /><i /><i /><i /></div>
      <canvas ref={lienzo} className="absolute inset-0 block h-full w-full" />
      <div ref={haz} className="haz" style={{ opacity: 0 }} />
      <div ref={anillo} className={"anillo " + (modo === 0 ? "dolor" : "")} style={{ opacity: 0 }}><i /><i /></div>
    </div>
  );
}
