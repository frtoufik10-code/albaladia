// خدمة بسيطة باش يتقدر يتثبت التطبيق على الهاتف (PWA). كل الطلبات تروح للأنترنت مباشرة.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
