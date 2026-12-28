/* GameAccountValue Service Worker — offline + PWA install */
const CACHE = 'gav-landing-2026-50';
// Only the shell: other languages' homepages are NOT precached any more — on a
// phone that was ~1.5 MB of background download competing with the page.
const PRECACHE = [
  './', './404.html', './manifest.json',
  './favicon.png', './favicon.ico', './favicon-192.png', './apple-touch-icon.png',
  './assets/style.css', './assets/glass.css', './assets/glass.js', './assets/nav.js',
  './assets/calculators.js', './assets/fonts/inter-latin.woff2',
];

// Shown for a page that was never opened online. It used to be the English
// homepage under the other page's address, with broken styles and no prices.
const OFFLINE = {
 "en": [ "You're offline", "This page isn't saved on your device yet. Connect to the internet and try again." ],
 "ru": [ "Нет интернета", "Эта страница ещё не сохранена на устройстве. Подключитесь к сети и попробуйте снова." ],
 "es": [ "Sin conexión", "Esta página aún no está guardada en tu dispositivo. Conéctate a internet e inténtalo de nuevo." ],
 "pt": [ "Sem conexão", "Esta página ainda não está salva no seu dispositivo. Conecte-se à internet e tente de novo." ],
 "id": [ "Kamu sedang offline", "Halaman ini belum tersimpan di perangkatmu. Sambungkan ke internet lalu coba lagi." ],
 "tr": [ "Çevrimdışısın", "Bu sayfa henüz cihazına kaydedilmedi. İnternete bağlanıp tekrar dene." ],
 "ar": [ "لا يوجد اتصال بالإنترنت", "هذه الصفحة غير محفوظة على جهازك بعد. اتصل بالإنترنت وحاول مرة أخرى." ],
 "de": [ "Du bist offline", "Diese Seite ist noch nicht auf deinem Gerät gespeichert. Stell eine Internetverbindung her und versuch es noch einmal." ],
 "fr": [ "Vous êtes hors ligne", "Cette page n’est pas encore enregistrée sur votre appareil. Connectez-vous à internet et réessayez." ],
 "vi": [ "Bạn đang ngoại tuyến", "Trang này chưa được lưu trên thiết bị của bạn. Hãy kết nối internet và thử lại." ],
 "hi": [ "आप ऑफ़लाइन हैं", "यह पेज अभी आपके डिवाइस पर सेव नहीं है। इंटरनेट से कनेक्ट करके फिर कोशिश करें।" ],
 "it": [ "Sei offline", "Questa pagina non è ancora salvata sul tuo dispositivo. Connettiti a internet e riprova." ],
 "ja": [ "オフラインです", "このページはまだ端末に保存されていません。インターネットに接続して、もう一度お試しください。" ],
 "ko": [ "오프라인 상태입니다", "이 페이지는 아직 기기에 저장되지 않았습니다. 인터넷에 연결한 뒤 다시 시도해 주세요." ],
 "zh": [ "你已离线", "此页面尚未保存到你的设备。请连接网络后重试。" ],
 "pl": [ "Jesteś offline", "Ta strona nie jest jeszcze zapisana na Twoim urządzeniu. Połącz się z internetem i spróbuj ponownie." ],
 "th": [ "คุณออฟไลน์อยู่", "หน้านี้ยังไม่ได้บันทึกไว้ในอุปกรณ์ของคุณ เชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง" ],
 "tl": [ "Offline ka", "Hindi pa naka-save ang page na ito sa device mo. Kumonekta sa internet at subukan ulit." ],
 "sw": [ "Hauna mtandao", "Ukurasa huu bado haujahifadhiwa kwenye kifaa chako. Unganisha intaneti kisha ujaribu tena." ],
 "ms": [ "Anda di luar talian", "Halaman ini belum disimpan pada peranti anda. Sambung ke internet dan cuba lagi." ],
 "uz": [ "Internet yo‘q", "Bu sahifa hali qurilmangizga saqlanmagan. Internetga ulanib, qayta urinib ko‘ring." ],
 "kk": [ "Интернет жоқ", "Бұл бет құрылғыңызға әлі сақталмаған. Интернетке қосылып, қайталап көріңіз." ],
 "tk": [ "Internet ýok", "Bu sahypa entek enjamyňyzda saklanmady. Internete birigip, gaýtadan synanyşyň." ],
 "ky": [ "Интернет жок", "Бул барак түзмөгүңүзгө али сакталган эмес. Интернетке туташып, кайра аракет кылыңыз." ]
};
function offlinePage(url) {
  const seg = new URL(url).pathname.split('/')[1];
  const lang = Object.prototype.hasOwnProperty.call(OFFLINE, seg) ? seg : 'en';
  const [title, text] = OFFLINE[lang];
  return new Response('<!DOCTYPE html><html lang="' + lang + '"' + (lang === 'ar' ? ' dir="rtl"' : '') +
    '><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex"><title>' + title + ' – GameAccountValue</title>' +
    '<style>body{background:#0A0C14;color:#E2E8F0;font:18px/1.6 system-ui,sans-serif;display:grid;place-items:center;' +
    'min-height:90vh;margin:0;padding:24px;text-align:center}</style></head><body><main><h1>' + title +
    '</h1><p>' + text + '</p></main></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;

  // Referral redirects must reach the network on every visit, including after revocation.
  if (new URL(e.request.url).pathname.startsWith('/r/')) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          // stored without the query string: it is not needed offline
          const { origin, pathname } = new URL(e.request.url);
          caches.open(CACHE).then(c => c.put(origin + pathname, copy));
        }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true })
        .then(cached => cached || offlinePage(e.request.url)))
    );
    return;
  }

  // CSS/JS: network first, cache only as the offline fallback. Stale-while-
  // revalidate served the previous deploy's CSS with the new HTML on the first
  // visit after every update (shifted buttons, missing art). Images/fonts keep
  // cache-first-then-refresh since they never change under the same name.
  const isCode = /\.(css|js)(\?|$)/.test(e.request.url);
  if (isCode) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      // '?v=' versions of a precached file still match it when offline
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      });
      if (cached) {
        e.waitUntil(network.catch(() => {}));
        return cached;
      }
      return network.catch(() => caches.match('./404.html'));
    })
  );
});
