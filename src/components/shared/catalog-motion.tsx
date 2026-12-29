"use client";

import { useEffect, useRef } from "react";
import { fragment, vertex } from "./catalog-scene";

function createScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { depth: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, "size");
  const phase = gl.getUniformLocation(program, "phase");
  return {
    draw(time: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(phase, (time * Math.PI) / 9000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}

export function CatalogMotion() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createScene>;
    let visible = false;
    let frame = 0;
    let elapsed = 0;
    let last = 0;

    function animate(now: number) {
      if (!scene) return;
      if (now - last >= 1000 / 24 - 1) {
        elapsed += Math.min(now - last, 80);
        last = now;
        scene.draw(elapsed);
      }
      frame = requestAnimationFrame(animate);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (!canvas || !visible || document.hidden || reduced.matches) return;
      scene ??= createScene(canvas);
      if (!scene) return;
      const width = Math.min(1040, Math.round(canvas.clientWidth * 2));
      if (!width) return;
      if (canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round((width * 15) / 26);
      }
      scene.draw(elapsed);
      canvas.dataset.ready = "true";
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }

    function lost(event: Event) {
      event.preventDefault();
      cancelAnimationFrame(frame);
      scene = undefined;
      canvas?.removeAttribute("data-ready");
    }

    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const resize = new ResizeObserver(update);
    viewport.observe(canvas);
    resize.observe(canvas);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.disconnect();
      resize.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", update);
      scene?.dispose();
    };
  }, []);

  return (
    <div className="steel-motion steel-motion-catalog" aria-hidden="true">
      <canvas ref={ref} width={520} height={300} />
    </div>
  );
}
