import { createContext } from 'react';

export { CloseContext };

// What closes the app where it is shown (a shell's task); `undefined` where nothing does (the explorer).
const CloseContext = createContext<(() => void) | undefined>(undefined);
