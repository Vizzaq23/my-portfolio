import { hydrateRoot } from 'react-dom/client';
import { App } from './App';
const root = document.getElementById('app')!;
hydrateRoot(root, <App start={Number(root.dataset.start)} />);
