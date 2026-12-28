# Sonsuz'a yeni harita ekleme

## 1. Geometriyi seç

Önce dönüşümleri, ölçeği, boşlukları ve uçuşa uygun tipik bakış açısını belirle. Önceki haritaların açıklamaları ve araştırma kaynakları `src/shell.html` içindeki `details` öğelerinde bulunur. Yeni şekle uygun bir yöntem seç.

- Kendine benzeyen köşe kopyaları için `src/dodeca.js` ile `src/dodeca.glsl` birlikte incelenebilir. JS tarafı ana ve alt koordinat sistemlerini, komşu hücreleri ve güvenli mesafeyi izler. GLSL tarafı piksel boyutuna göre ayrıntı düzeyi seçip ışınları ilerletir. Dodekahedronda merkezler a+bφ biçiminde iki tam sayıyla saklanır. Bu oran o şekle özgüdür.
- Çok sayıda küçük çokyüzlüyü doğrudan çizmek için `pyramid.js` veya `ice.js` içindeki örneklemeli çizime ve görünür hücre seçimine bak.
- Tersleme ile oluşan yapılarda `klein.js` ve `klein.glsl` kameranın yönünü ve yerel ölçeği de dönüştürür. Ortak vektör işlemleri ve WebGL 2 bağlamı `engine.js` içindedir.

## 2. Uçuş ve çizim sözleşmesi

Tüm JS dosyaları aynı kapsamda birleştirilir. Haritaya özgü değişken ve fonksiyonlara ayırt edici adlar ver. Aşağıdaki adlar yeni harita için örnektir.

- `initYeni()` kamera konumunu, `front`, `right`, `up` birim eksenlerini ve `level` değerini sıfırdan kurar. `clearance` kameranın bulunduğu ölçekteki güvenli boşluk uzaklığıdır. Pozitif ve sonlu olmalı. Başlangıç değerini `yeniStart` içinde sakla. R ve harita değişimi bu fonksiyonu çağırır.
- `travelYeni(dir, delta)` birim dünya yönü ve pozitif hareket miktarı alır. Geri giderken yön zaten ters çevrilmiştir. Hareketi küçük parçalara böl. Her parçada `clearance` ile orantılı ilerle, en yakın yapıyı ve güvenli mesafeyi yeniden hesapla. Boşlukta yönü zorla değiştirme.
- Küçük ayrıntıya yaklaşırken koordinatları yakın bir merkeze taşı ve yerel ölçekte büyüt. Geri uzaklaşırken ters dönüşümü uygula. İki eşik arasında pay bırak, sınırdaki komşuları koru. Büyük mutlak koordinatları doğrudan GPU'ya verme. CPU ile GPU aynı geometriyi izlemeli. Piksel altı ayrıntılar yaklaşık çizilebilir.
- Gösterge `level × log10(base) + log10(initial()/clearance)` ile büyütmenin 10 tabanındaki logaritmasını hesaplar. `base` bir seviyedeki ölçek çarpanıdır. Fiziksel ölçü birimi değiştiğinde gösterge kesintisiz kalmalı.
- `renderYeni(width, height, sample)` ekran boyutu, ortak kamera, `fov` ve `palette` değerlerini kullanır. İlk geçiş 0, hareketsizken sonraki örnekler 1–8 olabilir. Önceki haritanın WebGL durumuna güvenme. Çizim sonrası derinlik, karıştırma, framebuffer ve program durumlarını kontrol et. Koch'un tek geçişli özel durumunu koru.

Kamera veya ayarları koddan değiştirdikten sonra `invalidate()` çağır. Bu çağrı bekleyen çizim döngüsünü uyandırır. Sadece `changed=true` atamak artık yeterli olmaz. Hareketli çizim ile durağan ilk örnek aynı çözünürlükte bile farklıysa `src/ui.js` içindeki ilk örneği yeniden kullanma koşulunu güncelle. Başlangıç karesini etkileyen yeni harita ayarlarını `homeKey()` içine ekle.

## 3. Uygulamaya bağla

1. `src/yeni.js` ve gerekiyorsa `src/yeni.glsl` ekle. JS içinde GLSL kodunun geleceği şablon dizgesine `/*yeni*/` yer tutucusunu bir kez koy. `build.cjs` içindeki `modules` listesine `["yeni.js", {yeni: "yeni.glsl"}]` satırını `ui.js` öncesine ekle.
2. `src/ui.js` içinde `worlds` dizisinin sonuna şu yapıya uygun kayıt ekle. `YENI_BASE` örnek bir sabit adıdır.

```js
{key:'yeni', symbol:'#yeniIcon', info:'yeniInfo', color:'Renk adı',
 base:YENI_BASE, initial:()=>yeniStart, init:initYeni, travel:travelYeni, render:renderYeni}
```

3. `if(map<0)` satırındaki varsayılan indeksi güncelle. Son haritayı seçmek için `worlds.length-1` kullanılabilir. `actions` içinde altıncı harita için `Digit6:()=>selectMap(5)` ekle. Önceki kısayolları koru. Tek haneler bitince menüden erişimi sürdür.
4. `src/shell.html` içinde benzersiz SVG ikonunu, `#mapList` sonuna aynı sırada düğmeyi, Kontroller içindeki kısayol satırını ve `<details id="yeniInfo">` açıklamasını ekle. Seçim sırasında `selectMap` bu kimliklere bakar. Haritaya özel ayarları diğer haritalarda gizle.
5. `README.md` tablosunu güncelle. `node build.cjs` ve ardından `npm.cmd test` çalıştır.

## 4. Kontrol listesi

`tests/flight.cjs` tüm haritaların menüden seçilmesini ve başlatılmasını otomatik denetler. Yeni haritanın özel testlerini mevcut `await press("5")` ile başlayan Dodekahedron testinden önce ekle. Varsayılan örnekleme sayısı değişirse bekleme koşullarını da uyumlu yap.

- Uygulamayı sunucu olmadan aç. İlk görünümü ve bir geçidin içini incele. Hedefe doğru otomatik uçuşta açılış rotası yapıyı göstermeli.
- Bilinen bir köşe veya limit noktası yönünde çok sayıda ölçek geçişini dene. Sonlu kamera eksenlerini, pozitif mesafeyi, kesintisiz büyütmeyi ve `gl.getError()===0` koşulunu denetle. Uygunsa geri çıkışı da sına.
- Yan hareketi, dönüşü, hızlanmayı, sıfırlamayı, paletleri, ekran görüntüsünü, küçük ekranda menüyü ve eski haritalara dönüşü kontrol et. Hata varsa düzeltip tekrar çalıştır.
- Klasör hazırlanırken Chrome testinde Dodekahedron'da 1.132 katmana inilip 0'a dönüldü. Bu bir test örneğidir. Görüntüleme hassasiyeti ve performans donanıma bağlıdır.
