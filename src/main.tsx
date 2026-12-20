import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import App from './App.tsx';
import './index.css';
import './hx.css';

if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add('native-app');
  import('@capacitor/status-bar')
    .then(({StatusBar, Style}) => StatusBar.setStyle({style: Style.Dark}))
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
