# Kontrol raporu

Bu rapor oyunun tamamının bitirildiği anlamına gelmez. 8 Aralık 2026 itibarıyla mevcut uygulamanın kontrol edilen bölümlerini gösterir.

- `npm run lint`: başarılı.
- `npm test`: 53/53 test başarılı; ayrıntılar `birim-testleri.txt` içinde.
- `npm run build`: başarılı; Vite yapılandırmasında `__dirname` ve büyük JavaScript paketi uyarıları mevcut.
- Chromium: oyun açılışı, şehir haritası, telefon rehberine kayıt/silme ve yeniden yükleme sonrası kalıcılık, envanter ve kokpit görüntülendi; sayfa hatası yok.
- Chromium: oluşturulan şehirde çarpışma kutuları tarandı; merkez yol şeritleriyle kesişen kilitsiz genel çarpışma kutusu bulunmadı. Bu, bütün görünür geometrinin veya tüm otoyolların hatasız olduğu garantisi değildir.
- Çanta ve eşya aktarımı önceki Chromium kontrolünde başarıyla denenmişti; son tekrarda hazırlanan test kaydı beklenen suyu içermediği için aktarım testi zaman aşımına uğradı. Bu sonuç tam geçiş olarak sayılmamalıdır.
- `ekran-goruntuleri/`: kontrol sırasında alınan 23 Chromium ekran görüntüsü; henüz yapılmamış özelliklerin görüntüsü değildir.

Telefon numarası ve rehber oyun içi, yerel olarak saklanan prototiptir; gerçek telefon hizmeti veya arama özelliği değildir.

## Ek: dikiz aynaları

Araç kokpitlerindeki ayna yüzeylerine düşük çözünürlüklü canlı 3D sahne görüntüsü eklendi. Üç ayna sırayla güncellenir; yazılımsal WebGL'de daha seyrek güncellenir. Chromium'da ayrı bir WebGL kontrolünde görüntü hedefinin piksel ürettiği ve renderer durumunun geri yüklendiği doğrulandı. Kameralar aracın kendisini gizler; dolayısıyla bu aynalar henüz oyuncu yansımasını göstermez ve fiziksel düzlem aynası kadar doğru perspektif üretmez.

## Ek: telefon kamerası ve oyun içi akış

- Chromium: ön/arka oyun içi 3D kamera görüntüleri farklı ve dolu; yaya ön kamerasında karakter görünüyor. PNG fotoğraf indirme kontrol edildi.
- Chromium: kameradan görüntü ile yerel fotoğraf paylaşma, beğeni, yorum, yeniden yükleme sonrası kalıcılık ve silme kontrol edildi. Sayfa hatası yok.
- Bu akış yerel ve tek oyunculudur; gerçek Instagram/YouTube, video yükleme, canlı yayın, takipçi veya sosyal gelir sistemi değildir. Araç içi ön kamera şu an dışarıdan araca bakar; gerçekçi araç içi selfie değildir.
- Güvenli yaya rotalarının her birine iki yaya dağıtılarak sayı 60'tan 120'ye çıkarıldı; testler rotaların sınırlarını kontrol eder.

## Ek: kazalar ve hastane prototipi

- Yaya çarpmasında geçici düşme animasyonu ve para cezası/kaza kaydı; oyuncuya hareket eden bir trafik aracı çarptığında düşme ve kalıcı sağlık kaybı eklendi. Çarpışma hesabı için iki kare arasındaki yol test edilir.
- Kurgu hastane binası, bekleme alanı, araç girişi ve hastane GPS hedefi eklendi. Tedavi hastane yakınında ve araç dururken ücret karşılığında uygulanır. Ambulans simülasyonu ve ileri sağlık sistemi henüz yoktur.
- Kaza matematiği, sağlık ve tedavi koşulları birim testlerinde geçti. Chromium'da **simüle kaza olayıyla** sağlık kaydı, yeniden yükleme, uzaktan tedavinin reddi ve GPS düğmesi test edildi; fiziksel bir çarpışma bu tarayıcı testinde otomatik olarak oluşturulmadı.
- Hastane görseli (`12-hastane.png`) oluşturulmuş gerçek oyun dünyasının sabit test kamerasından alınmıştır, normal oyuncu ekranı değildir. Hastane girişindeki çarpışma boşluğu ve merkez yolları kontrol edildi.

## Ek: polis ve envanter prototipi

