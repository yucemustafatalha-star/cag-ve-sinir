# Çağ ve Sınır: proje notları

Rise of Nations'tan (2003) ilham alan, telefonda oynanan özgün bir gerçek zamanlı strateji oyunu. Dili Türkçe. Orijinal oyunun adı, görselleri ve müziği kullanılmıyor.

- Oyun adresi: https://yucemustafatalha-star.github.io/cag-ve-sinir/
- Depo: https://github.com/yucemustafatalha-star/cag-ve-sinir
- Hedef cihaz: iPhone 11, Safari, ana ekrana eklenmiş web uygulaması (PWA)

## Dosyalar

| Dosya | Görevi |
|---|---|
| `index.html` | Kurallar, rakip, ses, ekranlar ve yedek 2B çizim |
| `grafik.js` | 3B görüntü: arazi, deniz, şehirler, askerler, efektler, kamera |
| `three.min.js` | 3B çizim kütüphanesi (three.js, MIT lisansı). Değiştirilmez |
| `sw.js` | Oyunu telefona kaydeder, internetsiz çalıştırır |
| `manifest.webmanifest` | Uygulama adı, simgesi, tam ekran ayarı |
| `icon-180/192/512.png` | Ana ekran simgeleri |
| `*.woff2` (8 adet) | Yazı tipleri: Alegreya Sans ve Grenze |

Bütün dosyalar aynı klasörde durmalı. `sw.js` içindeki `FILES` listesindeki tek bir dosya bile eksikse internetsiz kullanım çalışmaz.

## Güncelleme nasıl yapılır

1. `index.html` veya `grafik.js` değiştirilir.
2. `sw.js` içindeki `cag-ve-sinir-v5` numarası artırılır (v6, v7...). Artırılmazsa telefon eski sürümde kalır.
3. Değişen dosyalar ve `sw.js` depoya yüklenir: https://github.com/yucemustafatalha-star/cag-ve-sinir/upload/main
4. Birkaç dakika sonra oyun internet açıkken açılır. Yeni sürüm inince sayfa maç oynanmıyorken kendiliğinden yenilenir.

## Oyundaki kurallar

