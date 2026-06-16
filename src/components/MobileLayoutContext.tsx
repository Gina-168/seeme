import { createContext, useContext, type ReactNode } from 'react';

const MobileLayoutContext = createContext(false);

export function MobileLayoutProvider({
	value,
	children,
}: {
	value: boolean;
	children: ReactNode;
}) {
	return <MobileLayoutContext.Provider value={value}>{children}</MobileLayoutContext.Provider>;
}

export function useMobileLayoutContext(): boolean {
	return useContext(MobileLayoutContext);
}
