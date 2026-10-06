import { createContext } from 'react';
import type { Theme } from '../types';

export const ReaderThemeContext = createContext<Theme>('light');
