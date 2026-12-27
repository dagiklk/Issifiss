import { useRef } from "react";
import { useLoop } from "./hooks.js";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
// Ruido con deformación de dominio: manchas de luz grandes que se mezclan
// como tinta. Se pinta a muy baja resolución (es todo difuso) y se estira.
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
void main(){
 vec2 u=gl_FragCoord.xy/r; vec2 q=vec2(u.x*r.x/r.y,u.y)*1.35;
 float s=t*.07;
 vec2 w=vec2(f(q+vec2(s,-s*.6)),f(q+vec2(4.2-s*.8,1.7+s)));
 float a=f(q*1.1+w*1.9+vec2(-s,s*.5));
 float b=f(q*.9-w*1.5+vec2(9.+s*.6,-s));
 vec2 d=(u-m)*vec2(r.x/r.y,1.); float g=exp(-dot(d,d)*5.);
 vec3 base=vec3(.937,.961,.961), teal=vec3(.41,.71,.705), ice=vec3(.70,.85,.94), deep=vec3(.16,.55,.56);
 vec3 c=mix(base,ice,smoothstep(.34,.66,b)*.9);
 c=mix(c,teal,smoothstep(.40,.68,a)*.9);
 c=mix(c,deep,smoothstep(.56,.78,a)*.6);
 c=mix(c,vec3(1.),smoothstep(.55,.8,w.x)*.3+g*.3);
 float o=smoothstep(0.,.38,u.y); gl_FragColor=vec4(c*o,o);
}`;

/** Fondo de luz en movimiento (WebGL). Si no hay WebGL se ve el fondo CSS. */
export default function Aurora({ className = "" }) {
  const ref = useRef(null);
  useLoop(ref, (canvas) => {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      canvas.style.display = "none";
      return null;
    }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
    const U = (k) => gl.getUniformLocation(pr, k);
    const [ur, ut, um] = [U("r"), U("t"), U("m")];
    const m = { x: 0.7, y: 0.6, tx: 0.7, ty: 0.6 };
    const move = (e) => {
      const b = canvas.getBoundingClientRect();
      m.tx = (e.clientX - b.left) / b.width;
      m.ty = 1 - (e.clientY - b.top) / b.height;
    };
    window.addEventListener("pointermove", move, { passive: true });
    const resize = () => {
      canvas.width = Math.max(2, Math.round(canvas.clientWidth / 14));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight / 14));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    return {
      resize,
      frame(t) {
        m.x += (m.tx - m.x) * 0.04;
        m.y += (m.ty - m.y) * 0.04;
        gl.uniform2f(ur, canvas.width, canvas.height);
        gl.uniform1f(ut, t + 40);
        gl.uniform2f(um, m.x, m.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: () => window.removeEventListener("pointermove", move),
    };
  }, { fps: 30 });
  return <canvas ref={ref} aria-hidden className={"pointer-events-none absolute inset-0 h-full w-full " + className} />;
}
