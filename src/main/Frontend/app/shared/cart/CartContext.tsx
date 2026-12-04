import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { CatalogItem } from '../model/catalog.model';

interface CartItem {
  key: string;
  item: CatalogItem;
  quantity: number;
}

interface CartSnapshot {
  items: CartItem[];
  subtotal: number;
  totalUnits: number;
}

interface CartActionResult {
  ok: boolean;
  message?: string;
}

interface CartContextValue extends CartSnapshot {
  addItem: (item: CatalogItem, quantity?: number) => CartActionResult;
  buyNowItem: (item: CatalogItem) => CartActionResult;
  updateQuantity: (itemKey: string, quantity: number) => CartActionResult;
  removeItem: (itemKey: string) => void;
  clearCart: () => void;
}

const CART_STORAGE_KEY = 'bicicleteria.cart.items';
const CartContext = createContext<CartContextValue | undefined>(undefined);

function getItemKey(item: CatalogItem) {
  return `${item.itemType}-${item.id}`;
}

function clampQuantity(value: number) {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.max(0, Math.floor(value));
}

function readStoredItems(): CartItem[] {
  const stored = window.localStorage.getItem(CART_STORAGE_KEY);

  if (!stored) {
    return [];
  }

  try {
    const parsed = JSON.parse(stored) as CartItem[];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.key === 'string' &&
        entry.item &&
        typeof entry.item.id === 'number' &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0,
    );
  } catch {
    return [];
  }
}

function persistItems(items: CartItem[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStoredItems());

  const addItem = (item: CatalogItem, quantity = 1): CartActionResult => {
    const amount = Math.max(1, clampQuantity(quantity));
    const itemKey = getItemKey(item);

    let result: CartActionResult = { ok: true };

    setItems((current) => {
      const index = current.findIndex((entry) => entry.key === itemKey);
      const next = [...current];

      if (item.itemType === 'bicicleta') {
        const totalBikeUnits = current.reduce(
          (sum, entry) => sum + (entry.item.itemType === 'bicicleta' ? entry.quantity : 0),
          0,
        );

        const ownQuantity = index >= 0 ? current[index].quantity : 0;
        const bikesWithoutCurrent = totalBikeUnits - ownQuantity;

        if (bikesWithoutCurrent >= 1) {
          result = {
            ok: false,
            message: 'Solo se permite 1 bicicleta en el carrito.',
          };
          return current;
        }
      }

      if (index >= 0) {
        const currentItem = next[index];
        const requested = currentItem.quantity + amount;
        const maxByType = currentItem.item.itemType === 'bicicleta' ? 1 : requested;
        const allowed = Math.min(item.stock, maxByType);

        if (item.stock <= 0) {
          result = {
            ok: false,
            message: 'Este producto no tiene stock disponible.',
          };
          return current;
        }

        if (currentItem.item.itemType === 'bicicleta' && requested > 1) {
          result = {
            ok: false,
            message: 'Las bicicletas solo pueden tener cantidad 1.',
          };
        } else if (requested > allowed) {
          result = {
            ok: false,
            message: `Stock disponible: ${item.stock}.`,
          };
        }

        next[index] = {
          ...currentItem,
          quantity: allowed,
        };

        persistItems(next);
        return next;
      }

      const newEntry: CartItem = {
        key: itemKey,
        item,
        quantity: item.itemType === 'bicicleta' ? 1 : Math.min(amount, item.stock),
      };

      if (newEntry.quantity <= 0) {
        result = {
          ok: false,
          message: 'Este producto no tiene stock disponible.',
        };
        return current;
      }

      next.push(newEntry);
      persistItems(next);
      return next;
    });

    return result;
  };

  const buyNowItem = (item: CatalogItem): CartActionResult => {
    const nextItem: CartItem = {
      key: getItemKey(item),
      item,
      quantity: 1,
    };

    setItems([nextItem]);
    persistItems([nextItem]);

    return { ok: true };
  };

  const updateQuantity = (itemKey: string, quantity: number): CartActionResult => {
    const nextQuantity = clampQuantity(quantity);

    let result: CartActionResult = { ok: true };

    setItems((current) => {
      const index = current.findIndex((entry) => entry.key === itemKey);

      if (index < 0) {
        result = { ok: false, message: 'El producto no existe en el carrito.' };
        return current;
      }

      if (nextQuantity <= 0) {
        const filtered = current.filter((entry) => entry.key !== itemKey);
        persistItems(filtered);
        return filtered;
      }

      const target = current[index];
      const maxByType = target.item.itemType === 'bicicleta' ? 1 : nextQuantity;
      const allowed = Math.min(target.item.stock, maxByType);

      if (target.item.stock <= 0) {
        result = {
          ok: false,
          message: 'Este producto no tiene stock disponible.',
        };
        return current;
      }

      if (target.item.itemType === 'bicicleta' && nextQuantity > 1) {
        result = {
          ok: false,
          message: 'Las bicicletas solo pueden tener cantidad 1.',
        };

        const normalized = [...current];
        normalized[index] = { ...target, quantity: 1 };
        persistItems(normalized);
        return normalized;
      }

      if (nextQuantity > allowed) {
        result = {
          ok: false,
          message: `Stock disponible: ${target.item.stock}.`,
        };

        const normalized = [...current];
        normalized[index] = { ...target, quantity: allowed };
        persistItems(normalized);
        return normalized;
      }

      const normalized = [...current];
      normalized[index] = { ...target, quantity: nextQuantity };
      persistItems(normalized);
      return normalized;
    });

    return result;
  };

  const removeItem = (itemKey: string) => {
    setItems((current) => {
      const next = current.filter((entry) => entry.key !== itemKey);
      persistItems(next);
      return next;
    });
  };

  const clearCart = () => {
    setItems([]);
    persistItems([]);
  };

  const value = useMemo<CartContextValue>(() => {
    const subtotal = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
    const totalUnits = items.reduce((sum, entry) => sum + entry.quantity, 0);

    return {
      items,
      subtotal,
      totalUnits,
      addItem,
      buyNowItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }

  return context;
}
