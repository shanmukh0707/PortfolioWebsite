"use client";

import { useEffect, useRef } from "react";
import { currentTheme, onThemeChange } from "@/lib/theme";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Domain-warped fbm: slow wisps that drift and fold, a little brighter near the pointer.
const FRAG = `precision mediump float;
uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform vec3 uSmoke;uniform float uAlpha;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){
vec2 s=gl_FragCoord.xy/uRes;vec2 uv=gl_FragCoord.xy/uRes.y;float t=uTime*.035;
vec2 q=vec2(fbm(uv*1.3+vec2(0.,t)),fbm(uv*1.3+vec2(5.2,-t)));
vec2 r=vec2(fbm(uv*1.1+3.*q+vec2(1.7,9.2)+t*1.3),fbm(uv*1.1+3.*q+vec2(8.3,2.8)-t));
float f=fbm(uv*1.05+2.4*r);
float w=smoothstep(.42,.98,f)*(.5+.5*smoothstep(0.,.9,length(q)));
vec2 d=(s-uMouse)*vec2(uRes.x/uRes.y,1.);w+=.12*exp(-dot(d,d)*10.);
w*=.55+.45*smoothstep(0.,.6,s.y);
gl_FragColor=vec4(uSmoke,w*uAlpha);}`;

/**
 * The smoke the whole site sits in (after the reference site's fog background): a domain-warped noise field drawn
 * with raw WebGL into a half-resolution canvas behind everything, about 30 frames a second, paused when the tab is
 * hidden or nothing is on screen. Reduced motion draws one still frame. No WebGL: the plain charcoal shows.
 */
export function Smoke() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!canvas || !gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(prog, k);
    const uRes = u("uRes");
    const uTime = u("uTime");
    const uMouse = u("uMouse");
    const uSmoke = u("uSmoke");
    const uAlpha = u("uAlpha");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const colour = () => {
      const light = currentTheme() === "light";
      gl.uniform3f(uSmoke, light ? 0.05 : 0.93, light ? 0.05 : 0.91, light ? 0.05 : 0.88);
      gl.uniform1f(uAlpha, light ? 0.16 : 0.24);
    };
    const size = () => {
      const scale = 0.5;
      canvas.width = Math.max(1, Math.round(window.innerWidth * scale));
      canvas.height = Math.max(1, Math.round(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    size();
    colour();

    let raf = 0;
    let last = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      raf = 0;
      if (now - last >= 33) {
        last = now;
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;
        gl.uniform1f(uTime, (now - t0) / 1000 + 40);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!still && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = 1 - e.clientY / window.innerHeight;
    };
    const onResize = () => {
      size();
      kick();
    };
    const offTheme = onThemeChange(() => {
      colour();
      kick();
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      offTheme();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", kick);
      // Only once the canvas has really gone (see InkField): a lost context on a canvas that stays would never draw again.
      if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);
  return <canvas ref={ref} className="smoke" aria-hidden="true" />;
}
