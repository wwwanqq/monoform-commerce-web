import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BagItem } from '../types/commerce';

interface BagState {
  items: BagItem[];
  open: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: Omit<BagItem, 'key'>, openDrawer?: boolean) => void;
  addBundle: (items: Omit<BagItem, 'key'>[]) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearBag: () => void;
}

const makeKey = (productId: number, variantId?: string) => `${productId}::${variantId || 'default'}`;

export const useBagStore = create<BagState>()(
  persist(
    (set) => ({
      items: [],
      open: false,

      setOpen: (open) => set({ open }),

      addItem: (incoming, openDrawer = true) =>
        set((state) => {
          const key = makeKey(incoming.productId, incoming.variantId);
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            const nextQty = Math.min(existing.maxStock || 99, existing.quantity + incoming.quantity);
            return {
              open: openDrawer ? true : state.open,
              items: state.items.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i)),
            };
          }
          return {
            open: openDrawer ? true : state.open,
            items: [...state.items, { ...incoming, key }],
          };
        }),

      addBundle: (incomingList) =>
        set((state) => {
          let nextItems = [...state.items];
          for (const incoming of incomingList) {
            if (incoming.maxStock <= 0) continue;
            const key = makeKey(incoming.productId, incoming.variantId);
            const idx = nextItems.findIndex((i) => i.key === key);
            if (idx >= 0) {
              const cur = nextItems[idx];
              nextItems[idx] = { ...cur, quantity: Math.min(cur.maxStock || 99, cur.quantity + incoming.quantity) };
            } else {
              nextItems.push({ ...incoming, key });
            }
          }
          return { open: true, items: nextItems };
        }),

      updateQuantity: (key, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.key !== key) };
          }
          return {
            items: state.items.map((i) =>
              i.key === key ? { ...i, quantity: Math.min(i.maxStock || 99, quantity) } : i
            ),
          };
        }),

      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => i.key !== key) })),

      clearBag: () => set({ items: [] }),
    }),
    {
      name: 'monoform_bag_v1',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
