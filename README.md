<img src="logo-192.png" alt="" width="72">

# Kasabın Tombala

Türkçe sesli anonslarla 1–99 arasında tekrarsız sayı çeken bir tombala oyunu. Çekilişi bir ekranda yönetin. Oyuncular sayılarını kâğıtta veya kendi telefonlarında işaretleyebilir.

[English instructions](#english)

## Hızlı başlangıç

Proje klasöründe Python 3 ile yerel bir sunucu başlatın. Paket kurulumu veya derleme gerekmez.

```sh
python3 -m http.server 8002 --bind 127.0.0.1
```

Aynı cihazda [çekiliş ekranını](http://127.0.0.1:8002/) ve [oyuncu kartını](http://127.0.0.1:8002/kart.html) ayrı sekmelerde deneyin. Farklı telefonlarla oynamak için dosyaları herkesin erişebildiği statik bir sunucuda yayımlayın.

### Kart seçimi ve çekiliş

- **Kartları Oluştur** ile 1–10 rastgele kart hazırlayın. Her kartın altındaki bağlantıyı oyuncuya verin veya 16 sayıyı kâğıda geçirin. Bağlantılara çekiliş boyunca **Oyuncu kartları** bölümünden erişebilirsiniz.
- **Hazır kartlarla oynamak** için her oyuncu `kart.html` sayfasında **Hazır kartlar → Özgün · 99** yolunu izleyip farklı bir kart numarası seçsin. Bu kartlar çekiliş ekranında rastgele üretilenlerden farklıdır. **Klasik · 90** için ayrı bir 1–90 çekilişi gerekir.
- **Oyuna Başla** ile çekilişe geçin. **Numara Çek** ile tek sayı çekin veya **Otomatik Çekiliş** için 3, 5 ya da 10 saniye seçin. Türkçe anonslar cihazın sunduğu seslere bağlıdır.
- Sayıya dokunarak işaret koyun veya kaldırın. İlk ve ikinci yatay sıra çinko, tüm kart tombaladır. Kazananı çekiliş ekranındaki sayılarla doğrulayın.

### Gizlilik ve sınırlar

Sekmeyi değiştirmek otomatik çekilişi durdurur. Çekiliş ve kartlar arasında otomatik eşitleme yoktur. Yeni turda her oyuncu kendi kartını sıfırlar. Sayfayı yenilemek çekilişi sıfırlar. Kart işaretleri tarayıcının `localStorage` alanında kalır. Kart bağlantısı yalnızca kart bilgilerini taşır. İndirilen görsel işaretleri de gösterir. Çekiliş ekranı [Outfit](fonts/LICENSE.txt) yazı tipini yerel dosyalardan yükler.

## Testler

Çekilişi, sıfırlamayı ve kart bağlantılarını Node.js 18 veya üzeriyle sınamak için `node --test tests/rules.test.js` komutunu çalıştırın.

## English

Run the Python 3 command above from the project folder. Open the [caller](http://127.0.0.1:8002/) and a [player card](http://127.0.0.1:8002/kart.html) in separate tabs. The command serves this device only. For multiple phones, use a static host everyone can reach. The interface is in Turkish.

1. Use **Kartları Oluştur** to generate 1–10 random cards. Share the link under each card or copy its 16 numbers onto paper. Card links stay available under **Oyuncu kartları** during the draw.
2. For preset cards, open `kart.html` and choose **Hazır kartlar → Özgün · 99**. Pick a different preset card for each player. These are independent of the randomly generated cards. The classic 90-ball cards require a separate 1–90 caller.
3. Select **Oyuna Başla**. Use **Numara Çek** for one draw or **Otomatik Çekiliş** for 3, 5 or 10 second intervals. Numbers from 1 to 99 are drawn without replacement. Turkish speech depends on device support.
4. Tap a number to mark or unmark it. Claim the first row, second row or full card and check the result against the caller’s board.

**Privacy and limits.** Switching tabs stops automatic draws. Cards and draws do not sync. Each player resets their card before the next round. Reloading resets the draw. Card marks persist in the browser’s `localStorage`. Card links omit marks, while downloaded images include them. The caller uses a local copy of [Outfit](fonts/LICENSE.txt) from @fontsource-variable/outfit 6.0.1.

Run `node --test tests/rules.test.js` with Node.js 18 or later to check drawing, resetting and card codes.
