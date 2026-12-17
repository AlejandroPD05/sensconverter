"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

/**
 * A 360° dial in 3D: every time the conversion changes it turns exactly one
 * revolution, the movement the result is about. Purely decorative: the real
 * numbers live in the calculator's accessible text, so this is aria-hidden.
 *
 * Renders on demand (only while something moves), follows the theme colours,
 * and stays still with prefers-reduced-motion.
 */

const TICKS = 72; // one every 5°

function cssColor(name: string, probe: CanvasRenderingContext2D): THREE.Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  // Canvas resolves any CSS colour (oklch included) to sRGB pixels.
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = value || "#888";
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

function circle(radius: number, segments = 160): THREE.BufferGeometry {
  const points: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    points.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  }
  return new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
}

function ticks(inner: number, outer: number, major: number): THREE.BufferGeometry {
  const points: number[] = [];
  for (let i = 0; i < TICKS; i += 1) {
    const a = (i / TICKS) * Math.PI * 2;
    const isMajor = i % 9 === 0; // every 45°
    const r0 = isMajor ? major : inner;
    points.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * outer, Math.sin(a) * outer, 0);
  }
  return new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
}

export function AimRing({ turnKey, label }: { turnKey: string; label: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      // No WebGL: CSS shows the flat ring instead.
      host.dataset.failed = "true";
      return;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!probe) {
      renderer.dispose();
      host.dataset.failed = "true";
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 50);
    camera.position.set(0, 0, 6.2);

    // Tilted like a compass seen from the player's eye.
    const tilt = new THREE.Group();
    tilt.rotation.x = -1.02;
    scene.add(tilt);

    const dial = new THREE.Group();
    tilt.add(dial);

    const lineMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 });
    const faintMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 });
    const accentMat = new THREE.LineBasicMaterial();
    const headMat = new THREE.MeshBasicMaterial();

    const outer = new THREE.Line(circle(1.62), lineMat);
    const inner = new THREE.Line(circle(1.18), faintMat);
    const tickLines = new THREE.LineSegments(ticks(1.48, 1.62, 1.36), lineMat);
    dial.add(outer, inner, tickLines);

    // The heading: a bright arc and a pointer at 0°.
    const arcPoints: number[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const a = Math.PI / 2 - 0.42 + (i / 40) * 0.84;
      arcPoints.push(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
    }
    const arc = new THREE.Line(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arcPoints, 3)),
      accentMat,
    );
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 3), headMat);
    pointer.position.set(0, 1.92, 0);
    pointer.rotation.z = Math.PI;
    dial.add(arc, pointer);

    // Crosshair, fixed: the dial turns under it.
    const cross: number[] = [];
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      cross.push(x * 0.12, y * 0.12, 0, x * 0.42, y * 0.42, 0);
    }
    const crosshair = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(cross, 3)),
      accentMat,
    );
    tilt.add(crosshair);

    function paint() {
      const fg = cssColor("--fg", probe!);
      const muted = cssColor("--faint", probe!);
      const accent = cssColor("--accent-fg", probe!);
      lineMat.color.copy(fg);
      faintMat.color.copy(muted);
      accentMat.color.copy(accent);
      headMat.color.copy(accent);
    }

    let frame = 0;
    const render = () => {
      frame = 0;
      renderer.render(scene, camera);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };

    function resize() {
      const { width, height } = host!.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      request();
    }

    paint();
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const themeObserver = new MutationObserver(() => {
      paint();
      request();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Gentle parallax with the pointer over the dial.
    const onPointer = (event: PointerEvent) => {
      if (reduce.matches) return;
      const rect = host.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      gsap.to(tilt.rotation, { x: -1.02 + y * 0.25, y: x * 0.3, duration: 0.8, ease: "power3.out", onUpdate: request });
    };
    const onLeave = () => {
      gsap.to(tilt.rotation, { x: -1.02, y: 0, duration: 1, ease: "power3.out", onUpdate: request });
    };
    host.addEventListener("pointermove", onPointer);
    host.addEventListener("pointerleave", onLeave);

    spinRef.current = () => {
      if (reduce.matches) {
        request();
        return;
      }
      gsap.killTweensOf(dial.rotation);
      dial.rotation.z = 0;
      gsap.to(dial.rotation, {
        z: -Math.PI * 2,
        duration: 1.35,
        ease: "power3.inOut",
        onUpdate: request,
      });
    };

    return () => {
      spinRef.current = null;
      ro.disconnect();
      themeObserver.disconnect();
      host.removeEventListener("pointermove", onPointer);
      host.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(dial.rotation);
      gsap.killTweensOf(tilt.rotation);
      if (frame) cancelAnimationFrame(frame);
      scene.traverse((object) => {
        if (object instanceof THREE.Line || object instanceof THREE.Mesh) {
          object.geometry.dispose();
        }
      });
      [lineMat, faintMat, accentMat, headMat].forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    spinRef.current?.();
  }, [turnKey]);

  return (
    <div aria-hidden="true">
      <div className="ring-stage">
        <div ref={hostRef} className="absolute inset-0" />
        <span className="ring-fallback" />
      </div>
      <p className="-mt-1 text-center">
        <span className="mono block text-[0.95rem] font-medium text-[var(--fg)]">{label}</span>
        <span className="label">por vuelta</span>
      </p>
    </div>
  );
}
