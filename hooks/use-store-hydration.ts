import { useState, useEffect } from 'react';

/**
 * Custom hook to safely use Zustand stores with persist middleware in Next.js SSR.
 * It prevents hydration mismatches and ensures we don't read "empty" state 
 * before localStorage is hydrated into the store.
 */
export function useStoreHydration<T, F>(
    store: (callback: (state: T) => unknown) => unknown,
    callback: (state: T) => F
) {
    const result = store(callback) as F;
    const [data, setData] = useState<F>();

    useEffect(() => {
        setData(result);
    }, [result]);

    return data;
}
