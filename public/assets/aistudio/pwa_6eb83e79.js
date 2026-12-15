/* تسجيل التطبيق خارج بيئات المعاينة فقط، مع تحديث آمن للنسخة المثبتة. */
(function () {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;

  var host = location.hostname.toLowerCase();
  var previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
  var isPreview =
    ((/\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) && previewLabel.test(host.split('.')[0])) ||
      /^project--.+-dev\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) ||
      host === 'lovableproject.com' || host.endsWith('.lovableproject.com') ||
      host === 'lovableproject-dev.com' || host.endsWith('.lovableproject-dev.com') ||
      host === 'beta.lovable.dev' || host.endsWith('.beta.lovable.dev'));
  var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  var isIframe = window.self !== window.top;
  var disabled = new URLSearchParams(location.search).get('sw') === 'off';
  var refused = isPreview || isLocal || isIframe || disabled;

  function matchingRegistrations() {
    return navigator.serviceWorker.getRegistrations().then(function (registrations) {
      return registrations.filter(function (registration) {
        var worker = registration.active || registration.waiting || registration.installing;
        return worker && /\/sw\.js$/.test(worker.scriptURL);
      });
    });
  }

  if (refused) {
    matchingRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) { registration.unregister().catch(function () {}); });
    }).catch(function () {});
    return;
  }

  var refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (refreshing) return;
    refreshing = true;
    location.reload();
  });

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (registration) {
      registration.update().catch(function () {});
      registration.addEventListener('updatefound', function () {
        var worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
    }).catch(function () {});
  });
})();
