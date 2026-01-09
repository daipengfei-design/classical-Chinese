import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type DisplayMode = 'traditional' | 'simplified';

interface DisplayContextType {
  mode: DisplayMode;
  toggleMode: () => void;
  setMode: (mode: DisplayMode) => void;
}

const DisplayContext = createContext<DisplayContextType | undefined>(undefined);

export const DisplayProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 从 localStorage 加载用户偏好，默认为 'traditional' (繁体)
  const [mode, setModeState] = useState<DisplayMode>(() => {
    const saved = localStorage.getItem('display_mode');
    return (saved as DisplayMode) || 'traditional';
  });

  const setMode = (newMode: DisplayMode) => {
    setModeState(newMode);
    localStorage.setItem('display_mode', newMode);
  };

  const toggleMode = () => {
    setMode(mode === 'traditional' ? 'simplified' : 'traditional');
  };

  return (
    <DisplayContext.Provider value={{ mode, toggleMode, setMode }}>
      {children}
    </DisplayContext.Provider>
  );
};

export const useDisplay = () => {
  const context = useContext(DisplayContext);
  if (context === undefined) {
    throw new Error('useDisplay must be used within a DisplayProvider');
  }
  return context;
};
