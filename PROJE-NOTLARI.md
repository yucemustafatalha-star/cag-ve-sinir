# Çağ ve Sınır: proje notları

Rise of Nations'tan (2003) ilham alan, telefonda oynanan özgün bir gerçek zamanlı strateji oyunu. Dili Türkçe. Orijinal oyunun adı, görselleri ve müziği kullanılmıyor.

- Oyun adresi: https://yucemustafatalha-star.github.io/cag-ve-sinir/
- Depo: https://github.com/yucemustafatalha-star/cag-ve-sinir
- Hedef cihaz: iPhone 11, Safari, ana ekrana eklenmiş web uygulaması (PWA)

## Dosyalar

| Dosya | Görevi |
|---|---|
| `index.html` | Kurallar, rakip, ekranlar ve yedek 2B çizim |
| `grafik.js` | 3B görüntü: arazi, deniz, şehirler, askerler, efektler, kamera |
| `haritalar.js` | Gerçek haritaların kıyıları ve şehirleri, ülke adları, bayraklar |
| `ses.js` | Bütün sesler: silahlar, patlamalar, roketler, savaş uğultusu |
| `sesler-16.bin` | Ses kayıtları paketi |
| `BAYRAK-LISANS.txt` | Bayrakların lisansı |
| `SES-LISANS.txt` | Seslerin kaynağı ve lisansı |
| `three.min.js` | 3B çizim kütüphanesi (three.js, MIT lisansı). Değiştirilmez |
| `sw.js` | Oyunu telefona kaydeder, internetsiz çalıştırır |
| `manifest.webmanifest` | Uygulama adı, simgesi, tam ekran ayarı |
| `icon-180/192/512.png` | Ana ekran simgeleri |
| `*.woff2` (8 adet) | Yazı tipleri: Alegreya Sans ve Grenze |

Bütün dosyalar aynı klasörde durmalı. `sw.js` içindeki `FILES` listesindeki tek bir dosya bile eksikse internetsiz kullanım çalışmaz.

## Güncelleme nasıl yapılır

1. `index.html`, `grafik.js`, `haritalar.js` veya `ses.js` değiştirilir.
2. Sürüm numarası her yerde birden artırılır (24 yerine 25): `sw.js` içinde `cag-ve-sinir-v24`, `sw.js` ve `index.html` içinde `haritalar.js?v=24`, `grafik.js?v=24` ve `ses.js?v=24`, `index.html` içinde `const VER=24`. Biri unutulursa telefon eski sürümde kalır ya da hiç güncellenmez.
3. Değişen dosyalar ve `sw.js` depoya yüklenir: https://github.com/yucemustafatalha-star/cag-ve-sinir/upload/main
4. Birkaç dakika sonra oyun internet açıkken açılır ya da arka plandan geri getirilir. Menüdeyken kendiliğinden yenilenir, maçta "Yeni sürüm hazır, yenile" düğmesi çıkar. Menünün altında sürüm numarası ve "Güncellemeyi denetle" düğmesi vardır. İnternet yoksa kayıtlı sürüm açılır.
5. `three.min.js`, yazı tipleri ve simgeler telefondaki eski kayıttan alınır. Biri değişecekse dosyanın adı da değiştirilir.

## Oyundaki kurallar

