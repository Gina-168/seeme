import { createContext, useContext, type ReactNode } from 'react';

interface MobileSearchViewportContextValue {
	setSearchViewportActive: (active: boolean) => void;
}

const MobileSearchViewportContext = createContext<MobileSearchViewportContextValue | null>(
	null,
);

export function MobileSearchViewportProvider({
	children,
	setSearchViewportActive,
}: {
	children: ReactNode;
	setSearchViewportActive: (active: boolean) => void;
}) {
	return (
		<MobileSearchViewportContext.Provider value={{ setSearchViewportActive }}>
			{children}
		</MobileSearchViewportContext.Provider>
	);
}

export function useMobileSearchViewport(): MobileSearchViewportContextValue {
	const ctx = useContext(MobileSearchViewportContext);
	if (!ctx) {
		return { setSearchViewportActive: () => undefined };
	}
	return ctx;
}
