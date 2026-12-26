import { create } from 'zustand';

interface ConciergeState {
  open: boolean;
  prefillMessage: string | null;
  setOpen: (open: boolean) => void;
  openWithPrompt: (prompt: string) => void;
  consumePrefill: () => string | null;
}

export const useConciergeStore = create<ConciergeState>((set, get) => ({
  open: false,
  prefillMessage: null,
  setOpen: (open) => set({ open }),
  openWithPrompt: (prompt) => set({ open: true, prefillMessage: prompt }),
  consumePrefill: () => {
    const msg = get().prefillMessage;
    set({ prefillMessage: null });
    return msg;
  },
}));