- **Amaç:** Haritada tek bir düşman unsuru (şehir, asker, savunma binası, uçak) kalmayana kadar oyun sürer. Süre sınırı ve toprakla kazanma yoktur (sürüm 9'da kaldırıldı). Başkenti düşen ülke başkentini en güvenli şehrine taşır. Şehirsiz kalan ülkenin son birlikleri en yakın şehre saldırır, alırsa yeniden kurulur. Müttefikler düşman sayılmaz. Sen, hiç şehrin ve şehir alabilecek askerin kalmayınca kaybedersin. 1 ile 7 arası rakip olur, menüde 2 seçili gelir.
- **Kaynaklar:** Yiyecek ve altın. Ticaret sınırı: çağa göre belli bir gelirin (10 + 6 x çağ) üstü dörtte bire düşer. Tarla ve pazarı halk kendisi kurar (`S.gov`), Bina sekmesinden kapatılır. "Sürekli eğit" (`S.rep`) açıksa şehirler son askeri eğitmeyi sürdürür.
- **Özel kaynaklar:** İpek (altın), tuz (yiyecek), demir (hasar %12), yılkı (atlı %25 ucuz). Haritada bazı şehirlerin adının yanında renkli nokta olarak görünür.
- **Çağlar:** Antik, Orta, Barut, Sanayi, Modern. Bedeli her iki kaynaktan 260, 560, 1000, 1500.
- **Askerler:** Beş tür. Yaya atlıyı, atlı okçuyu, okçu yayayı yener. Kuşatma silahı (mancınık, top, obüs, roketatar) şehir duvarını yıkar ama şehre kendisi giremez. İkmal arabası 125 birim çevresindeki orduyu düşman toprağında erimekten korur. Ordu dizilişle ve en yavaş birliğin hızında yürür.
- **Binalar:** Tarla, Pazar, Sur. Her biri en çok 3. seviye.
- **Şehir yıkma (sürüm 23):** Bina sekmesindeki “Şehri yık” seçili şehri haritadan bütünüyle siler, önce bir kez sorar. Son şehir yıkılamaz. Binaların bedelinin %30'u ve sıradaki askerlerin parası geri gelir. Başkent yıkılırsa başkentlik en güvenli şehre geçer. Askerler ve savunma binaları kalır. Saldırı altındayken de yıkılabilir. Bilgisayar kendi şehrini yıkmaz.
- **Harita:** 2016 x 3096 birim, on bir harita. Sürüm 10'da 1,25 kat, sürüm 12'de 1,5 kat, sürüm 24'te 1,8 kat oldu (ilk ölçüye göre; sürüm 24 eni ve boyu %20 büyüttü), şehirlerin arası açıldı. Harita verileri hâlâ 1120 x 1720'ye göre yazılır, `MK` ile büyütülür (`index.html` ve `grafik.js` içinde aynı olmalı). Yeni beşi: Büyük Göller 17, İç Deniz 17, Nehir Boyu 18, Büyük Çöl 19, Karlı Dağlar 19 şehir. Eskiler: Yeşil Ada 31, İki Kıyı 27, Dağ Geçidi 29. Göl ve deniz ancak deniz yollarından geçilir, ırmaklar köprüden.
- **Ekran:** Her ordunun bayrağı var (renk ülke, simge tür, sayı asker). Oklar yürüyüş yönünü gösterir. Üstteki şerit her ülkenin ne yaptığını yazar. Sarı düğme sıradaki en gerekli işi tek dokunuşla yapar. Kendi bayrağına dokun, sonra hedefe dokun.
- **Ordu sınırı:** 26 + şehir x16 (dokuzuncu şehirden sonra sende x12, bilgisayarda x2; sürüm 18’de şehir başına 10 arttı) + çağ x5, seferberlik +25. Dörtten çok rakipte bilgisayar orduları %18, altıdan çok rakipte %30 küçülür.
- **Savunma binaları:** Kule (tek hedef), mancınık/top (alan hasarı, uzun menzil), hisar (sağlam, sınırı genişletir, askeri iyileştirir). Kendi sınırına kurulur. Sınır: 4 + şehir x2 + çağ (sürüm 18). Her bina sonrakini %6 pahalandırır. Çağla görünüşü ve gücü değişir.
- **Roketler:** Modern Çağ'da önce roket üssü (1200/1200, sen en çok 3 tane, bilgisayar 1). Dört seçenek var: seyir füzesi (350/350, tek hedef), füze yağmuru (800/800, 6 füze), atom bombası (1200/1200), hidrojen bombası (3200/3200). Hepsi 15 saniyede yenilenir, her üste her roketin sayacı ayrıdır. Bilgisayar eski aralıklarla atar (`ROK` içinde `ai`: 20, 40, 90, 150 sn, 1,6 katı).
- **Atom bombası:** Hedef şehrin 96 birim çevresindeki bütün askerler ölür, şehir 60 saniye boş kalır. Diğer şehirler etkilenmez. Rakip Normal ve Zor'da kullanır, başkente atmaz.
- **Hidrojen bombası:** 165 birim çevredeki bütün askerler ölür, hedef şehir 90 saniye boş kalır, 215 birim içindeki öbür düşman ve sahipsiz şehirler de hasar alır. Bölge 30 saniye radyasyonlu kalır (`S.z`, `RADT`, `RADD`): giren herkesin canı merkezde yaklaşık 12 saniyede biter, kenarda daha yavaş azalır, orada iyileşme olmaz. Bilgisayar radyasyondan kaçar. Rakip Normal ve Zor'da seyrek kullanır, başkentin alanda kalıyorsa atmaz.
- **Hava alanı:** Sanayi Çağı'nda açılır (420/480), şehir başına bir tane (toplam sayı). Her birine 4 uçak alınır. Görev hava alanınındır: Bombala yalnız seçili alanın uçaklarını gönderir. Koru denip şehre dokununca o alanın uçakları şehrin üstünde sekiz çizer, 215 birim içine giren düşman asker ve uçağa gider, bombası bitince döner, yüklenir, yeniden kalkar. Kendi şehrinin yanında bekleyen düşmana 120 birimden önce saldırmaz. Alttaki okçu ve tüfekçiler bombalayan uçağa hasar verir. Bilgisayar korumayı yalnız Zor’da, şehri saldırı altındayken kullanır. Şehirler, kuleler ve hisarlar uçağa ateş eder, mancınık ve top edemez. Sanayi'de çift kanatlı, Modern'de jet.
- **Sınırlar:** Şehir ve çağla genişler. Düşman sınırında ordu yıpranır, kendi sınırında iyileşir.
- **Çağ seçimleri:** Orta: ticaret loncaları / savaş ocakları. Barut: kalın surlar / barut ustaları. Sanayi: demiryolu / fabrikalar. Modern: yayıncılık / seferberlik.
- **Arazi:** Dağ yavaşlatır ama alınan hasarı azaltır. Orman okçu hasarını azaltır. Nehir köprü dışında çok yavaşlatır ve alınan hasarı artırır.
- **Kervanlar:** En az iki şehir ve pazar gerekir. Yağmalayan 35 altın alır.
- **Diplomasi:** Düğmesine basınca oyun durur. Barış (90 sn, altınla), ittifak, hediye (100 altın, güveni artırır), haraç isteme, savaş açma, ittifaktan ayrılma. Müttefiklere saldıracakları şehir gösterilebilir.
- **Casus:** Diplomasi ekranında müttefikin olmayan bir ülkeye gönderilir. Bir seferde bir casus, 10 saniyede işini yapar, 25 saniyede bir gönderilir. İttifakını boz (200 altın), altın çal (90), sabotaj yap (160: sırayla roket üssü, hava alanı, hisar, top, kule, yoksa sur); fiyat çağla artar. Şans çağ farkına ve zorluğa göre değişir, aynı ülkeye 90 saniye içinde yeniden gidince düşer. Yakalanınca güven 20 düşer. Rakipler casus göndermez.
- **İttifak (sürüm 17):** Yaşayan ülkelerin en çok yarısı aynı ittifakta olur (7'de 3, 5'te 2, 3 ülke kalınca 2). Müttefikler savaşmaz, birbirinin sınırında iyileşir, zor durumda yardıma gelir. Tek rakipte ittifak yoktur.
- **Dinamik ilişkiler (sürüm 17):** İttifak içi güven zamanla, ittifak çok güçlenince, ortak fazla büyüyünce ve göz konan şehri müttefik kapınca düşer. Güçlü bir dış düşman ittifakı bir arada tutar. Güven 3'ün altına inince ülke ayrılır, 25 saniye sonra savaş başlar, aynı ikili 150 saniye yeniden birleşmez. Her ülkenin huyu var: sadık, hırslı, temkinli, fırsatçı. Ezici bir ittifaka karşı dışarıda kalanlar birbirine ve sana yakınlaşır.
- **Araya girmek:** Karşı ittifaktan birine hediye verince müttefikleri ondan kuşkulanır. Sana müttefiklerinden çok güvenen ülke taraf değiştirir. Gergin ittifakta casusun şansı artar. Kendi müttefikin soğuyunca haber gelir, pay isteyebilir.
- **Saldırı sırası:** Bir ülkeye aynı anda en çok 1/2/3 (Kolay/Normal/Zor) bilgisayar ordusu yürür, toplamları da savunanın ordusunun 1/2,2/2,7 katını geçmemeye çalışır. Bilgisayarlar aralarında ancak ikisinin de başka bilgisayar düşmanı kalıyorsa barışır, böylece herkes aynı anda sana dönmez.
- **Güven:** -100 ile 100 arası. Hediye, ortak düşman ve ittifak artırır. Şehir almak, barışı bozmak, haraç istemek ve atom bombası düşürür. Çok güçlenen ülkeye herkes soğur.
- **Başlangıç koruması:** Rakipler ilk 330/240/140 saniye (Kolay/Normal/Zor) senin başkentine yürümez.
- **Ülkeler (sürüm 21):** Oyunu kurarken oyuncu kendi ülkesini ve her rakibin ülkesini 64 ülke arasından seçer (`picks`, tarayıcıda `cag-ulkeler`). Seçilmiş bir ülke seçilirse ikisi yer değiştirir. Renk ülkeye göre gelir (Türkiye kırmızı, Fransa mavi), iki ülke aynı rengi isterse ikincisi boştaki rengi alır. Maçta `S.ul` ülke, `S.rk` renk numarasıdır, 0 numara hep oyuncudur.
- **Gerçek haritalar (sürüm 19):** Avrupa 40, Ege ve Boğazlar 27, Karadeniz 35 şehir. Başkenti ya da yakın bir şehri haritada olan ülke oradan, öbürleri boş ve uzak bir şehirden başlar (`starts`, `yer`, `yakin`). Kuzey hep yukarıdadır, yan ekranda da dönmez. Denizler gemiyle geçilir, yol gitmeyen adalar yalnız görüntüdür. Hayali haritalarda başkentler ve yakın şehirler o ülkenin gerçek şehir adlarını alır.
- **Deniz geçişi (sürüm 20):** Denizde köprü yoktur. İskeleler ve kesik çizgi deniz yolunu gösterir. Birlikler, tanklar, arabalar ve kervanlar suya girince çağlarının gemisine biner (kadırga, yelkenli, kalyon, buharlı, çıkarma gemisi), karşı kıyıda iner. Yalnız görüntüdür: hız, can ve savaş kuralları köprüdekiyle aynıdır, gemi istenen yerden denize açılamaz.
- **Haritalar:** Üç gerçek, sekiz hayali harita. Zorluk: Kolay, Normal, Zor.

## Kodda nereye bakmalı (`index.html`)

- `T`, `VS`, `SIEGE`: asker gücü, üstünlükler, şehre hasar
- `cost`, `bcost`, `AGECOST`: fiyatlar
- `PERK`: çağ seçimleri
- `MAPS`, `setMap`: haritalar ve arazi
- `haritalar.js`: `HARITA` (gerçek haritalar, Natural Earth, kamu malı), `ULKE` (ad, sevdiği renkler, şehirler; sırası değişmez, sona eklenir), `TARAFSIZ`, `BAYRAKLAR` (8 sütunlu tek resim, flag-icons, MIT, `BAYRAK-LISANS.txt`)
- `ulkeler`, `tints`, `starts`, `pickUlke`: maçın ad ve renkleri, renk dağıtma, başlangıç şehirleri, seçim ekranı. `COL` ve benzeri diziler maça göre yeniden dizilir, 3B tarafı `G.renk`
- `shoreMap`, `shoreAt`: gerçek haritada kıyıya uzaklık. `m.su`: haritada geçilmez su var. `towns_`: hayali haritada şehir adları. `wide`: harita yan yatsın mı
- `cty(id)`: şehre numarasıyla ulaşır. Yıkılan şehir `S.c` listesinden çıkar, bu yüzden `S.c[id]` yazılmaz; `c.id` haritadaki `sites` sırasıdır
- `razeCity`, `canRaze`, `razeGain`, `askRaze`: şehir yıkma. `safest`, `crown`: yeni başkent
- `DEF`, `place`, `noPlace`: savunma binaları
- `ROK`, `launch`, `blast`: roketler ve atom bombası
- `buyPlane`, `sortie`, `fly`, `flak`, `aiAir`: hava alanı ve uçaklar. `guard`: koruma görevi (`d.gd`), `watch`: nöbetçilere hedef dağıtır, `eight`: sekiz çizgisi, `avail`: görev alabilecek uçaklar
- `S.tm`, `S.pc`, `S.op`: ittifak, barış ve güven. `ties`, `foes`: kim kime düşman. `join`, `leave`, `war`, `setPeace`, `won`
- `chars`, `strain`, `boss`, `tense`, `luring`: huylar, ittifak içi gerginlik, ezici ittifak, gerginlik haberi, taraf değiştirme. `ai` içindeki `crowd`: bir ülkeye yığılma sınırı
- `SPY`, `sendSpy`, `spyWork`, `spyP`: casuslar. `silos`, `armed`, `rest`: roket üsleri ve yenilenme
- `grow`: eski sürümlerin maçını büyüyen haritaya taşır (`S.ver` 9). `ashore`: taşınınca suya düşenleri karaya çeker
- `ask`: senin isteklerin. `offer`, `answer`: sana gelen teklifler. `call`: müttefikleri çağırma. `aiDip`: rakiplerin diplomasisi. `diplo`: ekran
- `MAPS.push`: yeni haritalar. `half` yarısı, öbür yarısı aynalanır, yollar, başkentler ve köprüler kendiliğinden hesaplanır
- `field`, `steer`: yol bulma. `order`: dizilişle yürüyüş emri
- `armies`, `banners`, `arrows`, `plate`: ordu bayrakları, yürüyüş okları, şehir levhaları
- `nations`, `doing`, `news`, `feed`: ülke şeridi ve haberler. `advice`: sıradaki iş. `govern`: halkın kurduğu ekonomi. `gone`: haritada bir şeyi kalmayan ülkeyi eler, `left`, `count`: bir ülkeden kalanlar, `lastStand`: şehirsiz ülkenin son saldırısı, `radAt`, `flee`: radyasyon
- `grid`, `around`: kalabalık orduda hızlı komşu arama
- `drawMini`: küçük harita
- `migrate`: v2, v3 ve v4 kayıtlarını büyük haritaya taşır
- `ai`, `aiDef`: rakibin kararları
- `step`: oyunun her anındaki hesaplar
- `draw3`: 3B görüntünün üstündeki yazılar ve can çubukları
- `bake`, `city`, `unit`, `draw`: yedek 2B çizimler
- `snd`: arayüz sesleri (dokunma, altın, boru). Savaş sesleri `ses.js` içinde
- `menu`, `panel`, `choose`: ekranlar
- `window.cagTest.sim(zorluk, saniye, harita, rakip)`: bilgisayarı kendisiyle oynatıp dengeyi dener

Yarım kalan maç tarayıcıda `cag-ve-sinir-1` adıyla saklanır. Bu ad korunmalı, eski kayıtlar açılmaya devam etmeli.

## 3B görüntü (`grafik.js`)

- Bütün modeller ve dokular kodla üretilir, resim dosyası yoktur.
- `land`: yükseklik haritası. `terMat`: çim, kaya, kar, kum, yol ve sınır renkleri. `sea`: deniz.
- `plant`: ağaçlar. `town`: çağa göre şehirler, tarlalar, pazar, sur. `soldier`: çağa göre askerler.
- `RIG`: asker iskeleti (yürüme, vuruş, ölüm). `defGeo`: savunma binaları. `rockets`: roket ve patlama. `daylight`: gün ve gece. `alive`: tekneler, kuşlar.
- `smokeAt`, `dust`, `flame`, `explode`, `boom`, `thud` (taş gülle), `muzzle`, `shoot`: efektler. `fit`, `zoomAt`, `drag`: kamera.
- `ship`: çağa göre gemiler. `afloat`: gemi gereken su. `sail`: gemiyi ve güvertedeki birliği çizer. `wake`: köpük. `lane` (`bridge` içinde): iskele, şamandıra, kesik çizgi. Hangi geçidin deniz olduğu `index.html` içinde `m.br` listesinde `sea` ile yazılıdır.
- `man`: gerçekçi asker modeli. `rocketG`, `missG`: roketler. `post`: ışık parlaması, renk ve keskinlik katmanı, telefon yavaşsa kapanır.
- Arazi 54, ağaçlar 54 parçadır, ekranda görünmeyen parça çizilmez. Uzaktan bakınca ağaçların yarısı çizilir.
- `flagM`, `flags`: şehirlerdeki gerçek bayraklar, hepsi tek çizim. `uKl`: gerçek haritada kuzeyin karı, güneyin kuraklığı (`iklim`). `tall`: yan ekranda gerçek haritanın ne kadarının sığdığı.
- Tarla parselleri ve kaya katmanları `terMat` içinde. Ortam gölgesi `land` içinde hesaplanır. `territory`: 8 ülkenin sınırı iki dokuda tutulur.
- `uRad`: arazideki radyasyon lekesi. `nukes` içinde `k` patlamanın büyüklüğü, `hy` hidrojen bombası.
- `uPal`: iklim (0 yeşil, 1 çöl, 2 kar). `treeL`: uzaktan görünen sade ağaçlar. `civ`: köylüler. `supply`: ikmal arabası. `glide`: kameranın yumuşak uçuşu ve kayması.
- Oyun saniyede 30 adım hesaplar, görüntü iki adımın arasını doldurur, bu yüzden birlikler takılmadan yürür.
- Sürüm 11 savaş efektleri: `puffTex` duman dokusu (kodla üretilir). `puff` türleri (`k`): 0 duman, 2 parıltı, 3 alevli duman. `streak`: iz mermisi, kıvılcım, namlu alevi. `spray`, `toss`: savrulan toprak ve parça. `stain`: çukur, palet izi, ezilmiş toprak. `fires`: yanan enkaz. `flash`, `lights`: patlamanın çevreyi aydınlatması (en çok 4 ışık). `battle`: hepsini her karede yürütür. Kalite düşünce parça sayısı `Qn` ile azalır.
- `fx` içindeki `u` atışı yapan askerin türüdür, tank topu ile tüfeği ayırır. Atış türleri (`shoot` içinde `k`): 0 ok, 1 tank mermisi, 2 roket, 3 gülle/obüs, 4 roketatar, 5 tüfek mermisi, `st` taş.
- `trail` (sürüm 18): uçağın motor izi. `streak` çizgileriyle aynı tek çizimi kullanır (`iW.y` 3 ve üstü), kalite düşünce kısalır.
- Bilgisayarda en üst kalitede görüntü 1,5 kat sık çizilir (`ratio`) ve gölge 4096 olur.
- Oyun kurallarına dokunmaz, yalnızca `S` durumunu okur.
- Telefon yavaş kalırsa kalite kendiliğinden düşer (dört kademe) ve `cag-kalite-12` adıyla hatırlanır. WebGL yoksa eski 2B çizim çalışır; adresin sonuna `?2b` yazınca da 2B açılır.

## Sesler (`ses.js`, `sesler-16.bin`, sürüm 16)

- Sesler gerçek kayıttır, `sesler-16.bin` paketinde mp3 olarak durur. Paket değişirse adı da değişir (`ses.js` içinde `PAK`, `sw.js` içinde `REST`), yoksa telefon eskisini kullanır.
- Kayıtlar 0 A.D., MegaGlest ve UFO: Alien Invasion oyunlarındandır, CC BY-SA 3.0. `SES-LISANS.txt` ve menüdeki kaynak satırı silinmemeli. Age of Empires ve Rise of Nations'ın kendi sesleri telifli, kullanılmaz.
- Uçak, siren ve düşen bomba ıslığı kodla üretilip pakete konuldu, gerçek kayıt değildir.
- `hit`: `fx` listesindeki atışı silaha ve çağa göre sese çevirir. `frame`: roket kalkışı, bomba ıslığı, uçak geçişi ve savaş uğultusu (`melee`, `guns` döngüleri).
- `charge`: ordunun narası, düşmana yürüyüş emrinde ve ordular çarpışınca çalar, en sık 9 saniyede bir.
- Uzaktaki ses kısılır, yakınlaşınca artar, sağdaki sağdan gelir (`hear`, `side`).
- Hız: aynı anda en çok 18 ses (`MAX`), küçük sesler 12'de durur. Aynı tür sesler arasında en az `GAP` saniye vardır.

## Hız (sürüm 12)

- `steer`: ordu ortak hedefin (`gx`, `gy`) yol haritasını izler. Her askerin dizilişteki kendi yeri için ayrı `field` hesaplatma: 150 askerlik yürüyüşte adım başına 47 ms'den 0,5 ms'ye bununla indi.
- Askerlerin üç ayrıntı düzeyi var (`lods`, `lodAt`): 0 yakın, 1 orta, 2 sade (`mini`, `horse2`). Kalabalıkta yalnız ekranın ortasına en yakın birlikler ayrıntılı çizilir.
- `weld`: modellerin aynı köşelerini birleştirir. `terI`: uzaktan bakınca arazi dörtte bir üçgenle çizilir.
- `few`: kalabalık savaşta ve uzaktan bakınca efekt parçası azalır. Ekran dışındaki atışların efekti çizilmez.
- `loop`: bir karede hesap 14 ms'yi geçerse oyun donmak yerine biraz yavaşlar.

## Isınma (sürüm 22)

- `loop`: 120 Hz ekranda kareler birer atlanır, saniyede 60 kare çizilir. 60 ve 90 Hz ekranlar etkilenmez.
- Oyun dururken (menü, duraklatma, diplomasi, çağ seçimi) görüntü bir saniye sonra donar. Dururken haritayı değiştiren yeni bir iş eklenirse `dirty=true` ya da `idle_=0` yapmalı, yoksa ekranda görünmez. `G.busy`: modeller hazırlanıyor ya da kamera uçuyor, donma bekler.
- `draw3`: kamera dururken yazılar ve bayraklar iki karede bir çizilir. `G.eye` kamera kıpırdadıkça artar.
- Uzaktan bakınca ve hava aracı yokken gölgeler iki yerine altı karede bir yenilenir.
- Ekranın kendi kenar yumuşatması (`aa`) yalnız düşük kalitede açıktır, iyi kalitede bu işi `post` yapar. Maç içinde kalite 2'ye düşerse `post` açık kalır, oyun yeniden açılınca kapanır.

- Harita büyüyünce (sürüm 24) çizim yükü artmasın diye: arazi nokta sayısı (`GW`, `GH`) ve yol dokusunun boyu (`SP`) aynı kaldı, aralık açıldı. Ağaç sıklığı korundu, bütün harita görünürken (`treeSh` -1) ağaçların %56'sı çizilir. Ağaç kümeleri 6 x 9, çalı ve kaya 4 x 6.

## Bilinen sınırlar

- 3B sürümün iPhone 11 üzerindeki akıcılığı henüz gerçek telefonda ölçülmedi.
- Sürüm 22'nin ısınmaya etkisi gerçek cihazda ölçülmedi, yalnız yapılan çizim işi sayıldı.
- Çok oyunculu mod yok, rakipler bilgisayar.
- Denge yalnızca bilgisayarın kendisiyle oynadığı maçlarla ayarlandı.
- Sesler ölçülerek denendi (düzey, patlama, aynı anda çalan ses sayısı), gerçek iPad'de kulakla denenmedi.

## Sıradaki fikirler

- Özel askerleri olan milletler (örneğin Osmanlı, Roma, Moğol)
- Müttefikten altın isteme
- Dünya harikaları ile ikinci bir kazanma yolu
- GitHub hesabını Claude'a bağlayıp güncellemeleri doğrudan yükletmek

## Ekran düzeni (sürüm 8)

Kural: menü hep ekranda durur, boyu değişmez ve haritayı kaplamaz. Açılıp kapanan menü yapma.

- Harita (`#stage`) bütün ekranı kaplar. Üst satır, ülke şeridi, haberler ve menü onun üstünde durur. `G.resize(w,h,üst,alt)` uzaklaştırınca haritayı bu şeritlerin arasına sığdırır.
- Menü (`#panel`) iki sıradır: üstte seçili sekmenin düğmeleri, altta (`#menu`) Asker, Bina, Savunma sekmeleri ile Çağ atla, Diplomasi, Ordu. Ordu seçilince `#ordu` aynı yükseklikte bunların yerine geçer.
- `--ph` menünün yüksekliğidir. Küçük harita, bilgi yazısı ve teklif kartı buna göre yerleşir.
- `full()` ve `--vh`: iPhone ana ekrandan açılınca altta kalan boş şeridi kapatır.
- Tablette (sürüm 13) menü telefondaki gibi altta ve ortadadır, düğmeler biraz daha büyüktür. Dokunmatik ekran `any-pointer:coarse` ile anlaşılır.
- Dokunmatik olmayan geniş bilgisayar ekranında menü sağda 340 piksellik sütundur (`side()`). Yan duran telefonda ortada kalır.
