import { create } from "zustand";

export interface UploadProgressState {
  visible: boolean;
  progress: number;
  label: string;
  start: (label?: string) => void;
  setProgress: (progress: number) => void;
  finish: () => void;
}

const CREEP_CEILING = 96;
const CREEP_INTERVAL = 260;
let creepTimer: ReturnType<typeof setInterval> | null = null;

const stopCreep = () => {
  if (creepTimer !== null) {
    clearInterval(creepTimer);
    creepTimer = null;
  }
};

export const useUploadProgress = create<UploadProgressState>()((set, get) => ({
  visible: false,
  progress: 0,
  label: "",
  start: (label = "Uploading") => {
    stopCreep();
    set({ visible: true, progress: 4, label });
    creepTimer = setInterval(() => {
      const { visible, progress } = get();
      if (!visible || progress >= CREEP_CEILING) return;
      const remaining = CREEP_CEILING - progress;
      const step = Math.max(0.04, remaining * 0.012);
      set({ progress: Math.min(CREEP_CEILING, progress + step) });
    }, CREEP_INTERVAL);
  },
  setProgress: (progress) => {
    if (!get().visible) return;
    set({ progress: Math.min(CREEP_CEILING, Math.max(get().progress, progress)) });
  },
  finish: () => {
    stopCreep();
    set({ progress: 100 });
    window.setTimeout(
      () => set({ visible: false, progress: 0, label: "" }),
      420,
    );
  },
}));
