# ShyAntalya: kullanıcı isteği ve kalan görevler

Bu belge, görüşmede aktarılan isteklerin **özetidir**; ilk kullanıcı mesajlarının birebir dökümü değildir. Kullanıcının son yönergesi: “Tamamını github maine gönder kalan görevlerle beraber ve benim promptumu da yaz istediklerimi”. Önceki çalışma yönergesi: “Tümünü yap en son yaz bitmeden herşey sakın yazma.”

## Kullanıcının istediği oyun (özet prompt)

Antalya'nın tamamına yakınını, gerçekçi ölçek, yollar, bölgeler ve yapılarla sunan büyük bir açık dünya oyunu geliştir. Bütün ilçe ve bölgeler baştan erişilebilir olsun. Gerçek zamanlı 3D ön ve arka telefon kamerası ve araç aynaları; oyuncunun animasyonları ve aynada görünmesi; daha çok araç, yaya, NPC ve etkileşim; erişilebilir iç mekânlar, evler, işyerleri, siteler, kaldırımlar ve detaylı benzinlikler olsun. Galeri, sanayi ve Doğu Garajı gibi yerleri işle. Yayalar araç yolunun ortasında yürümesin; ağaç ve lambalar birbiriyle çakışmasın. GPS mantıklı yollar ve U dönüşleri kullansın.

Instagram/YouTube benzeri sosyal medya, fotoğraf/video, canlı yayın, yorum, takipçi ve gelir; oyun içi numara ve rehber ekle. Gece yaşamı, kurgu yasa dışı işler, rütbe ve baron sistemi; polis GBT, arama, ruhsat, kaçak mal ve silah edinimi; çarpışmalar, hastane ve ciddi eylem sonuçları olsun. İtibar, ihbar/konum, gizli bölme ve bakım, sosyal gelir ve kalıcı ilerleme sistemlerini de uygula. Kodu görevlerine göre modüllere ayır; işlemler sonunda Chromium ile doğrula ve test sonuçlarıyla ekran görüntülerini sun.

## Mevcut durum ve kalan işler

Bu dal tamamlanmış oyun değil, genişletilmiş bir prototiptir. `test-sonuclari/README.md` doğrulananları ve testlerin sınırlarını ayrıntılı açıklar.

- [ ] Şematik dünya yerine Antalya'nın tamamına yakını için gerçekçi coğrafya, ölçü, yol ağı, ilçe bağlantıları ve yeterli detay oluşturmak; veri kaynakları ve lisansları doğrulamak.
- [ ] Daha çok gerçekçi bina, benzinlik, ev, işyeri, site, galeri, sanayi, Doğu Garajı ve erişilebilir iç mekân eklemek; tüm dünyada yol, kaldırım, yaya ve sokak mobilyası çakışmalarını test etmek.
- [ ] Araç sayısını, NPC davranışlarını, animasyonları ve etkileşim çeşitliliğini artırmak; oyuncunun gerçekçi aynalarda görünmesini sağlamak. Mevcut aynalar canlı sahneyi gösterir ancak oyuncu aracını gizler.
- [ ] Telefon kameralarını araç içinde gerçekçi ön kamera dahil geliştirmek. Sosyal akış ve yayın bugün yalnızca yerel kurgu simülasyonudur; gerçek video, ağ üzerinden yayın ve gerçek kullanıcı/gelir değildir. İsteniyorsa bunları uygun sunucu, moderasyon, gizlilik ve maliyet tasarımıyla kurmak.
- [ ] Gece yaşamını ve kurgu yeraltı sistemlerini genişletmek: rütbeler ve basit riskli teslimat mevcut, daha kapsamlı baron ilerleyişi, ihbar/konum ve sonuçlar eksik. Gerçek oynanışta satıcıdan işe başlayıp hedefe ulaşılarak teslimatı Chromium'da uçtan uca test etmek.
- [ ] Polisi hareketli devriye, takip, tutuklama, araç/bagaj araması ve daha kapsamlı sonuçlarla geliştirmek; mevcut sorgu yakın sabit NPC ve çanta aramasıyla sınırlı. Silah edinimi var, ateşleme yok.
- [ ] Gizli araç bölmesi, bakım ve bunların risk/ekonomi ile bağlantısını uygulamak.
- [ ] Kaza ve hastane sistemini derinleştirmek; gerçek fiziksel çarpışma ve hastanede tedavi senaryolarını Chromium'da uçtan uca doğrulamak.
- [ ] Yol yönleri, şerit kısıtları ve U dönüşlerini modelleyen daha güvenilir navigasyon geliştirmek; mevcut harita gerçek Antalya haritası değil.
- [ ] Çanta, bagaj ve garaj aktarımlarının eksiksiz tarayıcı regresyonunu, kayıt/yeniden yükleme ve hata senaryolarını doğrulamak. Önceki tekrarlardan biri hatalı test hazırlığı yüzünden başarısız oldu.
- [ ] Performans, erişilebilirlik, farklı cihaz boyutları ve kaydetme/kota sınırlarını kapsamlı test etmek; derlemedeki büyük paket ve Vite yapılandırma uyarılarını gidermek.

## Kontroller

`npm run lint`, `npm test`, `npm run build` ve Chromium testleri için `test-sonuclari/` dizinine bakın. Tarayıcı testleri çalışan bir Vite sunucusu ve `CHROMIUM_PATH` gerektirir. Ekran görüntüleri test edildikleri tarihteki prototipi gösterir; eksik özelliklerin tamamlandığına kanıt değildir.
