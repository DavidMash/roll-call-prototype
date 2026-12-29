import './components/infernoFire.css';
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

document.documentElement.dataset.build = import.meta.env.VITE_RELEASE_ID;
const root = ReactDOM.createRoot(document.getElementById('root')!);
const provider = (children: React.ReactNode) => <MantineProvider theme={theme} defaultColorScheme="dark">
  <Notifications position="top-center" autoClose={5_000} limit={1} />
  {children}
</MantineProvider>;

// The shared RiveFile owns native WASM resources. React's development-only StrictMode
// teardown/remount destroys that shared handle before the sibling canvases finish loading.
const route = window.location.pathname.replace(/\/+$/, '');
if (import.meta.env.DEV && route === '/identity-lab') {
  void import('./dev/identity/Identity').then(({ Identity }) => root.render(provider(<Identity/>)));
} else if (import.meta.env.DEV && route === '/camp-review') {
  void import('./dev/camp/review').then(m => m.campReview()).then(async repository => {
    const Eyes = new URLSearchParams(location.search).has('pixelArt')
      ? (await import('./dev/pixel/ReviewEyes')).ReviewEyes : null;
    root.render(provider(<>{Eyes && <Eyes />}<App reviewRepository={repository}/></>));
  });
} else if (import.meta.env.DEV && route === '/treasury-review') {
  void import('./dev/treasuryReview').then(m => m.treasuryReview()).then(repository =>
    root.render(provider(<App reviewRepository={repository}/>)));
} else if (import.meta.env.DEV && route === '/npc-progression') {
  const Inspector = React.lazy(() => import('./dev/NpcProgressionLab'));
  root.render(provider(<React.Suspense fallback={null}><Inspector /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/team-lab') {
  const Team = React.lazy(() => import('./dev/TeamLab'));
  root.render(provider(<React.Suspense fallback={null}><Team /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/favor-review') {
  const Review = React.lazy(() => import('./dev/FavorReview'));
  root.render(provider(<React.Suspense fallback={null}><Review /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/pixel-lab') {
  const Lab = React.lazy(() => import('./dev/pixel/Lab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/power-lab') {
  const Lab = React.lazy(() => import('./dev/powerLab/Lab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/hex-lab') {
  const Lab = React.lazy(() => import('./dev/hexLab/HexLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/battle-integration') {
  const Integration = React.lazy(() => import('./dev/BattleIntegration'));
  root.render(provider(<React.Suspense fallback={null}><Integration /></React.Suspense>));
} else if (import.meta.env.DEV && (route === '/battle-lab' || route === '/battle-preview')) {
  const Lab = React.lazy(() => import('./dev/BattleLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/score-preview') {
  const Preview = React.lazy(() => import('./dev/ScorePreview'));
  root.render(provider(<React.Suspense fallback={null}><Preview /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/inferno-lab') {
  const Lab=React.lazy(()=>import('./dev/inferno/InfernoLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab/></React.Suspense>));
} else if (import.meta.env.DEV && route === '/merchant-lab') {
  const Lab=React.lazy(()=>import('./dev/merchant/MerchantLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab/></React.Suspense>));
} else if (import.meta.env.DEV && route === '/merchant-preview') {
  const MerchantPreview = React.lazy(() => import('./dev/merchant/MerchantPreview'));
  root.render(provider(<React.Suspense fallback={null}><MerchantPreview /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/camp-lab') {
  const Lab = React.lazy(() => import('./dev/camp/CampLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/conquest-lab') {
  const Lab = React.lazy(() => import('./dev/ConquestLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/map-lab') {
  const Lab = React.lazy(() => import('./dev/WorldMapLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/contraband') {
  const Review = React.lazy(() => import('./dev/CartelReview'));
  root.render(provider(<React.Suspense fallback={null}><Review /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/guardian') {
  const Review = React.lazy(() => import('./dev/GuardianReview'));
  root.render(provider(<React.Suspense fallback={null}><Review /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/kingdom-lab') {
  const KingdomLab = React.lazy(() => import('./dev/kingdoms/KingdomLab'));
  root.render(provider(<React.Suspense fallback={null}><KingdomLab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/character-gallery') {
  const CharacterGallery = React.lazy(() => import('./dev/characters/CharacterGallery'));
  root.render(provider(<React.Suspense fallback={null}><CharacterGallery /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/contraband-dice') {
  const Lab = React.lazy(() => import('./dev/ContrabandLab'));
  root.render(provider(<React.Suspense fallback={null}><Lab /></React.Suspense>));
} else if (import.meta.env.DEV && route === '/cargo-dice') {
  const Tester = React.lazy(() => import('./DiceAnimationTester'));
  root.render(provider(<React.Suspense fallback={null}><Tester startingDice={() => [
    { editorId: 1, effects: [{ type: 'liveCargo', level: 1 }] },
    { editorId: 2, effects: [{ type: 'heavyCargo', level: 2 }] },
    { editorId: 3, effects: [{ type: 'fragileCargo', level: 20 }, { type: 'clockwork', level: 1 }] },
    { editorId: 4, effects: [{ type: 'liveCargo', level: 1 }, { type: 'heavyCargo', level: 1 }, { type: 'fragileCargo', level: 1 }] },
  ]}/></React.Suspense>));
} else if (import.meta.env.DEV && route === '/quest-lab') {
  const QuestLab = React.lazy(() => import('./dev/characters/QuestLab'));
  root.render(provider(<React.Suspense fallback={null}><QuestLab /></React.Suspense>));
} else {
  root.render(provider(route === '/dice-animation-tester' ? <AdminDiceAnimationTester /> : <App />));
}
