# CueStrike

Bir 8 top bilardo oyunu. Kayıt olup 1 ile 10 arasında bir zorluk seviyesindeki bilgisayara karşı oynayabilir ya da aynı telefonda bir arkadaşınla sırayla oynayabilirsin. Bilgisayarı yenenler her seviyenin kendi liderlik tablosunda, en hızlı galibiyetlerine göre sıralanıyor. Fizik motoru, kural motoru, bilgisayar rakibi ve tüm görsel çizimler hazır bir oyun motoru kullanılmadan TypeScript ile yazıldı. Hesaplar, oyuncular, maçlar, istatistikler, başarımlar ve ayarlar telefondaki SQLite veritabanında saklanıyor; internet bağlantısı gerekmiyor.

MBP221 Mobil Uygulama Geliştirme dersi final projesi · Emirhan Öz (20252425222)

<p align="center">
  <img src="docs/screenshots/oyun.png" alt="Oyun ekranı: masa, nişan çizgisi, falso seçici ve güç çubuğu" width="100%">
</p>

<p align="center">
  <img src="docs/screenshots/ana-menu.png" alt="Ana menü" width="49%">
  <img src="docs/screenshots/oyun-bilgisayar.png" alt="Bilgisayar nişan alıyor" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/oyun-klasik.png" alt="Klasik temada yeşil çuhalı masa" width="49%">
  <img src="docs/screenshots/duraklat.png" alt="Duraklat menüsü ve tema seçimi" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/bilgisayara-karsi.png" alt="Bilgisayara karşı: seviye seçimi" width="49%">
  <img src="docs/screenshots/liderlik-bilgisayar.png" alt="Seviye 10 liderlik tablosu" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/hesap.png" alt="Hesap ekranı" width="49%">
  <img src="docs/screenshots/liderlik.png" alt="İki kişilik liderlik tablosu" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/mac-detayi.png" alt="Maç detayı" width="49%">
  <img src="docs/screenshots/oyuncu-profili.png" alt="Oyuncu profili" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/nasil-oynanir.png" alt="Nasıl oynanır ekranı" width="49%">
  <img src="docs/screenshots/ayarlar.png" alt="Ayarlar ekranı" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/oyuncu-ekle.png" alt="Oyuncu ekleme formu" width="49%">
</p>

## Özellikler

