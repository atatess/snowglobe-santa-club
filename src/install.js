// A native install prompt, when offered, always takes precedence over a browser guess.
export function platform(ua, touch = 0) {
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1)
  const android = /Android/i.test(ua)
  const mobile = ios || android || /Mobile|Silk\//i.test(ua)
  const embedded =
    /Instagram|FBAN|FBAV|FB_IAB|Messenger|TikTok|musical_ly|Bytedance|Snapchat|Line\/|WhatsApp|GSA\/|LinkedInApp|MicroMessenger|; wv\)|Twitter|Telegram/i.test(
      ua,
    )
  const family = /EdgiOS|EdgA\//i.test(ua)
    ? 'Edge'
    : /SamsungBrowser/i.test(ua)
      ? 'Samsung Internet'
      : /FxiOS|Firefox/i.test(ua)
        ? 'Firefox'
        : /OPR\/|OPiOS/i.test(ua)
          ? 'Opera'
          : /CriOS|Chrome/i.test(ua)
            ? 'Chrome'
            : ios && /Safari/i.test(ua)
              ? 'Safari'
              : ''
  return { ios, android, mobile, family, embedded: embedded || (ios && !family && /AppleWebKit/.test(ua)) }
}
export function guide(device, tr, native) {
  const { ios, android, family, embedded } = device
  const target = ios ? 'Safari' : 'Chrome'
  const other = tr(
    'Open Snowglobe in ' + target + ' if the option is missing.',
    'Seçeneği göremiyorsan Snowglobe’u ' + target + ' ile aç.',
  )
  const add = tr('Confirm Add or Install.', 'Ekle veya Yükle ile onayla.')
  if (native)
    return [
      tr('Tap Install Snowglobe below.', 'Aşağıdaki Snowglobe’u yükle düğmesine dokun.'),
      tr('Confirm in the browser prompt.', 'Tarayıcının açtığı pencerede onayla.'),
    ]
  if (embedded || !family) {
    return [
      tr(
        'Open the browser menu (⋯) and choose Open in ' + target + '.',
        'Tarayıcı menüsünden (⋯) ' + target + ' ile aç seçeneğini seç.',
      ),
      tr(
        'Or copy the site link below and paste it in ' + target + '.',
        'Ya da aşağıdaki site bağlantısını kopyalayıp ' + target + ' tarayıcısına yapıştır.',
      ),
      tr(
        'Choose Add to Home Screen on Snowglobe for the next steps.',
        'Sonraki adımlar için Snowglobe’da Ana ekrana ekle’ye dokun.',
      ),
    ]
  }
  if (ios) {
    const apple = family === 'Safari',
      chrome = family === 'Chrome'
    return [
      apple
        ? tr(
            'Tap Share in Safari. If hidden, open the page menu first.',
            'Safari’de Paylaş’a dokun. Görünmüyorsa önce sayfa menüsünü aç.',
          )
        : chrome
          ? tr(
              'Tap Share beside the address bar in Chrome.',
              'Chrome’da adres çubuğunun yanındaki Paylaş’a dokun.',
            )
          : tr(
              'Open the ' + family + ' menu and tap Share.',
              '' + family + ' menüsünü aç ve Paylaş’a dokun.',
            ),
      tr('Scroll down and select Add to Home Screen.', 'Aşağı kaydır ve Ana Ekrana Ekle’yi seç.'),
      tr(
        'Keep Open as Web App on if shown, then tap Add.',
        'Varsa Web Uygulaması Olarak Aç seçeneğini açık bırak ve Ekle’ye dokun.',
      ),
      apple
        ? tr(
            'Missing the option? Find it under Edit Actions.',
            'Seçenek görünmüyorsa Eylemleri Düzenle’ye bak.',
          )
        : other,
    ]
  }
  if (android && family === 'Samsung Internet')
    return [
      tr(
        'Tap the install icon in the address bar or open the ☰ menu.',
        'Adres çubuğundaki yükleme simgesine dokun veya ☰ menüsünü aç.',
      ),
      tr(
        'Look for Install app or Add page to → Home screen.',
        'Uygulamayı yükle veya Sayfayı ekle → Ana ekran seçeneğini bul.',
      ),
      add,
    ]
  if (android && family === 'Firefox')
    return [
      tr('Open the Firefox menu (⋮).', 'Firefox menüsünü (⋮) aç.'),
      tr('Choose Install or Add to Home screen.', 'Yükle veya Ana ekrana ekle’yi seç.'),
      add,
    ]
  if (android && family === 'Chrome')
    return [
      tr('Tap the ⋮ menu in Chrome.', 'Chrome’da ⋮ menüsüne dokun.'),
      tr(
        'Select Add to Home screen → Install, or Install app.',
        'Ana ekrana ekle → Yükle veya Uygulamayı yükle’yi seç.',
      ),
      tr(
        'Confirm Install. A shortcut may also be offered.',
        'Yükle’ye dokun. Kısayol seçeneği de sunulabilir.',
      ),
    ]
  return [
    tr('Open the ' + family + ' browser menu.', '' + family + ' menüsünü aç.'),
    tr(
      'Select Install app or Add to Home screen, then confirm.',
      'Uygulamayı yükle veya Ana ekrana ekle’yi seçip onayla.',
    ),
    other,
  ]
}
