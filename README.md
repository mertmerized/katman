# Sonsuz

Fraktalların içinde serbestçe uçmak için `index.html` dosyasını WebGL 2 destekleyen bir tarayıcıda aç. Uçuş için kurulum veya sunucu gerekmez.

## Yeni bir sohbette harita ekletmek

Codex'te **fractal** klasörünü proje olarak aç ve o projede yeni bir sohbet başlat. Sadece şeklin adını yazabilirsin. Örneğin **Mandelbulb**. Projenin talimatları `AGENTS.md` dosyasında.

Proje dışında bir sohbet açarsan şu mesajı kullanabilirsin.

> Masaüstündeki fractal klasörünün AGENTS.md dosyasını oku ve Sonsuz'a Mandelbulb haritasını ekle.

Başka bilgisayarda kullanmak için kaynaklarla birlikte tüm proje klasörünü taşı. VS Code'da `Sonsuz.code-workspace` dosyasını açabilirsin.

## Haritalar

| Tuş | Harita | Bağlantı | Geometri | Kaynak |
| --- | --- | --- | --- | --- |
| 1 | Bakır Geçitler | [Aç](index.html#bakir) | Küresel odalar, üç yönde tüneller, üçlü ızgara | `engine.js` ve `world.glsl` |
| 2 | Koch Kar Tanesi | [Aç](index.html#koch) | Altı kol ve dönük merkezden oluşan yedi kopyalı 3B yorum | `ice.js` |
| 3 | Sierpinski Piramidi | [Aç](index.html#sierpinski) | Dört yarım boy dört yüzlü | `pyramid.js` |
| 4 | Kleinian | [Aç](index.html#kleinian) | Küre terslemeleri, düzlem yansımaları ve geçit açısı | `klein.js` ve `klein.glsl` |
| 5 | Dodekahedron | [Aç](index.html#dodecahedron) | 20 köşede 1/(2+φ) oranlı kopyalar, beşgen açıklıklar | `dodeca.js` ve `dodeca.glsl` |
| 6 | Kleinian 5-Fold | [Aç](index.html#kleinian5) | Yirmiyüzlünün 12 köşesi ve merkezinde küre terslemeleri, beşli simetri | `five.js` ve `five.glsl` |
| 7 | Carambollage | [Aç](index.html#carambollage) | Hybrid Pseudo Kleinian, iki aşamalı Amazing Surf | `carambollage.js` ve `carambollage.glsl` |
| 8 | Türk Bayrağı Fraktalı | [Aç](index.html#bayrak) | Katman başına 2.738 aralıklı kopya (1/160). Otomatik uçuş hedefi izler. Boşlukta “Bayrağa uç” ile yönünü bulabilirsin. | `flag.js`, `flag.vert`, `flag.frag`, `flag-light.glsl` |
| 9 | Nöron | [Aç](index.html#noron) | Dokuz kıvrımlı lif, üçte bir boyutta yeni gövdeler | `growth.js` ve `growth.*` |
| 0 | Ay Yıldız · Eksenler | [Aç](index.html#eksen) | 96 eşit çizgi, her biri yüzeye dik 1/18 ölçekli bayrağın uzun kenarı. J/L ve I/K ile çevresinde dön | `axis.js` ve ilgili gölgelendiriciler |
| B | Escher | [Aç](index.html#escher) | Yarı boyda iç içe sekizyüzlüler, 12 merdiven ve yerel düşeyi değiştiren 6 sahanlık | `escher.js`, `escher.frag` |

Başlangıç haritası **Escher** (B). Tüm haritalarda mavi beyaz gezgin ekran merkezinin biraz altında kalır. Hızlandıkça öne eğilir ve kollarını açar. Yön değiştirirken yana yatar. **P** ile kaydedilen görüntüye de dahil olur. Diğer haritalar kendi bağlantılarıyla açılabilir.

Carambollage için [Torsten Stier, taurus arts](https://www.imaginary.org/tr/node/2364) tarafından yayımlanan [Mandelbulber ayarları](https://www.imaginary.org/sites/default/files/carambolage.zip) ve bu haritanın uyarlaması [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) lisanslıdır. Uyarlama kamera hareketini, uzaklık tahminini, ayrıntı düzeyini, renkleri ve aydınlatmayı değiştirir.

**Escher** taş baskı görünümüyle açılır. Ayarlar → Genel → Escher stili menüsünden Sedef ve pirinç görünümüne geçebilirsin.

**M** haritaları açar. **WASD** ile uç, **Q/E** ile alçal veya yüksel, sürükleyerek bak. **Boşluk** ile elektrik küresi fırlat. Tam güç için 0,25 saniye basılı tutup bırak. **G** otomatik uçuşu, **R** başlangıca dönüşü, **P** görüntü kaydını, **F** tam ekranı, **H** arayüzü kontrol eder. Matematik açıklamaları ve kaynak bağlantıları her haritanın Kontroller bölümündedir.

Otomatik uçuş için kamera düğmesinin solundaki oynatma simgesini kullan. Yanındaki hız menüsünden 0,125× ile 8× arasında seçim yapabilirsin.

## Ses

İlk tıklama, dokunma veya tuşla Bulutsu başlar. Ayarlar → Ses → Ses atmosferi menüsünden Kristal ve Derinlik de denenebilir. Kapalı seçeneği ortam sesini kapatır. Hareket sesi bağımsızdır. Üst çubuktaki hoparlör düğmesi iki sesi birlikte kapatır. Tekrar tıkladığında önceki ses düzeyine dönersin. Ayarlar kapandığında veya başka sekmeye geçildiğinde ortam sesi çalmayı sürdürür. Sayfa yenilendiğinde varsayılanlar geri gelir.

## Atmosfer

Tüm haritalarda **Ayarlar → Atmosfer** bölümünden efektleri ayrı ayrı ayarlayabilirsin. **V** tuşuyla hepsini kapatıp eski görüntüye dönersin. Tekrar bastığında ayarların geri gelir. Seçimin haritalar arasında korunur. Sayfayı yeniden açtığında başlangıç ayarları yüklenir.

| Efekt | Başlangıç | Görüntüye etkisi |
| --- | --- | --- |
| Hacimsel ışık | %60 | Işığın havada saçılmasını ve yapıların ışığı kesmesini ekrandaki derinlik bilgisiyle yaklaşık hesaplar. |
| Parlama | %55 | En parlak yüzeylerin ışığını farklı genişliklerde çevreye yayar. |
| Derinlik sisi | %50 | Uzak yüzeylerin kontrastını azaltır. |
| Kozmik toz | %55 | Hareket ettikçe yakın ve uzak zerrecikler farklı hızlarda kayar. Yüzeylerin arkasındakiler gizlenir. |
| Parçacık sıklığı | %25 | Yakın boşluktaki seyrek taneciklerin sayısını değiştirir. Beşte biri yumuşak bir ışık saçar. Sıfıra çektiğinde kozmik toz ayarın korunur. |

Işıklı parçacıklar farklı ritimlerde yavaşça parıldar. Durduğunda fraktal sabit kalır ve yalnızca ışıkların kapladığı küçük alanlar saniyede en fazla 10 kez güncellenir. Performans modunda veya sistemin hareket azaltma tercihi açıkken parlaklık sabit kalır. **P** ile kaydettiğin PNG seçili efektleri içerir. Atmosferi kapattığında ek çizim geçişleri atlanır.

## Renk paletleri

**Ayarlar → Renk** altında 30 renk şeridi var. İlk dört seçenek haritanın kendi renkleri, Gün batımı, Ametist ve Gümüş. 16 ortak paletin altında diğer on haritanın renklerinden uyarlanan geçişler bulunur. Harita değiştiğinde özgün renkler seçilir.

## Web sunucusunda yayınlama

`npm.cmd run build:web` komutu `dist/` klasörünü üretir. Klasörün içeriğini aynı dizin yapısıyla statik bir sunucuya yükle. HTML için Brotli veya gzip sıkıştırmasını aç. Ses dosyalarının yolları göreli olduğu için oyun bir alt klasörde de çalışır. Sunucuda MP3 dosyalarının içerik türü `audio/mpeg` olmalı. Ses bağlantıları içerik sürümü taşır. CDN kullanıyorsan sorgu parametrelerini önbellek anahtarına dahil et. HTML için yeniden doğrulama kullan. Sunucun statik sıkıştırmayı destekliyorsa Accept-Encoding başlığına göre index.html.br veya index.html.gz seçebilir. Yanıtta Content-Type text/html, Content-Encoding br veya gzip ve Vary Accept-Encoding olmalı. Sıkıştırmayı sunucu kendisi yapıyorsa yalnızca index.html ve audio/ yeterli.

Web sürümü ilk sesli etkileşimde yalnızca seçili MP3 dosyasını ister. Yeni bir parça seçildiğinde onu da indirir. İnternetsiz kullanımda kökteki `index.html` dosyasını aç. Bu dosyanın sesleri içine gömülüdür. `npm.cmd run test:web` komutu web paketini yeniden üretir ve Chrome'da yerel istek yönlendirmesiyle ses yüklemeyi ve tüm haritalarda Turbo modunu sınar.

## Performans

**Ayarlar → Genel → Görüntü kalitesi** menüsünde **Turbo**, zayıf grafik donanımları için ek bir seçenektir. Hareket sırasında yaklaşık 120 bin piksel bütçesi kullanır ve atmosferi geçici olarak kapatır. Duruşta atmosfer geri gelir, en fazla 960 bin pikselde üç örnek alınır. Koch tek geçişlidir. Performans ve Turbo modlarında durağan ışıklar titreşmez. Daha yüksek görüntü kalitesi için Uyarlanabilir veya Yüksek seçilebilir.

Uyarlanabilir ve Performans modlarında uçuş sırasında atmosfer daha az örnekle hesaplanır. Durunca sahne örnekleri birikmeye devam eder, atmosfer merkez örneğinden sonra her örnek çiftinin sonunda yenilenir. Carambollage derin uçuşta yalnızca dönüşümlerin aynı kaldığı aralıkta kamera hesabını yeniden kullanır. Güvenli mesafe her zaman sabit noktalı hesapla belirlenir.


**Uyarlanabilir** mod, hareket sırasında her haritanın çözünürlüğünü kare sürelerine göre ayrı ayrı ayarlar. Durduğunda görüntü yeniden yüksek çözünürlükte netleşir. Netleşme bittikten sonra bir sonraki harekete veya ayar değişikliğine kadar çizim döngüsü uyur. **R** ile dönüşü hızlandırmak için ekran kartında en son kullanılan dört başlangıç görüntüsüne kadar saklanır. Bellek hedefi 16 MiB, en fazla 4 GB RAM bildiren cihazlarda 8 MiB. Tek bir büyük görüntü bu hedefi aşabilir. Harita, ekran boyutu, görüş açısı, palet ve kalite ayarları eşleştiğinde bu görüntü kullanılabilir.

- `npm.cmd run perf` komutu Chrome’da tüm haritaların 640×360 hareketli ve 960×540 sabit kare sürelerini milisaniye olarak ölçer. GPU sonucunu okumak için geçen süre ölçüme dahildir. Sabit kare ölçümü tek bir örnektir.
- Aynı komut Carambollage’da derin bir konumda 300 dönüşün ve 300 ilerleme adımının kamera hesaplarını ayrı ölçer. Bu bölüm çizim süresini içermez.
- Son bölüm boşta geçen bir saniyedeki kare isteklerini, başlangıca dönüş sürelerini ve üç ağır haritanın otomatik uçuş hızını ölçer. FPS ile birlikte çizim genişliğini de karşılaştır. Görüntü kalitesi ve akıcılık donanıma göre değişebilir.
- Eski sürümle karşılaştırmak için `npm.cmd run perf -- "C:\eski\index.html"` komutunu aynı bilgisayarda ayrı çalıştır. Testleri aynı anda çalıştırmak ekran kartındaki yükü artırır.

- Otomatik uçuş ölçümünde `p95ms` kare aralıklarının yüzde 95'inin altında kaldığı süreyi gösterir. PowerShell'de `$env:PERF_QUALITY=3` ile Turbo'yu, `$env:PERF_QUALITY=0` ile Uyarlanabilir'i ölç. Bu seçim yalnızca son üç otomatik uçuşu etkiler. Sıfırlama karşılaştırmasında hareketli ışıklar sabitlenir.

### Görüntü doğrulaması ve GPU ölçümü

- `npm.cmd run fps -- "C:\eski\index.html"` önce verilen tek dosyalık sürümü, ardından proje sürümünü açar. Chrome 1280 × 720 pencerede Kleinian için 1120 × 630, Kleinian 5-Fold ve Carambollage için 800 × 450 çizim yapar. Karşılaştırma sırasında dinamik çözünürlük ve ışık titreşimi kapalıdır. Kameranın her adımı 1/60 saniyedir. İlk 30 kareden sonra 120 kare aralığı ölçülür. Tarayıcının animasyon çağrısı sıklığı fiziksel ekranın kare sayısından farklı olabilir. Son WebGL karesinin piksel özeti aynı rotada farklı görüntüleri fark etmek içindir.
- Uçuş için üç fraktalın GLSL döngülerindeki koşullar sadeleştirildi. Kleinian çıkış uzaklığı döngüden sonra değerlendirilir. Kleinian 5-Fold iç ve dış yansımaları aynı hesap yolunda işler. Carambollage kalan çeyrek dönüşleri döngü sonunda uygular. Mevcut hassasiyet, hareket bütçeleri ve örnek sayıları korunur.

- `npm.cmd run compare -- "C:\eski\Sonsuz.html" 960` sabit kamera rotalarında, ışık hareketi kapalıyken 36 WebGL görüntüsünün piksel verilerini karşılaştırır. İkinci sayı çizim genişliğidir.
- `npm.cmd run bench -- "C:\eski\Sonsuz.html"` eşit çözünürlükte sekiz karelik grupları ölçer. Desteklenen cihazlarda GPU süresini EXT_disjoint_timer_query_webgl2 ile ayrıca raporlar. Donanım ve sürücüye bağlı değişkenlik için tekrarla.
- Kamera sabitken atmosfer ayarları son renk ve derinlik dokusunu yeniden kullanır. Hareket, harita değişimi, palet, görüş açısı ve boyut değişiminde bu veri geçersiz olur. Koddan kamera değişince invalidate() çağırmaya devam et.
- `node build.cjs --web --check` web HTML dosyasını, sıkıştırılmış iki kopyayı ve sesleri kaynaklarla karşılaştırır.

## Geliştirme

- [Proje talimatları](AGENTS.md) ve [harita ekleme rehberi](HARITA-EKLEME.md)
- `node build.cjs --check` kaynakların mevcut HTML ile eşleştiğini denetler.
- `node build.cjs` tek dosyalık uygulamayı yeniler. Derleme Node.js'in kendi modüllerini kullanır.
- `npm.cmd ci` test bağımlılığını kurar. Bu adım ilk kurulumda veya arşivden çıkardıktan sonra gerekir. Test ortamı Node.js 20 veya üzeri ve Chrome kullanır.
- `npm.cmd test` eşleşmeyi, tarayıcıyı, haritaları, derin uçuşu ve mobil görünümü sınar. Chrome farklı konumdaysa `CHROME_PATH` ortam değişkenini ayarla. Görüntüler `artifacts/` içine yazılır.