- **Gerçekçi fizik:** kayma ve yuvarlanma sürtünmesi, üst, alt ve yan falso, top-top ve bant çarpışmaları, cepler. Fizik sabit zaman adımıyla ilerlediği için aynı vuruş her cihazda aynı sonucu veriyor.
- **8 top kuralları:** açık masa, grup atama, 4 faul türü (beyaz cebe, temas yok, yanlış top, bant yok), top elde, 8 numarayla kazanma ve kaybetme. Kurallar WPA kurallarını temel alıyor.
- **Nişan, isteka ve ince ayar:** parmak masanın herhangi bir yerinde sürüklenince isteka beyaz topun çevresinde parmakla birlikte dönüyor; parmağın topun üstünde durması gerekmiyor, bir topa dokunmak istekayı doğrudan o topa çeviriyor. Güç, sağdaki isteka biçimli çubuk aşağı çekilerek veriliyor; çekmeye çubuğun neresinden başlanırsa başlansın %100'e ulaşılıyor; bırakınca masadaki isteka öne gidip beyaz topa vuruyor, bilgisayar da aynı şekilde vuruyor. Sağ alttaki ince ayar pedi açıyı az az çeviriyor: parmağı 10 nokta kaydırmak 1°, pedin bir kenarına dokunmak 0,25°.
- **Nişan yardımı:** hayalet top ile hedef topun ve beyaz topun gideceği yön.
- **Hesaplar:** kullanıcı adı ve şifreyle kayıt olma, giriş ve çıkış. Hesaplar yalnızca telefonda tutuluyor; şifre düz metin olarak değil, rastgele bir tuzla PBKDF2-SHA256 ile karılmış (hash) olarak saklanıyor.
- **Bilgisayar rakibi (seviye 1–10):** bilgisayar her vuruşta tüm cepler için hayalet top atışlarını hesaplıyor; kesme açısına, mesafeye, cebe giriş açısına, aradaki toplara ve beyazın cebe düşme riskine göre puanlayıp birini seçiyor. Seviye düştükçe nişan ve güç hatası artıyor, en iyi atışı seçme olasılığı azalıyor. Top eldeyken beyazı en iyi atışa göre yerleştiriyor, atış yoksa güvenli oynuyor.
- **Seviye seviye liderlik tablosu:** bilgisayarı yenen hesaplar her seviyede en hızlı galibiyet süresine göre, eşitlikte bilgisayarın masada bıraktığı top sayısına göre sıralanıyor.
- **Oyuncu yönetimi:** avatar ve renk seçerek oyuncu ekleme, düzenleme, silme.
- **Maç kaydı:** her maçın sonucu, süresi, iki oyuncunun istatistikleri ve tüm vuruşlar veritabanına yazılıyor.
- **Maç geçmişi ve detayı:** istatistik tablosu, açılan başarımlar, vuruş zaman çizelgesi.
- **Liderlik tablosu ve oyuncu profili:** galibiyet oranı, sokulan top, faul ortalaması, en uzun seri, galibiyet serileri. Hepsi SQL toplama sorgularıyla hesaplanıyor.
- **18 başarım:** ilk galibiyet, açılışta top sokma, faulsüz maç, 3 maçlık galibiyet serisi, masayı tek seferde temizleme, 10 maç, banttan 8, geri çekmeyle sokuş. Bunlara ilk maç, ilk top, tek vuruşta iki top, üst üste 3 top, bir maçta 5 top, takip vuruşuyla sokuş, yan falsoyla sokuş, 10 dakikadan kısa galibiyet ve 3 maç gibi kolay başarımlar eklendi. En zoru "Açılıştan Bitiriş": açılışı yapıp rakibe hiç sıra vermeden kazanmak.
- **Duraklat menüsü:** devam et, yeniden başlat, ana menü, hızlı ayarlar. Süren bir maçtan çıkmadan ya da maçı baştan başlatmadan önce onay soruluyor. Telefonun geri tuşu da menüyü açıyor; vuruş sürerken toplar duruyor.
- **Ses ve titreşim:** top, bant ve cep sesleri fizik olaylarından çalıyor, çarpmanın şiddeti sese yansıyor.
- **5 tema** (Neon, Classic, Aqua, Ruby, Chill): menüler ve masa çuhası temaya göre değişiyor; Classic yeşil çuhalı, ahşap bantlı bilinen bilardo masası, Neon'da bantlar ve toplar ışıldıyor. Tema ayarlardan ya da maç sırasında duraklat menüsünden değiştirilebiliyor. Ana ekranın 3B arka planı ve logosu her tema için ayrı render edildi.
- **Animasyonlar:** toplar yuvarlanırken numaraları ve çizgileri fizikteki dönüşe göre 360° dönüyor; falsolu vuruşta top yuvarlanmadan önce kendi etrafında da dönüyor. Top cebe düşerken küçülüp cebin içine kayıyor.
- **2 dil** (Türkçe, İngilizce): ilk açılışta telefonun dili seçiliyor.

## Kullanılan teknolojiler

