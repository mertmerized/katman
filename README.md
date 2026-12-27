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

Başlangıç haritası Carambollage. [Torsten Stier, taurus arts](https://www.imaginary.org/tr/node/2364) tarafından yayımlanan [Mandelbulber ayarları](https://www.imaginary.org/sites/default/files/carambolage.zip) ve bu haritanın uyarlaması [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) lisanslıdır. Uyarlama kamera hareketini, uzaklık tahminini, ayrıntı düzeyini, renkleri ve aydınlatmayı değiştirir.

**M** haritaları açar. **WASD** ile uç, **Q/E** ile alçal veya yüksel, sürükleyerek bak. **Boşluk** otomatik uçuşu, **R** başlangıca dönüşü, **P** görüntü kaydını, **F** tam ekranı, **H** arayüzü kontrol eder. Matematik açıklamaları ve kaynak bağlantıları her haritanın Kontroller bölümündedir.

## Renk paletleri

**Ayarlar → Renk paleti** bölümünde renk kartına tıklayarak Solstice, Eclipse, Iris, Lagoon, Ember, Glacier, Orchid veya Classic geçişini seç. Açılır listeden haritanın kendi renklerine, Gün batımı, Ametist veya Gümüş seçeneklerine dönebilirsin. Harita değiştiğinde yeni haritanın kendi renkleri açılır. **P** tuşuyla kaydettiğin PNG seçili renkleri kullanır.

## Geliştirme

- [Proje talimatları](AGENTS.md) ve [harita ekleme rehberi](HARITA-EKLEME.md)
- `node build.cjs --check` kaynakların mevcut HTML ile eşleştiğini denetler.
- `node build.cjs` tek dosyalık uygulamayı yeniler. Derleme Node.js'in kendi modüllerini kullanır.
- `npm.cmd ci` test bağımlılığını kurar. Bu adım ilk kurulumda veya arşivden çıkardıktan sonra gerekir. Test ortamı Node.js 20 veya üzeri ve Chrome kullanır.
- `npm.cmd test` eşleşmeyi, tarayıcıyı, haritaları, derin uçuşu ve mobil görünümü sınar. Chrome farklı konumdaysa `CHROME_PATH` ortam değişkenini ayarla. Görüntüler `artifacts/` içine yazılır.
