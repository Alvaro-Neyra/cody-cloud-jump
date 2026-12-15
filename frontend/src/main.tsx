import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-700.css';
import App from './App';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el contenedor del juego.');
createRoot(root).render(<App />);
