import React from 'react';
import ReactDOM from 'react-dom/client';
import { createTheme, MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import './styles.css';
import App from './App';
import DiceAnimationTester from './DiceAnimationTester';

const theme = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 6, dark: 5 },
  defaultRadius: 'md',
  fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
  headings: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
});

const root = ReactDOM.createRoot(document.getElementById('root')!);
const provider = (children: React.ReactNode) => <MantineProvider theme={theme} defaultColorScheme="dark">{children}</MantineProvider>;

// The shared RiveFile owns native WASM resources. React's development-only StrictMode
// teardown/remount destroys that shared handle before the sibling canvases finish loading.
root.render(window.location.pathname === '/dice-animation-tester'
  ? provider(<DiceAnimationTester />)
  : <React.StrictMode>{provider(<App />)}</React.StrictMode>);