- Kurgu karakol, satıcı ve iki sabit polis karakteri eklendi. Yakında yürüyerek üç saniye kalınca GBT yapılır; çantada silah/madde veya geçmiş kaza/suç kaydı varsa arama tetiklenir.
- Kayıtlı silah ve ruhsat ile arama temiz sonuç verir. Kayıtsız silah ve yasaklı maddelere el konulur; ceza kesilir ve ödenmeyen kısım borç olarak kalır. Ruhsat, satış, satın alma, kullanım, el koyma ve borç kuralları birim testlerinde kontrol edildi.
- Chromium: gerçek NPC'ye klavyeyle yürüyerek ruhsatlı ve ruhsatsız ayrı senaryolarda sorgulama yapıldı; ruhsatsız durumda çantadaki eşyaların kaldırıldığı ve sorgu kaydının yeniden yüklemeden sonra korunduğu doğrulandı. Bu senaryoların başlangıç envanterleri test tarafından hazırlandı; satıcıya yürüyerek satın alma yapılmadı.
- Tekrarlanabilir Chromium testi: Vite geliştirme sunucusunu çalıştırdıktan sonra `CHROMIUM_PATH=/chromium/yolu GAME_URL=http://127.0.0.1:3000/ npm run test:browser`. Başlangıç kaydını test tarayıcısının izole oturumunda oluşturur.
- İlk paralel tarayıcı denemesi, yavaş yazılımsal çizimde testin karakteri polise yeterince yaklaştıramaması nedeniyle zaman aşımına uğradı; daha dayanıklı yönlendirmeyle seri tekrar başarılı oldu.
- Karakol ve satıcı görselleri (`15`, `16`) gerçek oyun dünyasındaki sabit test kamerasındandır.
- Bu sistem tam bir suç/polis simülasyonu değildir: devriye hareketi, kovalamaca, tutuklama ve silah ateşleme yoktur; kurgu teslimatlarına bağlı rütbe sistemi eklenmiştir. Yasaklı madde kontrolü gerçek dünyadaki kişi veya mahalleleri temsil etmeyen kurgu sistemidir.

## Ek: harita ve rota mesafesi

- Şehir haritası iki eksende aynı ölçeği kullanır; şehir dışındaki konumlar merkez haritasının kenarına yanlış yerleştirilmez. Bölgesel harita mevcut oyun yollarını, oyuncuyu, hedefi ve aktif rotayı dünya koordinatlarıyla gösterir.
- Bölgeye gidilirken tam mini harita bölgesel ölçeğe geçer; bölge işaretleri ve otoyollar gösterilir, merkezdeki yoğun simgeler gizlenir. Hastane, karakol ve benzinliklere haritadan rota verilebilir. HUD mesafesi düz çizgi yerine kalan rota uzunluğunu gösterir.
- Chromium: şehir haritasının çökmeden görüntülenmesi, Kaş seçimi, bölgesel rota/oyuncu/hedef, hastane, karakol ve benzinlik seçimi doğrulandı. 19–21 numaralı ekran görüntüleri bu kontrollerden.
- Tekrarlanabilir: `CHROMIUM_PATH=/chromium/yolu GAME_URL=http://127.0.0.1:3000/ npm run test:map`. Vite geliştirme sunucusu önceden çalışmalıdır.
- İlk harita testinde ilçe noktası tıklama hedefi kaçırıldı; tıklama alanları düzeltildikten sonra test tekrar geçti.
- **Sınır:** Bu harita hâlâ mevcut şematik oyun dünyasını gösterir; Antalya'nın gerçek coğrafyası veya gerçek yol ağı değildir. U dönüşü yönergesi mevcut olsa da şerit/yol kısıtlarını tam modelleyen bir navigasyon sistemi değildir.

Güncelleme: 52 birim testi başarılı. Yeraltı işinin teminat, teslimat, gece primi, arama ve süre aşımı kuralları birim testleriyle kontrol edildi. Chromium'da polis ve harita testleri yeniden geçti; yeraltı arayüzünün uçtan uca testi yapılmadı. Ekran görüntüleri yeraltı işi öncesine aittir. Bu rapor tüm istenen oyun kapsamının tamamlandığını göstermez.


## Ek: kurgu yayın ve yeraltı işleri (son güncelleme)

- Kurgu yayın simülasyonu, sanal takipçi ve yorumlar ile oyun parası geliri eklendi. Telefon kapalı ve oyun duraklatılmamışken ilerler; gerçek canlı video veya gerçek gelir değildir. Yayın yeniden yüklemede güvenlik için otomatik başlamaz.
- Chromium: yayını başlatma, 10 saniye sonra takipçi, gelir ve yorum; yeniden yüklemede takipçi kalıcılığı ve yayının kapalı kalması doğrulandı (`22-kurgu-yayin.png`, `npm run test:social-live`).
- Chromium: test tarafından hazırlanmış aktif riskli iş için HUD, uzaktan teslim reddi, iptal, uzaktan iş alma reddi ve tekrar yüklemede kaydın korunması doğrulandı (`23-riskli-is.png`, `npm run test:underground`). Satıcıya ve teslim noktasına gerçek yolculukla uçtan uca teslimat bu testte yapılmadı.
- Önceki güncellemede belirtilen 52 test sayısı bu son güncellemeden öncedir; geçerli sayı 53'tür.
