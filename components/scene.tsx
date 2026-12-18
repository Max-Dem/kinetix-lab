"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { useSceneStore } from "@/lib/scene-store";
import { deformationGLSL } from "@/lib/shaders";

function Sculpture() {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const { viewport, size, gl, invalidate } = useThree();
  const anchors = useRef<{ hero: HTMLElement | null; title: HTMLElement | null; top: HTMLElement | null; stage: HTMLElement | null }>({ hero: null, title: null, top: null, stage: null });
  const pointer = useRef({ x: 0, y: 0 });
  const time = useRef(0);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDistortion: { value: 0.36 } }), []);
  const material = useMemo(() => {
    const value = new THREE.MeshPhysicalMaterial({
      color: "#dce1e5", metalness: 1, roughness: 0.2, clearcoat: 1,
      clearcoatRoughness: 0.13, envMapIntensity: 1.7, iridescence: 0.22,
      iridescenceIOR: 1.3, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 300,
    });
    value.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${deformationGLSL}`)
        .replace("#include <beginnormal_vertex>", `
          vec3 tangent = normalize(cross(normal, abs(normal.y) < 0.9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
          vec3 bitangent = normalize(cross(normal, tangent));
          vec3 dp = deform(position);
          vec3 dt = deform(position + tangent * 0.01);
          vec3 db = deform(position + bitangent * 0.01);
          vec3 objectNormal = normalize(cross(dt - dp, db - dp));
        `)
        .replace("#include <begin_vertex>", "vec3 transformed = deform(position);");
    };
    value.customProgramCacheKey = () => "kinetix-sculpture-v1";
    return value;
  }, [uniforms]);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (useSceneStore.getState().reducedMotion) return;
      pointer.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
      invalidate();
    };
    const wake = () => {
      anchors.current = {
        hero: document.querySelector(".hero"), title: document.querySelector(".hero-title-wrap"),
        top: document.querySelector(".hero-top"), stage: document.querySelector(".playground-stage"),
      };
      invalidate();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    document.addEventListener("visibilitychange", wake);
    const unsubscribe = useSceneStore.subscribe(wake);
    wake();
    useSceneStore.getState().setReady();
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      document.removeEventListener("visibilitychange", wake);
      unsubscribe();
      material.dispose();
    };
  }, [invalidate, material]);

  useFrame((_, rawDelta) => {
    if (!group.current || !mesh.current) return;
    const state = useSceneStore.getState();
    const delta = Math.min(rawDelta, 0.04);
    const studio = state.mode === "studio";
    const bounds = (studio ? anchors.current.stage : state.mode === "home" ? anchors.current.hero : null)?.getBoundingClientRect();
    const visible = !document.hidden && !state.unavailable && !!bounds && bounds.bottom > 72 && bounds.top < size.height;
    group.current.visible = visible;
    const layer = gl.domElement.closest<HTMLElement>(".scene-layer");
    if (layer) {
      const opacity = bounds ? String(studio ? 1 : THREE.MathUtils.clamp(bounds.bottom / size.height, 0, 1)) : "0";
      if (layer.style.opacity !== opacity) layer.style.opacity = opacity;
    }
    if (!visible || !bounds) return;
    const unit = viewport.height / size.height;
    let centerX = studio ? bounds.left + bounds.width / 2 : size.width * (size.width < 900 ? 0.53 : 0.73);
    let centerY = studio ? bounds.top + bounds.height / 2 : bounds.top + bounds.height * 0.46;
    let diameter = studio ? Math.min(bounds.width, bounds.height) * 0.85 : Math.min(size.width * 0.46, size.height * 0.73);
    if (!studio && size.width < 900) diameter = Math.min(size.width * 0.75, size.height * 0.48);
    if (!studio && size.width <= 600) {
      const top = anchors.current.top?.getBoundingClientRect().bottom ?? bounds.top;
      const bottom = anchors.current.title?.getBoundingClientRect().top ?? bounds.bottom;
      centerX = size.width / 2;
      centerY = (top + bottom) / 2;
      diameter = Math.min(size.width * 0.85, (bottom - top) * 0.9);
    }
    group.current.position.set((centerX / size.width - 0.5) * viewport.width, (0.5 - centerY / size.height) * viewport.height, 0);
    const scale = Math.max(0.1, diameter * unit / 4.1);
    const damping = state.reducedMotion ? 1 : 1 - Math.exp(-delta * 5);
    const distortion = state.distortion + (state.service === 1 ? 0.75 : 0);
    const rotationX = 0.22 + (state.reducedMotion ? 0 : pointer.current.y * 0.13);
    const rotationY = -0.45 + (state.reducedMotion ? 0 : pointer.current.x * 0.22);
    if (!state.reducedMotion) time.current += delta * state.speed;
    uniforms.uTime.value = time.current;
    uniforms.uDistortion.value = THREE.MathUtils.lerp(uniforms.uDistortion.value, distortion, damping);
    group.current.scale.setScalar(THREE.MathUtils.lerp(group.current.scale.x, scale, damping));
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, rotationX, damping);
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, rotationY, damping);
    mesh.current.rotation.z = -0.45 + time.current * 0.12;
    mesh.current.rotation.y = Math.sin(time.current * 0.15) * 0.35;
    targetColor.set(state.service === 0 ? "#ccff00" : studio ? state.color : "#dce1e5");
    material.color.lerp(targetColor, damping);
    material.wireframe = state.service === 2;
    const settling = Math.abs(group.current.scale.x - scale) + Math.abs(uniforms.uDistortion.value - distortion)
      + Math.abs(group.current.rotation.x - rotationX) + Math.abs(group.current.rotation.y - rotationY)
      + Math.abs(material.color.r - targetColor.r) + Math.abs(material.color.g - targetColor.g) + Math.abs(material.color.b - targetColor.b) > 0.002;
    if (!state.reducedMotion && (state.speed > 0 || settling)) invalidate();
  });

  return (
    <group ref={group} position={[1.8, 0.1, 0]}>
      <mesh ref={mesh} material={material} rotation={[0.35, 0, -0.45]}>
        <torusKnotGeometry args={[1.15, 0.37, size.width < 900 ? 180 : 300, size.width < 900 ? 36 : 56, 2, 3]} />
      </mesh>
    </group>
  );
}

function ContextEvents({ onRestore }: { onRestore: () => void }) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); useSceneStore.getState().setUnavailable(); };
    const restored = () => { useSceneStore.setState({ unavailable: false }); onRestore(); invalidate(); };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, invalidate, onRestore]);
  return null;
}

function SceneFallback() {
  useEffect(() => useSceneStore.getState().setUnavailable(), []);
  return <div className="scene-fallback" role="img" aria-label="Sculptural chrome loop"><span /></div>;
}

export default function Scene() {
  const [environmentEpoch, setEnvironmentEpoch] = useState(0);
  const restoreEnvironment = useCallback(() => setEnvironmentEpoch((epoch) => epoch + 1), []);
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: [0, 0, 6.7], fov: 39 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      fallback={<SceneFallback />}
      onCreated={({ gl }) => { gl.setClearColor(0x070709, 0); useSceneStore.setState({ unavailable: false }); }}
    >
      <ContextEvents onRestore={restoreEnvironment} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[2, 5, 5]} intensity={3} color="#eff3ff" />
      <Environment key={environmentEpoch} resolution={256} frames={1}>
        <Lightformer form="rect" intensity={5} color="white" position={[0, 5, -4]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={8} color="#e6ebfa" position={[-5, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[2, 9, 1]} />
        <Lightformer form="rect" intensity={7} color="white" position={[5, 1, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[2, 8, 1]} />
        <Lightformer form="rect" intensity={2.8} color="#ccff00" position={[1, -4, 3]} rotation={[Math.PI / 2, 0, 0]} scale={[7, 2, 1]} />
        <Lightformer form="rect" intensity={3} color="#8192ab" position={[0, 1, 5]} rotation={[0, Math.PI, 0]} scale={[3, 7, 1]} />
      </Environment>
      <Sculpture />
    </Canvas>
  );
}
