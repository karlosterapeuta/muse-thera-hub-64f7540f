import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { checkVersionAndCleanup, requestSafeUpdate, startVersionPolling } from './utils/versionManager'
import { toast } from 'sonner'

// Set initial theme
const theme = localStorage.getItem('theme') || 'dark';
document.documentElement.classList.add(theme);

// Version checks are non-destructive: clinical drafts, authentication and
// browser storage are never cleared as part of an application update.
checkVersionAndCleanup().then(() => {
  startVersionPolling();

  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(swUrl, registration) {
      console.log('[PWA] SW registrado:', swUrl);
      if (!registration) return;

      const checkForSwUpdate = () => {
        if (document.visibilityState === 'visible') {
          void registration.update();
        }
      };

      window.setInterval(checkForSwUpdate, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', checkForSwUpdate);
      window.addEventListener('focus', checkForSwUpdate);
    },
    onNeedRefresh() {
      console.log('[PWA] Nova versão disponível.');
      requestSafeUpdate(
        () => updateSW(),
        () => {
          toast('Nova versão disponível', {
            description: 'Salve o documento em edição antes de atualizar o MuseTera.',
            duration: Infinity,
            action: {
              label: 'Atualizar agora',
              onClick: () => updateSW(),
            },
          });
        },
      );
    },
    onOfflineReady() {
      console.log('[PWA] App pronto para uso offline');
    },
  });

  // Keep the push worker asset reachable; push handling remains in sw-push.js.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(async () => {
      try {
        const response = await fetch('/sw-push.js', { cache: 'no-store' });
        if (response.ok) console.log('[Push] Push handler disponível para o SW');
      } catch (error) {
        console.log('[Push] Não foi possível verificar o handler:', error);
      }
    });
  }

  createRoot(document.getElementById('root')!).render(
    <HelmetProvider>
      <App />
    </HelmetProvider>
  );
});
