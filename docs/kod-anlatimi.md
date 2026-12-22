# CueStrike kod anlatımı

Bu belge, kodun içinde yorum satırı yazmak yerine hazırlandı. Her bölüm bir klasörü anlatıyor: ne yaptığını, nasıl çalıştığını ve neden öyle yazıldığını. Dosya adları kodu açıp takip edebilmek için verildi.

## İçindekiler

1. [Genel yapı](#1-genel-yapı)
2. [Uygulamanın açılışı](#2-uygulamanın-açılışı)
3. [Fizik motoru: `src/physics`](#3-fizik-motoru-srcphysics)
4. [Kural motoru: `src/rules`](#4-kural-motoru-srcrules)
5. [Simülasyon döngüsü ve kontroller: `src/game`](#5-simülasyon-döngüsü-ve-kontroller-srcgame)
6. [Çizim: `src/render`](#6-çizim-srcrender)
7. [Maç akışı: `src/match` ve `app/game.tsx`](#7-maç-akışı-srcmatch-ve-appgametsx)
8. [Veritabanı: `src/db`](#8-veritabanı-srcdb)
9. [Başarımlar: `src/achievements`](#9-başarımlar-srcachievements)
10. [Ses ve titreşim: `src/feedback`](#10-ses-ve-titreşim-srcfeedback)
11. [Ayarlar, tema ve dil](#11-ayarlar-tema-ve-dil)
12. [Ekranlar: `app/`](#12-ekranlar-app)
13. [Testler](#13-testler)
14. [Ses ve görsel üreten betikler](#14-ses-ve-görsel-üreten-betikler)
15. [Hesaplar ve oturum: `src/account`](#15-hesaplar-ve-oturum-srcaccount)
16. [Bilgisayar rakibi: `src/ai`](#16-bilgisayar-rakibi-srcai)
17. [Sorulabilecek sorular](#17-sorulabilecek-sorular)

## 1. Genel yapı

Kod katmanlara ayrıldı ve bağımlılık hep yukarıdan aşağı:

| Katman             | Klasör        | Neyi bilir                               |
| ------------------ | ------------- | ---------------------------------------- |
| Ekranlar           | `app/`        | Her şeyi kullanabilir                    |
| Maç akışı          | `src/match`   | Fizik, kurallar, ses, veritabanı tipleri |
| Bilgisayar rakibi  | `src/ai`      | Fizik ve kural tipleri                   |
| Hesaplar           | `src/account` | Veritabanı, şifre hash'leme              |
| Simülasyon döngüsü | `src/game`    | Fizik, React                             |
| Çizim              | `src/render`  | Fizik tipleri, Skia                      |
| Kurallar           | `src/rules`   | Sadece fizik olaylarının tipi            |
| Fizik              | `src/physics` | Hiçbir şey (saf TypeScript)              |
| Veritabanı         | `src/db`      | Sadece SQL ve tipler                     |

Fizik ve kural motoru React, ekran ya da veritabanı bilmiyor. Bu iki bilgiyi sağlıyor:

1. Telefon açmadan Jest ile test edilebiliyorlar.
2. Ekran tasarımı değişse bile oyunun mantığı değişmiyor.

`tsconfig.json` içindeki `@/*` yolu `src/*` klasörünü gösteriyor. Bu yüzden içe aktarmalar `@/physics/ball` gibi yazılıyor.

## 2. Uygulamanın açılışı

`app/_layout.tsx` uygulamanın kökü. Sağlayıcılar (provider) iç içe şu sırayla kuruluyor:

1. **`DatabaseProvider`** (`src/db/DatabaseProvider.tsx`): expo-sqlite'ın `SQLiteProvider` bileşeniyle `cuestrike.db` dosyasını açıyor. Açılırken `initializeDatabase` çalışıyor (bkz. [8](#8-veritabanı-srcdb)). Sonra repository'leri oluşturup React context ile alttaki tüm ekranlara veriyor.
2. **`SettingsProvider`** (`src/settings/SettingsProvider.tsx`): Ayarları veritabanından bir kez okuyor. Ayarlar gelene kadar hiçbir şey çizmiyor; böylece uygulama bir an yanlış tema ya da yanlış dille görünmüyor. Ayarlar okunamazsa hatayı aşağıdaki hata ekranına bırakıyor.
   Uygulama baştan sona yatay çalışıyor. `app.json` içindeki `"orientation": "landscape"` ayarı Android'e bunu bildiriyor. `_layout.tsx` de açılışta `ScreenOrientation.lockAsync(LANDSCAPE)` ile ekranı yataya kilitliyor; Expo Go gibi ayarı kendisi uygulamayan ortamlarda da aynı sonuç alınıyor. Ekranlar arasında geçerken telefon hiç dönmüyor. Durum çubuğu da tüm uygulamada gizli, çünkü yatayda dikey alan dar.

3. **`SessionProvider`** (`src/account/SessionProvider.tsx`): Hangi hesabın giriş yaptığını tutuyor (bkz. [15](#15-hesaplar-ve-oturum-srcaccount)).
4. **`Navigator`**: expo-router'ın `Stack` bileşeni. Başlık çubuğu yok, her ekran kendi başlığını çiziyor. Arka plan rengi temadan geliyor. Açılış ekranı (`expo-splash-screen`) burada gizleniyor.

`_layout.tsx` ayrıca bir `ErrorBoundary` dışa aktarıyor; expo-router bunu tüm uygulamanın çevresine koyuyor. Veritabanı açılamazsa ya da bir ekranın sorgusu başarısız olursa boş ekran yerine "Bir şeyler ters gitti" ekranı ve "Tekrar dene" düğmesi çıkıyor. Bu ekran ayarlara ulaşamayabileceği için Neon renklerini ve telefonun dilini kullanıyor; tekrar denemek kayıtlı verileri silmiyor.

## 3. Fizik motoru: `src/physics`

### Birimler ve koordinatlar

Fizik gerçek birimlerle çalışıyor: metre, saniye, metre/saniye. Masa 9 ft'lik masanın oyun alanı kadar: 2,54 × 1,27 m. Top yarıçapı 0,028575 m (57,15 mm çap).

- Koordinat sistemi oyun alanının sol üst köşesinden başlıyor.
- `x` masanın uzun kenarı boyunca, `y` kısa kenarı boyunca ve aşağı doğru artıyor.
- Ekrana çizerken bu koordinatlar piksele çevriliyor (bkz. [6](#6-çizim-srcrender)). Fizik ekran boyutunu hiç bilmiyor.

### `vector.ts`

2 boyutlu vektör işlemleri: toplama, çıkarma, ölçekleme, iç çarpım, uzunluk, normalleştirme ve bir noktaya bir doğru parçası üzerindeki en yakın nokta (`closestPointOnSegment`). Hepsi yeni nesne döndürüyor, girdiyi değiştirmiyor.

### `ball.ts`

Bir top şunlardan oluşuyor:

- `number`: topun numarası. 0 beyaz top, 8 siyah top.
- `position`: konum.
- `velocity`: hız.
- `spin`: açısal hız, 3 bileşenli.
  - `spin.x` ve `spin.y` yatay eksenler etrafındaki dönüş. Üst ve alt falso, yani topun ileri ya da geri yuvarlanması bunlarla tutuluyor.
  - `spin.z` dikey eksen etrafındaki dönüş, yani yan falso.
- `pocketed`: top cebe girdi mi.

### `constants.ts`

Tüm fizik sabitleri tek yerde:

- **Kayma sürtünmesi 0,2, yuvarlanma sürtünmesi 0,015:** top çuhada kayarken ve yuvarlanırken ne kadar yavaşlıyor.
- **Toplar arası esneklik 0,95:** çarpışmada enerjinin ne kadarı korunuyor.
- **Bant esnekliği 0,75 ve bant sürtünmesi 0,2.**
- **Vuruş hızı 0,3–9 m/s arasında.**
- **İsteka ucu, top merkezinden en fazla yarıçapın yarısı kadar kaydırılabiliyor:** daha fazlası gerçekte ıska olur.
- **Zaman adımı 1/120 saniye.**

Değerlerin kaynakları KAYNAKLAR.md'de.

### `table.ts`

- **Bantlar** doğru parçalarıyla tanımlanıyor. Cep ağızlarındaki eğik çeneler de birer doğru parçası. Sadece sol üst çeyrek elle yazıldı; geri kalanı x ve y eksenlerinde aynalanarak (`mirrorX`, `mirrorY`) üretiliyor. Böylece masa simetrik kalıyor ve kod kısalıyor.
- **Cepler** bir merkez ve yarıçapla tanımlanıyor. Orta cepler köşe ceplerinden biraz büyük ve bandın biraz dışında.
- **Kırış çizgisi** (`HEAD_STRING_X`) masanın ilk çeyreğinde. Beyaz topun başlangıç noktası (`HEAD_SPOT`) ve rafın tepesi (`FOOT_SPOT`) de burada tanımlı.
- **`isOnPlayingSurface`:** bir noktaya top konabilir mi diye bakıyor. Nokta oyun alanının içinde olmalı, bir banda ya da cebe değmemeli.

### `strike.ts`: isteka vuruşu

`strikeCueBall` beyaz topa hız ve dönüş veriyor:

- **Hız:** güç (0–1) hız aralığına doğrusal olarak çevriliyor.
- **Dönüş:** İsteka topa merkezin `h` kadar üstünden vurursa, katı cisim dinamiğine göre topa `ω = 5·v·h / (2·R²)` açısal hız biniyor. Buradaki 5/2 katsayısı dolu kürenin eylemsizlik momentinden (2/5·m·R²) geliyor.
  - Üstten vuruş, topa doğal yuvarlanma yönünde dönüş veriyor: top hedefe çarptıktan sonra ileri gidiyor (takip).
  - Alttan vuruş ters dönüş veriyor: top geri geliyor (geri çekme).
  - Yandan vuruş `spin.z` oluyor ve bantta etkisini gösteriyor.

### `motion.ts`: sürtünme

Bir topun çuhaya değdiği noktanın kayma hızı:

```
kayma = (vx − R·ωy, vy + R·ωx)
```

Bu formül, topun merkezinin hızına dönüşten gelen hızı ekliyor. Kayma sıfırsa top kaymadan yuvarlanıyor demek.

- **Kayma hâli (`slide`):**
  - Sürtünme kuvveti kaymanın tersine etki ediyor.
  - Hız her adımda `μ·g·dt` kadar azalıyor.
  - Aynı kuvvet topu döndürdüğü için açısal hız da `5·μ·g·dt / (2R)` kadar değişiyor.
  - Kayma çok küçüldüğünde top doğrudan yuvarlanmaya geçiriliyor. Bu anda hız, kaymanın 2/7'si kadar değişiyor; bu oran temas noktasına göre açısal momentumun korunmasından geliyor. Böylece küçük sayılarla salınım olmuyor.
- **Yuvarlanma hâli (`roll`):** Yavaşlama çok daha az (`μ_yuvarlanma·g`), dönüş hep hızla uyumlu tutuluyor (`rollNaturally`).
- **Yan falso:** Çuhada yavaş yavaş sönüyor (`slowSideSpin`).
- **Durma:** Hız ve kayma belli bir eşiğin altına inince top durduruluyor.

Geri çekme vuruşu bu yüzden kendiliğinden çalışıyor. Beyaz top hedef topa çarpınca hızını büyük ölçüde aktarıyor ama ters dönüşü kalıyor. Sürtünme, bu dönüşü geriye doğru harekete çeviriyor.

### `collisions.ts`: çarpışmalar

- **Top-top (`resolveBallCollision`):**
  1. İki topun merkezleri arasındaki mesafe çaptan küçükse çarpışma var.
  2. Önce üst üste binen kısım iki topa eşit paylaştırılarak ayrılıyor.
  3. Sonra merkezleri birleştiren doğru (normal) boyunca bir itme uygulanıyor: `J = (1 + e) / 2 · yaklaşma hızı`. Toplar eşit kütleli olduğu için `/2` var.
  4. Toplar birbirinden uzaklaşıyorsa itme uygulanmıyor. Böylece aynı çarpışma iki kez işlenmiyor.

  Fonksiyon çarpışma hızını döndürüyor; bu hız ses şiddeti için kullanılıyor.

- **Top-bant (`resolveCushionCollision`):**
  1. Topun banda en yakın noktası bulunuyor. Mesafe yarıçaptan küçükse top banttan dışarı itiliyor.
  2. Hızın banda dik bileşeni, bant esnekliğiyle ters çevriliyor.
  3. Banda paralel bileşene, yan falsodan gelen kaymaya göre sürtünme uygulanıyor. Sürtünme iki sınırla kısıtlı: Coulomb sınırı (`μ·(1+e)·|dik hız|`) ve kaymayı tamamen durdurmaya yetecek kadarı (2/7). Yan falsonun bantta topu saptırması buradan geliyor.
- **Cep:** Topun merkezi cep dairesinin içine girdiyse top cebe düşüyor ve masadan kalkıyor.

### `simulation.ts`: bir zaman adımı

`stepSimulation(balls)` fiziği 1/120 saniye ilerletiyor ve o adımda olan olayların listesini döndürüyor. Üç tür olay var:

- `ballHit`: iki top çarpıştı. Çarpışma hızını da taşıyor.
- `cushionHit`: bir top banda çarptı.
- `pocketed`: bir top cebe girdi.

**Tünelleme önlemi:** Hızlı bir top bir adımda diğer topun içinden geçip gidebilir. Bunu önlemek için adım, en hızlı topa göre alt adımlara bölünüyor; hiçbir top bir alt adımda yarıçapının %40'ından fazla yol almıyor.

Her alt adımda sırasıyla:

1. Sürtünme ve hareket.
2. Tüm top çiftleri için çarpışma.
3. Bant çarpışmaları.
4. Cep kontrolü. Bir top çenelerin arasından masanın dışına kaçarsa en yakın cebe girmiş sayılıyor (güvenlik önlemi).

`simulateUntilRest` aynı adımları toplar durana kadar tekrarlıyor. Testler bunu kullanıyor.

### `prediction.ts`: nişan tahmini

`predictShot(balls, aim)` nişan çizgisinin nereye gideceğini hesaplıyor:

1. **İlk değilecek top:** Beyaz topun merkezinden çıkan ışın, her topun etrafındaki 2R yarıçaplı daireyle kesiştiriliyor (ikinci derece denklem). En yakın kesişim, beyaz topun hedef topa değeceği andaki konum, yani **hayalet top**.
2. **Bant:** Işın masa kenarına kadar ilerletiliyor. Her noktada `tableClearance` (`table.ts`) topun en yakın banda ya da cebe değmeden gidebileceği mesafeyi veriyor. Işın bu kadar ileri atlıyor; mesafe `R/4`ten kısaysa yine `R/4` ilerliyor ve o noktanın engelli olup olmadığına bakıyor. Engele çarpınca 12 kez ikiye bölünerek (ikili arama) kesin nokta bulunuyor. Masanın ortasında ışın birkaç atlamada bandın yakınına geliyor; eskiden her nişanda yüzlerce `R/4` adımı atılıyordu. Ölçümde tahmin süresi nişan başına 11 ms'den 0,4 ms'ye indi.
3. **Yönler:** Hedef top, iki merkezi birleştiren doğru boyunca gidiyor. Beyaz top ise bu doğruya dik yönde ayrılıyor; bu, falsosuz vuruşlardaki "90 derece kuralı".

`predictShot`, `table.ts` içindeki engel fonksiyonları ve `vector.ts` içindeki yardımcılar `'worklet'` satırıyla başlıyor. Bu satır, Reanimated'ın aynı fonksiyonu UI thread'inde de çalıştırabilmesini sağlıyor; nişan çizgisi bu sayede parmağı React'e uğramadan izliyor (bkz. [6](#6-çizim-srcrender)). Normal JavaScript'te ve testlerde fonksiyonlar aynen çalışıyor.

## 4. Kural motoru: `src/rules`

### `eightBall.ts`

Maçın tüm durumu tek bir nesnede (`MatchState`):

- sıranın kimde olduğu;
- grupların atanıp atanmadığı;
- sıradaki vuruşun kırış olup olmadığı;
- beyaz topun elde olup olmadığı;
- kazanan ve kazanma nedeni;
- o anki seri;
- iki oyuncunun istatistikleri;
- vuruş listesi.

`judgeShot(state, ballsOnTable, events)` saf bir fonksiyon. Eski durumu ve vuruşun fizik olaylarını alıp yeni bir durum döndürüyor, eski durumu değiştirmiyor. Adımları:

1. **Cebe girenler:** olay listesinden çıkarılıyor.
2. **Faul** (`findFoul`), bu sırayla kontrol ediliyor:
   1. Beyaz cebe girdiyse `scratch`.
   2. Beyaz hiçbir topa değmediyse `no_contact`.
   3. Kırışsa daha fazla kontrol yok.
   4. Beyazın ilk değdiği top yanlışsa `wrong_ball`. Yanlış top: rakibin grubu ya da grup bitmeden 8 numara. Masa açıkken 8'e önce vurmak da yanlış.
   5. Temastan sonra hiçbir top banda gitmediyse ve top da girmediyse `no_rail`.
3. **8 numara girdiyse** (`decideEight`):
   - kırışta: yerine konuyor;
   - faulle birlikte: rakip kazanıyor;
   - oyuncunun grubu bitmemişken: rakip kazanıyor;
   - aksi hâlde: oyuncu kazanıyor.
4. **Grup atama** (`assignGroups`): Masa açıksa ve faulsüz bir vuruşta top girdiyse, giren ilk top oyuncunun grubunu belirliyor.
5. **Sıra:** Kurallı olarak top sokan oyuncu devam ediyor. Kırışta herhangi bir top girmesi yetiyor.
6. **İstatistikler ve yeni durum** hesaplanıyor. Faul olduysa rakibe top elde veriliyor: kırıştaki faulde beyaz yalnızca kırış çizgisinin gerisine (WPA kuralı), diğer faullerde masanın her yerine konabiliyor.

Fonksiyon yeni durumun yanında bir `outcome` da döndürüyor: faul, giren toplar, atanan grup, sıranın devam edip etmediği, 8'in yerine konup konmayacağı. Ekrandaki mesajlar ve sesler buradan geliyor.

### `placement.ts`

Top elde olduğunda beyaz topun nereye konabileceğini belirliyor:

- `clampToArea`: kırıştan önce ve kırışta beyaz cebe girdikten sonra topu çizginin gerisine (`kitchen`), diğer faullerden sonra tüm masaya (`table`) sınırlıyor.
- `canPlaceBall`: nokta oyun alanında mı, bir cebin ağzına çok yakın mı, başka bir topun üstünde mi diye bakıyor.
- `findFreeSpot`: 8 numara ya da beyaz top yerine konurken, istenen nokta doluysa belirli bir yönde boş yer arıyor.

## 5. Simülasyon döngüsü ve kontroller: `src/game`

### `rack.ts`

Rafı diziyor:

- 15 top üçgen şeklinde, aralarında çok küçük bir boşlukla dizildi.
- 8 numara üçüncü sıranın ortasında.
- Arka iki köşede biri düz biri çizgili top var. Bu, WPA dizilim kuralı.
- Kalan toplar Fisher–Yates algoritmasıyla karıştırılıyor.
- `random` fonksiyonu dışarıdan verilebiliyor; testler sabit bir rastgele sayı üreteciyle hep aynı rafı kurabiliyor.

### `useTableSimulation.ts`

Fizik motorunu ekrana bağlayan React hook'u.

- **Sabit zaman adımı:**
  1. Her ekran karesinde (`requestAnimationFrame`) geçen süre bir biriktiriciye ekleniyor.
  2. Birikim 1/120 saniyeyi geçtikçe `stepSimulation` çağrılıyor.
  3. Ekran 60 Hz de olsa 120 Hz de olsa fizik aynı adımlarla ilerliyor; aynı vuruş her telefonda aynı sonucu veriyor.
  4. Uygulama arka plana atılıp dönerse biriken süre 0,1 saniyeyle sınırlanıyor; fizik bir anda ileri sıçramıyor.
- **React'i yormamak:**
  - Topların konumları her karede React state'ine yazılmıyor, yoksa ekran saniyede 60 kez baştan hesaplanırdı.
  - Bunun yerine konumlar bir Reanimated `shared value`'ya (`frames`) yazılıyor. Skia bileşenleri bu değeri doğrudan okuyor.
  - React state'i (`balls`) sadece toplar durunca güncelleniyor (`publish`).
- **Topların dönüşü:** Her topun bir yönelimi var (`ballOrientation.ts`): topun kendi üç ekseninin ekrandaki yönü. Dokuz sayı olarak tutuluyor: sırayla topun x, y ve z ekseni. Fizikte dikey eksen masadan yukarı, ekranda ise masanın içine doğru; bu yüzden dönerken `spin`in x ve y bileşenlerinin işareti ters çevriliyor. Her fizik adımında top, fizikteki açısal hızı (`spin`) kadar döndürülüyor: dönme ekseni açısal hızın yönü, açı hızın büyüklüğü çarpı adım süresi; döndürme Rodrigues formülüyle yapılıyor. Kayan top falsosu kadar, yuvarlanan top ise ilerlediği mesafenin yarıçapa bölümü kadar dönüyor; yan falso da topu kendi etrafında çeviriyor. Küçük yuvarlama hataları birikip eksenleri bozmasın diye her adımdan sonra eksenler yeniden birim uzunluğa ve birbirine dik hâle getiriliyor (Gram–Schmidt). Yönelim de konumla birlikte `frames` içinde Skia'ya gidiyor.
- **Olaylar:** Her karede olan fizik olayları `onFrame` ile anında dışarı veriliyor; sesler buradan çalıyor. Toplar durunca tüm vuruşun olay listesi `onFinished` ile veriliyor; kural motoru bunu kullanıyor.
- **Duraklatma:** `setPaused(true)` olunca döngü çalışmaya devam ediyor ama süre biriktirmiyor. Menü kapanınca toplar kaldıkları yerden devam ediyor.
- **Cebe düşme:** Fizikte top cebe girdiği anda masadan kalkıyor. Ekranda ise 0,2 saniye boyunca son görüldüğü yerden cebin ortasına kayıyor, küçülüyor ve soluyor. Bunun için her topun karesinde 0 (masada) ile 1 (cepte) arasında bir `sink` değeri var. Vuruş, son top cebe tamamen düşmeden bitmiş sayılmıyor.
- **Diğer:** `placeBall`, `respotBall` ve `rerack` beyaz topu taşımak, 8'i yerine koymak ve yeni raf kurmak için.

### `PowerBar.tsx`, `SpinPicker.tsx`, `FineAim.tsx`, `aimGesture.ts`

- **Güç çubuğu:**
  - Parmağın aşağı çekildiği mesafe, tam güç için gereken çekme mesafesine bölünüp 0–1 arası güce çevriliyor. Bu mesafe sabit değil, parmağın çubuğa dokunduğu yere göre `pullLength` ile hesaplanıyor; böylece çekmeye çubuğun neresinden başlanırsa başlansın %100'e ulaşılabiliyor.
  - Çubuğun içinde küçük bir isteka var (mavi uç, açık renk gövde, koyu sap); güç arttıkça aşağı kayıyor, yani oyuncu istekayı geri çekiyormuş gibi görüyor. Masadaki isteka da aynı oranda geri çekiliyor.
  - Bırakınca isteka öne gidip vuruyor (bkz. `app/game.tsx`).
  - Güç %3'ün altındaysa vuruş iptal ediliyor; parmağı en üste geri götürüp bırakmak bu yüzden vazgeçmek demek.
- **Falso seçici:** Dokunulan nokta dairenin merkezine göre −1 ile 1 arasında bir yatay ve dikey değere çevriliyor. Daire dışına taşan dokunuşlar dairenin kenarına çekiliyor.
- **İnce ayar:** Parmakla masaya dokunarak tam açıyı tutturmak zor; bu ped nişanı az az çeviriyor. Parmak sağa ya da sola kaydıkça her nokta için 0,1° (10 noktada 1°) dönüyor; 4 noktadan az kayan bir dokunuş ise pedin hangi yarısına dokunulduysa o yöne 0,25° çeviriyor. Ekran okuyucuyla da artırılıp azaltılabiliyor.
- **`aimGesture.ts`:** Parmak hareketini nişana ve güce çeviren üç saf fonksiyon:
  - `turnAround`: Parmak beyaz topun çevresinde bir kadranı tutuyormuş gibi davranılıyor. Sürüklemenin başladığı noktadan ve parmağın şimdiki yerinden beyaz topa olan iki kol arasındaki açı `atan2(a × b, a · b)` ile tam olarak bulunuyor. Parmak topun etrafında 10° dönerse isteka da, topa uzaklığı ne olursa olsun, 10° dönüyor; parmak topa doğru ya da toptan uzağa giderse dönmüyor.
  - `pullLength`: Tam güç için gereken çekme mesafesi. Dokunulan yerden çubuğun dibine kadar olan mesafe, ama en az 120 piksel (çok kısa mesafede güç ayarlanamaz) ve en çok ekranın altına kalan yer kadar.
  - `tapTarget`: Hareketsiz bir dokunuşun hedefi. Parmağın altında (24 piksel ya da 1,5 top yarıçapı içinde) bir top varsa o topun merkezi, yoksa dokunulan nokta. Beyaz topun üstüne dokunmanın belli bir yönü olmadığı için yok sayılıyor.

## 6. Çizim: `src/render`

Masa üst üste iki Skia `Canvas` ile çiziliyor (`PoolTable.tsx`). Skia, GPU ile çizen bir 2D grafik kütüphanesi; Chrome ve Android de aynı motoru kullanıyor.

- **Alttaki tuval** çuhayı, bantları ve topları çiziyor. `memo` ile sarıldığı için sadece vuruş bitince yeniden kaydediliyor.
- **Üstteki tuval** nişan çizgisini, isteka ve beyaz top halkasını çiziyor. Dokunuşları almıyor (`pointerEvents="none"`).

Ayırmanın nedeni ölçüldü: tek tuvalde nişan her değiştiğinde Skia bütün masayı ve 16 topu yeniden kaydediyordu; emülatörde parmak her kıpırdadığında ekranın güncellenmesi 41 ms sürüyordu (saniyede 24 kare). Şimdi nişan React'i hiç çalıştırmıyor (aşağıda `AimGuide`).

- **`tableLayout.ts`:**
  - Masayı (bantlar dahil) eldeki alana sığdıracak ölçeği buluyor.
  - Fizik koordinatını piksele (`toScreen`) ve dokunulan pikseli fizik koordinatına (`toTable`) çeviriyor.
  - Fizik ile çizim arasındaki tek köprü bu dosya.
- **`TableSurface.tsx`:**
  - Ahşap çerçeve, çuha, bantlar (fizikteki bant doğru parçalarından), cepler, elmas işaretleri ve kırış çizgisi.
  - Neon temada bantların etrafına bulanıklık maskesiyle (`BlurMask`) ışıma ekleniyor.
  - Beyaz top çizginin gerisine konacaksa o alan vurgulanıyor.
- **`BallSprite.tsx`:**
  - Her top bir gölge, bir gövde, numara ve bir parlama noktasıyla çiziliyor.
  - Gövde küçük bir shader (Skia'nın `RuntimeEffect`i, SkSL dilinde): topun dairesindeki her piksel için kürenin o noktası bulunuyor, topun yönelimine göre topun kendi eksenlerine çevriliyor. Çizgili toplarda renk, topun y eksenine göre yüksekliği 0,55'ten küçük olan bantta; numara daireleri topun z ekseninin iki ucunda. Böylece top dönünce bant eğiliyor, numara dairesi kenara kayıp basıklaşıyor ve topun öbür yüzüne geçiyor. Kenarlar, eksenin ekranda ne hızlı değiştiği hesaplanarak yaklaşık bir nokta genişliğinde yumuşatılıyor; kenarda bulanıklık ya da tırtık olmuyor.
  - Numara metni iki kez (topun iki yüzü için) çiziliyor. Metnin düz hâlini küre yüzeyine yansıtan 2×2 matris, Skia'ya "döndür, ölçekle, döndür" dönüşümleri olarak veriliyor (2×2 tekil değer ayrışımının kapalı formülü). Numara kenara yaklaştıkça soluyor, arkaya geçince görünmüyor.
  - Konum `useDerivedValue` ile doğrudan `frames` shared value'sundan okunuyor; top hareket ederken React hiç çalışmıyor. Cebe düşerken `sink` değerine göre küçülüp soluyor.
  - Neon temada her topun etrafında kendi renginde hafif bir ışıma var (`BlurMask`, `outer` stili sadece topun dışını boyuyor).
- **`AimGuide.tsx`:** Beyazdan hayalet topa kesikli çizgi ve hayalet topun dairesi çiziliyor. Nişan yardımı açıksa hedef topun ve beyaz topun gideceği yönler de ekleniyor. Nişan yönü bir shared value; `predictShot` ve tüm çizgi uçları `useDerivedValue` ile UI thread'inde hesaplanıyor. Hedef yoksa çizgiler kaldırılmıyor, saydam yapılıyor; böylece çizimin yapısı hiç değişmiyor.
- **`CueStick.tsx`:** İsteka nişan yönünün tersinde duruyor; `pull` shared value'su arttıkça geri çekiliyor (en fazla 25 cm). `pull` eksiye inince isteka beyaz topa değiyor; vuruş animasyonu bunu kullanıyor. Renk geçişleri ahşap görünümü veriyor. Uçları da nişan shared value'sundan türetiliyor.
- **`ballColors.ts`, `MiniBall.tsx`:** Top renkleri ve oyuncu panelinde ve "Nasıl oynanır" ekranında kullanılan küçük top gösterimi.

## 7. Maç akışı: `src/match` ve `app/game.tsx`

### `useMatch.ts`

Masayı (`useTableSimulation`), kural motorunu ve sesleri birleştiren hook. Bir vuruşun sırası:

1. `shoot(strike)` çağrılınca vuruş sesi ve titreşimi veriliyor, simülasyon başlıyor.
2. Her karede gelen olaylardan ses seçiliyor; cebe top girerse hafif titreşim veriliyor.
3. Toplar durunca `judgeShot` çağrılıyor:
   - Gerekiyorsa 8 numara rafın tepesine, cebe giren beyaz top başlangıç noktasına konuyor. Oyuncu sonra beyaz topu istediği yere taşıyabiliyor.
   - Başarımlar için o vuruşun özel anları toplanıyor (`collectHighlights`).
   - Faulde faul sesi, galibiyette galibiyet sesi çalıyor.
4. Maç bittiyse `toFinishedMatch` ile kaydedilecek veri hazırlanıyor ve ekrana veriliyor.

`rematch` kırışı rakibe vererek, `restart` aynı oyuncuyla yeni maç başlatıyor.

### `app/game.tsx`

Oyun ekranı. Önemli parçaları:

- **Düzen:** Masa ortada, mümkün olan en büyük boyutta. Sol sütunda duraklat düğmesi, iki oyuncu paneli ve en altta falso seçici; sağ sütunda güç çubuğu ve en altta ince ayar pedi var.
- **Dokunma:** React Native'in responder sistemi kullanılıyor. Dokunuşun başında karar veriliyor:
  - Top eldeyse ve parmak beyaz topun yakınındaysa, parmak beyaz topu taşıyor.
  - Değilse nişan alınıyor. İlk sürümde isteka parmağın olduğu noktaya dönüyordu; S10+ denemesinde parmak beyaz topa ya da hedefe yakınken bu çok rahatsız ediciydi: parmak topu kapatıyor, topa çok yakın noktalarda küçük bir kayma istekayı büyük açılarla savuruyordu. Piyasadaki bilardo oyunlarında (örneğin Miniclip'in 8 Ball Pool'u) masanın herhangi bir yerinde parmağı sürüklemek istekayı göreli olarak döndürüyor, güç ayrı bir çubukla veriliyor. Şimdi aynısı yapılıyor: parmak 8 pikselden fazla kayınca `turnAround` ile nişan, parmağın beyaz topun çevresinde döndüğü açı kadar çevriliyor; parmak kaymadan 250 ms içinde kalkarsa `tapTarget` ile dokunulan topa nişan alınıyor. Daha uzun süren hareketsiz dokunuş nişanı bozmuyor.
  - **Tutuş (`grip`):** Sürükleme başlarken parmağın yeri ve o andaki nişan bir kez kaydediliyor; her harekette nişan bu iki değerden baştan hesaplanıyor. Önceden her küçük hareketin açısı bir öncekine ekleniyordu ve topa 120 pikselden yakınken bilerek küçültülüyordu; bu yüzden parmak topun yakınından geçince isteka parmaktan kopuyor, parmak başladığı yere dönse bile nişan 70° kadar sapmış kalıyordu. Şimdi parmağın aynı yeri aynı sürüklemede hep aynı nişanı veriyor. Topun tam üstünde açının anlamı olmadığı için 24 pikselden yakınken nişan bekliyor.
  - **Tek parmak:** `game/touch.ts` içindeki `findTouch` olayın içinden sürüklemeyi başlatan parmağı numarasıyla buluyor; ekrana değen ikinci bir parmak ya da avuç nişanı ve gücü etkilemiyor.
- **İsteka ile vuruş:** Güç çubuğu bırakılınca vuruş hemen yapılmıyor. `pull` shared value'su `withTiming` ile 120 ms içinde, hızlanarak (`Easing.in(Easing.quad)`) istekanın topa değdiği değere iniyor; bu süre dolunca `shoot` çağrılıyor. Animasyon UI thread'inde, zamanlayıcı JS tarafında. Vuruş sürerken (`striking`) nişan ve güç kapalı. Bilgisayar da aynı `strike` fonksiyonuyla vuruyor; nişan alırken isteka geri çekiliyor, sonra öne gidiyor.
- **Nişan bir shared value:** `aim` React state'i değil, `useSharedValue`. Parmak, ince ayar ve bilgisayar nişanı `aim.set(...)` ile değiştiriyor; vuruş anında `aim.get()` okunuyor. Nişan değişince React hiçbir bileşeni yeniden çizmiyor, sadece üstteki Skia tuvali UI thread'inde güncelleniyor.
- **Geri tuşu:** `usePreventRemove` telefonun geri tuşunu ve geri kaydırmayı yakalıyor. Maç sürerken ekrandan çıkmak yerine duraklat menüsü açılıyor.
- **Ana menü:** Duraklat menüsündeki ve maç sonu penceresindeki "Ana menü" `router.dismissTo('/')` ile yığındaki ekranları kapatıp doğrudan ana ekrana dönüyor; maçı açan seviye seçimi ya da oyuncu seçimi ekranına uğramıyor.
- **Bilgisayarın sırası:** Ekran adresinde `level` varsa maç bilgisayara karşı oynanıyor; ikinci oyuncu bilgisayar. Sıra bilgisayara geçince bir effect sırayla şunları yapıyor:
  1. 700 ms bekliyor (düşünme süresi), sonra `planCpuShot` ile atışı seçiyor. Top eldeyse beyazı seçtiği yere koyuyor.
  2. Nişan çizgisini, güç çubuğunu ve geri çekilmiş istekayı bu atışa göre gösteriyor, 900 ms bekliyor; oyuncu bilgisayarın neyi hedeflediğini görebiliyor.
  3. Oyuncunun vuruşuyla aynı `strike` fonksiyonuyla istekayı öne sürüp vuruyor.
     Bu sırada parmakla nişan alma kapalı. Effect toplar hareket ederken, maç duraklatılmışken ya da ekran odakta değilken hiçbir şey yapmıyor; bunlardan biri değişirse zamanlayıcılar temizleniyor, böylece duraklat menüsü açıkken bilgisayar vurmuyor. Atışı hesaplayan ve vuran fonksiyonlar React 19'un `useEffectEvent` hook'uyla yazıldı; güncel top konumlarını okuyorlar ama effect'i her değişiklikte yeniden başlatmıyorlar.
- **Maç kaydı:** Maç bitince `saveMatchResult` çağrılıyor. Bilgisayara karşı maçlar onun yerine `cpuMatches.save` ile `cpu_matches` tablosuna yazılıyor; bilgisayar `players` tablosunda bir oyuncu olmadığı için bu maçlar iki kişilik istatistiklere ve başarımlara karışmıyor. `toCpuMatch` (`src/match/cpuMatch.ts`) süreyi, oyuncunun istatistiklerini ve bilgisayarın masada bıraktığı top sayısını hazırlıyor: bilgisayarın grubunda kalan toplar, grup hiç belirlenmediyse 7. Kayıt bitince o maçta açılan başarımlar okunup maç sonu penceresinde gösteriliyor. Kayıt başarısız olursa pencerede uyarı çıkıyor. Her maçın bir sıra numarası var (`matchNumber`); rövanş ya da yeniden başlatma bu numarayı artırıyor. Geç biten eski bir kaydın sonucu numara tutmadığı için yok sayılıyor, böylece önceki maçın başarımları yeni maçın penceresine karışmıyor.

### `saveMatchResult.ts`

1. Maç, `matches.save` ile tek bir transaction içinde kaydediliyor: maç satırı, iki oyuncunun istatistikleri ve tüm vuruşlar. Herhangi biri başarısız olursa hiçbiri yazılmıyor.
2. İki oyuncunun toplam maç sayısı ve güncel galibiyet serisi veritabanından okunuyor. Az önce kaydedilen maç da bu sayılara dahil.
3. `earnedAchievements` hangi başarımların kazanıldığını söylüyor; daha önce açılmamış olanlar açılıyor.

### Diğer dosyalar

- **`MatchOverDialog.tsx`:** kazanan, kazanma nedeni, istatistik tablosu ve açılan başarımlar; rövanş ve çıkış düğmeleri.
- **`PauseMenu.tsx`:** devam et, yeniden başlat, ana menü, hızlı ayarlar, tema seçimi ve "Nasıl oynanır". Maçta en az bir vuruş yapıldıysa "Yeniden başlat" ve "Ana menü" önce onay istiyor; onay aynı kartın içinde soruluyor, iç içe ikinci bir pencere açılmıyor. Tema seçimi `settings/TableThemePicker.tsx`: her tema küçük bir masa olarak (çuha rengi, bant rengi, bir cep) çiziliyor; dokununca `updateSetting('theme', ...)` ile tema hemen değişiyor, masa ve paneller maç sürerken yeni renklere geçiyor.
- **`PlayerPanel.tsx`:** sıranın kimde olduğu, oyuncunun grubu ve grubunda kalan toplar. Masaya yer kalsın diye küçük tutuldu; `memo` ile sarıldığı için sadece sıra ya da toplar değişince yeniden çiziliyor.
- **`MatchStatsTable.tsx`, `ShotTimeline.tsx`, `MatchSummaryRow.tsx`:** maç sonu ve maç geçmişi ekranlarında ortak kullanılan bileşenler.
- **`matchMessages.ts`:** vuruş sonucuna göre ekranın altında çıkan mesaj ("Faul: beyaz top cebe girdi" gibi). Sıra bilgisayardayken "beyaz topu sürükle" ipuçları gösterilmiyor, çünkü topu bilgisayar yerleştiriyor.

## 8. Veritabanı: `src/db`

### Bağlantı ve test edilebilirlik

`database.ts` içindeki `Database` tipi, expo-sqlite bağlantısının sadece kullanılan 5 metodunu alıyor:

- `execAsync`
- `runAsync`
- `getAllAsync`
- `getFirstAsync`
- `withTransactionAsync`

Repository'ler sadece bu tipi biliyor. Testlerde aynı 5 metodu Node'un yerleşik `node:sqlite` modülüyle sağlayan küçük bir adaptör var (`__tests__/createTestDatabase.ts`). Böylece uygulamadaki SQL sorguları telefon olmadan, gerçek bir SQLite üzerinde test ediliyor.

### Açılış: `initializeDatabase.ts`

1. **`PRAGMA journal_mode = WAL`:** yazma sırasında okumanın beklememesi için.
2. **`PRAGMA foreign_keys = ON`:** SQLite yabancı anahtar kontrolünü varsayılan olarak yapmıyor, burada açılıyor.
3. **Migration'lar** (`migrations.ts`):
   - Şemanın sürümü `PRAGMA user_version` içinde tutuluyor.
   - Uygulama açılınca, veritabanının sürümünden sonraki her migration sırayla ve kendi transaction'ı içinde çalışıyor.
   - Şema ileride değişirse diziye yeni bir migration eklemek yetiyor; eski kullanıcının verisi korunuyor.
4. **Başarım seed'i** (`seedAchievements.ts`): 18 başarım `INSERT ... ON CONFLICT (key) DO UPDATE` ile ekleniyor. Uygulama her açıldığında çalışıyor ama çift kayıt oluşturmuyor; metin değişirse güncelliyor.

### Şema kararları

- **`CHECK` kısıtları:** isim uzunluğu, kazanma nedeni, faul türü, kazananın maçtaki iki oyuncudan biri olması, bir oyuncunun kendisiyle oynayamaması. Hatalı veri uygulamada bir hata olsa bile veritabanına giremiyor.
- **Yumuşak silme:**
  - Silinen oyuncu satırdan kalkmıyor, `deleted_at` dolduruluyor; böylece eski maçlar geçmişte kalıyor.
  - İsim benzersizliği kısmi bir index ile sadece aktif oyuncular için: `WHERE deleted_at IS NULL`. Silinen bir oyuncunun adı yeniden kullanılabiliyor.
- **`ON DELETE CASCADE`:** Maç silinince istatistikleri ve vuruşları da siliniyor.
- **Index'ler:** maçlarda oyuncu, kazanan ve bitiş zamanı sütunlarında var; bu sütunlar liderlik ve geçmiş sorgularında sürekli kullanılıyor.
- **İkinci migration** (`addAccountsAndComputerMatches`): `players` tablosuna `password_hash` ve `password_salt` sütunlarını ekliyor; ikisi de boş olabiliyor, çünkü iki kişilik oyunun şifresiz oyuncuları da aynı tabloda. Ayrıca `cpu_matches` tablosunu kuruyor. Seviye (1–10) ve bilgisayarın bıraktığı top sayısı (0–7) `CHECK` ile sınırlı. `(level, player_won, duration_sec)` index'i liderlik sorgusunun tam ihtiyacı: bir seviyedeki galibiyetleri süreye göre sıralı okumak. Eski kullanıcılar uygulamayı güncelleyince yalnızca bu migration çalışıyor, eski verileri korunuyor.

### Repository katmanı: `repositories/`

Her tablo grubunun bir repository'si var: `players`, `accounts`, `matches`, `cpuMatches`, `stats`, `achievements`, `settings`. Hepsi `db` bağlantısını alan bir fabrika fonksiyonu. `createRepositories` hepsini bir araya getiriyor; `useRepositories()` hook'u ekranlara veriyor. **Ekranlarda hiç SQL yok.**

### İstatistik sorguları: `statsRepository.ts`

- **Liderlik tablosu:**
  - `players` tablosu, `match_player_stats` ve `matches` ile `LEFT JOIN` yapılıyor. `LEFT JOIN` sayesinde hiç maç oynamamış oyuncular da listede kalıyor.
  - Galibiyet sayısı `SUM(m.winner_id = p.id)` ile bulunuyor; SQLite'ta karşılaştırma 1 ya da 0 döndürdüğü için toplamı galibiyet sayısını veriyor.
  - Galibiyet oranı, toplam sokulan top ve faul ortalaması aynı sorguda `GROUP BY p.id` ile hesaplanıyor.
- **Oyuncu toplamları:** Maç, galibiyet, oran, sokulan top, maç başı faul, vuruş başı top (`NULLIF` ile sıfıra bölmeden korunarak), en uzun seri ve toplam süre.
- **Galibiyet serileri:** Pencere fonksiyonlarıyla tek sorguda hesaplanıyor ("gaps and islands" tekniği):
  1. `results`: oyuncunun maçları zamana göre numaralanıyor (`seq`), her birinin kazanılıp kazanılmadığı yazılıyor.
  2. `numbered_wins`: sadece kazanılan maçlar ikinci kez numaralanıyor. `seq − ROW_NUMBER()` farkı, ardışık galibiyetlerde aynı kalıyor ve araya yenilgi girince değişiyor. Bu fark bir seri kimliği oluyor.
  3. `streaks`: her seri kimliği için galibiyetler sayılıyor. En büyüğü en uzun seri.
  4. **Güncel seri:** son yenilgiden sonraki maçların sayısı.

### Bilgisayar liderlik tablosu: `cpuMatchRepository.ts`

`getLeaderboard(level)` bir seviyenin tablosunu tek sorguyla veriyor:

1. `ranked_wins`: o seviyede kazanılan maçlar, her oyuncu için ayrı ayrı (`PARTITION BY player_id`) en kısa süreden en uzuna, eşitlikte bilgisayarın daha çok top bıraktığı maç önde olacak şekilde numaralanıyor.
2. `totals`: her oyuncunun o seviyedeki maç ve galibiyet sayısı.
3. Her oyuncunun 1 numaralı satırı, yani en iyi galibiyeti seçiliyor; silinen oyuncular çıkarılıyor. Sonuç süreye, sonra bırakılan top sayısına, sonra isme göre sıralanıyor.

Bilgisayarı hiç yenmemiş bir hesap tabloda görünmüyor; tablo galibiyetlerin sıralaması.

### `useFocusedQuery.ts`

Ekran her odaklandığında sorguyu yeniden çalıştırıyor. Bir maçtan dönünce liderlik ve profil ekranları güncel verilerle açılıyor. Ekran odaktan çıktıktan sonra gelen eski bir sonuç yok sayılıyor. Sorgu hata verirse hata ekranın çiziminde fırlatılıyor ve kökteki hata ekranı gösteriliyor; ekran sonsuza dek "yükleniyor" durumunda kalmıyor.

## 9. Başarımlar: `src/achievements`

Başarımlar iki tür bilgiye dayanıyor:

1. **Sadece vuruş anında bilinenler** (`collectHighlights`), maç sırasında her vuruştan sonra toplanıyor:
   - **Geri çekmeyle sokuş:** alt falso (dikey değer ≤ −0,3) ile kurallı top sokmak.
   - **Takip vuruşuyla sokuş:** üst falso (dikey değer ≥ 0,3) ile kurallı top sokmak.
   - **Yan falsoyla sokuş:** yatay falsonun büyüklüğü en az 0,3 iken kurallı top sokmak.
   - **Banttan 8:** maçı bitiren 8 numaranın, cebe girmeden önce banda değmesi. Olay listesinde 8'in `cushionHit` olayı, `pocketed` olayından önce geliyorsa.
   - **Masayı temizle:** maçı kazanan vuruşta, o oyuncunun kesintisiz serisinin 8 topa ulaşması.
2. **Maç sonucu ve geçmiş** (`earnedAchievements`), maç kaydedildikten sonra hesaplanıyor:
   - ilk galibiyet;
   - açılışta top sokma;
   - faulsüz galibiyet;
   - 3 maçlık galibiyet serisi (veritabanından);
   - 1, 3 ve 10 maç (veritabanından);
   - maçta en az 1 ve en az 5 top sokmak, üst üste 3 top sokmak;
   - tek vuruşta faulsüz iki top sokmak (maçın vuruş listesindeki `pottedCount`);
   - 10 dakikadan kısa sürede kazanmak;
   - **Açılıştan Bitiriş (zor):** 8 numarayı kurallı sokarak kazanmak ve maçtaki bütün vuruşların kazanana ait olması. Rakip hiç vuruş yapmadıysa açılışı yapan kazanan oyuncudur.

`earnedAchievements` saf bir fonksiyon; testleri veritabanı olmadan yazılabiliyor. Başarım zaten açıksa tekrar açılmıyor; sadece ilk açıldığı maç kaydediliyor.

İlk maçta birkaç başarım aynı anda açılabildiği için `MatchOverDialog` onları iki sütunlu, kaydırılabilir bir listede gösteriyor.

## 10. Ses ve titreşim: `src/feedback`

- **`soundCues.ts`:**
  - Bir karedeki fizik olaylarını çalınacak seslere çeviriyor.
  - Kırışta aynı karede onlarca çarpışma oluyor; hepsini çalmak yerine her ses türünden en yükseği seçiliyor.
  - Ses şiddeti çarpışma hızıyla orantılı; çok yavaş temaslar sessiz.
- **`soundBank.ts`:**
  - Sesleri expo-audio ile yüklüyor.
  - Aynı ses üst üste çalabilsin diye her ses için birkaç oynatıcılık bir havuz var (top sesi için 4). Oynatıcılar sırayla kullanılıyor.
  - iPhone sessiz moddayken ses çalınmıyor; başka bir uygulamanın müziği kesilmiyor.
- **`useFeedback.ts`:**
  - Ayarlarda ses ya da titreşim kapalıysa hiçbir şey yapmıyor.
  - Titreşim türleri:
    - düğme: seçim titreşimi;
    - cep: hafif darbe;
    - vuruş: güce göre hafif, orta ya da güçlü darbe;
    - faul: uyarı;
    - galibiyet: başarı.

## 11. Ayarlar, tema ve dil

- **`settings/settings.ts`:**
  - Veritabanındaki `settings` tablosu anahtar-değer metinleri tutuyor.
  - `parseSettings` bu metinleri doğrulayıp tipli bir nesneye çeviriyor. Bilinmeyen ya da bozuk bir değer varsa varsayılana dönüyor: Neon tema, cihazın dili, her şey açık.
- **`SettingsProvider.tsx`:**
  - `updateSetting` önce ekrandaki değeri hemen değiştiriyor, sonra veritabanına yazıyor; ayar anında değişiyormuş gibi hissediliyor.
  - Dil ilk açılışta telefonun dilinden seçiliyor: Türkçe değilse İngilizce.
- **`theme/`:**
  - Beş tema var: Neon (varsayılan), Classic, Aqua, Ruby, Chill. Her tema bir renk paleti ve masa renkleri içeriyor.
  - Classic bilinen bilardo masası: yeşil çuha (`#1d7a3e`), koyu ahşap bantlar, fildişi elmaslar; menülerde koyu yeşil zemin ve altın sarısı vurgu.
  - `useTheme()` seçili temanın renklerini veriyor; bileşenlerde sabit renk yazılmıyor.
  - Vurgu renkli düğmelerde yazı rengi temanın koyu arka planı; beyaz yazı bu renklerin üstünde okunmuyordu.
- **`i18n/`:**
  - Çeviriler `tr.json` ve `en.json` içinde düz anahtarlarla (`"menu.newMatch"`) tutuluyor.
  - `TranslationKey` tipi `tr.json`'ın anahtarlarından üretiliyor. Olmayan bir anahtar yazmak derleme hatası; `en.json`'da eksik anahtar olması da tip hatası.
  - Metinlerde `{name}` gibi yer tutucular var; `translate` fonksiyonu bunları dolduruyor.
- **`format/format.ts`:** Tarih ve süreleri seçili dile göre biçimlendiriyor (tr-TR, en-GB).

## 12. Ekranlar: `app/`

expo-router dosya tabanlı çalışıyor: `app/` içindeki her dosya bir ekran, dosya yolu ekranın adresi. Köşeli parantezli dosyalar (`[id].tsx`) parametre alıyor.

| Dosya                                                      | Ekran                                                                                                                                                      |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.tsx`                                                | Ana menü: arka plandaki neon çizginin üstünde logo, altında "Bilgisayara karşı" ve "İki kişilik" düğmeleri ile beş kısayol kutusu; sol üstte hesap düğmesi |
| `account.tsx`                                              | Giriş yap ve kayıt ol sekmeleri; giriş yapılmışsa hesap kartı, "Bilgisayara karşı oyna" ve "Çıkış yap"                                                     |
| `cpu.tsx`                                                  | Bilgisayara karşı: giriş yapılmamışsa hesap ekranına yönlendiren boş durum; yapılmışsa 1–10 seviye seçici ve seviyenin kısa açıklaması                     |
| `match/new.tsx`                                            | İki oyuncu seçip maçı başlatma                                                                                                                             |
| `game.tsx`                                                 | Oyun                                                                                                                                                       |
| `players/index.tsx`, `players/new.tsx`, `players/[id].tsx` | Oyuncu listesi, ekleme, düzenleme; silinince düzenleme ve profil ekranı birlikte kapanıyor                                                                 |
| `profile/[id].tsx`                                         | Oyuncu profili: istatistikler, seriler, başarımlar, son maçlar                                                                                             |
| `history/index.tsx`, `history/[id].tsx`                    | Maç geçmişi ve maç detayı                                                                                                                                  |
| `leaderboard.tsx`                                          | Liderlik tablosu: "İki kişilik" ve "Bilgisayara karşı" sekmeleri; ikincisinde her seviye için ayrı tablo                                                   |
| `how-to-play.tsx`                                          | Nasıl oynanır                                                                                                                                              |
| `settings.tsx`                                             | Tema, dil, oyun ayarları, verileri silme                                                                                                                   |

Ortak bileşenler `src/components` içinde:

- `Screen`: arka plan gradyanı, başlık, geri düğmesi;
- `Button`: tüm düğmeler, basınca titreşim;
- `Card`, `AppText`, `Avatar`, `Icon`, `StatTile`, `EmptyState`;
- `ConfirmDialog`: silme gibi geri alınamaz işlemlerden önce onay.

## 13. Testler

Testler Jest ile, `npm test` komutuyla çalışıyor. 19 dosyada 120 test var.

- **Fizik** (`physics/__tests__`):
  - top önce kayar, yuvarlanmaya geçince hızının 5/7'sini korur;
  - falsosuz vuruşta beyaz top hedefe çarpıp durur;
  - üstten vuruşta beyaz top takip eder, alttan vuruşta geri gelir;
  - falsosuz kesmede iki top 90 derece ayrılır;
  - çarpışmalarda toplam enerji artmaz;
  - bantta yan falso yönü değiştirir, sert vuruşta hiçbir top masadan çıkmaz;
  - toplar köşe ve orta ceplere girer, bant boyunca yuvarlanan top orta cebe düşmez;
  - aynı vuruş her zaman aynı sonucu verir;
  - nişan tahmini doğru topu ve hayalet topu bulur;
  - nişan çizgisi 120 farklı yönde, 0,5 mm adımlı yavaş bir aramanın bulduğu yerde durur.
- **Kurallar** (`rules/__tests__`):
  - her faul türü;
  - grup atama;
  - kırışta 8'in yerine konması;
  - 8 ile kazanma ve 3 farklı kaybetme yolu (grup bitmeden, açık masada, beyaz da girerse);
  - sıra geçişi ve en uzun seri;
  - beyaz top yerleştirme sınırları.
- **Veritabanı** (`db/__tests__`):
  - repository'ler, gerçek SQLite üzerinde;
  - liderlik sıralaması;
  - galibiyet serisi hesabı;
  - maç kaydında bir hata olunca transaction'ın tamamen geri alınması;
  - silinen oyuncunun maç geçmişinin korunması ve adının yeniden kullanılabilmesi;
  - açılışın tekrar çalışınca veri kaybetmemesi ve başarımları çoğaltmaması;
  - hesap kaydı, büyük-küçük harfe duyarsız isimle bulma, şifresiz oyuncunun hesap sayılmaması;
  - bilgisayar liderlik tablosu: en hızlı galibiyetin seçilmesi, eşitlikte bırakılan topa bakılması, seviyelerin birbirine karışmaması, tüm verileri silmenin bu tabloyu da temizlemesi.
- **Bilgisayar rakibi** (`ai/cpuPlayer.test.ts`): rastgelelik sabit tohumlu bir üreteçle (Mulberry32) verildiği için sonuçlar her çalıştırmada aynı.
  - sadece kurallı hedeflerin seçilmesi (açık masa, grup, 8 numara);
  - seviye 10'un düz bir atışı sokması;
  - açılışın rafa doğru ve güçlü yapılması;
  - top eldeyken beyazın her zaman kurallı bir yere konması;
  - atış yoksa güvenli oyun;
  - 60 rastgele masada seviye 10'un seviye 1'den daha çok top sokup daha az faul yapması.
- **Şifre** (`account/password.test.ts`): doğru şifrenin kabulü, yanlış şifrenin ve farklı tuzun reddi.
- **Nişan hareketi** (`game/aimGesture.test.ts`): parmak beyaz topun çevresinde yakından ya da uzaktan 1,2 radyan dönünce nişanın da 1,2 radyan dönmesi; ters yöne negatif açı, topa doğru harekette dönüş olmaması; başladığı yere dönen parmağın nişanı da geri getirmesi; güç çubuğunda her başlangıç noktasından %100'e ulaşılabilmesi; dokunulan topa nişan alınması, beyaz topa dokunmanın ve cebe girmiş topların yok sayılması.
- **Topların dönüşü** (`render/ballOrientation.test.ts`): sağa çeyrek tur yuvarlanan topta öne bakan numaranın gidiş yönüne dönmesi; bir çevre boyu yuvarlanınca tam tur; 5000 adım sonra eksenlerin hâlâ birim uzunlukta ve dik olması; duran topun dönmemesi.
- **Diğerleri:** başarım kuralları, maç kaydı ve başarım açma, ses seçimi, ayarların okunması, çeviri, biçimlendirme, raf dizilimi.

## 14. Ses ve görsel üreten betikler

Projede dışarıdan alınmış ses ya da görsel dosyası yok; ikisi de betiklerle üretiliyor.

### `scripts/generate-sounds.mjs`

Her ses, kısa sürede sönen sinüs dalgaları ve filtrelenmiş gürültünün toplamı:

- **vuruş:** alçak geçiren filtreden geçmiş kısa bir gürültü ve 180 Hz'lik bir darbe;
- **top:** 3100 ve 1850 Hz'lik çok kısa iki ton, yani sert bir "tık";
- **bant:** filtrelenmiş gürültü ve 110 Hz, daha boğuk;
- **cep:** 85 Hz'lik bir gümleme ve ardından topun cepte çarpmasını andıran, giderek kısılan dört kısa tıkırtı;
- **faul:** inen iki nota;
- **galibiyet:** yükselen dört notalı bir arpej (Do majör akoru).

Gürültü, tohumlu bir rastgele sayı üreteciyle üretiliyor; betik her çalıştığında birebir aynı dosyaları yazıyor. Sesler 44,1 kHz, 16 bit WAV olarak `assets/sounds/` içine kaydediliyor.

### `scripts/render-art.py`

Uygulama ikonunu, Android'in uyarlanabilir ve tek renkli ikonunu, açılış görselini, favicon'u ve ana ekranın arka planıyla logosunu [Blender](https://www.blender.org/) ile üretiyor. Betik Blender'ın Python arayüzüyle çalışıyor; Blender ekranı açılmadan arka planda çalıştırılıyor (`blender -b --factory-startup -P scripts/render-art.py`, kısaca `npm run images`; sadece biri için sonuna `-- icons` ya da `-- menu` eklenebiliyor). Sahnede elle yapılmış hiçbir şey yok; her şey koddan kuruluyor:

- **8 numaralı top:** Pürüzsüz bir küre. Siyah gövde ile beyaz daire aynı malzemede: kürenin kendi koordinatlarında kameraya bakan yön belli bir eşiği geçince renk beyaza dönüyor. Üstünde ince, parlak bir vernik katmanı (coat) var. "8" rakamı bir yazı nesnesi; ağa (mesh) çevrilip sıklaştırılıyor ve küre yüzeyine yapıştırılıyor (shrinkwrap), böylece topun eğimini izliyor.
- **Neon raf:** Köşeleri yuvarlatılmış üçgen bir eğri. Kalınlık verilince tüpe dönüşüyor. Malzemesi kendi ışığını yayan pembe (Neon temanın `#ff2bd6` rengi). Blender renkleri doğrusal uzayda hesapladığı için bu renk önce sRGB'den doğrusala çevriliyor.
- **Zemin ve ışık:** Hafif pürüzlü, çok koyu, parlak bir zemin; top ve raf bunun üzerinde yansıyor. Bir ana ışık topun parlamasını, pembe ve zayıf bir ikinci ışık topun kenarındaki yansımayı veriyor. Arka plan ortası hafif mor, kenarlara doğru kararan bir düzlem.
- **Render:** Cycles motoru ve gürültü giderme. Neonun etrafındaki ışıma, render'dan sonra kompozitördeki "Bloom" etkisiyle ekleniyor.
- **Son işlem:** PNG kaydedildikten sonra pikseller numpy ile okunuyor. Kenarlar, uygulamanın arka plan rengine (`#0a0a14`) yumuşak bir geçişle (smoothstep) karartılıyor; böylece açılış görseli açılış ekranının zeminiyle dikişsiz birleşiyor.

Her dosya ayrı bir sahne olarak render ediliyor:

| Dosya                         | Ne                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `icon.png`                    | Parlak zeminli 3B ikon, 1024 piksel                                                                                                   |
| `splash-icon.png`             | Aynı görüntü; kenarları tamamen arka plan rengine dönüyor                                                                             |
| `android-icon-background.png` | Aynı sahne, kamera biraz geride. Android ikonu daire ya da yuvarlak kare olarak kestiği için her şey ortadaki güvenli alanda kalıyor. |
| `android-icon-foreground.png` | Tamamen saydam. Görüntünün tamamı arka plan katmanında.                                                                               |
| `android-icon-monochrome.png` | Android 13'ün temalı ikonları için önden, düz bir siluet: raf ve top beyaz, topun dairesi boş, "8" beyaz                              |
| `favicon.png`                 | İkonun 48 piksele küçültülmüşü                                                                                                        |

**Ana ekran görselleri** (`assets/menu/`) her tema için ayrı render ediliyor; renkler `themes.ts` ile aynı:

- **Arka plan** (`background-<tema>.jpg`, 1600×720): Parlak, koyu bir zemin; arkada tema renginde yatay bir neon şerit ve zemindeki yansıması; iki yanda dağınık bilardo topları. Düz toplar tek renk, çizgili toplarda renk kürenin ortasındaki bir bantta (kürenin kendi koordinatında yükseklik belli bir değerin altındaysa renkli, üstündeyse beyaz). Ortası boş bırakıldı; yazılar ve düğmeler oraya geliyor. Arkadaki renkli ışık kameraya ve yansımalara görünmüyor, sadece topları aydınlatıyor. Dosya küçük olsun diye JPEG.
- **Logo** (`logo-<tema>.png`, 384×384, saydam): İkondaki gibi neon raf içinde 8 topu, önden; top rafın tam ortasında (ikonda biraz aşağıda). Saydam bir resimde ışıma kaybolacağı için iki kez render ediliyor: siyah zeminde ışımalı hâli ve saydam zeminde nesnelerin kapladığı alan. Saydamlık, nesnelerin alanı ile ışımanın parlaklığından büyük olanı; renk de bu saydamlığa bölünerek geri kazanılıyor. Işıma resmin kenarlarına doğru sönüyor, böylece logonun çevresinde kare bir iz kalmıyor.

Ekranda `src/theme/menuArt.ts` her tema için bu iki dosyayı veriyor. `Screen` bileşeninin isteğe bağlı `background` özelliği resmi ekranın tamamına yayıyor; ana menü seçili temanın arka planını ve logosunu kullanıyor.

## 15. Hesaplar ve oturum: `src/account`

Hesaplar internete gitmiyor; telefondaki `players` tablosunda, şifresi olan oyuncular olarak duruyor. Böylece bir hesap aynı zamanda oyuncu listesinde, profilde ve iki kişilik maçlarda da kullanılabiliyor.

- **`password.ts`:**
  - Kayıtta expo-crypto'nun `getRandomBytes` fonksiyonuyla 16 baytlık rastgele bir tuz (salt) üretiliyor.
  - Şifre, tuzla birlikte PBKDF2-HMAC-SHA256'dan 2000 kez geçirilip 32 baytlık bir anahtara çevriliyor (@noble/hashes). Veritabanına şifrenin kendisi değil, bu anahtar ve tuz onaltılık metin olarak yazılıyor.
  - Tuz sayesinde aynı şifreyi kullanan iki hesabın hash'i farklı oluyor; önceden hesaplanmış tablolarla şifre bulunamıyor. Çok sayıda tekrar, şifreyi deneme yoluyla bulmayı yavaşlatıyor.
  - Girişte aynı işlem kayıtlı tuzla tekrarlanıp sonuç kayıtlı hash'le karşılaştırılıyor. Karşılaştırma ilk farklı karakterde durmuyor, tüm karakterlere bakıyor; böylece süre, hash'in ne kadarının tuttuğunu ele vermiyor.
  - Tekrar sayısı bir uzlaşma. Hash saf JavaScript ile hesaplanıyor; Expo Go'da 20 000 tekrar emülatörde 10 saniye sürdü, 2000 tekrar 1 saniyenin altında. OWASP'ın PBKDF2-SHA256 için önerdiği sayı çok daha yüksek; ama hesaplar internete gitmiyor ve yalnızca bu telefonda duruyor. Sunucuya giden gerçek bir uygulamada hash'leme sunucuda ya da yerel (native) kodla ve çok daha fazla tekrarla yapılmalı.
- **`accounts.ts`:** `registerAccount` oyuncuyu ve şifre kaydını birlikte yazıyor. `logIn` ismi büyük-küçük harfe bakmadan buluyor, şifre tutarsa oyuncunun numarasını, tutmazsa `null` döndürüyor. İsim bulunamadığında da aynı yanıt veriliyor; hangi isimlerin kayıtlı olduğu ele verilmiyor.
- **`SessionProvider.tsx`:**
  - Giriş yapan hesabın numarası `settings` tablosunda `session_player_id` anahtarıyla saklanıyor; uygulama kapatılıp açılınca oturum sürüyor.
  - Açılışta bu numara okunuyor ama yalnızca hâlâ şifreli, silinmemiş bir hesaba aitse kullanılıyor.
  - Çıkış yapınca, hesap silinince ya da ayarlardan tüm veriler silinince oturum kapanıyor.
  - `useSession()` hook'u `accountId`, `logIn`, `register` ve `logOut` veriyor.

## 16. Bilgisayar rakibi: `src/ai`

`planCpuShot(balls, state, level, random)` masanın o anki hâline bakıp bilgisayarın vuruşunu döndürüyor: top eldeyse beyazın konacağı yer, nişan yönü ve güç. Fizik simülasyonu çalıştırmıyor; her şey geometri ve sürtünme formülleriyle hesaplanıyor. Bir kırış simülasyonu bilgisayarda bile 150 ms kadar sürüyor, onlarca aday atışı simüle etmek telefonda oyunu dondururdu.

1. **Kurallı hedefler** (`legalTargets`): açık masada 8 hariç tüm toplar, grup belliyse grubun topları, grup bittiyse 8.
2. **Aday atışlar:** Her hedef top ve her cep için hayalet top (ghost ball) noktası bulunuyor: hedef topun cebe bakan arka yüzünden bir top çapı uzaklık. Beyaz oraya gönderilirse hedef top cebe doğru gidiyor. Şu atışlar eleniyor:
   - kesme açısı çok dar (beyazın gidiş yönüyle hedefin gidiş yönü arasındaki açının kosinüsü 0,3'ten küçük);
   - orta cebe çok yatık giriliyor;
   - hedef topun cebe giden yolu cebin köşesine (bant ucuna) çarpıyor;
   - beyazın ya da hedef topun yolunda başka bir top var.
3. **Güç:** Hedef topun cebe hâlâ hareket ederek varması için gereken hız sondan başa doğru hesaplanıyor. Beyazın hızı önce kayma, sonra yuvarlanma sürtünmesiyle azalıyor (`speedAfter`); hedef topa kesme açısının kosinüsü kadarı geçiyor. Doğru başlangıç hızı ikili aramayla bulunuyor, %15 pay ekleniyor ve güç çubuğu değerine çevriliyor.
4. **Puan:** `kesme² × cebe giriş kolaylığı × beyaz riski / (1 + 0,6 × beyazın yolu + 1,2 × hedefin yolu)`. Düz ve kısa atışlar yüksek puan alıyor. Beyazın vuruştan sonra bir cebe doğru gideceği görülürse puan 0,35 ile çarpılıyor.
5. **Seviye:** Seviye üç şeyi değiştiriyor:
   - en iyi atışı seçme olasılığı `0,35 + 0,065 × seviye`; seçmezse en iyi üç atıştan biri rastgele seçiliyor;
   - nişan hatası, normal dağılımlı ve standart sapması `3,2° × 0,69^(seviye − 1)`: seviye 1'de 3,2°, seviye 10'da 0,1° civarı;
   - güç hatası `0,02 + 0,012 × (10 − seviye)`.
     Testteki 60 masalık denemede seviye 1 atışların %10'unda top sokup %33'ünde faul yaparken, seviye 10 %70'inde sokup %2'sinde faul yapıyor.
6. **Atış yoksa** güvenli oyun: yolu açık en yakın kurallı topa orta güçle vuruluyor, böylece en azından faul yapılmıyor. Hiçbir topa yol yoksa en yakın kurallı topa doğru vuruluyor.
7. **Top elde:** Kurallı alan (kırışta başlangıç alanı, sonra tüm masa) 12 cm aralıklı noktalarla taranıyor; her nokta için en iyi atışın puanı hesaplanıp en yüksek olana beyaz konuyor. Seviye 3 ve altında, beyazın durduğu yer zaten kurallıysa yeri değiştirilmiyor.
8. **Kırış:** Rafın ön topuna doğru, seviyeye göre %82 ile %100 arası güçle.

Rastgelelik dışarıdan `random` fonksiyonu olarak veriliyor. Uygulama `Math.random` veriyor, testler sabit tohumlu bir üreteç; böylece testler her çalıştırmada aynı sonucu veriyor.

## 17. Sorulabilecek sorular

**Neden hazır bir oyun motoru ya da fizik kütüphanesi kullanılmadı?**
Bilardo fiziği genel amaçlı fizik motorlarının iyi yapmadığı şeylere dayanıyor: kayma ve yuvarlanma geçişi, falso, bantta yan falso. Fizik saf TypeScript olduğu için her satırı açıklanabiliyor ve test edilebiliyor.

**Fizik neden sabit 1/120 saniyelik adımlarla ilerliyor?**
Adım ekran yenilemesine bağlı olsaydı, 60 Hz ve 120 Hz telefonlarda aynı vuruş farklı sonuç verirdi. Sabit adımla fizik her cihazda birebir aynı çalışıyor; testlerde de aynı vuruş hep aynı sonucu veriyor.

**Toplar neden React state'iyle değil Reanimated ile hareket ediyor?**
React state'i her değiştiğinde bileşenler yeniden hesaplanıyor. Saniyede 60–120 kez 16 top için bunu yapmak takılmaya yol açardı. Shared value'ya yazılan konumları Skia doğrudan okuyor ve React hiç çalışmıyor.

**Toplar nasıl dönüyor gibi görünüyor?**
Fizik her topun açısal hızını zaten hesaplıyor. Ekran bu hızla topun yönelimini her adımda döndürüyor; bir shader da her pikselde kürenin o noktasının topun kendi koordinatında nereye düştüğüne bakıp bant ve numara dairesini oraya boyuyor. Hazır bir 3B model yok; yuvarlanma, kayma ve yan falso fizikten geldiği için görüntü fizikle birebir uyumlu (bkz. [5](#5-simülasyon-döngüsü-ve-kontroller-srcgame) ve [6](#6-çizim-srcrender)).

**Nişan alırken takılma nasıl giderildi?**
Önce ölçüldü: emülatörde parmağın her hareketi 41 ms sürüyordu. Bunun 11 ms'i nişan tahmininin bandı küçük adımlarla aramasıydı; kalanı React'in ekranı ve Skia'nın bütün masayı yeniden kaydetmesiydi. Tahmin, bandın uzaklığına göre büyük atlamalarla 0,4 ms'ye indi; nişan yönü shared value'ya taşındı ve nişan ayrı bir tuvalde UI thread'inde çiziliyor. Artık parmak hareket ederken React hiç çalışmıyor.

**Bir topun diğerinin içinden geçmesi nasıl önleniyor?**
Her adımda en hızlı topa göre alt adım sayısı hesaplanıyor; hiçbir top bir alt adımda yarıçapının %40'ından fazla ilerlemiyor.

**Kural motoru nasıl test ediliyor?**
`judgeShot` saf bir fonksiyon: aynı durum ve aynı olay listesi hep aynı sonucu veriyor. Testler fizik çalıştırmadan, elle yazılmış olay listeleriyle her kuralı ayrı ayrı deniyor.

**Neden repository katmanı var?**
Ekranlar SQL bilmiyor. Sorgular tek yerde olduğu için test edilebiliyor; şema değişirse sadece repository değişiyor.

**Maç kaydı yarıda kalırsa ne olur?**
Maç, istatistikler ve vuruşlar tek bir transaction içinde yazılıyor. Biri başarısız olursa hiçbiri yazılmıyor; veritabanında yarım maç kalmıyor. Bu durum testte de deneniyor.

**Oyuncu silinince maçları ne oluyor?**
Oyuncu yumuşak siliniyor (`deleted_at`). Listelerden kalkıyor ama eski maçlar ve rakiplerinin istatistikleri bozulmuyor.

**Galibiyet serisi SQL'de nasıl hesaplanıyor?**
"Gaps and islands" tekniğiyle. Maçlar zamana göre numaralanıyor, sadece galibiyetler ikinci kez numaralanıyor. İki numaranın farkı ardışık galibiyetlerde sabit kalıyor; bu fark üzerinden gruplayınca her seri bir grup oluyor (bkz. [8](#8-veritabanı-srcdb)).

**Şifreler nasıl saklanıyor?**
Düz metin olarak değil. Her hesap için rastgele bir tuz üretiliyor, şifre bu tuzla PBKDF2-SHA256'dan 2000 kez geçiriliyor ve yalnızca sonuç ile tuz saklanıyor. Girişte aynı işlem tekrarlanıp sonuçlar karşılaştırılıyor (bkz. [15](#15-hesaplar-ve-oturum-srcaccount)).

**Bilgisayar nasıl oynuyor, neden simülasyon kullanmıyor?**
Her kurallı top ve her cep için hayalet top noktasını hesaplıyor, yolu kapalı ya da açısı kötü atışları eliyor, kalanları puanlayıp seviyesine göre birini seçiyor ve nişanına seviyesine göre hata ekliyor. Güç, sürtünme formülünden hesaplanıyor. Onlarca atışı fizikle simüle etmek telefonda saniyeler sürerdi; geometri anında sonuç veriyor (bkz. [16](#16-bilgisayar-rakibi-srcai)).

**Liderlik tablosunda sıralama neye göre?**
Her seviyenin ayrı tablosu var. Bir hesabın o seviyedeki en hızlı galibiyeti sayılıyor; süre eşitse bilgisayarın masada daha çok top bıraktığı galibiyet önde.

**Şema değişirse eski kullanıcıların verisi ne olur?**
Veritabanının sürümü `PRAGMA user_version` içinde. Yeni bir migration eklenince sadece eksik olanlar sırayla çalışıyor; mevcut veri korunuyor.

**Nişan neden parmağın olduğu yere dönmüyor?**
İlk sürümde dönüyordu, ama telefonda parmak beyaz topu ve hedefi kapatıyordu; topa yakın dokunuşlarda küçük bir kayma istekayı büyük açılarla savuruyordu. Piyasadaki bilardo oyunlarındaki gibi parmak artık masanın herhangi bir yerinde sürüklenince isteka beyaz topun çevresinde parmakla aynı açıda dönüyor (`turnAround`); bir topa dokunmak doğrudan o topa nişan aldırıyor. Güç çubuğu bırakılınca isteka 120 ms içinde öne gidip topa değiyor, vuruş ondan sonra başlıyor.

**Tema maç sırasında nasıl değişiyor?**
Tema bir ayar; duraklat menüsündeki seçici `updateSetting` ile ayarı değiştiriyor. Bütün bileşenler renkleri `useTheme()` ile okuduğu için masa, paneller ve düğmeler hemen yeni renklere geçiyor; maçın durumu etkilenmiyor.
