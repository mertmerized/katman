# Sonsuz • Yeni sohbetler için proje talimatları

Bu klasör kullanıcının **Sonsuz** adlı, tarayıcıda çalışan 3B fraktal uçuş projesidir. Kullanıcı Türkçe konuşur. Bu proje içinde yalnızca bir şekil adı yazarsa (örneğin “## Menger Sponge”), bunu mevcut uygulamaya **yeni, uçulabilir bir harita ekleme** isteği olarak ele al. Mesajdaki ## başlık işaretidir. Kullanıcı açıkça araştırma, bekleme veya başka bir işlem istiyorsa o yönergeyi izle. Önceki sohbeti istemene gerek yok. Mevcut bir harita adı verilirse bağlama bak ve gereksiz kopya yaratma.

## Kullanıcının istediği deneyim

- Kullanıcı istediği yönde uçabilmeli. Bir ayrıntıya yaklaşırken görüş ve hız yerel ölçeğe uyum sağlamalı. Küçük parçalar yeni geçitler ve yapılar açmalı. Ani kamera atlaması, duvara çarpma, sabit yakınlaştırma sınırı ve seviyenin başına zorla dönüş olmasın.
- Şeklin matematiğini ve 3B görüntüleme yöntemini araştır. Geometriyi gerçek tekrarlama kuralıyla kur. Birden fazla 3B yorum varsa kullanılan yorumu haritanın Türkçe yardımında ve teslim mesajında açıkla. Kaynak bağlantılarını yardım bölümüne ekle.
- Daha önce beğenilen tam ekran arayüzü, diğer haritaları ve numaralarını, Türkçe açıklamaları, fare, klavye ve dokunmatik uçuşu koru. Yeni haritaya ayırt edilebilir renk, ışık ve ikon ver. İlk bakışta tüm şekil okunabilsin. Otomatik uçuş bir açıklığa veya ayrıntıya yönelsin.
- Her eklemede en yeni harita varsayılan açılsın. Kullanıcı bir başlangıç haritası belirtirse onu seç. Eski bağlantıların `#anahtar` ile açılmasını koru. Yeni haritaları listenin sonuna ekle.

## Çalışma düzeni

1. Kök dizin bu dosyanın bulunduğu klasördür. `README.md` içindeki harita tablosunu ve `HARITA-EKLEME.md` içindeki teknik sözleşmeyi oku. Önce `node build.cjs --check` çalıştır. Fark varsa elle yapılmış değişiklikleri inceleyip koru.
2. Asıl kaynaklar `src/` altında. `index.html` üretilen tek dosyalık çevrimdışı uygulamadır. Kalıcı değişiklikleri kaynaklarda ve `build.cjs` üzerinde yap. Eski sohbetin geçici dosyalarına ihtiyaç yok.
3. Yeni harita için `src/ui.js`, `src/shell.html`, `build.cjs` ve testleri birlikte güncelle. `node build.cjs` ile aynı klasördeki `index.html` dosyasını üret. Haritaları ayrı uygulamalara ayırma.
4. `npm.cmd test` çalıştır. Yeni haritayı Chrome'da açılış, yakın uçuş, geri çıkış ve mobil ekran açısından görsel olarak da doğrula. Sınamadığın bir derinliği veya matematiksel sonsuzluğu garanti etme.
5. `README.md` tablosunu ve gerekirse teknik notları güncelle. Sonuçta yeni haritanın adını, kısayolunu, dosya konumunu ve gerçekten doğruladığın noktaları kısaca Türkçe belirt. Mümkünse bir önizleme göster.

Bu talimatlar proje kapsamındadır. Kullanıcının sonraki açık istekleri önceliklidir.
