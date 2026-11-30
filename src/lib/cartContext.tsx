"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { calculateDeliveryFee, type DeliveryMethodId } from "@/lib/delivery";

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  maxStock?: number;
}

export interface AddCartItemInput {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  selectedColor?: string;
  selectedSize?: string;
  maxStock?: number;
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  itemCount: number;
  deliveryMethod: DeliveryMethodId;
  setDeliveryMethod: (method: DeliveryMethodId) => void;
  addItem: (item: AddCartItemInput, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  subtotal: number;
  deliveryFee: number;
  total: number;
}

const STORAGE_KEY = "herluxbags_cart_v1";
const DELIVERY_STORAGE_KEY = "herluxbags_delivery_method_v1";

const CartContext = createContext<CartContextValue | undefined>(undefined);

function makeItemKey(productId: string, color?: string, size?: string): string {
  return [productId, color ?? "", size ?? ""].join("::");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [deliveryMethod, setDeliveryMethodState] =
    useState<DeliveryMethodId>("accra_dispatch");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setItems(
              parsed.filter(
                (entry): entry is CartItem =>
                  Boolean(entry && typeof entry.productId === "string" && entry.quantity > 0),
              ),
            );
          }
        }
        const savedMethod = localStorage.getItem(DELIVERY_STORAGE_KEY);
        if (
          savedMethod === "accra_dispatch" ||
          savedMethod === "nationwide_courier" ||
          savedMethod === "boutique_pickup"
        ) {
          setDeliveryMethodState(savedMethod);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items, hydrated]);

  const setDeliveryMethod = useCallback((method: DeliveryMethodId) => {
    setDeliveryMethodState(method);
    try {
      localStorage.setItem(DELIVERY_STORAGE_KEY, method);
    } catch {
      // ignore
    }
  }, []);

  const addItem = useCallback((input: AddCartItemInput, quantity = 1) => {
    const qty = Math.max(1, Math.floor(quantity));
    const key = makeItemKey(input.productId, input.selectedColor, input.selectedSize);

    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: item.quantity + qty,
                price: input.price,
                maxStock: input.maxStock ?? item.maxStock,
              }
            : item,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: input.productId,
          slug: input.slug,
          name: input.name,
          price: input.price,
          imageUrl: input.imageUrl,
          quantity: qty,
          selectedColor: input.selectedColor,
          selectedSize: input.selectedSize,
          maxStock: input.maxStock,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    const qty = Math.floor(quantity);
    if (qty <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: qty } : item)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const deliveryFee = useMemo(() => {
    if (items.length === 0) return 0;
    return calculateDeliveryFee(deliveryMethod, subtotal);
  }, [items.length, deliveryMethod, subtotal]);

  const total = subtotal + deliveryFee;

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydrated,
      itemCount,
      deliveryMethod,
      setDeliveryMethod,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      subtotal,
      deliveryFee,
      total,
    }),
    [
      items,
      hydrated,
      itemCount,
      deliveryMethod,
      setDeliveryMethod,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      subtotal,
      deliveryFee,
      total,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
