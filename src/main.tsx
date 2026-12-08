import React from 'react';
import ReactDOM from 'react-dom/client';
import { createTheme, MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './styles.css';
import App from './App';
import AdminDiceAnimationTester from './AdminDiceAnimationTester';

const theme = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 6, dark: 5 },
  defaultRadius: 'md',
  fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
  headings: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
});

const root = ReactDOM.createRoot(document.getElementById('root')!);
const provider = (children: React.ReactNode) => <MantineProvider theme={theme} defaultColorScheme="dark">
  <Notifications position="top-center" autoClose={5_000} limit={1} />
  {children}
</MantineProvider>;

// The shared RiveFile owns native WASM resources. React's development-only StrictMode
// teardown/remount destroys that shared handle before the sibling canvases finish loading.
root.render(window.location.pathname.replace(/\/+$/, '') === '/dice-animation-tester'
  ? provider(<AdminDiceAnimationTester />)
  : provider(<App />));
