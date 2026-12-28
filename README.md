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

Başlangıç haritası **Kleinian** (4). Katman’daki mavi beyaz gezgin ekran merkezinin biraz altında kalır. Hızlandıkça öne eğilir ve kollarını açar. Yön değiştirirken yana yatar. **P** ile kaydedilen görüntüye de dahil olur. Diğer haritalar kendi bağlantılarıyla açılabilir.

Carambollage için [Torsten Stier, taurus arts](https://www.imaginary.org/tr/node/2364) tarafından yayımlanan [Mandelbulber ayarları](https://www.imaginary.org/sites/default/files/carambolage.zip) ve bu haritanın uyarlaması [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) lisanslıdır. Uyarlama kamera hareketini, uzaklık tahminini, ayrıntı düzeyini, renkleri ve aydınlatmayı değiştirir.

**M** haritaları açar. **WASD** ile uç, **Q/E** ile alçal veya yüksel, sürükleyerek bak. **Boşluk** otomatik uçuşu, **R** başlangıca dönüşü, **P** görüntü kaydını, **F** tam ekranı, **H** arayüzü kontrol eder. Matematik açıklamaları ve kaynak bağlantıları her haritanın Kontroller bölümündedir.

## Atmosfer

Yedi haritada da **Ayarlar → Atmosfer** bölümünden efektleri ayrı ayrı ayarlayabilirsin. **V** tuşuyla hepsini kapatıp eski görüntüye dönersin. Tekrar bastığında ayarların geri gelir. Seçimin haritalar arasında korunur. Sayfayı yeniden açtığında başlangıç ayarları yüklenir.

| Efekt | Başlangıç | Görüntüye etkisi |
| --- | --- | --- |
| Hacimsel ışık | %60 | Işığın havada saçılmasını ve yapıların ışığı kesmesini ekrandaki derinlik bilgisiyle yaklaşık hesaplar. |
| Parlama | %55 | En parlak yüzeylerin ışığını farklı genişliklerde çevreye yayar. |
| Derinlik sisi | %50 | Uzak yüzeylerin kontrastını azaltır. |
| Kozmik toz | %55 | Hareket ettikçe yakın ve uzak zerrecikler farklı hızlarda kayar. Yüzeylerin arkasındakiler gizlenir. |
| Parçacık sıklığı | %25 | Yakın boşluktaki seyrek taneciklerin sayısını değiştirir. Beşte biri yumuşak bir ışık saçar. Sıfıra çektiğinde kozmik toz ayarın korunur. |

Işıklı parçacıklar farklı ritimlerde yavaşça parıldar. Durduğunda fraktal sabit kalır ve yalnızca ışıkların kapladığı küçük alanlar saniyede en fazla 10 kez güncellenir. Performans modunda veya sistemin hareket azaltma tercihi açıkken parlaklık sabit kalır. **P** ile kaydettiğin PNG seçili efektleri içerir. Atmosferi kapattığında ek çizim geçişleri atlanır.

## Renk paletleri

**Ayarlar → Renk paleti** bölümünde renk kartına tıklayarak Solstice, Eclipse, Iris, Lagoon, Ember, Glacier, Orchid veya Classic geçişini seç. Açılır listeden haritanın kendi renklerine, Gün batımı, Ametist veya Gümüş seçeneklerine dönebilirsin. Harita değiştiğinde yeni haritanın kendi renkleri açılır. **P** tuşuyla kaydettiğin PNG seçili renkleri kullanır.

## Performans

**Uyarlanabilir** mod, hareket sırasında her haritanın çözünürlüğünü kare sürelerine göre ayrı ayrı ayarlar. Durduğunda görüntü yeniden yüksek çözünürlükte netleşir. Netleşme bittikten sonra bir sonraki harekete veya ayar değişikliğine kadar çizim döngüsü uyur. **R** ile dönüşü hızlandırmak için ekran kartında tamamlanmış bir başlangıç görüntüsü tutulur. Harita, ekran boyutu, görüş açısı, palet ve kalite ayarları eşleştiğinde bu görüntü kullanılabilir.

- `npm.cmd run perf` komutu Chrome’da yedi haritanın 640×360 hareketli ve 960×540 sabit kare sürelerini milisaniye olarak ölçer. GPU sonucunu okumak için geçen süre ölçüme dahildir. Sabit kare ölçümü tek bir örnektir.
- Aynı komut Carambollage’da derin bir konumda 300 dönüşün ve 300 ilerleme adımının kamera hesaplarını ayrı ölçer. Bu bölüm çizim süresini içermez.
- Son bölüm boşta geçen bir saniyedeki kare isteklerini, başlangıca dönüş sürelerini ve üç ağır haritanın otomatik uçuş hızını ölçer. FPS ile birlikte çizim genişliğini de karşılaştır. Görüntü kalitesi ve akıcılık donanıma göre değişebilir.
- Eski sürümle karşılaştırmak için `npm.cmd run perf -- "C:\eski\index.html"` komutunu aynı bilgisayarda ayrı çalıştır. Testleri aynı anda çalıştırmak ekran kartındaki yükü artırır.

## Geliştirme

- [Proje talimatları](AGENTS.md) ve [harita ekleme rehberi](HARITA-EKLEME.md)
- `node build.cjs --check` kaynakların mevcut HTML ile eşleştiğini denetler.
- `node build.cjs` tek dosyalık uygulamayı yeniler. Derleme Node.js'in kendi modüllerini kullanır.
- `npm.cmd ci` test bağımlılığını kurar. Bu adım ilk kurulumda veya arşivden çıkardıktan sonra gerekir. Test ortamı Node.js 20 veya üzeri ve Chrome kullanır.
- `npm.cmd test` eşleşmeyi, tarayıcıyı, haritaları, derin uçuşu ve mobil görünümü sınar. Chrome farklı konumdaysa `CHROME_PATH` ortam değişkenini ayarla. Görüntüler `artifacts/` içine yazılır.
