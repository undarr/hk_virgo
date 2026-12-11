import { createRoot } from 'react-dom/client';

const params = new URLSearchParams(window.location.search);
const root = createRoot(document.getElementById('root'));

if (params.get('embed') === '1') {
  import('./PreviewStage.jsx').then(({ default: PreviewStage }) => root.render(<PreviewStage params={params} />));
} else {
  import('./PreviewHarness.jsx').then(({ default: PreviewHarness }) => root.render(<PreviewHarness />));
}
