import { create } from "zustand";

export type SceneMode = "home" | "work" | "project" | "studio";

type SceneState = {
  ready: boolean;
  unavailable: boolean;
  reducedMotion: boolean;
  mode: SceneMode;
  speed: number;
  distortion: number;
  color: string;
  service: number;
  setReady: () => void;
  setUnavailable: () => void;
  setReducedMotion: (value: boolean) => void;
  setMode: (mode: SceneMode) => void;
  setControls: (controls: Partial<Pick<SceneState, "speed" | "distortion" | "color" | "service">>) => void;
};

export const useSceneStore = create<SceneState>((set) => ({
  ready: false,
  unavailable: false,
  reducedMotion: false,
  mode: "home",
  speed: 0.45,
  distortion: 0.36,
  color: "#ccff00",
  service: -1,
  setReady: () => set({ ready: true }),
  setUnavailable: () => set({ unavailable: true, ready: true }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setMode: (mode) => set({ mode, service: -1 }),
  setControls: (controls) => set(controls),
}));
