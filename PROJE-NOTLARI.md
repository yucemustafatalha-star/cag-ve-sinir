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
2. `sw.js` içindeki `cag-ve-sinir-v3` numarası artırılır (v4, v5...). Artırılmazsa telefon eski sürümde kalır.
3. Değişen dosyalar ve `sw.js` depoya yüklenir: https://github.com/yucemustafatalha-star/cag-ve-sinir/upload/main
4. Birkaç dakika sonra oyun internet açıkken açılır. Yeni sürüm inince sayfa maç oynanmıyorken kendiliğinden yenilenir.

## Oyundaki kurallar

- **Amaç:** Rakibin başkenti Karasur'u almak. 20 dakika dolarsa şehir x100 + çağ x50 + asker sayısı yüksek olan kazanır.
- **Kaynaklar:** Yiyecek ve altın.
- **Çağlar:** Antik, Orta, Barut, Sanayi, Modern. Bedeli her iki kaynaktan 220, 420, 700, 1050.
- **Askerler:** Mızraklı atlıyı, atlı okçuyu, okçu mızraklıyı yener. Adları ve görünüşleri çağla değişir.
- **Binalar:** Tarla, Pazar, Sur. Her biri en çok 3. seviye.
- **Harita:** 640 x 1000 birim (v2'de 480 x 760). Yeşil Ada ve İki Kıyı 11, Dağ Geçidi 13 şehir.
- **Ordu sınırı:** 14 + şehir x4 + çağ x3, seferberlik +15.
- **Savunma binaları:** Kule (tek hedef), mancınık/top (alan hasarı, uzun menzil), hisar (sağlam, sınırı genişletir, askeri iyileştirir). Kendi sınırına kurulur. Sınır: 3 + şehir + çağ. Çağla görünüşü ve gücü değişir.
- **Atom bombası:** Modern Çağ'da önce roket üssü (1200/1200), sonra bomba (1800/1800). Hedef şehrin 96 birim çevresindeki bütün askerler ölür, şehir 60 saniye boş kalır. Diğer şehirler etkilenmez. Yeni roket 90 saniyede hazırlanır. Rakip Normal ve Zor'da kullanır, başkente atmaz.
- **Sınırlar:** Şehir ve çağla genişler. Düşman sınırında ordu yıpranır, kendi sınırında iyileşir.
- **Çağ seçimleri:** Orta: ticaret loncaları / savaş ocakları. Barut: kalın surlar / barut ustaları. Sanayi: demiryolu / fabrikalar. Modern: yayıncılık / seferberlik.
- **Arazi:** Dağ yavaşlatır ama alınan hasarı azaltır. Orman okçu hasarını azaltır. Nehir köprü dışında çok yavaşlatır ve alınan hasarı artırır.
- **Kervanlar:** En az iki şehir ve pazar gerekir. Yağmalayan 35 altın alır.
- **Barış:** 60 saniye sürer, altınla istenir. Güçlü rakip reddeder, zayıf düşen rakip kendisi teklif edebilir.
- **Haritalar:** Yeşil Ada, İki Kıyı, Dağ Geçidi. Zorluk: Kolay, Normal, Zor.

## Kodda nereye bakmalı (`index.html`)

- `T`, `VS`, `SIEGE`: asker gücü, üstünlükler, şehre hasar
- `cost`, `bcost`, `AGECOST`: fiyatlar
- `PERK`: çağ seçimleri
- `MAPS`, `setMap`: haritalar ve arazi
- `DEF`, `place`, `noPlace`: savunma binaları
- `NUKE`, `nuke`, `blast`: atom bombası
- `migrate`: v2 kaydını büyük haritaya taşır
- `ai`, `aiDef`: rakibin kararları
- `step`: oyunun her anındaki hesaplar
- `draw3`: 3B görüntünün üstündeki yazılar ve can çubukları
- `bake`, `city`, `unit`, `draw`: yedek 2B çizimler
- `snd`: sesler
- `menu`, `panel`, `choose`: ekranlar
- `window.cagTest.sim(zorluk, saniye, harita)`: bilgisayarı kendisiyle oynatıp dengeyi dener

Yarım kalan maç tarayıcıda `cag-ve-sinir-1` adıyla saklanır. Bu ad korunmalı, eski kayıtlar açılmaya devam etmeli.

## 3B görüntü (`grafik.js`)

- Bütün modeller ve dokular kodla üretilir, resim dosyası yoktur.
- `land`: yükseklik haritası. `terMat`: çim, kaya, kar, kum, yol ve sınır renkleri. `sea`: deniz.
- `plant`: ağaçlar. `town`: çağa göre şehirler, tarlalar, pazar, sur. `soldier`: çağa göre askerler.
- `RIG`: asker iskeleti (yürüme, vuruş, ölüm). `defGeo`: savunma binaları. `rockets`: roket ve patlama. `daylight`: gün ve gece. `alive`: tekneler, kuşlar.
- `smokeAt`, `dust`, `boom`, `muzzle`, `shoot`: efektler. `fit`, `zoomAt`, `drag`: kamera.
- Oyun kurallarına dokunmaz, yalnızca `S` durumunu okur.
- Telefon yavaş kalırsa çözünürlük kendiliğinden düşer. WebGL yoksa eski 2B çizim çalışır; adresin sonuna `?2b` yazınca da 2B açılır.

## Bilinen sınırlar

- 3B sürümün iPhone 11 üzerindeki akıcılığı henüz gerçek telefonda ölçülmedi.
- Tek rakip var, çok oyunculu mod yok.
- Denge yalnızca bilgisayarın kendisiyle oynadığı maçlarla ayarlandı.
- Sesler kulakla denenmedi.

## Sıradaki fikirler

- Özel askerleri olan milletler (örneğin Osmanlı, Roma, Moğol)
- Daha çok harita, birden fazla rakip
- Dünya harikaları ile ikinci bir kazanma yolu
- GitHub hesabını Claude'a bağlayıp güncellemeleri doğrudan yükletmek