| Alan                         | Teknoloji                                                 |
| ---------------------------- | --------------------------------------------------------- |
| Uygulama çatısı              | Expo SDK 58, React Native 0.88, React 19                  |
| Dil                          | TypeScript 6                                              |
| Ekranlar arası geçiş         | expo-router (dosya tabanlı yönlendirme)                   |
| Masa ve top çizimi           | @shopify/react-native-skia                                |
| Topların her karede hareketi | react-native-reanimated (shared value)                    |
| Veritabanı                   | expo-sqlite (lokal SQLite)                                |
| Şifre hash'leme              | @noble/hashes (PBKDF2-SHA256), expo-crypto (rastgele tuz) |
| Ses ve titreşim              | expo-audio, expo-haptics                                  |
| Ekran yönü                   | expo-screen-orientation (tüm uygulama yatay)              |
| Cihaz dili                   | expo-localization                                         |
| İkonlar                      | @expo/vector-icons (Material Community Icons)             |
| Test                         | Jest (jest-expo), Node'un yerleşik `node:sqlite` modülü   |
| Kod kalitesi                 | ESLint (eslint-config-expo), Prettier                     |

Tüm kütüphaneler, sürümleri, lisansları ve kullanılan dış bilgiler [KAYNAKLAR.md](KAYNAKLAR.md) dosyasında.

## Kurulum ve çalıştırma

