import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CakeProduct, CartItem } from '@/data/cakes';

const STORAGE_KEY = 'maison_creme_cart_v2';

interface StoredCartEntry {
    productId: string;
    quantity: number;
}

function loadInitialCart(catalog: CakeProduct[]): CartItem[] {
    if (typeof window === 'undefined') {
        return [];
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw) as StoredCartEntry[];
        if (!Array.isArray(parsed)) {
            return [];
        }

        const productMap = new Map(catalog.map((p) => [p.id, p]));
        return parsed
            .map((entry) => {
                const product = productMap.get(entry.productId);
                if (!product || entry.quantity <= 0) {
                    return null;
                }
                return { product, quantity: Math.floor(entry.quantity) };
            })
            .filter((item): item is CartItem => item !== null);
    } catch {
        return [];
    }
}

export function useCart(catalog: CakeProduct[]) {
    const [items, setItems] = useState<CartItem[]>(() =>
        loadInitialCart(catalog),
    );

    useEffect(() => {
        const productMap = new Map(catalog.map((p) => [p.id, p]));
        setItems((prev) =>
            prev
                .map((item) => {
                    const fresh = productMap.get(item.product.id);
                    return fresh
                        ? { product: fresh, quantity: item.quantity }
                        : null;
                })
                .filter((item): item is CartItem => item !== null),
        );
    }, [catalog]);

    useEffect(() => {
        try {
            const serialized: StoredCartEntry[] = items.map((item) => ({
                productId: item.product.id,
                quantity: item.quantity,
            }));
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(serialized),
            );
        } catch {
            // Ignore storage quota errors
        }
    }, [items]);

    const addItem = useCallback((product: CakeProduct, amount = 1) => {
        setItems((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                return prev.map((i) =>
                    i.product.id === product.id
                        ? { ...i, quantity: i.quantity + amount }
                        : i,
                );
            }
            return [...prev, { product, quantity: amount }];
        });
    }, []);

    const updateQuantity = useCallback(
        (productId: string, quantity: number) => {
            setItems((prev) => {
                if (quantity <= 0) {
                    return prev.filter((i) => i.product.id !== productId);
                }
                return prev.map((i) =>
                    i.product.id === productId ? { ...i, quantity } : i,
                );
            });
        },
        [],
    );

    const removeItem = useCallback((productId: string) => {
        setItems((prev) => prev.filter((i) => i.product.id !== productId));
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
    }, []);

    const totalItems = useMemo(
        () => items.reduce((sum, item) => sum + item.quantity, 0),
        [items],
    );

    const subtotal = useMemo(
        () =>
            items.reduce(
                (sum, item) => sum + item.product.price * item.quantity,
                0,
            ),
        [items],
    );

    const getItemQuantity = useCallback(
        (productId: string) =>
            items.find((i) => i.product.id === productId)?.quantity ?? 0,
        [items],
    );

    return {
        items,
        totalItems,
        subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getItemQuantity,
    };
}
