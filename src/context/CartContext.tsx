import React, { createContext, useContext, useState, useEffect } from 'react';
import { MenuItem, ItemOption } from '../types/database';

export interface CartOptionSelection {
  groupName: string;
  option: ItemOption;
}

export interface CartItem {
  id: string; // unique cart line ID
  item: MenuItem;
  quantity: number;
  selectedOptions: CartOptionSelection[];
  notes?: string;
  unitPrice: number;
  totalPrice: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (
    item: MenuItem,
    quantity: number,
    selectedOptions: CartOptionSelection[],
    notes?: string
  ) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  totalItemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  activeHutCode: string | null;
  setActiveHutCode: (code: string | null) => void;
  existingOrderId: string | null;
  setExistingOrderId: (orderId: string | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('bamboo_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeHutCode, setActiveHutCode] = useState<string | null>(null);
  const [existingOrderId, setExistingOrderId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('bamboo_cart', JSON.stringify(cart));
    } catch (e) {
      console.warn('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  const addToCart = (
    item: MenuItem,
    quantity: number,
    selectedOptions: CartOptionSelection[],
    notes?: string
  ) => {
    const optionsDelta = selectedOptions.reduce(
      (acc, curr) => acc + (curr.option.price_delta || 0),
      0
    );
    const unitPrice = item.price + optionsDelta;
    const totalPrice = unitPrice * Math.max(1, quantity);

    const lineId = `${item.id}-${selectedOptions
      .map((o) => o.option.id)
      .sort()
      .join('-')}-${notes || ''}`;

    setCart((prev) => {
      const existingIdx = prev.findIndex((i) => i.id === lineId);
      if (existingIdx !== -1) {
        const next = [...prev];
        const updatedQty = next[existingIdx].quantity + quantity;
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: updatedQty,
          totalPrice: unitPrice * updatedQty,
        };
        return next;
      }

      return [
        ...prev,
        {
          id: lineId,
          item,
          quantity: Math.max(1, quantity),
          selectedOptions,
          notes,
          unitPrice,
          totalPrice,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((ci) => {
          if (ci.id === cartItemId) {
            const newQty = ci.quantity + delta;
            if (newQty <= 0) return null;
            return {
              ...ci,
              quantity: newQty,
              totalPrice: ci.unitPrice * newQty,
            };
          }
          return ci;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((ci) => ci.id !== cartItemId));
  };

  const clearCart = () => {
    setCart([]);
    setExistingOrderId(null);
  };

  const totalItemCount = cart.reduce((acc, curr) => acc + curr.quantity, 0);
  const subtotal = cart.reduce((acc, curr) => acc + curr.totalPrice, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalItemCount,
        subtotal,
        isCartOpen,
        setIsCartOpen,
        activeHutCode,
        setActiveHutCode,
        existingOrderId,
        setExistingOrderId,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
