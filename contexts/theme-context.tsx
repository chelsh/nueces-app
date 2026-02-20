import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme, ThemeColors } from '@/constants/colors';

interface ThemeContextType {
  isLightMode: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setLightMode: (isLight: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@theme_mode';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isLightMode, setIsLightMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme !== null) {
        setIsLightMode(savedTheme === 'light');
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveTheme = async (isLight: boolean) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, isLight ? 'light' : 'dark');
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  const toggleTheme = () => {
    const newMode = !isLightMode;
    setIsLightMode(newMode);
    saveTheme(newMode);
  };

  const setLightModeWithSave = (isLight: boolean) => {
    setIsLightMode(isLight);
    saveTheme(isLight);
  };

  const colors = isLightMode ? lightTheme : darkTheme;

  if (isLoading) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        isLightMode,
        colors,
        toggleTheme,
        setLightMode: setLightModeWithSave,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
