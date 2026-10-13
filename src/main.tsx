import { render } from 'preact';
import './pwa/fonts.css';
import './ui/theme.css';
import { initPwa } from './pwa/register';
import { App } from './app/App';

initPwa();
render(<App />, document.getElementById('app')!);
