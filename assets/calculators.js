(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LANG = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
  if (["en", "ru", "id", "pt", "es", "fr", "ar", "de", "tr", "vi", "hi", "it", "ja", "ko", "zh", "pl", "th", "ms", "uz", "kk", "ky", "tk", "tl", "sw"].indexOf(LANG) === -1) LANG = "en";

  function lerp(t, a, b) { return a + (b - a) * t; }

  function norm(v, min, max) {
    if (max === min) return 0;
    var t = (v - min) / (max - min);
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  // brackets: array of [low, high] anchor points spaced evenly across the 0..1 score.
  // These anchor values are copied verbatim from each page's own published price table —
  // the slider only interpolates between real, already-cited numbers, it never invents new ones.
  function interpBrackets(score, brackets) {
    var n = brackets.length;
    var scaled = score * (n - 1);
    var i = Math.min(Math.floor(scaled), n - 2);
    var t = scaled - i;
    var lo = lerp(t, brackets[i][0], brackets[i + 1][0]);
    var hi = lerp(t, brackets[i][1], brackets[i + 1][1]);
    return [lo, hi];
  }

  // Money in the page language's format, matching the page text: local separators (CLDR via Intl) for the
  // languages localised on the site; "$" after the amount for de/fr/it/pl (NBSP) and ar, before it elsewhere.
  var PAGE_LANG = (document.documentElement.lang || "en").toLowerCase().slice(0, 2);
  var NUM_LOCALE = /^(tr|de|es|it|id|pt|vi|fr|ru|kk|ky|uz|pl|tk)$/.test(PAGE_LANG) ? PAGE_LANG : "en-US";
  var USD_AFTER = { de: "\u00a0$", fr: "\u00a0$", it: "\u00a0$", pl: "\u00a0$", ar: "$" };
  function formatMoney(n) {
    var v, dec = 0;
    if (n < 10) { v = Math.round(n * 100) / 100; dec = v % 1 ? 2 : 0; }
    else if (n < 1000) v = Math.round(n);
    else v = n < 10000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100;
    var s;
    try { s = v.toLocaleString(NUM_LOCALE, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { s = v.toFixed(dec); }
    return USD_AFTER[PAGE_LANG] ? s + USD_AFTER[PAGE_LANG] : "$" + s;
  }

  // --- i18n --------------------------------------------------------------
  // Only UI text is localized here. All scoring/pricing math below is
  // language-independent and identical across all 24 languages.
  var STR = {
    en: {
      sliders: {
        "brawl-stars": { trophies: "Trophies (cups)", maxed: "Power Level 11 brawlers" },
        "clash-of-clans": { th: "Town Hall level" },
        "clash-royale": { kt: "King Tower level", maxed: "Max-level cards" },
        "free-fire": { rank: "Rank", bundles: "Rare bundles/pets" },
        "genshin-impact": { fivestars: "5★ characters", c6: "5★ characters at C6" },
        "mobile-legends": { skins: "Total skins", rank: "Rank" },
        "fortnite": { skins: "Total skins", ogItems: "Rare OG items" },
        "minecraft": { type: "Account type" },
        "roblox": { age: "Account age", robux: "Robux balance", limiteds: "Common Limited items (not named rares)" }
      },
      select: { "clash-of-clans": { label: "Upgrade type", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Count up to 20 distinct 5★ characters in total and, of those, how many are at C6. Do not count 4★ characters. Weapon refinements (R5) are outside this model.", "clash-royale": "This model covers King Tower levels 9–15 and 0–40 max-level cards only. KT16 or 41+ max-level cards are outside its range; do not enter lower values as a substitute."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "year" : "years"); },
      minecraftTypes: ["Regular account", "MVP+/Hypixel, rare cape", "Minecon cape holder", "2-char name (alphanumeric)"],
      checkboxHeading: "Named rare items (optional):",
      copiedFallback: "Copied!",
      gamepad: { up: "Previous field", down: "Next field", left: "Decrease", right: "Increase", a: "Reset all fields", b: "Share result", resetCaption: "RESET", shareCaption: "SHARE" }
    },
    ru: {
      sliders: {
        "brawl-stars": { trophies: "Трофеи (кубки)", maxed: "Бойцы Power Level 11" },
        "clash-of-clans": { th: "Уровень Ратуши (Town Hall)" },
        "clash-royale": { kt: "Уровень King Tower", maxed: "Карт максимального уровня" },
        "free-fire": { rank: "Ранг", bundles: "Редких бандлов/питомцев" },
        "genshin-impact": { fivestars: "5★ персонажей", c6: "5★ персонажей с C6" },
        "mobile-legends": { skins: "Всего скинов", rank: "Ранг" },
        "fortnite": { skins: "Всего скинов", ogItems: "Редких OG-предметов" },
        "minecraft": { type: "Тип аккаунта" },
        "roblox": { age: "Возраст аккаунта", robux: "Баланс Robux", limiteds: "Обычных Limited-предметов (не именных редких)" }
      },
      select: { "clash-of-clans": { label: "Тип прокачки", options: [["full", "Full Max"], ["standard", "Стандартный"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Укажите общее число разных 5★ персонажей (до 20), а затем сколько из них имеют C6. Не учитывайте 4★ персонажей. Пробуждение оружия (R5) в этой модели не учитывается.", "clash-royale": "Модель охватывает только уровни King Tower 9–15 и 0–40 карт максимального уровня. KT16 или 41+ таких карт выходят за её пределы; не вводите заниженные значения вместо реальных."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "год" : (v >= 2 && v <= 4 ? "года" : "лет")); },
      minecraftTypes: ["Обычный аккаунт", "MVP+/Hypixel, редкий скин плаща", "Держатель плаща Minecon", "2-симв. ник (алфавитно-цифровой)"],
      checkboxHeading: "Именные редкие предметы (опционально):",
      copiedFallback: "Скопировано!",
      gamepad: { up: "Предыдущее поле", down: "Следующее поле", left: "Уменьшить", right: "Увеличить", a: "Сбросить всё", b: "Поделиться результатом", resetCaption: "СБРОС", shareCaption: "ПОДЕЛИТЬСЯ" }
    },
    id: {
      sliders: {
        "brawl-stars": { trophies: "Trofi (cup)", maxed: "Brawler Power Level 11" },
        "clash-of-clans": { th: "Level Town Hall" },
        "clash-royale": { kt: "Level King Tower", maxed: "Kartu level maksimum" },
        "free-fire": { rank: "Rank", bundles: "Bundle/pet langka" },
        "genshin-impact": { fivestars: "Karakter 5★", c6: "Karakter 5★ dengan C6" },
        "mobile-legends": { skins: "Total skin", rank: "Rank" },
        "fortnite": { skins: "Total skin", ogItems: "Item OG langka" },
        "minecraft": { type: "Jenis akun" },
        "roblox": { age: "Usia akun", robux: "Saldo Robux", limiteds: "Item Limited biasa (bukan yang langka bernama)" }
      },
      select: { "clash-of-clans": { label: "Jenis upgrade", options: [["full", "Full Max"], ["standard", "Standar"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Masukkan jumlah karakter 5★ yang berbeda (maksimal 20), lalu berapa di antaranya yang mencapai C6. Jangan hitung karakter 4★. Refinement senjata (R5) tidak dihitung dalam model ini.", "clash-royale": "Model ini hanya mencakup level King Tower 9–15 dan 0–40 kartu level maksimum. KT16 atau 41+ kartu level maksimum di luar cakupan; jangan menggantinya dengan angka yang lebih rendah."},
      ageUnit: function (v) { return v + " tahun"; },
      minecraftTypes: ["Akun biasa", "MVP+/Hypixel, cape langka", "Pemilik cape Minecon", "Nama 2 karakter (alfanumerik)"],
      checkboxHeading: "Item langka bernama (opsional):",
      copiedFallback: "Disalin!",
      gamepad: { up: "Kolom sebelumnya", down: "Kolom berikutnya", left: "Kurangi", right: "Tambah", a: "Reset semua", b: "Bagikan hasil", resetCaption: "RESET", shareCaption: "BAGIKAN" }
    },
    pt: {
      sliders: {
        "brawl-stars": { trophies: "Troféus (copas)", maxed: "Brawlers Power Level 11" },
        "clash-of-clans": { th: "Nível do Town Hall" },
        "clash-royale": { kt: "Nível da King Tower", maxed: "Cartas no nível máximo" },
        "free-fire": { rank: "Rank", bundles: "Bundles/pets raros" },
        "genshin-impact": { fivestars: "Personagens 5★", c6: "Personagens 5★ com C6" },
        "mobile-legends": { skins: "Total de skins", rank: "Rank" },
        "fortnite": { skins: "Total de skins", ogItems: "Itens OG raros" },
        "minecraft": { type: "Tipo de conta" },
        "roblox": { age: "Idade da conta", robux: "Saldo de Robux", limiteds: "Itens Limited comuns (não os raros nomeados)" }
      },
      select: { "clash-of-clans": { label: "Tipo de evolução", options: [["full", "Full Max"], ["standard", "Padrão"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Conte até 20 personagens 5★ distintos no total e, dentre eles, quantos estão no C6. Não conte personagens 4★. Refinamentos de armas (R5) não entram neste modelo.", "clash-royale": "Este modelo abrange apenas os níveis 9–15 da King Tower e 0–40 cartas no nível máximo. KT16 ou 41+ cartas no nível máximo ficam fora do intervalo; não use valores menores como substitutos."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "ano" : "anos"); },
      minecraftTypes: ["Conta comum", "MVP+/Hypixel, cape raro", "Dono de cape Minecon", "Nick de 2 caracteres (alfanumérico)"],
      checkboxHeading: "Itens raros nomeados (opcional):",
      copiedFallback: "Copiado!",
      gamepad: { up: "Campo anterior", down: "Próximo campo", left: "Diminuir", right: "Aumentar", a: "Reiniciar tudo", b: "Compartilhar resultado", resetCaption: "REINICIAR", shareCaption: "COMPARTILHAR" }
    },
    es: {
      sliders: {
        "brawl-stars": { trophies: "Trofeos (copas)", maxed: "Brawlers Power Level 11" },
        "clash-of-clans": { th: "Nivel del Ayuntamiento (Town Hall)" },
        "clash-royale": { kt: "Nivel de la King Tower", maxed: "Cartas al nivel máximo" },
        "free-fire": { rank: "Rango", bundles: "Bundles/mascotas raras" },
        "genshin-impact": { fivestars: "Personajes 5★", c6: "Personajes 5★ con C6" },
        "mobile-legends": { skins: "Total de skins", rank: "Rango" },
        "fortnite": { skins: "Total de skins", ogItems: "Objetos OG raros" },
        "minecraft": { type: "Tipo de cuenta" },
        "roblox": { age: "Antigüedad de la cuenta", robux: "Saldo de Robux", limiteds: "Objetos Limited comunes (no los raros con nombre)" }
      },
      select: { "clash-of-clans": { label: "Tipo de mejora", options: [["full", "Full Max"], ["standard", "Estándar"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Cuenta hasta 20 personajes 5★ distintos en total y cuántos de ellos tienen C6. No cuentes personajes 4★. Los refinamientos de armas (R5) quedan fuera de este modelo.", "clash-royale": "Este modelo solo abarca los niveles 9–15 de la King Tower y 0–40 cartas al nivel máximo. KT16 o 41+ cartas al nivel máximo quedan fuera del rango; no los sustituyas por valores inferiores."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "año" : "años"); },
      minecraftTypes: ["Cuenta normal", "MVP+/Hypixel, capa rara", "Poseedor de la capa Minecon", "Nick de 2 caracteres (alfanumérico)"],
      checkboxHeading: "Objetos raros con nombre (opcional):",
      copiedFallback: "¡Copiado!",
      gamepad: { up: "Campo anterior", down: "Campo siguiente", left: "Disminuir", right: "Aumentar", a: "Reiniciar todo", b: "Compartir resultado", resetCaption: "REINICIAR", shareCaption: "COMPARTIR" }
    },
    fr: {
      sliders: {
        "brawl-stars": { trophies: "Trophées (coupes)", maxed: "Brawlers Power Level 11" },
        "clash-of-clans": { th: "Niveau de l'Hôtel de Ville" },
        "clash-royale": { kt: "Niveau de la King Tower", maxed: "Cartes au niveau maximum" },
        "free-fire": { rank: "Rang", bundles: "Bundles/familiers rares" },
        "genshin-impact": { fivestars: "Personnages 5★", c6: "Personnages 5★ en C6" },
        "mobile-legends": { skins: "Total de skins", rank: "Rang" },
        "fortnite": { skins: "Total de skins", ogItems: "Objets OG rares" },
        "minecraft": { type: "Type de compte" },
        "roblox": { age: "Ancienneté du compte", robux: "Solde de Robux", limiteds: "Objets Limited courants (pas les rares nommés)" }
      },
      select: { "clash-of-clans": { label: "Type de progression", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Comptez jusqu’à 20 personnages 5★ différents au total, puis combien d’entre eux sont en C6. Ne comptez pas les personnages 4★. Le raffinement des armes (R5) n’est pas pris en compte.", "clash-royale": "Ce modèle couvre uniquement les niveaux 9–15 de la King Tower et 0–40 cartes au niveau maximum. KT16 ou 41+ cartes au niveau maximum sont hors plage ; ne saisissez pas de valeurs inférieures à la place."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "an" : "ans"); },
      minecraftTypes: ["Compte standard", "MVP+/Hypixel, cape rare", "Détenteur de la cape Minecon", "Pseudo à 2 caractères (alphanumérique)"],
      checkboxHeading: "Objets rares nommés (facultatif) :",
      copiedFallback: "Copié !",
      gamepad: { up: "Champ précédent", down: "Champ suivant", left: "Diminuer", right: "Augmenter", a: "Tout réinitialiser", b: "Partager le résultat", resetCaption: "RESET", shareCaption: "PARTAGER" }
    },
    ar: {
      sliders: {
        "brawl-stars": { trophies: "الكؤوس", maxed: "مقاتلون بمستوى قوة 11" },
        "clash-of-clans": { th: "مستوى قاعة البلدة" },
        "clash-royale": { kt: "مستوى برج الملك", maxed: "بطاقات بأقصى مستوى" },
        "free-fire": { rank: "الرتبة", bundles: "حزم/رفقاء نادرة" },
        "genshin-impact": { fivestars: "شخصيات 5 نجوم", c6: "شخصيات 5 نجوم بمستوى C6" },
        "mobile-legends": { skins: "إجمالي الأزياء", rank: "الرتبة" },
        "fortnite": { skins: "إجمالي الأزياء", ogItems: "عناصر OG نادرة" },
        "minecraft": { type: "نوع الحساب" },
        "roblox": { age: "عمر الحساب", robux: "رصيد Robux", limiteds: "عناصر Limited عادية (ليست النادرة المسماة)" }
      },
      select: { "clash-of-clans": { label: "نوع الترقية", options: [["full", "Full Max"], ["standard", "قياسي"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "احسب العدد الإجمالي للشخصيات المختلفة من فئة 5 نجوم حتى 20 شخصية، ثم عدد الشخصيات منها التي بلغت C6. لا تحسب شخصيات 4 نجوم. لا يشمل هذا النموذج تحسين الأسلحة (R5).", "clash-royale": "يغطي هذا النموذج مستويات برج الملك 9–15 و0–40 بطاقة بأقصى مستوى فقط. تقع KT16 أو 41+ بطاقة بأقصى مستوى خارج نطاقه؛ لا تُدخل قيماً أقل بدلاً منها."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "سنة" : "سنوات"); },
      minecraftTypes: ["حساب عادي", "MVP+/Hypixel، عباءة نادرة", "حامل عباءة Minecon", "اسم من حرفين (أرقام وحروف)"],
      checkboxHeading: "عناصر نادرة مسماة (اختياري):",
      copiedFallback: "تم النسخ!",
      gamepad: { up: "الحقل السابق", down: "الحقل التالي", left: "إنقاص", right: "زيادة", a: "إعادة تعيين الكل", b: "مشاركة النتيجة", resetCaption: "إعادة", shareCaption: "مشاركة" }
    },
    de: {
      sliders: {
        "brawl-stars": { trophies: "Trophäen (Pokale)", maxed: "Brawler mit Power Level 11" },
        "clash-of-clans": { th: "Rathaus-Level (Town Hall)" },
        "clash-royale": { kt: "King-Tower-Level", maxed: "Karten auf Höchststufe" },
        "free-fire": { rank: "Rang", bundles: "Seltene Bundles/Begleiter" },
        "genshin-impact": { fivestars: "5★-Charaktere", c6: "5★-Charaktere mit C6" },
        "mobile-legends": { skins: "Skins insgesamt", rank: "Rang" },
        "fortnite": { skins: "Skins insgesamt", ogItems: "Seltene OG-Items" },
        "minecraft": { type: "Kontotyp" },
        "roblox": { age: "Kontoalter", robux: "Robux-Guthaben", limiteds: "Gewöhnliche Limited-Items (nicht die namhaften seltenen)" }
      },
      select: { "clash-of-clans": { label: "Ausbaustatus", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Zähle insgesamt bis zu 20 verschiedene 5★-Charaktere und davon die mit C6. Zähle keine 4★-Charaktere mit. Waffenverfeinerungen (R5) werden in diesem Modell nicht berücksichtigt.", "clash-royale": "Dieses Modell deckt nur King-Tower-Level 9–15 und 0–40 Karten auf Höchststufe ab. KT16 oder 41+ Karten auf Höchststufe liegen außerhalb des Bereichs; gib keinen niedrigeren Ersatzwert ein."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "Jahr" : "Jahre"); },
      minecraftTypes: ["Normaler Account", "MVP+/Hypixel, seltener Cape", "Minecon-Cape-Besitzer", "2-Zeichen-Name (alphanumerisch)"],
      checkboxHeading: "Namhafte seltene Items (optional):",
      copiedFallback: "Kopiert!",
      gamepad: { up: "Vorheriges Feld", down: "Nächstes Feld", left: "Verringern", right: "Erhöhen", a: "Alles zurücksetzen", b: "Ergebnis teilen", resetCaption: "RESET", shareCaption: "TEILEN" }
    },
    tr: {
      sliders: {
        "brawl-stars": { trophies: "Kupa", maxed: "Power Level 11 karakterler" },
        "clash-of-clans": { th: "Köy Merkezi (Town Hall) seviyesi" },
        "clash-royale": { kt: "Kral Kulesi seviyesi", maxed: "Maksimum seviye kartlar" },
        "free-fire": { rank: "Rütbe", bundles: "Nadir bundle/evcil hayvanlar" },
        "genshin-impact": { fivestars: "5★ karakter", c6: "C6 olan 5★ karakterler" },
        "mobile-legends": { skins: "Toplam skin", rank: "Rütbe" },
        "fortnite": { skins: "Toplam skin", ogItems: "Nadir OG eşyalar" },
        "minecraft": { type: "Hesap türü" },
        "roblox": { age: "Hesap yaşı", robux: "Robux bakiyesi", limiteds: "Sıradan Limited eşyalar (isimli nadirler değil)" }
      },
      select: { "clash-of-clans": { label: "Yükseltme türü", options: [["full", "Full Max"], ["standard", "Standart"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Toplamda en fazla 20 farklı 5★ karakteri ve bunlardan kaçının C6 olduğunu say. 4★ karakterleri dahil etme. Silah arıtma seviyeleri (R5) bu modelin dışında.", "clash-royale": "Bu model yalnızca Kral Kulesi seviye 9–15 ve maksimum seviyedeki 0–40 kartı kapsar. KT16 veya 41+ maksimum seviye kart kapsam dışıdır; bunların yerine daha düşük değerler girme."},
      ageUnit: function (v) { return v + " yıl"; },
      minecraftTypes: ["Normal hesap", "MVP+/Hypixel, nadir pelerin", "Minecon pelerini sahibi", "2 karakterli isim (alfanümerik)"],
      checkboxHeading: "İsimli nadir eşyalar (opsiyonel):",
      copiedFallback: "Kopyalandı!",
      gamepad: { up: "Önceki alan", down: "Sonraki alan", left: "Azalt", right: "Artır", a: "Tümünü sıfırla", b: "Sonucu paylaş", resetCaption: "SIFIRLA", shareCaption: "PAYLAŞ" }
    },
    vi: {
      sliders: {
        "brawl-stars": { trophies: "Cúp", maxed: "Tướng Power Level 11" },
        "clash-of-clans": { th: "Cấp Trụ sở chính (Town Hall)" },
        "clash-royale": { kt: "Cấp King Tower", maxed: "Thẻ cấp tối đa" },
        "free-fire": { rank: "Rank", bundles: "Bundle/thú cưng hiếm" },
        "genshin-impact": { fivestars: "Nhân vật 5★", c6: "Nhân vật 5★ đạt C6" },
        "mobile-legends": { skins: "Tổng số skin", rank: "Rank" },
        "fortnite": { skins: "Tổng số skin", ogItems: "Vật phẩm OG hiếm" },
        "minecraft": { type: "Loại acc" },
        "roblox": { age: "Tuổi acc", robux: "Số dư Robux", limiteds: "Vật phẩm Limited thường (không phải hàng hiếm có tên)" }
      },
      select: { "clash-of-clans": { label: "Loại nâng cấp", options: [["full", "Full Max"], ["standard", "Tiêu chuẩn"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Đếm tối đa 20 nhân vật 5★ khác nhau và trong số đó có bao nhiêu nhân vật đạt C6. Không tính nhân vật 4★. Mô hình này không tính Tinh Luyện vũ khí (R5).", "clash-royale": "Mô hình này chỉ áp dụng cho King Tower cấp 9–15 và 0–40 thẻ cấp tối đa. KT16 hoặc 41+ thẻ cấp tối đa nằm ngoài phạm vi; đừng nhập giá trị thấp hơn để thay thế."},
      ageUnit: function (v) { return v + " năm"; },
      minecraftTypes: ["Acc thường", "MVP+/Hypixel, cape hiếm", "Sở hữu cape Minecon", "Tên 2 ký tự (chữ+số)"],
      checkboxHeading: "Vật phẩm hiếm có tên (tùy chọn):",
      copiedFallback: "Đã sao chép!",
      gamepad: { up: "Trường trước", down: "Trường tiếp theo", left: "Giảm", right: "Tăng", a: "Đặt lại tất cả", b: "Chia sẻ kết quả", resetCaption: "RESET", shareCaption: "CHIA SẺ" }
    },
    hi: {
      sliders: {
        "brawl-stars": { trophies: "ट्रॉफ़ी", maxed: "Power Level 11 ब्रॉलर" },
        "clash-of-clans": { th: "Town Hall लेवल" },
        "clash-royale": { kt: "King Tower लेवल", maxed: "मैक्स-लेवल कार्ड्स" },
        "free-fire": { rank: "रैंक", bundles: "रेयर बंडल/पेट्स" },
        "genshin-impact": { fivestars: "5★ करैक्टर", c6: "C6 वाले 5★ कैरेक्टर" },
        "mobile-legends": { skins: "कुल स्किन्स", rank: "रैंक" },
        "fortnite": { skins: "कुल स्किन्स", ogItems: "रेयर OG आइटम्स" },
        "minecraft": { type: "अकाउंट टाइप" },
        "roblox": { age: "अकाउंट की उम्र", robux: "Robux बैलेंस", limiteds: "आम Limited आइटम्स (नामी रेयर नहीं)" }
      },
      select: { "clash-of-clans": { label: "अपग्रेड टाइप", options: [["full", "Full Max"], ["standard", "स्टैंडर्ड"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "कुल अधिकतम 20 अलग-अलग 5★ कैरेक्टर गिनें और उनमें से कितने C6 हैं, यह बताएं। 4★ कैरेक्टर न गिनें। इस मॉडल में हथियारों के रिफ़ाइनमेंट (R5) शामिल नहीं हैं।", "clash-royale": "यह मॉडल सिर्फ़ King Tower लेवल 9–15 और मैक्स-लेवल कार्ड्स 0–40 तक के लिए है। KT16 या 41+ मैक्स-लेवल कार्ड्स इसके दायरे से बाहर हैं; उनकी जगह कम संख्या न डालें।"},
      ageUnit: function (v) { return v + " साल"; },
      minecraftTypes: ["रेगुलर अकाउंट", "MVP+/Hypixel, रेयर केप", "Minecon केप होल्डर", "2-कैरेक्टर नाम (अल्फ़ान्यूमेरिक)"],
      checkboxHeading: "नामी रेयर आइटम्स (ऑप्शनल):",
      copiedFallback: "कॉपी हो गया!",
      gamepad: { up: "पिछला फ़ील्ड", down: "अगला फ़ील्ड", left: "घटाएं", right: "बढ़ाएं", a: "सब रीसेट करें", b: "रिज़ल्ट शेयर करें", resetCaption: "रीसेट", shareCaption: "शेयर" }
    },
    it: {
      sliders: {
        "brawl-stars": { trophies: "Trofei (coppe)", maxed: "Brawler Power Level 11" },
        "clash-of-clans": { th: "Livello Municipio (Town Hall)" },
        "clash-royale": { kt: "Livello King Tower", maxed: "Carte al livello massimo" },
        "free-fire": { rank: "Rango", bundles: "Bundle/pet rari" },
        "genshin-impact": { fivestars: "Personaggi 5★", c6: "Personaggi 5★ con C6" },
        "mobile-legends": { skins: "Skin totali", rank: "Rango" },
        "fortnite": { skins: "Skin totali", ogItems: "Oggetti OG rari" },
        "minecraft": { type: "Tipo di account" },
        "roblox": { age: "Anzianità dell'account", robux: "Saldo Robux", limiteds: "Oggetti Limited comuni (non i rari con nome)" }
      },
      select: { "clash-of-clans": { label: "Tipo di potenziamento", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Conta fino a 20 personaggi 5★ distinti in totale e quanti di loro sono C6. Non contare i personaggi 4★. Il modello non considera i raffinamenti delle armi (R5).", "clash-royale": "Questo modello copre soltanto i livelli 9–15 della King Tower e 0–40 carte al livello massimo. KT16 o 41+ carte al livello massimo sono fuori intervallo; non inserire valori inferiori al loro posto."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "anno" : "anni"); },
      minecraftTypes: ["Account normale", "MVP+/Hypixel, cape raro", "Possessore cape Minecon", "Nome 2 caratteri (alfanumerico)"],
      checkboxHeading: "Oggetti rari con nome (opzionale):",
      copiedFallback: "Copiato!",
      gamepad: { up: "Campo precedente", down: "Campo successivo", left: "Diminuisci", right: "Aumenta", a: "Reimposta tutto", b: "Condividi risultato", resetCaption: "RESET", shareCaption: "CONDIVIDI" }
    },
    ja: {
      sliders: {
        "brawl-stars": { trophies: "トロフィー", maxed: "Power Level 11のブロウラー" },
        "clash-of-clans": { th: "タウンホールレベル" },
        "clash-royale": { kt: "キングタワーレベル", maxed: "最大レベルのカード" },
        "free-fire": { rank: "ランク", bundles: "レアなバンドル/ペット" },
        "genshin-impact": { fivestars: "★5キャラクター", c6: "完凸（C6）の★5キャラクター" },
        "mobile-legends": { skins: "スキン総数", rank: "ランク" },
        "fortnite": { skins: "スキン総数", ogItems: "レアなOGアイテム" },
        "minecraft": { type: "アカウントタイプ" },
        "roblox": { age: "アカウントの年数", robux: "Robux残高", limiteds: "一般的なLimitedアイテム(名前付きレアではない)" }
      },
      select: { "clash-of-clans": { label: "アップグレードタイプ", options: [["full", "フルマックス"], ["standard", "標準"], ["rushed", "ラッシュ"]] } },
      modelScope: {"genshin-impact": "異なる★5キャラクターの総数（最大20人）と、そのうち完凸（C6）の人数を数えてください。★4キャラクターは含めません。武器の精錬ランク（R5）はこのモデルの対象外です。", "clash-royale": "このモデルの対象はキングタワーレベル9–15と最大レベルのカード0–40枚のみです。KT16や41枚以上（41+）の最大レベルカードは対象外です。代わりに低い数値を入力しないでください。"},
      ageUnit: function (v) { return v + "年"; },
      minecraftTypes: ["通常アカウント", "MVP+/Hypixel、レアなケープ", "Mineconケープ所持者", "2文字の名前(英数字)"],
      checkboxHeading: "名前付きレアアイテム(任意):",
      copiedFallback: "コピーしました!",
      gamepad: { up: "前のフィールド", down: "次のフィールド", left: "減らす", right: "増やす", a: "すべてリセット", b: "結果をシェア", resetCaption: "リセット", shareCaption: "シェア" }
    },
    ko: {
      sliders: {
        "brawl-stars": { trophies: "트로피", maxed: "Power Level 11 브롤러" },
        "clash-of-clans": { th: "Town Hall 레벨" },
        "clash-royale": { kt: "King Tower 레벨", maxed: "최대 레벨 카드" },
        "free-fire": { rank: "랭크", bundles: "희귀 번들/펫" },
        "genshin-impact": { fivestars: "5성 캐릭터", c6: "6돌(C6) 5성 캐릭터" },
        "mobile-legends": { skins: "전체 스킨 수", rank: "랭크" },
        "fortnite": { skins: "전체 스킨 수", ogItems: "희귀 OG 아이템" },
        "minecraft": { type: "계정 유형" },
        "roblox": { age: "계정 연식", robux: "Robux 잔액", limiteds: "일반 Limited 아이템(네임드 희귀 아님)" }
      },
      select: { "clash-of-clans": { label: "업그레이드 유형", options: [["full", "Full Max"], ["standard", "표준"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "서로 다른 5성 캐릭터를 최대 20명까지 세고, 그중 6돌(C6)인 수를 입력하세요. 4성 캐릭터는 포함하지 마세요. 무기 재련 단계(R5)는 이 모델에 반영하지 않습니다.", "clash-royale": "이 모델은 King Tower 레벨 9–15와 최대 레벨 카드 0–40장만 지원합니다. KT16 또는 최대 레벨 카드 41장 이상(41+)은 모델 범위를 벗어나므로 더 낮은 값으로 대체하지 마세요."},
      ageUnit: function (v) { return v + "년"; },
      minecraftTypes: ["일반 계정", "MVP+/Hypixel, 희귀 케이프", "Minecon 케이프 보유자", "2글자 이름(영숫자)"],
      checkboxHeading: "네임드 희귀 아이템(선택):",
      copiedFallback: "복사됨!",
      gamepad: { up: "이전 필드", down: "다음 필드", left: "감소", right: "증가", a: "전체 초기화", b: "결과 공유", resetCaption: "초기화", shareCaption: "공유" }
    },
    zh: {
      sliders: {
        "brawl-stars": { trophies: "奖杯", maxed: "Power Level 11 角色" },
        "clash-of-clans": { th: "大本营等级" },
        "clash-royale": { kt: "国王塔等级", maxed: "满级卡牌" },
        "free-fire": { rank: "段位", bundles: "稀有套装/宠物" },
        "genshin-impact": { fivestars: "5星角色", c6: "满命（C6）五星角色" },
        "mobile-legends": { skins: "皮肤总数", rank: "段位" },
        "fortnite": { skins: "皮肤总数", ogItems: "稀有OG道具" },
        "minecraft": { type: "账号类型" },
        "roblox": { age: "账号年龄", robux: "Robux余额", limiteds: "普通Limited道具(非知名稀有款)" }
      },
      select: { "clash-of-clans": { label: "升级类型", options: [["full", "满级"], ["standard", "标准"], ["rushed", "抢建(Rushed)"]] } },
      modelScope: {"genshin-impact": "先计算不同五星角色的总数（最多20个），再填写其中满命（C6）的角色数。不要计入四星角色。本模型不计算武器精炼等级（R5）。", "clash-royale": "本模型仅覆盖国王塔等级9–15及0–40张满级卡牌。KT16或41+张满级卡牌超出模型范围，请勿用较低数值代替。"},
      ageUnit: function (v) { return v + "年"; },
      minecraftTypes: ["普通账号", "MVP+/Hypixel，稀有披风", "Minecon披风持有者", "2字符ID(字母数字)"],
      checkboxHeading: "知名稀有道具(可选)：",
      copiedFallback: "已复制！",
      gamepad: { up: "上一项", down: "下一项", left: "减少", right: "增加", a: "全部重置", b: "分享结果", resetCaption: "重置", shareCaption: "分享" }
    },
    pl: {
      sliders: {
        "brawl-stars": { trophies: "Puchary", maxed: "Brawlerzy Power Level 11" },
        "clash-of-clans": { th: "Poziom Ratusza (Town Hall)" },
        "clash-royale": { kt: "Poziom King Tower", maxed: "Karty na max. poziomie" },
        "free-fire": { rank: "Ranga", bundles: "Rzadkie bundle/zwierzaki" },
        "genshin-impact": { fivestars: "Postacie 5★", c6: "Postacie 5★ z C6" },
        "mobile-legends": { skins: "Łączna liczba skórek", rank: "Ranga" },
        "fortnite": { skins: "Łączna liczba skórek", ogItems: "Rzadkie przedmioty OG" },
        "minecraft": { type: "Typ konta" },
        "roblox": { age: "Wiek konta", robux: "Saldo Robux", limiteds: "Zwykłe przedmioty Limited (nie rzadkie z nazwą)" }
      },
      select: { "clash-of-clans": { label: "Typ rozbudowy", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Policz łącznie do 20 różnych postaci 5★, a następnie ile z nich ma C6. Nie licz postaci 4★. Ten model nie uwzględnia poziomu ulepszenia broni (R5).", "clash-royale": "Model obejmuje wyłącznie poziomy King Tower 9–15 i 0–40 kart na maksymalnym poziomie. KT16 lub 41+ takich kart wykracza poza zakres modelu; nie wpisuj w zamian niższych wartości."},
      ageUnit: function (v) { return v + " " + (v === 1 ? "rok" : (v >= 2 && v <= 4 ? "lata" : "lat")); },
      minecraftTypes: ["Zwykłe konto", "MVP+/Hypixel, rzadki płaszcz", "Posiadacz płaszcza Minecon", "2-znakowa nazwa (alfanumeryczna)"],
      checkboxHeading: "Rzadkie przedmioty z nazwą (opcjonalnie):",
      copiedFallback: "Skopiowano!",
      gamepad: { up: "Poprzednie pole", down: "Następne pole", left: "Zmniejsz", right: "Zwiększ", a: "Resetuj wszystko", b: "Udostępnij wynik", resetCaption: "RESET", shareCaption: "UDOSTĘPNIJ" }
    },
    th: {
      sliders: {
        "brawl-stars": { trophies: "ถ้วยรางวัล", maxed: "ตัวละคร Power Level 11" },
        "clash-of-clans": { th: "เลเวล Town Hall" },
        "clash-royale": { kt: "เลเวล King Tower", maxed: "การ์ดเลเวลสูงสุด" },
        "free-fire": { rank: "แรงค์", bundles: "บันเดิล/สัตว์เลี้ยงหายาก" },
        "genshin-impact": { fivestars: "ตัวละคร 5★", c6: "ตัวละคร 5★ ที่ C6" },
        "mobile-legends": { skins: "สกินทั้งหมด", rank: "แรงค์" },
        "fortnite": { skins: "สกินทั้งหมด", ogItems: "ไอเทม OG หายาก" },
        "minecraft": { type: "ประเภทบัญชี" },
        "roblox": { age: "อายุบัญชี", robux: "ยอดคงเหลือ Robux", limiteds: "ไอเทม Limited ทั่วไป (ไม่ใช่ของหายากที่มีชื่อ)" }
      },
      select: { "clash-of-clans": { label: "ประเภทการอัปเกรด", options: [["full", "Full Max"], ["standard", "มาตรฐาน"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "นับตัวละคร 5★ ที่แตกต่างกันทั้งหมดไม่เกิน 20 ตัว แล้วนับว่าในจำนวนนั้นมีกี่ตัวที่ถึง C6 ไม่นับตัวละคร 4★ โมเดลนี้ไม่รวมระดับขัดเกลาอาวุธ (R5)", "clash-royale": "โมเดลนี้รองรับเฉพาะ King Tower เลเวล 9–15 และการ์ดเลเวลสูงสุด 0–40 ใบ KT16 หรือการ์ดเลเวลสูงสุด 41+ ใบอยู่นอกขอบเขตโมเดล อย่าใส่ค่าที่ต่ำกว่าแทน"},
      ageUnit: function (v) { return v + " ปี"; },
      minecraftTypes: ["บัญชีทั่วไป", "MVP+/Hypixel, เคปหายาก", "เจ้าของเคป Minecon", "ชื่อ 2 ตัวอักษร (ตัวอักษร+ตัวเลข)"],
      checkboxHeading: "ไอเทมหายากที่มีชื่อ (ไม่บังคับ):",
      copiedFallback: "คัดลอกแล้ว!",
      gamepad: { up: "ฟิลด์ก่อนหน้า", down: "ฟิลด์ถัดไป", left: "ลด", right: "เพิ่ม", a: "รีเซ็ตทั้งหมด", b: "แชร์ผลลัพธ์", resetCaption: "รีเซ็ต", shareCaption: "แชร์" }
    },
    ms: {
      sliders: {
        "brawl-stars": { trophies: "Trofi", maxed: "Brawler Power Level 11" },
        "clash-of-clans": { th: "Tahap Town Hall" },
        "clash-royale": { kt: "Tahap King Tower", maxed: "Kad tahap maksimum" },
        "free-fire": { rank: "Rank", bundles: "Bundle/pet jarang" },
        "genshin-impact": { fivestars: "Watak 5★", c6: "Watak 5★ dengan C6" },
        "mobile-legends": { skins: "Jumlah skin", rank: "Rank" },
        "fortnite": { skins: "Jumlah skin", ogItems: "Item OG jarang" },
        "minecraft": { type: "Jenis akaun" },
        "roblox": { age: "Umur akaun", robux: "Baki Robux", limiteds: "Item Limited biasa (bukan item jarang bernama)" }
      },
      select: { "clash-of-clans": { label: "Jenis naik taraf", options: [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Kira sehingga 20 watak 5★ yang berbeza dan berapa daripadanya mencapai C6. Jangan kira watak 4★. Refinement senjata (R5) tidak termasuk dalam model ini.", "clash-royale": "Model ini hanya merangkumi King Tower tahap 9–15 dan 0–40 kad tahap maksimum. KT16 atau 41+ kad tahap maksimum di luar julat; jangan gantikannya dengan nilai lebih rendah."},
      ageUnit: function (v) { return v + " tahun"; },
      minecraftTypes: ["Akaun biasa", "MVP+/Hypixel, cape jarang", "Pemegang cape Minecon", "Nama 2 aksara (huruf+nombor)"],
      checkboxHeading: "Item jarang bernama (pilihan):",
      copiedFallback: "Disalin!",
      gamepad: { up: "Medan sebelumnya", down: "Medan seterusnya", left: "Kurangkan", right: "Tambah", a: "Set semula semua medan", b: "Kongsi keputusan", resetCaption: "SET SEMULA", shareCaption: "KONGSI" }
    },
    uz: {
      sliders: {
        "brawl-stars": { trophies: "Kuboklar", maxed: "Power Level 11 dagi brawlerlar" },
        "clash-of-clans": { th: "Town Hall darajasi" },
        "clash-royale": { kt: "King Tower darajasi", maxed: "Maksimal darajadagi kartalar" },
        "free-fire": { rank: "Rank", bundles: "Noyob bundle/pet lar" },
        "genshin-impact": { fivestars: "5★ personajlar", c6: "C6 darajasidagi 5★ personajlar" },
        "mobile-legends": { skins: "Jami skinlar", rank: "Rank" },
        "fortnite": { skins: "Jami skinlar", ogItems: "Noyob OG buyumlar" },
        "minecraft": { type: "Akkaunt turi" },
        "roblox": { age: "Akkaunt yoshi", robux: "Robux balansi", limiteds: "Oddiy Limited buyumlar (nomli noyoblar emas)" }
      },
      select: { "clash-of-clans": { label: "Yaxshilash turi", options: [["full", "Full Max"], ["standard", "Standart"], ["rushed", "Rushed"]] } },
      modelScope: {"genshin-impact": "Jami 20 tagacha turli 5★ personajni va ulardan nechtasi C6 ekanini hisoblang. 4★ personajlarni hisoblamang. Qurolni takomillashtirish (R5) bu modelda hisobga olinmaydi.", "clash-royale": "Bu model faqat King Tower 9–15 darajalari va maksimal darajadagi 0–40 ta kartani qamrab oladi. KT16 yoki maksimal darajadagi 41+ ta karta model doirasidan tashqarida; ularning o‘rniga pastroq qiymat kiritmang."},
      ageUnit: function (v) { return v + " yil"; },
      minecraftTypes: ["Oddiy akkaunt", "MVP+/Hypixel, noyob plash", "Minecon plashi egasi", "2 belgili nom (harf+raqam)"],
      checkboxHeading: "Nomli noyob buyumlar (ixtiyoriy):",
      copiedFallback: "Nusxalandi!",
      gamepad: { up: "Oldingi maydon", down: "Keyingi maydon", left: "Kamaytirish", right: "Oshirish", a: "Barcha maydonlarni tiklash", b: "Natijani ulashish", resetCaption: "TIKLASH", shareCaption: "ULASHISH" }
    },
    kk: {
      sliders: {"brawl-stars": {"trophies": "Кубоктар", "maxed": "Power Level 11-дегі бравлерлер"}, "clash-of-clans": {"th": "Town Hall деңгейі"}, "clash-royale": {"kt": "King Tower деңгейі", "maxed": "Максималды деңгейдегі карталар"}, "free-fire": {"rank": "Ранг", "bundles": "Сирек бандлдар/пет-тер"}, "genshin-impact": {"fivestars": "5★ кейіпкерлер", "c6": "C6 деңгейіндегі 5★ кейіпкерлер"}, "mobile-legends": {"skins": "Барлық скиндер", "rank": "Ранг"}, "fortnite": {"skins": "Барлық скиндер", "ogItems": "Сирек OG заттар"}, "minecraft": {"type": "Аккаунт түрі"}, "roblox": {"age": "Аккаунт жасы", "robux": "Robux балансы", "limiteds": "Қарапайым Limited заттар (аталған сирек заттар емес)"}},
      select: {"clash-of-clans": {"label": "Жақсарту түрі", "options": [["full", "Full Max"], ["standard", "Стандарт"], ["rushed", "Rushed"]]}},
      modelScope: {"genshin-impact": "Жалпы саны 20-ға дейінгі әртүрлі 5★ кейіпкерді, одан кейін солардың қаншасы C6 екенін санаңыз. 4★ кейіпкерлерді есептемеңіз. Қаруды жетілдіру деңгейі (R5) бұл модельде ескерілмейді.", "clash-royale": "Бұл модель тек King Tower 9–15 деңгейлерін және максималды деңгейдегі 0–40 картаны қамтиды. KT16 немесе максималды деңгейдегі 41+ карта модель аясынан тыс; орнына төмен мәндерді енгізбеңіз."},
      ageUnit: function (v) { return v + " жыл"; },
      minecraftTypes: ["Қарапайым аккаунт", "MVP+/Hypixel, сирек плащ", "Minecon плащының иесі", "2 таңбалы ат (әріп+цифр)"],
      checkboxHeading: "Аталған сирек заттар (міндетті емес):",
      copiedFallback: "Көшірілді!",
      gamepad: {"up": "Алдыңғы өріс", "down": "Келесі өріс", "left": "Азайту", "right": "Көбейту", "a": "Барлық өрістерді тазарту", "b": "Нәтижемен бөлісу", "resetCaption": "ТАЗАРТУ", "shareCaption": "БӨЛІСУ"}
    },
    ky: {
      sliders: {"brawl-stars": {"trophies": "Кубоктор", "maxed": "Power Level 11деги бравлерлер"}, "clash-of-clans": {"th": "Town Hall деңгээли"}, "clash-royale": {"kt": "King Tower деңгээли", "maxed": "Максималдуу деңгээлдеги карталар"}, "free-fire": {"rank": "Ранг", "bundles": "Сейрек бандлдар/пет-тер"}, "genshin-impact": {"fivestars": "5★ каармандар", "c6": "C6 деңгээлиндеги 5★ каармандар"}, "mobile-legends": {"skins": "Бардык скиндер", "rank": "Ранг"}, "fortnite": {"skins": "Бардык скиндер", "ogItems": "Сейрек OG буюмдар"}, "minecraft": {"type": "Аккаунттун түрү"}, "roblox": {"age": "Аккаунттун жашы", "robux": "Robux балансы", "limiteds": "Жөнөкөй Limited буюмдар (аталган сейректер эмес)"}},
      select: {"clash-of-clans": {"label": "Жакшыртуу түрү", "options": [["full", "Full Max"], ["standard", "Стандарт"], ["rushed", "Rushed"]]}},
      modelScope: {"genshin-impact": "Жалпысынан 20га чейинки ар түрдүү 5★ каарманды, андан соң алардын канчасы C6 экенин санаңыз. 4★ каармандарды эсептебеңиз. Куралды өркүндөтүү (R5) бул моделде эсептелбейт.", "clash-royale": "Бул модель King Tower 9–15 деңгээлдерин жана максималдуу деңгээлдеги 0–40 картаны гана камтыйт. KT16 же максималдуу деңгээлдеги 41+ карта моделдин чегинен тышкары; алардын ордуна төмөн маанилерди киргизбеңиз."},
      ageUnit: function (v) { return v + " жыл"; },
      minecraftTypes: ["Жөнөкөй аккаунт", "MVP+/Hypixel, сейрек плащ", "Minecon плащынын ээси", "2 белгилүү ат (тамга+цифра)"],
      checkboxHeading: "Аталган сейрек буюмдар (милдеттүү эмес):",
      copiedFallback: "Көчүрүлдү!",
      gamepad: {"up": "Мурунку талаа", "down": "Кийинки талаа", "left": "Азайтуу", "right": "Көбөйтүү", "a": "Бардык талааларды тазалоо", "b": "Жыйынтык менен бөлүшүү", "resetCaption": "ТАЗАЛОО", "shareCaption": "БӨЛҮШҮҮ"}
    },
    tk: {
      sliders: {"brawl-stars": {"trophies": "Kuboklar", "maxed": "Power Level 11-däki brawlerler"}, "clash-of-clans": {"th": "Town Hall derejesi"}, "clash-royale": {"kt": "King Tower derejesi", "maxed": "Iň ýokary derejedäki kartlar"}, "free-fire": {"rank": "Rang", "bundles": "Seýrek bundle/pet-ler"}, "genshin-impact": {"fivestars": "5★ gahrymanlar", "c6": "C6 derejesindäki 5★ gahrymanlar"}, "mobile-legends": {"skins": "Jemi skinler", "rank": "Rang"}, "fortnite": {"skins": "Jemi skinler", "ogItems": "Seýrek OG zatlar"}, "minecraft": {"type": "Hasabyň görnüşi"}, "roblox": {"age": "Hasabyň ýaşy", "robux": "Robux balansy", "limiteds": "Adaty Limited zatlar (atly seýrekler däl)"}},
      select: {"clash-of-clans": {"label": "Gowulandyryş görnüşi", "options": [["full", "Full Max"], ["standard", "Standart"], ["rushed", "Rushed"]]}},
      modelScope: {"genshin-impact": "Jemi 20-ä çenli dürli 5★ gahrymany we olaryň näçesiniň C6 derejesindedigini sanaň. 4★ gahrymanlary hasaba almaň. Ýarag kämilleşdirmesi (R5) bu modelde hasaba alynmaýar.", "clash-royale": "Bu model diňe King Tower 9–15 derejelerini we iň ýokary derejeli 0–40 karty öz içine alýar. KT16 ýa-da iň ýokary derejeli 41+ kart modeliň çäginden daşarda; olaryň ýerine pes bahany girizmäň."},
      ageUnit: function (v) { return v + " ýyl"; },
      minecraftTypes: ["Adaty hasap", "MVP+/Hypixel, seýrek plaş", "Minecon plaşynyň eýesi", "2 nyşanly at (harp+san)"],
      checkboxHeading: "Atly seýrek zatlar (hökmany däl):",
      copiedFallback: "Göçürildi!",
      gamepad: {"up": "Öňki meýdan", "down": "Indiki meýdan", "left": "Azaltmak", "right": "Köpeltmek", "a": "Ähli meýdanlary arassalamak", "b": "Netije bilen paýlaşmak", "resetCaption": "ARASSALAMAK", "shareCaption": "PAÝLAŞMAK"}
    },
    tl: {
      sliders: {"brawl-stars": {"trophies": "Trophies", "maxed": "Mga brawler sa Power Level 11"}, "clash-of-clans": {"th": "Town Hall level"}, "clash-royale": {"kt": "King Tower level", "maxed": "Mga card sa max level"}, "free-fire": {"rank": "Rank", "bundles": "Rare na bundle/pet"}, "genshin-impact": {"fivestars": "5★ na karakter", "c6": "Mga 5★ na karakter na C6"}, "mobile-legends": {"skins": "Kabuuang skin", "rank": "Rank"}, "fortnite": {"skins": "Kabuuang skin", "ogItems": "Rare na OG item"}, "minecraft": {"type": "Uri ng account"}, "roblox": {"age": "Edad ng account", "robux": "Robux balance", "limiteds": "Karaniwang Limited item (hindi ang pinangalanang rare)"}},
      select: {"clash-of-clans": {"label": "Uri ng upgrade", "options": [["full", "Full Max"], ["standard", "Standard"], ["rushed", "Rushed"]]}},
      modelScope: {"genshin-impact": "Bilangin ang hanggang 20 magkakaibang 5★ na karakter at kung ilan sa kanila ang nasa C6. Huwag isama ang mga 4★ na karakter. Hindi kasama sa modelong ito ang weapon refinement (R5).", "clash-royale": "Sakop lang ng modelong ito ang King Tower level 9–15 at 0–40 max-level na card. Labas sa saklaw ang KT16 o 41+ max-level na card; huwag gumamit ng mas mababang numero bilang kapalit."},
      ageUnit: function (v) { return v + " taon"; },
      minecraftTypes: ["Regular na account", "MVP+/Hypixel, rare na cape", "May Minecon cape", "2-character na pangalan (letra+numero)"],
      checkboxHeading: "Pinangalanang rare item (opsyonal):",
      copiedFallback: "Nakopya na!",
      gamepad: {"up": "Nakaraang field", "down": "Susunod na field", "left": "Bawasan", "right": "Dagdagan", "a": "I-reset ang lahat ng field", "b": "I-share ang resulta", "resetCaption": "I-RESET", "shareCaption": "I-SHARE"}
    },
    sw: {
      sliders: {"brawl-stars": {"trophies": "Trophies", "maxed": "Brawlers wa Power Level 11"}, "clash-of-clans": {"th": "Kiwango cha Town Hall"}, "clash-royale": {"kt": "Kiwango cha King Tower", "maxed": "Kadi za kiwango cha juu"}, "free-fire": {"rank": "Rank", "bundles": "Bundles/pets adimu"}, "genshin-impact": {"fivestars": "Wahusika wa 5★", "c6": "Wahusika wa 5★ walio C6"}, "mobile-legends": {"skins": "Jumla ya skins", "rank": "Rank"}, "fortnite": {"skins": "Jumla ya skins", "ogItems": "Vitu adimu vya OG"}, "minecraft": {"type": "Aina ya akaunti"}, "roblox": {"age": "Umri wa akaunti", "robux": "Salio la Robux", "limiteds": "Vitu vya kawaida vya Limited (si vile adimu vyenye majina)"}},
      select: {"clash-of-clans": {"label": "Aina ya maboresho", "options": [["full", "Full Max"], ["standard", "Kawaida"], ["rushed", "Rushed"]]}},
      modelScope: {"genshin-impact": "Hesabu hadi wahusika 20 tofauti wa 5★ na wangapi kati yao wamefikia C6. Usihesabu wahusika wa 4★. Uboreshaji wa silaha (R5) hauhesabiwi katika modeli hii.", "clash-royale": "Modeli hii inahusu tu King Tower ya kiwango cha 9–15 na kadi 0–40 za kiwango cha juu. KT16 au kadi 41+ za kiwango cha juu ziko nje ya upeo wake; usiweke thamani ndogo badala yake."},
      ageUnit: function (v) { return (v == 1 ? "mwaka " : "miaka ") + v; },
      minecraftTypes: ["Akaunti ya kawaida", "MVP+/Hypixel, cape adimu", "Mmiliki wa cape ya Minecon", "Jina la herufi 2 (herufi+namba)"],
      checkboxHeading: "Vitu adimu vyenye majina (si lazima):",
      copiedFallback: "Imenakiliwa!",
      gamepad: {"up": "Sehemu iliyotangulia", "down": "Sehemu inayofuata", "left": "Punguza", "right": "Ongeza", "a": "Futa sehemu zote", "b": "Shiriki matokeo", "resetCaption": "FUTA", "shareCaption": "SHIRIKI"}
    }
  };
  var T = STR[LANG];
  // PUBG Mobile (2026-10-14): one slider, the in-game collection level.
  var PUBG_LABEL = {
    en: "Collection level", ru: "Уровень коллекции", es: "Nivel de colección", pt: "Nível de coleção", tr: "Koleksiyon seviyesi",
    ar: "مستوى المجموعة", id: "Level koleksi", fr: "Niveau de collection", de: "Sammlungsstufe", it: "Livello di collezione",
    ja: "コレクションレベル", ko: "컬렉션 레벨", hi: "कलेक्शन लेवल", vi: "Cấp bộ sưu tập", th: "เลเวลคอลเลกชัน", pl: "Poziom kolekcji",
    zh: "收藏等级", tl: "Collection level", sw: "Kiwango cha mkusanyiko", ms: "Tahap koleksi", uz: "Kolleksiya darajasi",
    kk: "Коллекция деңгейі", tk: "Kolleksiýa derejesi", ky: "Коллекциянын деңгээли"
  };
  // optional counts (2026-10-14): guns at max level, max-level X-Suits, supercars
  var PUBG_EXTRA = {"en": ["Guns at max level", "Max-level X-Suits", "Supercars"], "ru": ["Оружие на макс. уровне", "X-костюмы макс. уровня", "Суперкары"], "es": ["Armas al nivel máximo", "X-Suits al máximo", "Superdeportivos"], "pt": ["Armas no nível máximo", "X-Suits no máximo", "Supercarros"], "fr": ["Armes au niveau max", "X-Suits au niveau max", "Supercars"], "de": ["Waffen auf Maximalstufe", "X-Suits auf Maximalstufe", "Supersportwagen"], "it": ["Armi al livello massimo", "X-Suit al massimo", "Supercar"], "tr": ["Maks. seviye silahlar", "Maks. seviye X-Suit’ler", "Süper arabalar"], "ar": ["أسلحة بأقصى مستوى", "بدلات X-Suit بأقصى مستوى", "سيارات خارقة"], "id": ["Senjata level maksimal", "X-Suit level maksimal", "Supercar"], "ms": ["Senjata tahap maksimum", "X-Suit tahap maksimum", "Superkar"], "vi": ["Súng cấp tối đa", "X-Suit cấp tối đa", "Siêu xe"], "hi": ["मैक्स लेवल गन", "मैक्स लेवल X-Suit", "सुपरकार"], "ja": ["最大強化の銃", "最大レベルのX-スーツ", "スーパーカー"], "ko": ["최대 레벨 총기", "최대 레벨 X-슈트", "슈퍼카"], "zh": ["满级枪械", "满级 X 套装", "超跑"], "th": ["ปืนเลเวลสูงสุด", "X-Suit เลเวลสูงสุด", "ซูเปอร์คาร์"], "pl": ["Bronie na maks. poziomie", "X-Suity na maks. poziomie", "Supersamochody"], "tl": ["Mga baril na naka-max", "Mga X-Suit na naka-max", "Supercar"], "sw": ["Bunduki za kiwango cha juu", "X-Suit za kiwango cha juu", "Magari ya kifahari"], "uz": ["Maks. darajadagi qurollar", "Maks. darajadagi X-Suit’lar", "Superkarlar"], "kk": ["Ең жоғары деңгейдегі қарулар", "Ең жоғары деңгейдегі X-Suit’тар", "Суперкарлар"], "tk": ["Iň ýokary derejedäki ýaraglar", "Iň ýokary derejedäki X-Suit’ler", "Superkarlar"], "ky": ["Эң жогорку деңгээлдеги куралдар", "Эң жогорку деңгээлдеги X-Suit’тер", "Суперкарлар"]};
  var PX = PUBG_EXTRA[LANG] || PUBG_EXTRA.en;
  T.sliders["pubg-mobile"] = { coll: PUBG_LABEL[LANG], mguns: PX[0], mxs: PX[1], cars: PX[2] };

  // One USD-per-Robux range for everything priced in Robux (balance and
  // Robux-cost items): what that many Robux costs to buy on Eldorado.gg,
  // $0.0065-0.0075/R$ across the top sellers (checked 2026-09-26) — the
  // rate roblox.html quotes. Roblox's DevEx cash-out ($0.0038) is only
  // open to eligible creators, so it isn't used as the floor.
  var ROBUX_USD = [0.0065, 0.0075];

  // Roblox named items (checked 2026-09-26, see roblox.html).
  // Korblox (17,000 R$) and Violet Valkyrie (50,000 R$): their Robux cost
  // at ROBUX_USD — no large Korblox-only or Valkyrie-only listing sample
  // exists to cite. Headless: Eldorado.gg "Headless accounts" category
  // (337 listings), middle half of the displayed listings asked $400-700,
  // most of them Headless + Korblox, so Headless alone = that range minus
  // Korblox's. Cross-check: all three = $725-1,075 vs $750-1,500 listed.
  function robuxCost(r) { return [Math.round(r * ROBUX_USD[0]), Math.round(r * ROBUX_USD[1])]; }
  var KORBLOX = robuxCost(17000), VALKYRIE = robuxCost(50000);
  var ROBLOX_RARE_ITEMS = [
    { key: "korblox", name: "Korblox Deathspeaker", lo: KORBLOX[0], hi: KORBLOX[1] },
    { key: "headless", name: "Headless Horseman", lo: 400 - KORBLOX[0], hi: 700 - KORBLOX[1] },
    { key: "violet", name: "Violet Valkyrie", lo: VALKYRIE[0], hi: VALKYRIE[1] }
  ];

  // Fortnite named-skin ranges: middle half of Eldorado.gg's displayed
  // listings for each skin's category, 2026-09-26 (24 listings each for
  // Black Knight / IKONIK / Travis Scott). The four "OG 2017" entries are
  // the original-owner styles only — Renegade Raider and Aerial Assault
  // Trooper were re-sold in the Item Shop from 19 Dec 2024 (fortnite.com),
  // and re-release copies list at ordinary-skin prices ($12-99). OG ranges
  // come from the smaller set of OG-labelled listings (4-10 per skin).
  // Each range is what an account holding that skin typically lists at, so
  // the checkboxes set a floor (labelled "≈", not "+"): several checked
  // skins add up, and the result never drops below the slider estimate.
  // Cross-check: Black Knight + IKONIK = $405-670 vs $550/$699 listed;
  // OG Renegade + Black Knight = $1,170-2,320 vs $1,599.
  var FORTNITE_RARE_ITEMS = [
    { key: "blackknight", name: "Black Knight", lo: 170, hi: 320 },
    { key: "ikonik", name: "IKONIK", lo: 235, hi: 350 },
    { key: "travis", name: "Travis Scott", lo: 180, hi: 390 },
    { key: "renegade", name: "Renegade Raider · OG 2017", lo: 1000, hi: 2000, og: true },
    { key: "aerial", name: "Aerial Assault Trooper · OG 2017", lo: 1100, hi: 1700, og: true },
    { key: "skull", name: "Skull Trooper · OG 2017", lo: 800, hi: 1700, og: true },
    { key: "ghoul", name: "Ghoul Trooper · OG 2017", lo: 1150, hi: 2500, og: true }
  ];

  // Minecraft named capes: the cape price ranking quoted on minecraft.html
  // (mccapers.com, checked September 2026) — one listed price per cape, so
  // lo = hi. Capes cheaper than $10 on that ranking are left out. MINECON
  // attendee capes are not here: they are the "Minecon cape holder" account
  // type above, priced from account listings.
  var MINECRAFT_CAPES = [
    { key: "crafter", name: "Crafter Cape (TwitchCon 2026)", lo: 873, hi: 873 },
    { key: "follower", name: "Follower's Cape", lo: 300, hi: 300 },
    { key: "moonlight", name: "Moonlight Trail Cape", lo: 116, hi: 116 },
    { key: "experience", name: "Minecraft Experience Cape", lo: 55, hi: 55 },
    { key: "purpleheart", name: "Purple Heart Cape", lo: 11, hi: 11 }
  ];

  function sumChecked(items, v) {
    var lo = 0, hi = 0, og = false, any = false;
    items.forEach(function (item) {
      if (v[item.key]) { lo += item.lo; hi += item.hi; any = true; if (item.og) og = true; }
    });
    return { lo: lo, hi: hi, any: any, og: og };
  }

  // Rank ladders are the games' own official English rank names — kept
  // identical across languages on purpose, the same way "Town Hall" or
  // "C6" isn't translated either.
  var FREE_FIRE_RANKS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Heroic", "Grandmaster"];
  var ML_RANKS = ["Warrior", "Elite", "Master", "Grandmaster", "Epic", "Legend", "Mythical Glory"];

  // Tier vocabulary matches the bot's PDF certificate (core/valuation.py:
  // STARTER/CASUAL/PRO/COLLECTOR — kept in English in every language, same
  // as the bot does), so the site and the bot speak the same language. The
  // boundaries themselves are this widget's own score quartiles, not a
  // byte-for-byte copy of the bot's per-game conditions — those depend on
  // named items (specific skins, badges) this slider-only widget
  // deliberately doesn't collect. Two games (Clash of Clans by TH, Genshin
  // by C6 count) happen to line up with the bot's real thresholds because
  // their score IS that same slider; the rest are an honest approximation,
  // not a claimed 1:1 match.
  function tierFromScore(score) {
    if (score >= 0.75) return { label: "COLLECTOR", cls: "tier-collector" };
    if (score >= 0.5) return { label: "PRO", cls: "tier-pro" };
    if (score >= 0.25) return { label: "CASUAL", cls: "tier-casual" };
    return { label: "STARTER", cls: "tier-starter" };
  }

  // --- per-game config -----------------------------------------------
  // Every bracket/table value is taken directly from that game's own
  // "Real Market Prices" table on the same page.
  var GAMES = {
    "brawl-stars": {
      name: "Brawl Stars",
      sliders: [
        { key: "trophies", min: 5000, max: 45000, step: 1000, fmt: function (v) { return v.toLocaleString("en-US"); } },
        { key: "maxed", min: 0, max: 85, step: 1, fmt: function (v) { return v; } }
      ],
      score: function (v) { return 0.5 * norm(v.trophies, 5000, 45000) + 0.5 * norm(v.maxed, 0, 85); },
      compute: function (v, score) { return interpBrackets(score, [[3, 15], [15, 50], [50, 150], [150, 300]]); }
    },
    "clash-of-clans": {
      name: "Clash of Clans",
      sliders: [
        { key: "th", min: 13, max: 19, step: 1, fmt: function (v) { return v === 19 ? "TH19 (≈ TH18)" : "TH" + v; } }
      ],
      choices: [{ key: "type", label: T.select["clash-of-clans"].label, options: T.select["clash-of-clans"].options }],
      score: function (v) { return norm(v.th, 13, 18); },
      compute: function (v) {
        var table = {
          18: { full: [100, 250], standard: [50, 120], rushed: [15, 30] },
          17: { full: [60, 180], standard: [30, 55], rushed: [25, 55] },
          16: { full: [40, 95], standard: [20, 45], rushed: [15, 20] },
          15: { full: [30, 65], standard: [20, 35], rushed: [15, 20] },
          14: { full: [20, 50], standard: [15, 35], rushed: [10, 20] },
          13: { full: [15, 35], standard: [10, 20], rushed: [10, 10] }
        };
        // Use the TH18 price band until TH19 listings are calibrated.
        return table[v.th === 19 ? 18 : v.th][v.type];
      }
    },
    "clash-royale": {
      name: "Clash Royale",
      scope: T.modelScope["clash-royale"],
      sliders: [
        { key: "kt", min: 9, max: 15, step: 1, fmt: function (v) { return "KT" + v; } },
        { key: "maxed", min: 0, max: 40, step: 1, fmt: function (v) { return v; } }
      ],
      score: function (v) {
        if (v.kt < 9 || v.kt > 15 || v.maxed < 0 || v.maxed > 40) throw new RangeError("Clash Royale inputs outside modeled bounds");
        return 0.5 * norm(v.kt, 9, 15) + 0.5 * norm(v.maxed, 0, 40);
      },
      compute: function (v, score) {
        if (v.kt < 9 || v.kt > 15 || v.maxed < 0 || v.maxed > 40) throw new RangeError("Clash Royale inputs outside modeled bounds");
        return interpBrackets(score, [[0.5, 15], [15, 50], [50, 150], [150, 600]]);
      }
    },
    "free-fire": {
      name: "Free Fire",
      sliders: [
        { key: "bundles", min: 0, max: 10, step: 1, fmt: function (v) { return v; } }
      ],
      choices: [{ key: "rank", label: T.sliders["free-fire"].rank, options: FREE_FIRE_RANKS.map(function (name, i) { return [String(i + 1), name]; }) }],
      score: function (v) { return 0.5 * norm(v.rank, 1, 7) + 0.5 * norm(v.bundles, 0, 10); },
      compute: function (v, score) { return interpBrackets(score, [[0.73, 15], [15, 50], [50, 150], [150, 300]]); }
    },
    "genshin-impact": {
      name: "Genshin Impact",
      scope: T.modelScope["genshin-impact"],
      sliders: [
        { key: "fivestars", min: 0, max: 20, step: 1, fmt: function (v) { return v; } },
        // The published whale tiers use C6 5-star characters (a subset of the roster).
        { key: "c6", min: 0, max: 20, maxFrom: "fivestars", step: 1, fmt: function (v) { return v; } }
      ],
      score: function (v) {
        if (v.c6 > v.fivestars) throw new RangeError("C6 5-star count exceeds total 5-star count");
        if (v.fivestars < 3) return 0;
        return 0.5 * norm(v.fivestars, 3, 20) + 0.5 * norm(v.c6, 0, 20);
      },
      compute: function (v, score) {
        if (v.c6 > v.fivestars) throw new RangeError("C6 5-star count exceeds total 5-star count");
        if (v.fivestars < 3) return [5, 60];
        return interpBrackets(score, [[30, 200], [300, 1000], [1000, 4200], [8400, 16000]]);
      }
    },
    "mobile-legends": {
      name: "Mobile Legends",
      sliders: [
        { key: "skins", min: 0, max: 1000, step: 10, fmt: function (v) { return v; } }
      ],
      choices: [{ key: "rank", label: T.sliders["mobile-legends"].rank, options: ML_RANKS.map(function (name, i) { return [String(i + 1), name]; }) }],
      // Score up to 400 skins as before; past 400 it climbs smoothly to 1 at
      // 800 skins, so the tier follows the price instead of jumping.
      score: function (v) {
        var s = 0.5 * norm(v.skins, 0, 400) + 0.5 * norm(v.rank, 1, 7);
        return s + (1 - s) * norm(v.skins, 400, 800);
      },
      compute: function (v) {
        var base = interpBrackets(0.5 * norm(v.skins, 0, 400) + 0.5 * norm(v.rank, 1, 7), [[0.5, 15], [15, 50], [50, 150], [150, 300]]);
        if (v.skins <= 400) return base;
        // "Mega collector" tier, checked 2026-09-26: igitems.com's MLBB guide
        // ("The best accounts are sold for more than $1,500, and they
        // typically feature over 800 cosmetics") sets the low end ($1,500 at
        // 800 skins); an Eldorado.gg listing with 1,000 skins / 39 Collector
        // skins at $2,500 sets the high end at 1,000 skins.
        return [lerp(norm(v.skins, 400, 800), base[0], 1500), lerp(norm(v.skins, 400, 1000), base[1], 2500)];
      }
    },
    "fortnite": {
      name: "Fortnite",
      sliders: [
        { key: "skins", min: 0, max: 250, step: 5, fmt: function (v) { return v; } },
        { key: "ogItems", min: 0, max: 5, step: 1, fmt: function (v) { return v; } }
      ],
      checkboxes: FORTNITE_RARE_ITEMS,
      checkboxFloor: true,
      baseScore: function (v) { return 0.5 * norm(v.skins, 0, 250) + 0.5 * norm(v.ogItems, 0, 5); },
      score: function (v) {
        var s = this.baseScore(v);
        var items = sumChecked(FORTNITE_RARE_ITEMS, v);
        return items.og ? Math.max(s, 0.75) : items.any ? Math.max(s, 0.5) : s;
      },
      compute: function (v) {
        var base = interpBrackets(this.baseScore(v), [[10.9, 15], [15, 50], [50, 150], [150, 1100]]);
        var items = sumChecked(FORTNITE_RARE_ITEMS, v);
        return [Math.max(base[0], items.lo), Math.max(base[1], items.hi)];
      }
    },
    // Asking prices by collection level, checked by hand 2026-10-14 (pubg-mobile.html table):
    // FunPay 41 ≈ $37; igitems 60 ≈ $114; Eldorado.gg 67 $249, 74 $400; GameSatış 71 $272, 74 $909,
    // 81.5 $1,174, 85 $2,348, 87.8 $3,138, 92.6 $4,960. Centre = the bot's anchor curve
    // (GameAccountValue_Bot core/valuation.py PUBG_COLL_ANCHORS); the range here is wider
    // (×0.55–×1.6) than the bot's (×0.70–×1.35), as for every game.
    "pubg-mobile": {
      name: "PUBG Mobile",
      sliders: [
        { key: "coll", min: 30, max: 95, step: 0.5, fmt: function (v) { return v.toFixed(1); } },
        { key: "mguns", min: 0, max: 20, step: 1, fmt: function (v) { return v; } },
        { key: "mxs", min: 0, max: 5, step: 1, fmt: function (v) { return v; } },
        { key: "cars", min: 0, max: 10, step: 1, fmt: function (v) { return v; } }
      ],
      score: function (v) { return norm(v.coll, 40, 90); },
      compute: function (v) {
        var A = [[1, 3], [20, 5], [30, 12], [40, 30], [53, 110], [60, 150], [67, 250], [74, 520], [81.5, 1170], [85, 2350], [88, 3140], [92.6, 4960], [95, 6000]];
        var x = Math.max(1, Math.min(v.coll, 95)), c = A[A.length - 1][1];
        for (var i = 0; i < A.length - 1; i++) {
          if (x <= A[i + 1][0]) {
            var t = (x - A[i][0]) / (A[i + 1][0] - A[i][0]);
            c = Math.exp(Math.log(A[i][1]) + t * (Math.log(A[i + 1][1]) - Math.log(A[i][1])));
            break;
          }
        }
        // listings ask more for the same level with maxed items: $30 / maxed gun, $100 / max-level X-Suit,
        // $60 / supercar (bot: core/valuation.py, 2026-11-04). Each slider adds its own value, with no
        // cap tied to the collection level, so every slider visibly moves the estimate.
        c += (v.mguns || 0) * 30 + (v.mxs || 0) * 100 + (v.cars || 0) * 60;
        return [c * 0.55, c * 1.6];
      }
    },
    "minecraft": {
      name: "Minecraft",
      choices: [{ key: "type", label: T.sliders["minecraft"].type, options: T.minecraftTypes.map(function (name, i) { return [String(i + 1), name]; }) }],
      checkboxes: MINECRAFT_CAPES,
      score: function (v) { return norm(v.type, 1, 4); },
      compute: function (v) {
        var table = { 1: [0.5, 25], 2: [25, 632], 3: [2000, 5000], 4: [25000, 50000] };
        var capes = sumChecked(MINECRAFT_CAPES, v);
        return [table[v.type][0] + capes.lo, table[v.type][1] + capes.hi];
      }
    },
    "roblox": {
      name: "Roblox",
      sliders: [
        { key: "age", min: 0, max: 15, step: 1, fmt: function (v) { return T.ageUnit(v); } },
        { key: "robux", min: 0, max: 50000, step: 1000, fmt: function (v) { return v.toLocaleString("en-US") + " R$"; } },
        { key: "limiteds", min: 0, max: 10, step: 1, fmt: function (v) { return v; } }
      ],
      checkboxes: ROBLOX_RARE_ITEMS,
      score: function (v) {
        var s = (norm(v.age, 0, 15) + norm(v.robux, 0, 50000) + norm(v.limiteds, 0, 10)) / 3;
        if (v.headless || v.violet) return Math.max(s, 0.75);
        return v.korblox ? Math.max(s, 0.5) : s;
      },
      compute: function (v) {
        // Account itself (age + common limiteds) on the page's $0.50-60
        // marketplace range; Robux balance and named items priced separately.
        var base = interpBrackets((norm(v.age, 0, 15) + norm(v.limiteds, 0, 10)) / 2, [[0.5, 5], [5, 25], [25, 60]]);
        var items = sumChecked(ROBLOX_RARE_ITEMS, v);
        return [base[0] + v.robux * ROBUX_USD[0] + items.lo, base[1] + v.robux * ROBUX_USD[1] + items.hi];
      }
    }
  };

  var GAME_ORDER = ["roblox", "brawl-stars", "clash-of-clans", "clash-royale", "free-fire",
    "genshin-impact", "pubg-mobile", "mobile-legends", "fortnite", "minecraft"];

  var rafIds = new WeakMap();
  var results = new WeakMap(); // calculator root -> its final [lo, hi], never a mid-animation number

  function animateNumber(el, fromVal, toVal) {
    // Stop the previous animation first: after a quick game switch it used to
    // keep running and overwrite the new game's price with the old one.
    var pending = rafIds.get(el);
    if (pending) { cancelAnimationFrame(pending); rafIds.delete(el); }
    if (prefersReducedMotion || fromVal === toVal) { el.textContent = formatMoney(toVal); return; }
    var start = null;
    var duration = 220;
    function tick(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      el.textContent = formatMoney(fromVal + (toVal - fromVal) * p);
      if (p < 1) {
        rafIds.set(el, requestAnimationFrame(tick));
      } else {
        rafIds.delete(el);
      }
    }
    rafIds.set(el, requestAnimationFrame(tick));
  }

  function ensureResultShell(root) {
    var resultBox = root.querySelector(".vc-result");
    var valueEl = resultBox.querySelector(".vc-result-value");
    valueEl.setAttribute("aria-live", "polite");
    if (!valueEl.querySelector(".vc-lo")) {
      valueEl.innerHTML = '<span class="vc-lo">—</span> – <span class="vc-hi">—</span>';
    }
    if (!resultBox.querySelector(".vc-scale")) {
      var scale = document.createElement("div");
      scale.className = "vc-scale";
      scale.setAttribute("aria-hidden", "true");
      scale.innerHTML = '<div class="vc-scale-fill"></div>';
      valueEl.insertAdjacentElement("afterend", scale);
      var meta = document.createElement("div");
      meta.className = "vc-meta";
      meta.innerHTML = '<span class="vc-tier"></span>';
      scale.insertAdjacentElement("afterend", meta);
    }
    return {
      lo: valueEl.querySelector(".vc-lo"),
      hi: valueEl.querySelector(".vc-hi"),
      scaleFill: resultBox.querySelector(".vc-scale-fill"),
      tier: resultBox.querySelector(".vc-tier")
    };
  }

  function mount(root, gameId) {
    var cfg = GAMES[gameId];
    if (!cfg) return;
    root.setAttribute("data-game", gameId);
    root.setAttribute("data-title", cfg.name);

    var slidersWrap = root.querySelector(".vc-sliders");
    // Keep the static game-page scope note (readable without JS). On the
    // game picker, render the scope for the selected game only.
    var scopeNote = !root.hasAttribute("data-switcher") && slidersWrap.querySelector(".vc-model-scope");
    slidersWrap.innerHTML = "";
    if (cfg.scope) {
      if (!scopeNote) scopeNote = document.createElement("p");
      scopeNote.className = "vc-subtitle vc-model-scope";
      scopeNote.id = root.id + "-model-scope";
      scopeNote.textContent = cfg.scope;
      slidersWrap.appendChild(scopeNote);
    } else {
      scopeNote = null;
    }
    var els = ensureResultShell(root);
    var resultNote = root.querySelector(".vc-result-note");

    var state = {};
    var prevLo = null, prevHi = null;
    var controls = []; // gamepad D-pad navigation targets, built in the same order fields are rendered

    function recompute() {
      var score = cfg.score(state);
      var range = cfg.compute(state, score);
      var lo = range[0], hi = range[1];
      animateNumber(els.lo, prevLo === null ? lo : prevLo, lo);
      animateNumber(els.hi, prevHi === null ? hi : prevHi, hi);
      prevLo = lo; prevHi = hi;
      results.set(root, range);

      els.scaleFill.style.width = Math.round(score * 100) + "%";
      var tier = tierFromScore(score);
      els.tier.textContent = tier.label;
      els.tier.className = "vc-tier " + tier.cls;
    }

    function sliderMax(s) {
      return s.maxFrom ? Math.min(s.max, state[s.maxFrom]) : s.max;
    }
    function syncDependentSliders(key) {
      controls.forEach(function (c) {
        if (c.type !== "range" || c.spec.maxFrom !== key) return;
        c.max = sliderMax(c.spec);
        c.el.max = c.max;
        // Reducing the total 5-star count also reduces the possible C6 count.
        // Update model state and visible label together, before recomputing.
        c.el.value = Math.min(state[c.spec.key], c.max);
        state[c.spec.key] = Number(c.el.value);
        c.valEl.textContent = c.spec.fmt(state[c.spec.key]);
        c.el.style.setProperty("--p", (state[c.spec.key] - c.min) / ((c.max - c.min) || 1) * 100 + "%");
      });
    }

    (cfg.sliders || []).forEach(function (s) {
      var label = T.sliders[gameId][s.key];
      var field = document.createElement("div");
      field.className = "vc-field";
      var labelId = root.id + "-" + s.key + "-label";
      field.innerHTML =
        '<label for="' + root.id + "-" + s.key + '" id="' + labelId + '">' +
        label + ': <strong class="vc-field-val"></strong></label>' +
        '<input type="range" id="' + root.id + "-" + s.key + '" min="' + s.min +
        '" max="' + sliderMax(s) + '" step="' + s.step + '" value="' + s.min +
        '" aria-labelledby="' + labelId + '">';
      slidersWrap.appendChild(field);

      var input = field.querySelector("input");
      var valEl = field.querySelector(".vc-field-val");
      if (scopeNote) input.setAttribute("aria-describedby", scopeNote.id);
      state[s.key] = s.min;
      valEl.textContent = s.fmt(s.min);
      input.addEventListener("input", function () {
        var v = Number(input.value);
        state[s.key] = v;
        valEl.textContent = s.fmt(v);
        syncDependentSliders(s.key);
        recompute();
      });
      controls.push({ type: "range", field: field, el: input, step: s.step, min: s.min, max: sliderMax(s), spec: s, valEl: valEl });
    });

    (cfg.choices || []).forEach(function (choice) {
      var field = document.createElement("div");
      field.className = "vc-field";
      var groupName = root.id + "-" + choice.key;
      var html = '<span class="vc-choice-heading">' + choice.label + '</span><div class="vc-choice-tiles" role="radiogroup" aria-label="' + choice.label + '">';
      choice.options.forEach(function (opt, i) {
        var optId = groupName + "-" + i;
        html += '<input type="radio" name="' + groupName + '" id="' + optId + '" value="' + opt[0] + '"' + (i === 0 ? " checked" : "") + '>' +
          '<label for="' + optId + '" class="vc-choice-tile">' + opt[1] + "</label>";
      });
      html += "</div>";
      field.innerHTML = html;
      slidersWrap.appendChild(field);
      state[choice.key] = choice.options[0][0];
      var radios = Array.prototype.slice.call(field.querySelectorAll('input[type="radio"]'));
      radios.forEach(function (radio) {
        radio.addEventListener("change", function () {
          state[choice.key] = radio.value;
          recompute();
        });
      });
      controls.push({ type: "radio", field: field, radios: radios });
    });

    if (cfg.checkboxes && cfg.checkboxes.length) {
      var cbField = document.createElement("div");
      cbField.className = "vc-field vc-checkbox-group";
      var cbHtml = '<span class="vc-checkbox-heading">' + T.checkboxHeading + '</span>';
      cfg.checkboxes.forEach(function (item, i) {
        var cbId = root.id + "-cb-" + item.key;
        cbHtml += '<label class="vc-checkbox" for="' + cbId + '">' +
          '<input type="checkbox" id="' + cbId + '">' +
          '<span>' + item.name + ' (' + (cfg.checkboxFloor ? '≈' : '+') + formatMoney(item.lo) + (item.hi === item.lo ? '' : '–' + formatMoney(item.hi)) + ')</span>' +
          '</label>';
      });
      cbField.innerHTML = cbHtml;
      slidersWrap.appendChild(cbField);
      cfg.checkboxes.forEach(function (item) {
        var cbId = root.id + "-cb-" + item.key;
        var input = cbField.querySelector("#" + cbId);
        var cbLabel = input.closest(".vc-checkbox");
        state[item.key] = false;
        input.addEventListener("change", function () {
          state[item.key] = input.checked;
          recompute();
        });
        controls.push({ type: "checkbox", field: cbLabel, el: input });
      });
    }

    // Gamepad D-pad: a decorative remote-control layer over the real
    // inputs above. It only ever calls .value=/.checked= then dispatches
    // the same input/change events the inputs already listen for, so the
    // scoring/pricing logic never has a second code path to go out of sync.
    if (controls.length && T.gamepad) {
      var gp = document.createElement("div");
      gp.className = "vc-gamepad";
      gp.innerHTML =
        '<div class="vc-dpad" role="group" aria-label="' + T.gamepad.up + ' / ' + T.gamepad.down + ' / ' + T.gamepad.left + ' / ' + T.gamepad.right + '">' +
        '<button type="button" class="vc-dpad-btn vc-dpad-up" aria-label="' + T.gamepad.up + '">▲</button>' +
        '<button type="button" class="vc-dpad-btn vc-dpad-left" aria-label="' + T.gamepad.left + '">◀</button>' +
        '<span class="vc-dpad-center" aria-hidden="true"></span>' +
        '<button type="button" class="vc-dpad-btn vc-dpad-right" aria-label="' + T.gamepad.right + '">▶</button>' +
        '<button type="button" class="vc-dpad-btn vc-dpad-down" aria-label="' + T.gamepad.down + '">▼</button>' +
        '</div>' +
        '<div class="vc-abtns">' +
        '<div class="vc-btn-wrap"><button type="button" class="vc-btn-round vc-btn-b" aria-label="' + T.gamepad.b + '">B</button><span class="vc-btn-label">' + T.gamepad.shareCaption + '</span></div>' +
        '<div class="vc-btn-wrap"><button type="button" class="vc-btn-round vc-btn-a" aria-label="' + T.gamepad.a + '">A</button><span class="vc-btn-label">' + T.gamepad.resetCaption + '</span></div>' +
        '</div>';
      slidersWrap.insertBefore(gp, slidersWrap.firstChild);

      var activeIndex = 0;
      function setActive(i, noScroll) {
        var n = controls.length;
        activeIndex = ((i % n) + n) % n;
        controls.forEach(function (c) { c.field.classList.remove("vc-field-active"); });
        var target = controls[activeIndex];
        target.field.classList.add("vc-field-active");
        // On page load only highlight — scrolling here yanked every visitor
        // straight past the hero down to the calculator.
        if (noScroll) return;
        // Deferred to the next frame so the browser applies the class change
        // through its normal layout pass instead of us forcing a synchronous
        // recalc by reading scroll position in the same tick (Lighthouse
        // "forced reflow" — same visual result, just not forced early).
        requestAnimationFrame(function () {
          target.field.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion ? "auto" : "smooth" });
        });
      }
      function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
      function nudge(dir) {
        var c = controls[activeIndex];
        if (c.type === "range") {
          var step = c.step * dir;
          var v = Math.min(c.max, Math.max(c.min, Number(c.el.value) + step));
          c.el.value = v;
          fire(c.el, "input");
        } else if (c.type === "radio") {
          var idx = c.radios.findIndex(function (r) { return r.checked; });
          var next = ((idx + dir) % c.radios.length + c.radios.length) % c.radios.length;
          c.radios[next].checked = true;
          fire(c.radios[next], "change");
        } else if (c.type === "checkbox") {
          c.el.checked = !c.el.checked;
          fire(c.el, "change");
        }
      }
      gp.querySelector(".vc-dpad-up").addEventListener("click", function () { setActive(activeIndex - 1); });
      gp.querySelector(".vc-dpad-down").addEventListener("click", function () { setActive(activeIndex + 1); });
      gp.querySelector(".vc-dpad-left").addEventListener("click", function () { nudge(-1); });
      gp.querySelector(".vc-dpad-right").addEventListener("click", function () { nudge(1); });
      gp.querySelector(".vc-btn-a").addEventListener("click", function () {
        // Reset every field to its default (works on every game, unlike a
        // checkbox toggle which is a no-op on the games with none).
        controls.forEach(function (c) {
          if (c.type === "range") { c.el.value = c.min; fire(c.el, "input"); }
          else if (c.type === "radio") { c.radios[0].checked = true; fire(c.radios[0], "change"); }
          else if (c.type === "checkbox") { if (c.el.checked) { c.el.checked = false; fire(c.el, "change"); } }
        });
        recompute();
        setActive(0);
      });
      gp.querySelector(".vc-btn-b").addEventListener("click", function () {
        var shareBtnNow = root.querySelector(".vc-share-btn");
        if (shareBtnNow) shareBtnNow.click();
      });
      setActive(0, true);
    }

    recompute();

    var shareBtn = root.querySelector(".vc-share-btn");
    if (shareBtn && !shareBtn.dataset.bound) {
      shareBtn.dataset.bound = "1";
      var copiedTimer = null, shareLabel = "";
      shareBtn.addEventListener("click", function () {
        var text = results.get(root).map(formatMoney).join(" – ");
        var title = root.getAttribute("data-title") || "GameAccountValue";
        // Link to this site's page, not the bot: the page's canonical URL, or
        // from the homepage the chosen game's page in the same language.
        var canon = document.querySelector('link[rel="canonical"]');
        var url = canon ? canon.href : location.href.split("#")[0].split("?")[0];
        var game = root.getAttribute("data-game");
        if (root.id === "vc-home" && GAMES[game]) url = new URL(game + ".html", url).href;
        var shareText = title + ": " + text + " — " + url;
        if (navigator.share) {
          navigator.share({ text: title + ": " + text, url: url }).catch(function () {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(shareText).then(function () {
            // A second tap restarts the timer; the label is remembered only once.
            if (copiedTimer) clearTimeout(copiedTimer); else shareLabel = shareBtn.textContent;
            shareBtn.textContent = resultNote.getAttribute("data-copied") || T.copiedFallback;
            copiedTimer = setTimeout(function () { shareBtn.textContent = shareLabel; copiedTimer = null; }, 1800);
          }).catch(function () {});
        }
      });
    }
  }

  function initSwitcher(root) {
    var switcher = root.querySelector(".vc-switcher");
    if (!switcher) return;
    switcher.innerHTML = "";
    GAME_ORDER.forEach(function (id) {
      var opt = document.createElement("option");
      opt.value = id;
      opt.textContent = GAMES[id].name;
      switcher.appendChild(opt);
    });
    switcher.value = GAME_ORDER[0];
    mount(root, GAME_ORDER[0]);
    switcher.addEventListener("change", function () {
      mount(root, switcher.value);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".value-calc[data-switcher]").forEach(initSwitcher);
    document.querySelectorAll(".value-calc[data-game]:not([data-switcher])").forEach(function (root) {
      mount(root, root.getAttribute("data-game"));
    });
  });

  window.GAVCalc = { GAMES: GAMES, GAME_ORDER: GAME_ORDER, mount: mount, formatMoney: formatMoney };
})();
