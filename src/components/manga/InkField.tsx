"use client";

import { useEffect, useRef } from "react";
import { currentTheme, onThemeChange } from "@/lib/theme";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Ink dropped in water: domain-warped noise rising slowly, densest low and to the right, folding into filaments;
// around the pointer the water turns, so moving it stirs the ink.
const FRAG = `precision mediump float;
uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uStir;uniform float uLight;uniform float uShow;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){
vec2 s=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;vec2 uv=vec2(s.x*asp,s.y);
vec2 m=vec2(uMouse.x*asp,uMouse.y);vec2 d=uv-m;float r=length(d);
float sw=uStir*2.2*exp(-r*r*7.);float c=cos(sw),si=sin(sw);uv=m+mat2(c,-si,si,c)*d;
float t=uTime*.045;
vec2 q=vec2(fbm(uv*1.5+vec2(0.,-t*1.4)),fbm(uv*1.5+vec2(4.1,-t)));
vec2 w=vec2(fbm(uv*1.3+3.4*q+vec2(1.7,9.2-t*1.8)),fbm(uv*1.3+3.4*q+vec2(8.3,2.8)));
float f=fbm(uv*1.15+2.9*w-vec2(0.,t));
float bed=smoothstep(1.2,.05,s.y*1.05+(1.-s.x)*.6);
float ink=smoothstep(.36,.86,f)*bed;
float fil=(smoothstep(.47,.5,f)-smoothstep(.5,.54,f))*bed;
vec3 deep=mix(vec3(.24,.015,.03),vec3(.55,.05,.08),uLight);vec3 blood=mix(vec3(.66,.07,.11),vec3(.62,.05,.09),uLight);
vec3 col=mix(deep,blood,smoothstep(.48,.92,f));
float a=clamp(ink*.96+fil*.3,0.,1.)*uShow;
gl_FragColor=vec4(col,a);}`;

/**
 * The hero's background: blood-red ink drifting through water, raw WebGL at half resolution, about 30 frames a second
 * while the hero is on screen. The pointer stirs it (the water turns around it, harder the faster it moves). It fades
 * in once the loader has gone. Reduced motion draws one still frame; without WebGL the hero is plain charcoal.
 */
export function InkField({ shown }: { shown: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const showRef = useRef(0);
  const targetRef = useRef(0);

  useEffect(() => {
    targetRef.current = shown ? 1 : 0;
  }, [shown]);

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
    const uStir = u("uStir");
    const uLight = u("uLight");
    const uShow = u("uShow");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0.7, y: 0.35, tx: 0.7, ty: 0.35, stir: 0, speed: 0 };

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * 0.5));
      canvas.height = Math.max(1, Math.round(rect.height * 0.5));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    const light = () => gl.uniform1f(uLight, currentTheme() === "light" ? 1 : 0);
    size();
    light();

    let raf = 0;
    let last = 0;
    let visible = true;
    const t0 = performance.now();
    const draw = (now: number) => {
      raf = 0;
      if (now - last >= 33) {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.033;
        last = now;
        mouse.x += (mouse.tx - mouse.x) * 0.08;
        mouse.y += (mouse.ty - mouse.y) * 0.08;
        mouse.stir += (Math.min(1, mouse.speed) - mouse.stir) * 0.1;
        mouse.speed *= Math.pow(0.05, dt);
        showRef.current += (targetRef.current - showRef.current) * (still ? 1 : 0.05);
        gl.uniform1f(uTime, still ? 30 : (now - t0) / 1000 + 30);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.uniform1f(uStir, 0.25 + mouse.stir);
        gl.uniform1f(uShow, showRef.current);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const settling = Math.abs(targetRef.current - showRef.current) > 0.002;
      if (visible && !document.hidden && (!still || settling)) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      mouse.speed += Math.hypot(x - mouse.tx, y - mouse.ty) * 6;
      mouse.tx = x;
      mouse.ty = y;
      kick();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      size();
      kick();
    });
    ro.observe(canvas);
    const offTheme = onThemeChange(() => {
      light();
      kick();
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", kick);
    const iv = window.setInterval(kick, 250);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(iv);
      io.disconnect();
      ro.disconnect();
      offTheme();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", kick);
      // Free the GPU only when the canvas has really gone. React's development double-mount runs this cleanup with the
      // canvas still in place, and getContext would then hand the next mount the same, already lost, context: no ink.
      if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="hero-ink" aria-hidden="true" />;
}