- **Amaç:** Aynı maçta 1 ile 7 arası bilgisayar rakibi olur (Mavi, Sarı, Mor, Turkuaz, Pembe, Beyaz, Yeşil), senle birlikte en çok 8 taraf. Bir rakibin ilk başkentini alan onu eler. Ayakta yalnız sen ya da ittifakın kalırsa kazanırsın. Senin ilk başkentin düşerse kaybedersin. 30 dakika dolarsa ittifakların şehir x100 + çağ x50 + asker toplamına bakılır.
- **Kaynaklar:** Yiyecek ve altın.
- **Çağlar:** Antik, Orta, Barut, Sanayi, Modern. Bedeli her iki kaynaktan 220, 420, 700, 1050.
- **Askerler:** Mızraklı atlıyı, atlı okçuyu, okçu mızraklıyı yener. Adları ve görünüşleri çağla değişir.
- **Binalar:** Tarla, Pazar, Sur. Her biri en çok 3. seviye.
- **Harita:** 1120 x 1720 birim (v4'te 880 x 1360). Yeşil Ada 31, İki Kıyı 27, Dağ Geçidi 29 şehir. Yakınlaşınca sağ altta küçük harita çıkar, dokununca oraya gidilir.
- **Ordu sınırı:** 26 + şehir x6 (dokuzuncu şehirden sonra x2) + çağ x5, seferberlik +25. Dörtten çok rakipte bilgisayar orduları %18, altıdan çok rakipte %30 küçülür.
- **Savunma binaları:** Kule (tek hedef), mancınık/top (alan hasarı, uzun menzil), hisar (sağlam, sınırı genişletir, askeri iyileştirir). Kendi sınırına kurulur. Sınır: 3 + şehir + çağ. Çağla görünüşü ve gücü değişir.
- **Roketler:** Modern Çağ'da önce roket üssü (1200/1200). Üç seçenek var: seyir füzesi (350/350, tek hedef, 20 sn), füze yağmuru (800/800, 6 füze, 40 sn), atom bombası (1800/1800, 90 sn).
- **Atom bombası:** Hedef şehrin 96 birim çevresindeki bütün askerler ölür, şehir 60 saniye boş kalır. Diğer şehirler etkilenmez. Rakip Normal ve Zor'da kullanır, başkente atmaz.
- **Hava alanı:** Sanayi Çağı'nda açılır (420/480), en çok 2 tane. Her birine 4 uçak alınır. Bombala denip hedefe dokununca uçaklar kalkar, bombalar, döner ve yeniden yüklenir. Şehirler, kuleler ve hisarlar uçağa ateş eder, mancınık ve top edemez. Sanayi'de çift kanatlı, Modern'de jet.
- **Sınırlar:** Şehir ve çağla genişler. Düşman sınırında ordu yıpranır, kendi sınırında iyileşir.
- **Çağ seçimleri:** Orta: ticaret loncaları / savaş ocakları. Barut: kalın surlar / barut ustaları. Sanayi: demiryolu / fabrikalar. Modern: yayıncılık / seferberlik.
- **Arazi:** Dağ yavaşlatır ama alınan hasarı azaltır. Orman okçu hasarını azaltır. Nehir köprü dışında çok yavaşlatır ve alınan hasarı artırır.
- **Kervanlar:** En az iki şehir ve pazar gerekir. Yağmalayan 35 altın alır.
- **Diplomasi:** Düğmesine basınca oyun durur. Barış (90 sn, altınla), ittifak, hediye (100 altın, güveni artırır), haraç isteme, savaş açma, ittifaktan ayrılma. Müttefiklere saldıracakları şehir gösterilebilir.
- **İttifak:** 3-4 taraflı maçta en çok 2, 5-6 taraflıda 3, 7-8 taraflıda 4 ülke. Müttefikler savaşmaz, birbirinin sınırında iyileşir, zor durumda yardıma gelir. Rakipler de kendi aralarında kurar ve bozar. Tek rakipte ittifak yoktur.
- **Güven:** -100 ile 100 arası. Hediye, ortak düşman ve ittifak artırır. Şehir almak, barışı bozmak, haraç istemek ve atom bombası düşürür. Çok güçlenen ülkeye herkes soğur.
- **Başlangıç koruması:** Rakipler ilk 330/240/140 saniye (Kolay/Normal/Zor) senin başkentine yürümez.
- **Haritalar:** Yeşil Ada, İki Kıyı, Dağ Geçidi. Zorluk: Kolay, Normal, Zor.

## Kodda nereye bakmalı (`index.html`)

- `T`, `VS`, `SIEGE`: asker gücü, üstünlükler, şehre hasar
- `cost`, `bcost`, `AGECOST`: fiyatlar
- `PERK`: çağ seçimleri
- `MAPS`, `setMap`: haritalar ve arazi
- `DEF`, `place`, `noPlace`: savunma binaları
- `ROK`, `launch`, `blast`: roketler ve atom bombası
- `buyPlane`, `sortie`, `fly`, `flak`, `aiAir`: hava alanı ve uçaklar
- `S.tm`, `S.pc`, `S.op`: ittifak, barış ve güven. `ties`, `foes`: kim kime düşman. `join`, `leave`, `war`, `setPeace`, `won`
- `ask`: senin isteklerin. `offer`, `answer`: sana gelen teklifler. `call`: müttefikleri çağırma. `aiDip`: rakiplerin diplomasisi. `diplo`: ekran
- `grid`, `around`: kalabalık orduda hızlı komşu arama
- `drawMini`: küçük harita
- `migrate`: v2, v3 ve v4 kayıtlarını büyük haritaya taşır (`S.ver` 5)
- `ai`, `aiDef`: rakibin kararları
- `step`: oyunun her anındaki hesaplar
- `draw3`: 3B görüntünün üstündeki yazılar ve can çubukları
- `bake`, `city`, `unit`, `draw`: yedek 2B çizimler
- `snd`: sesler
- `menu`, `panel`, `choose`: ekranlar
- `window.cagTest.sim(zorluk, saniye, harita, rakip)`: bilgisayarı kendisiyle oynatıp dengeyi dener

Yarım kalan maç tarayıcıda `cag-ve-sinir-1` adıyla saklanır. Bu ad korunmalı, eski kayıtlar açılmaya devam etmeli.

## 3B görüntü (`grafik.js`)

- Bütün modeller ve dokular kodla üretilir, resim dosyası yoktur.
- `land`: yükseklik haritası. `terMat`: çim, kaya, kar, kum, yol ve sınır renkleri. `sea`: deniz.
- `plant`: ağaçlar. `town`: çağa göre şehirler, tarlalar, pazar, sur. `soldier`: çağa göre askerler.
- `RIG`: asker iskeleti (yürüme, vuruş, ölüm). `defGeo`: savunma binaları. `rockets`: roket ve patlama. `daylight`: gün ve gece. `alive`: tekneler, kuşlar.
- `smokeAt`, `dust`, `boom`, `muzzle`, `shoot`: efektler. `fit`, `zoomAt`, `drag`: kamera.
- `man`: gerçekçi asker modeli. `rocketG`, `missG`: roketler. `post`: ışık parlaması, renk ve keskinlik katmanı, telefon yavaşsa kapanır.
- Arazi 30, ağaçlar 24 parçadır, ekranda görünmeyen parça çizilmez. Uzaktan bakınca ağaçların yarısı çizilir.
- Tarla parselleri ve kaya katmanları `terMat` içinde. Ortam gölgesi `land` içinde hesaplanır. `territory`: 8 ülkenin sınırı iki dokuda tutulur.
- Oyun kurallarına dokunmaz, yalnızca `S` durumunu okur.
- Telefon yavaş kalırsa çözünürlük kendiliğinden düşer. WebGL yoksa eski 2B çizim çalışır; adresin sonuna `?2b` yazınca da 2B açılır.

## Bilinen sınırlar

- 3B sürümün iPhone 11 üzerindeki akıcılığı henüz gerçek telefonda ölçülmedi.
- Çok oyunculu mod yok, rakipler bilgisayar.
- Denge yalnızca bilgisayarın kendisiyle oynadığı maçlarla ayarlandı.
- Sesler kulakla denenmedi.

## Sıradaki fikirler

- Özel askerleri olan milletler (örneğin Osmanlı, Roma, Moğol)
- Daha çok harita, müttefikten altın isteme
- Dünya harikaları ile ikinci bir kazanma yolu
- GitHub hesabını Claude'a bağlayıp güncellemeleri doğrudan yükletmek
