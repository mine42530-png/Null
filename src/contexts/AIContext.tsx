import React, { createContext, useContext, useState } from 'react';

export type AIAppType = 'none' | 'assistant' | 'dictation';

interface AIContextProps {
  activeType: AIAppType;
  setActiveType: (type: AIAppType) => void;
}

const AIContext = createContext<AIContextProps>({
  activeType: 'none',
  setActiveType: () => {},
});

export const AIProvider = ({ children }: { children: React.ReactNode }) => {
  const [activeType, setActiveType] = useState<AIAppType>('none');
  return (
    <AIContext.Provider value={{ activeType, setActiveType }}>
      {children}
    </AIContext.Provider>
  );
};

export const useAIContext = () => useContext(AIContext);