Gerekenler: [Node.js](https://nodejs.org) 22.13 veya üstü, Git, telefonda **Expo Go** (SDK 58) ya da Android emülatörü.

```powershell
git clone https://github.com/Emirhan-Ozz/CueStrike.git
cd CueStrike
npm install
npx expo start
```

Terminalde çıkan QR kodu telefondaki Expo Go ile okut. Telefon ve bilgisayar aynı Wi-Fi ağında olmalı.

**Android emülatöründe:** emülatör açıkken ayrı bir terminalde aşağıdaki komutu çalıştır, sonra Expo'yu `--localhost` ile başlatıp terminalde `a` tuşuna bas.

```powershell
adb reverse tcp:8081 tcp:8081
```

```powershell
npx expo start --localhost
```

**Diğer komutlar:**

| Komut               | Ne yapar                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm test`          | 120 birim testini çalıştırır                                                                                             |
| `npm run typecheck` | TypeScript tip kontrolü                                                                                                  |
| `npm run lint`      | ESLint                                                                                                                   |
| `npm run format`    | Prettier ile biçimlendirme                                                                                               |
| `npm run sounds`    | Ses efektlerini `assets/sounds/` içine yeniden üretir                                                                    |
| `npm run images`    | Uygulama ikonunu ve açılış görselini Blender ile `assets/` içine yeniden üretir (Blender kurulu ve PATH üzerinde olmalı) |

## Klasör yapısı

```
CueStrike/
├── app/                    Ekranlar (expo-router: her dosya bir ekran)
│   ├── index.tsx           Ana menü
│   ├── account.tsx         Giriş yapma ve kayıt olma
│   ├── cpu.tsx             Bilgisayara karşı: seviye seçimi
│   ├── game.tsx            Oyun ekranı
│   ├── match/new.tsx       Oyuncu seçimi
│   ├── players/            Oyuncu listesi, ekleme, düzenleme
│   ├── profile/[id].tsx    Oyuncu profili
│   ├── history/            Maç geçmişi ve maç detayı
│   ├── leaderboard.tsx     Liderlik tablosu
│   ├── how-to-play.tsx     Nasıl oynanır
│   └── settings.tsx        Ayarlar
├── src/
│   ├── physics/            Fizik motoru (saf TypeScript, React'ten bağımsız)
│   ├── rules/              8 top kural motoru ve beyaz top yerleştirme
│   ├── game/               Raf dizilimi, simülasyon döngüsü, güç çubuğu, falso seçici, ince ayar
│   ├── match/              Maç akışı, maç sonu, duraklat menüsü, maç kaydı
│   ├── ai/                 Bilgisayar rakibi (atış seçimi, beyaz top yerleştirme)
│   ├── account/            Şifre hash'leme, giriş ve oturum
│   ├── render/             Skia bileşenleri: masa, dönen toplar, isteka, nişan çizgisi
│   ├── db/                 Bağlantı, migration, seed, repository katmanı
│   ├── achievements/       Başarım kuralları ve rozet bileşeni
│   ├── feedback/           Ses ve titreşim
│   ├── settings/           Ayarların okunması, saklanması ve ayar bileşenleri
│   ├── players/            Oyuncu formu, avatar ve renk seçenekleri
│   ├── theme/              5 tema
│   ├── i18n/               tr.json, en.json ve çeviri fonksiyonu
│   ├── format/             Tarih, süre biçimlendirme
│   └── components/         Ortak arayüz bileşenleri (Button, Card, Screen...)
├── scripts/                Ses ve görsel üreten betikler
├── assets/                 İkon, açılış görseli, sesler
└── docs/                   Kod anlatımı, yol haritası, ekran görüntüleri
```

Her modülün ne yaptığı ve nasıl çalıştığı [docs/kod-anlatimi.md](docs/kod-anlatimi.md) dosyasında anlatılıyor. Kodun içinde yorum satırı yok; açıklamalar bu dosyada.

## Mimari

Kod katmanlara ayrıldı. Alttaki katmanlar üsttekileri bilmiyor:

```mermaid
flowchart TD
    A["app/ ekranlar"] --> M["match/ maç akışı"]
    A --> D["db/ repository katmanı"]
    M --> G["game/ simülasyon döngüsü"]
    M --> R["rules/ kural motoru"]
    M --> F["feedback/ ses ve titreşim"]
    M --> AI["ai/ bilgisayar rakibi"]
    AI --> R
    G --> P["physics/ fizik motoru"]
    R --> P
    A --> V["render/ Skia çizimi"]
    D --> S[("SQLite")]
```

- **`physics/` ve `rules/`** saf fonksiyonlardan oluşuyor; React, ekran ya da veritabanı bilmiyorlar. Bu yüzden telefon olmadan Jest ile test edilebiliyorlar.
- **Bir vuruşun yolculuğu:**
  1. Oyuncu güç çubuğunu bırakınca isteka 120 ms içinde öne gidip beyaz topa değiyor, ardından `useMatch` vuruşu `useTableSimulation`a veriyor.
  2. Simülasyon döngüsü her ekran karesinde fiziği 1/120 saniyelik adımlarla ilerletiyor. Çarpışma ve cep olaylarını topluyor, top konumlarını ve topların ne kadar döndüğünü Reanimated üzerinden Skia'ya aktarıyor.
  3. Toplar durunca olay listesi kural motoruna (`judgeShot`) gidiyor; kural motoru faulü, sırayı, grupları ve kazananı belirliyor.
  4. Maç bitince sonuç tek bir transaction içinde veritabanına yazılıyor, ardından başarımlar kontrol ediliyor.
- **Nişan almak React'i çalıştırmıyor:** nişan yönü React state'i değil, Reanimated shared value'su. Parmak hareket ettikçe nişan tahmini ve isteka UI thread'inde yeniden hesaplanıp çiziliyor; ekranın geri kalanı yeniden çizilmiyor.
- **Bilgisayarın sırası:** sıra bilgisayara geçince oyun ekranı kısa bir düşünme süresi bekliyor, `planCpuShot` ile atışı seçiyor, nişan çizgisini ve güç çubuğunu gösteriyor, sonra vuruşu oyuncunun vuruşuyla aynı yoldan simülasyona veriyor. Bilgisayar fizik simülasyonu çalıştırmıyor; atışları geometriyle ve sürtünme formülüyle hesaplıyor, bu yüzden telefonda beklemeden karar veriyor.
- **Ekranlar SQL görmüyor.** Tüm sorgular `src/db/repositories/` içindeki repository'lerde: `players`, `accounts`, `matches`, `cpuMatches`, `stats`, `achievements`, `settings`.

## Veritabanı şeması

Lokal SQLite (`cuestrike.db`), 8 tablo. Şema `src/db/migrations.ts` içinde, sürümü `PRAGMA user_version` ile tutuluyor. Yabancı anahtarlar açık (`PRAGMA foreign_keys = ON`), sık sorgulanan sütunlarda index var.

```mermaid
erDiagram
    players ||--o{ matches : "oynar"
    players ||--o{ match_player_stats : "sahip"
    matches ||--|{ match_player_stats : "içerir"
    matches ||--o{ shots : "içerir"
    players ||--o{ player_achievements : "kazanır"
    achievements ||--o{ player_achievements : "açılır"
    matches |o--o{ player_achievements : "açıldığı maç"
    players ||--o{ cpu_matches : "bilgisayara karşı oynar"

    players {
        INTEGER id PK
        TEXT name "aktif oyuncular arasında benzersiz"
        TEXT avatar_key
        TEXT color
        TEXT password_hash "yalnızca hesaplarda"
        TEXT password_salt "yalnızca hesaplarda"
        INTEGER created_at
        INTEGER deleted_at "yumuşak silme"
    }
    cpu_matches {
        INTEGER id PK
        INTEGER player_id FK
        INTEGER level "1-10"
        INTEGER player_won "0, 1"
        TEXT win_reason
        INTEGER started_at
        INTEGER ended_at
        INTEGER duration_sec
        INTEGER cpu_balls_left "0-7"
        INTEGER balls_potted
        INTEGER fouls
        INTEGER shots
    }
    matches {
        INTEGER id PK
        INTEGER player1_id FK
        INTEGER player2_id FK
        INTEGER winner_id FK
        TEXT win_reason "eight_potted, eight_early, eight_scratch"
        INTEGER started_at
        INTEGER ended_at
        INTEGER duration_sec
    }
    match_player_stats {
        INTEGER match_id PK, FK
        INTEGER player_id PK, FK
        TEXT ball_group "solid, stripe"
        INTEGER balls_potted
        INTEGER fouls
        INTEGER shots
        INTEGER break_pots
        INTEGER longest_run
    }
    shots {
        INTEGER match_id PK, FK
        INTEGER shot_no PK
        INTEGER player_id FK
        INTEGER potted_count
        TEXT foul_type
    }
    achievements {
        INTEGER id PK
        TEXT key "benzersiz"
        TEXT title_tr
        TEXT title_en
        TEXT desc_tr
        TEXT desc_en
        TEXT icon_key
        INTEGER sort_order
    }
    player_achievements {
        INTEGER player_id PK, FK
        INTEGER achievement_id PK, FK
        INTEGER match_id FK
        INTEGER unlocked_at
    }
    settings {
        TEXT key PK
        TEXT value
    }
```

| Tablo                 | Ne saklıyor                                                                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `players`             | Oyuncular ve hesaplar. Hesabın şifresi hash ve tuz olarak tutuluyor. Silinen oyuncu `deleted_at` ile işaretleniyor, böylece eski maçları geçmişte kalıyor. |
| `cpu_matches`         | Bilgisayara karşı oynanan her maç: seviye, kazanan, süre, bilgisayarın masada bıraktığı top, oyuncunun istatistikleri.                                     |
| `matches`             | Her maçın oyuncuları, kazananı, kazanma nedeni ve süresi.                                                                                                  |
| `match_player_stats`  | Bir maçta her oyuncunun grubu, sokduğu top, faul, vuruş, açılışta sokulan top ve en uzun serisi.                                                           |
| `shots`               | Maçtaki her vuruş: kim vurdu, kaç top girdi, faul türü. Maç detayındaki zaman çizelgesi buradan geliyor.                                                   |
| `achievements`        | 18 başarımın iki dildeki adı ve açıklaması (uygulama açılışında seed ediliyor).                                                                            |
| `player_achievements` | Hangi oyuncunun hangi başarımı, hangi maçta, ne zaman açtığı.                                                                                              |
| `settings`            | Tema, dil, ses, titreşim, nişan yardımı.                                                                                                                   |

Liderlik tablosu ve profil istatistikleri `GROUP BY`, `SUM`, `AVG`, `COUNT` ile; galibiyet serileri ise pencere fonksiyonlarıyla (`ROW_NUMBER() OVER`) tek sorguda hesaplanıyor (`src/db/repositories/statsRepository.ts`). Bilgisayar liderlik tablosu da her oyuncunun o seviyedeki en iyi galibiyetini `ROW_NUMBER() OVER (PARTITION BY ...)` ile seçiyor (`src/db/repositories/cpuMatchRepository.ts`).

## Testler

19 test dosyasında 120 test var:

- **Fizik:** durma, takip ve geri çekme, 90 derece ayrılma, enerjinin artmaması, bant, cep, aynı vuruşun aynı sonucu vermesi, nişan tahmini, her yönde nişan çizgisinin ince adımlı bir aramayla aynı yerde durması.
- **Kurallar:** açık masa, grup atama, 4 faul türü, top elde, 8 ile kazanma ve kaybetme, beyaz top yerleştirme.
- **Bilgisayar rakibi:** düz bir atışı sokma, açılış, beyaz top yerleştirmenin kurallara uyması, güvenli oyun ve seviye 10'un seviye 1'den daha çok top sokup daha az faul yapması. Rastgelelik sabit tohumlu bir üreteçle verildiği için sonuçlar her çalıştırmada aynı.
- **Hesaplar:** şifre hash'inin doğrulanması, yanlış şifrenin ve farklı tuzun reddedilmesi.
- **Veritabanı:** repository'ler, hesaplar, seviye seviye bilgisayar liderlik tablosu, liderlik sorgusu, galibiyet serisi, transaction'ın hata durumunda geri alınması. Bu testler gerçek SQLite üzerinde, Node'un `node:sqlite` modülüyle çalışıyor.
- **Topların dönüşü:** sağa yuvarlanan topun üstündeki numaranın öne dönmesi, bir çevre boyu yuvarlanınca tam tur atması, eksenlerin binlerce adımdan sonra da birim uzunlukta ve birbirine dik kalması.
- **Nişan hareketi:** parmağın beyaz topun çevresinde döndüğü açı kadar istekanın dönmesi, başladığı yere dönen parmağın nişanı da geri getirmesi, güç çubuğunun her yerinden tam güce ulaşılması, dokunulan topa nişan alınması.
- **Diğer:** başarım kuralları, maç kaydı, ses seçimi, ayarlar, çeviri ve biçimlendirme.

```powershell
npm test
```

## Kaynaklar

Kullanılan tüm kütüphaneler, lisansları ve dış kaynaklar [KAYNAKLAR.md](KAYNAKLAR.md) dosyasında. Kısaca:

- Tüm kütüphaneler açık kaynak (MIT; TypeScript Apache-2.0). Şifre hash'leme için @noble/hashes (MIT) ve expo-crypto (MIT) kullanıldı.
- **Sesler ve görseller dışarıdan alınmadı:**
  - 6 ses efekti `scripts/generate-sounds.mjs` ile kodda sentezlendi.
  - Uygulama ikonu, açılış görseli, ana ekranın arka planı ve logosu `scripts/render-art.py` betiğiyle Blender'da 3B olarak modellenip render edildi.
  - Masa, toplar ve isteka uygulama içinde Skia ile çiziliyor.
- **İkonlar:** Material Community Icons (Apache-2.0).
- **8 top kuralları:** World Pool-Billiard Association (WPA) kurallarını temel alıyor.
- **Fizik:** top ve masa ölçüleri WPA ekipman standartlarından; sürtünme ve esneklik katsayıları Dr. Dave Alciatore'un bilardo fiziği kaynaklarından.

## Belgeler

- [docs/kod-anlatimi.md](docs/kod-anlatimi.md): modül modül kod anlatımı
- [docs/yol-haritasi.md](docs/yol-haritasi.md): kararlar, yapılanlar, karşılaşılan problemler ve çözümleri
