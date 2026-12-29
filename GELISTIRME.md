# Geliştirme listesi

Kural: sonraki maçları daha iyi tahmin etmeyen hesap siteye konmaz, en fazla bilgi olarak gösterilir. Sınamalar `sina*.mjs` dosyalarındadır ve sayfayla aynı hesabı (`site/model.mjs`) kullanır.

## 15 Aralık 2026'da yapılanlar
1. **Karne.** Önümüzdeki 7 günün tahmini maçtan önce yazılır, maç bitince sonuçla karşılaştırılır. Eski maçlar geriye dönük hesaplandı.
2. **Hakemlerin geçen sezonu.** Kart ve faulde hesaba girdi. Ofsaytta hakem etkisi çıkmadı, girmedi.
3. **Oyuncu sayfası.** Oyuncu ihtimalleri tuttu. İlk 11'in takım toplamına etkisi çıkmadı, bilgi olarak duruyor. Kaynak, engellenen şutları oyuncuya yazmıyor.
4. **Gol beklentisi (xG).** Gol hesabının %60'ı xG'den geliyor; iki sezonda da iyileştirdi.
5. **Diziliş.** Etki %2-3, hesaba girmedi; bilgi olarak duruyor.
6. **Oran geçmişi.** İlk kayıt ve son oran gösterilir; kapanış oranı karnede sitenin tahminiyle karşılaştırılır (100 seçenek bitince açılır).
7. **Yorgunluk.** Etki yok, hesaba girmedi; dinlenme günü bilgi olarak duruyor.
8. **Kırmızı kart.** Canlı bölümünde yazılınca hesaba girer.
9. **Kupon arşivi.** Kuponlar yalnız kullanıcının cihazında durur, depoya konmaz.
10. **Başka liglerin derbileri.** 33 çift, yalnız aralarındaki maçlar.

Ayrıca: Portekiz ve İspanya 2. Lig eklendi (15 lig), lig seçme ekranı, haftanın bütün fikstürü, takım takım beklenti, takım + hakem tablosu.

## Aynı gün, ikinci tur
1. **Simüle et ekranı.** Maç 10.000 kez oynatılır; bütün sayılar aynı maçta birlikte çıkar. Sayıların birbirine bağı (`KOR`) sezonun ilk yarısından ölçüldü, ikinci yarısında denendi: "şut + korner", "kart + faul", "şut + isabetli şut" birlikte tutma ihtimalinde tek tek çarpmaktan daha doğru (`sina-simulasyon.mjs`).
2. **Takımın geçen sezonu.** Takım geçen sezon da aynı ligdeyse gücü başlangıç noktası olarak hesaba girdi; sekiz istatistikte de iyileştirdi (`sina-takim-gecen.mjs`). Son maçlara fazla ağırlık vermek kötüleştirdi, girmedi.
3. **Kupon Arşivi bağlantısı.** Arşivdeki "Bahis Analiz'e aktar" düğmesi bütün kuponları panoya kopyalar, sitedeki "Kuponları al" düğmesi oradan okur; kuponlar internete gönderilmez. Kombinelerin seçimleri de tek tek sayılır.
4. **Golde oran karşılaştırması.** İngiltere, geçen sezon, 233 maç: gol 2,5'ta kapanış oranları siteden daha isabetli, ikisini harmanlamak da oranı geçmiyor (`sina-oran.mjs`). Oranlar bölümüne uyarı kondu. Oranın içindeki payı ayıklamanın üç yolu arasında 7.980 maçta fark çıkmadı.

## 16 Aralık 2026, GitHub'dan alınan fikirler
1. **Sayılar birbirini besliyor.** Korner ve şut gücü gole, gol gücü kornere, faul gücü karta karışıyor. Ağırlıklar geçen sezonun 4.356 maçından öğrenildi, bu sezonun 1.847 maçında sınandı: korner, gol, kart, şut ve kurtarış iyileşti; ofsayt, faul ve isabetli şutta fark yok, onlara girmedi (`sina-capraz.mjs`).
2. **Sezon sonu tablosu.** Ligler sayfasında kalan maçlar oynatılır. Geçen sezonun %40'ında ve %65'inde denendi, ihtimaller tuttu (`sina-sezon.mjs`).
3. **Girmeyenler.** Takım gücünü rakiplere göre düzeltmek (penaltyblog) fark getirmedi; Elo ve topla oynama ayrıca bir şey katmadı (`sina-github.mjs`). Düşük skor düzeltmesi (Dixon-Coles) düz hesapta işe yarıyor ama maç oynatma beraberliği zaten doğru veriyor (`sina-sonuc.mjs`).
4. **Yayın.** Günlük veri sınırı dolunca site son veriyle yayınlanır; GitHub'ın yayın adımı takılırsa bir kez daha denenir.
5. **X'teki "üç kaynaklı robot" paylaşımı.** Reklam; robotun futbol hesabı yayınlanmamış. "Siteler ayrılınca aykırı fiyatı yakala" fikri İngiltere'de 5.150 maçta sınandı: kanıtlanmış kazanç yok (`sina-fark.mjs`), girmedi.

## 16 Aralık 2026, maç oranları ve grafikli tasarım
1. **İddaa oranları.** `iddaa.mjs` bülteni anahtarsız, tek istekle okur; yöntem açık kaynak `iddaa-mcp` (MIT) ve `alibingul-dev/iddaa-scanner`'dan. Takım eşleştirme 750 geçmiş maçta 688 eşleşti, yanlış eşleşme görülmedi; kalanların çoğu bültende olmayan Danimarka ve İskoçya. Bülten maça bir iki gün kala açılır. Okunamazsa site yine yayınlanır.
2. **Maç sonucu oranları.** API-Football'un zaten çekilen oran cevabından alınır, ek sorgu yok. Alanlar: `mo` site site 1-0-2, `io` İddaa, `mh` hareket, `iz` İddaa okuma zamanı, `w` sitenin önceden hesaplanan 1-0-2 ihtimali.
3. **Karne.** Maç sonucunda site, bahis siteleri ve İddaa'nın hatası karşılaştırılır; 50 biten maçta açılır.
4. **Grafikler.** Bütün parçalar `site/grafik.mjs` içinde; dışarıdan kütüphane yok. Armalar API-Football'un açık resim adresinden gelir, açılmazsa baş harf kalır.

## GitHub taraması
- `Hicruben/theopenmodel` (MIT): Elo, Dixon-Coles, sezon simülasyonu. Sezon sonu tablosunun fikri buradan.
- `JetQiao/football-prediction-skill` (MIT), `wlrwx/football-engine`: tahmini maçtan önce kilitleme, oranı ölçü alma, sınavı geçmeyeni koymama. Üçü de bizde var.
- `probberechts/soccerdata`, `dcaribou/transfermarkt-datasets`, `openfootball/football.json`: veri kaynağı. Maç sayıları API-Football'da zaten var; sakatlık ve piyasa değeri ileride denenebilir.
- `martineastwood/penaltyblog` (MIT): gol modelleri ve oran araçları. Yöntemlerin çoğu bizde var; Python olduğu için siteye doğrudan eklenmez, sınamada ölçü olarak kullanılabilir.
- `MR73BIIO/ekstraklasa-model` (belgeler CC BY 4.0): Polonya liginde kart ve faul, hakem temelli. Bizimle aynı sonuç: takımdan çok hakem belirliyor; bahis oranını geçemiyor.
- `AnishKhetani/premier-league-data`: İngiltere oran arşivi, 4. maddede kullanıldı. Asıl kaynağı football-data.co.uk Türkiye'den açılmıyor.
- `jordantete/OddsHarvester`: oran toplama. Korner, kart ve ofsayt yok; maç sonucu da elimizdeki servisten geldiği için gerek kalmadı.

## Sıradakiler
- Karnede önceden kaydedilen maçlar birikince (yaklaşık 300 maç) ayarların yeniden sınanması.
- Kart, korner, şut ve ofsaytta kapanış oranı karşılaştırması: 15 Aralık'tan beri kaydediliyor, biten maç birikince bakılır. Oranlar siteden daha doğruysa oralara da goldeki uyarı konur.

## 16 Aralık 2026, bütün kuponlar ve sistem açıklamaları
- Kuponlarım artık arşivdeki bütün kuponları gösterir (önceden yalnız sitenin maçıyla eşleşen ~270 tekli görünüyordu). `model.mjs` → `macBul`, `turAd`, `siteIhtimal`, `kuponAnaliz`.
- Bölümler: bütün kuponlar (birikimli kâr/zarar), siteden önce / siteyle (sınır `SITE_BAS = 2026-12-16`, bir de "Bunu oynadım"), site bu kuponlara ne derdi (sitenin ihtimali − 1/oran, ±3 puan), tür, lig, oran aralığı, sistemler, kombine seçimleri, son 40 kupon.
- 1.343 kuponla deneme: 270 kuponda site görüşü var; destek 99 (+%1,5), aynı 39 (+%37,4), karşı 132 (+%11,8). Sayı az, hüküm yok.
- Sistemim sayfasının başına "Sistem ne demek?" ve her kurala o anki eşiklerle düz cümle eklendi.

## 16 Aralık 2026, Kuponlarım şifresi
- Kuponlarım sekmesi şifreyle açılır. Kuponlar cihazda AES-GCM ile şifreli durur (anahtar şifreden PBKDF2-SHA256 310.000 tur, tuz cihazda). Açık anahtar yalnız sekme oturumunda (sessionStorage); "Kilitle" ya da sekmeyi kapatmak kilitler.
- Şifresiz eski düz kayıt (arsiv, kuponlar) şifre ilk belirlenince şifrelenip silinir. "Şifremi unuttum" cihazdaki kuponları siler; Kupon Arşivi'nden yeniden aktarılır.
- Kilit kapalıyken "Bunu oynadım" kaydetmez, önce kilidi açmayı ister.

## 16 Aralık 2026, Avrupa kupaları
- Şampiyonlar Ligi (2), Avrupa Ligi (3), Konferans Ligi (848) lig gibi eklendi (`api.mjs` LIGLER). Eleme turları alınmaz (`elemeMi`): lig aşaması ve sonrası.
- Takım gücü yalnız o kupadaki maçlardan (bu sezon + geçen sezon aynı kupadaysa). Ülke ligindeki form karışmıyor; ligler arası seviye farkı çözülmeden karıştırmak yanlış olur. Sıradaki iş: ülke ligi gücünü lig seviyesiyle düzeltip başlangıç noktası yapmak, `sina-*` ile sınamak.
- Hakem: Avrupa maçında ülke gelmiyor; ilk harf ve soyadı tek bir ülkenin hakemiyle tutuyorsa o hakemle birleşir (`hakemBirlestir`).
- Takımın ligi (`takimLig`): ülke ligi önce gelir.
- Ligler sayfasında kupalar için "Lig aşaması nasıl biter?": ilk 8, ilk 24.
- 16.12.2026 sınama (`sina-kupa.mjs`): kupada geçen sezonu olmayan takımın başlangıç noktası ülke ligindeki gücü olunca (lig seviyesiyle düzeltilmiş, geçen sezondan öğrenilir: `kupa.mjs`) 254 kupa maçında şut, isabetli şut, korner, faul, gol ve kurtarış tahmini iyileşti; ofsayt ve kartta iyileşmedi, o ikisine uygulanmıyor. Geçen sezonu olan takımda ikisinin ortası daha kötü çıktı. Lig seviyesi (şut): Premier Lig en yüksek, İskoçya en düşük.

## 16 Aralık 2026, Son 10 maç ve Sonuç sayfası
- Son 10 maç: Kendi / Rakibine yaptırdığı / Maç toplamı seçimi ve üçünün ortalaması (kanal sahibi: ofsayt taktiği rakibe yaptırdığı ve toplamla anlaşılır).
- Maç sayfasının sonunda "Sonuç": maçın durumu, bilginin sağlamlığı, beklenen sayılar ve yakın çizgi, ofsayt özeti, sitenin en net gördükleri, İddaa'dan ayrışma.
- Hakem birleştirme: Avrupa maçında ülkesi sitedeki liglerden biri olmayan hakem 'U' grubunda (geçen sezon ülkesiz gelen adıyla birleşsin).

## 16 Aralık 2026, yalnız İddaa
- Kanal sahibinin isteği: Türkiye'de yasa dışı bahis sitelerine yönlendirme sayılabilecek her şey çıktı. API-Football'un `/odds` (yurt dışı bahis siteleri) sorgusu artık yapılmıyor; sayfada "Maç sonucu, site site", servis oranları, oran hareketi, karnedeki "Bahis siteleri" satırı kaldırıldı. Oran yalnız İddaa'dan (`iddaa.mjs`).
- Karne kapanış oranı İddaa'dan (`oi`, `wi`); eski kayıtlardaki `o`, `ws` silinir. `veri/oran-gecmis.json` depodan çıkarıldı.
- Bu dosyadaki eski notlarda geçen "bahis siteleri" karşılaştırmaları geçmiş sınamalardır; yeniden yapılmayacak.

## 17 Aralık 2026, Taç atışı ve kale vuruşu
- API-Football bu iki sayıyı vermiyor. Kaynak SofaScore, Apify'ın `scrapesage/sofascore-scraper` aracıyla (maç başı ~0,002 dolar; 15 lig ilk dolum ~2,5 dolar, üç kupa ~0,5 dolar (SofaScore no: Şampiyonlar Ligi 7, Avrupa Ligi 679, Konferans Ligi 17015)). Araç her ligin son ~9 turunu verir, bu yüzden elle güncellenir (otomatik değil, para harcar).
- `tac-al.mjs <Apify veri kümesi adresi>` → `veri/tac-kale.json` (aynı maç iki kez yazılmaz, depoya konur). `tac-yap.mjs` → `site/tac.json` (her sayfa yapımında `sayfa-yap.mjs` çalıştırır). Maçlar API-Football maçlarıyla ad + saatle eşlenir (`iddaa.mjs` → `esle`).
- Hesap: takımın yaptığı × rakibin yaptırdığı ÷ lig ortalaması, son 12 maç, az maç lig ortalamasına çekilir. Her maç kendinden önceki maçlarla sınanır; lig ortalamasını geçmeyen istatistikte sayfa beklenen olarak lig ortalamasını gösterir ve bunu yazar.
- İlk sınama (851 maç): taç atışında model iyi (hata 6,03, lig ortalaması 6,45); kale vuruşunda iyi değil (3,24, lig ortalaması 3,14), bu yüzden kale vuruşu beklenen lig ortalamasıdır.
- Güncelleme: "taç ve kale güncelle" denir; Claude seçilen ligleri Apify'da çalıştırır, `tac-al.mjs` ile ekler, `git push` ile yayınlar.

## 22 Aralık 2026, Kasa sekmesi
Kanal sahibinin X'ten gönderdiği üç paylaşımdan çıkarıldı (tahmin piyasasında istatistik, spor fiyatlamasında üstünlük, açık kaynak araç listesi). Kanal sahibi: "neye ne kadar basacağımızın hesabı … en belirleyici olan kasa hesabı", "polymarket olmasın".
- Yalnız kanal sahibi için: Kuponlarım şifresiyle açılır, ayarlar (kasa, Kelly payı, tek bahis ve gün sınırı, hata payı) aynı şifreli kasada (`strateji`) durur, depoya gitmez.
- Ne kadar basayım: oran ve kullanıcının yazdığı ihtimal → Kelly; ihtimal hata payı kadar düşürülerek hesaplanır, sonra seçilen pay ve tek bahis sınırı. Fark hata payını geçmezse "Basma". Kombinede ihtimaller çarpılır (bağımsız sayılır, aynı maç uyarısı var). Sayfa maç seçmez.
- Kasa simülasyonu: biten kuponların getirisi (net ÷ tutar) rastgele sırayla 500 bahis × 2.000 yol; %1, %2, %5, %10 ve seçilen sınır.
- Şans testi: kupon başı ortalama getiri, t, kanıt için gereken kupon sayısı; türe göre.
- Kapanış oranı: tekli kuponun oranı ile karnedeki İddaa son oranı (`oi`, aynı çizgi) karşılaştırılır.
- Kombinede pay: karnedeki İddaa oranlarından ortalama pay (22.12'de alt/üstte %17,9, 536 oran; maç sonucunda %17,1) ve 1-6 seçimde katlanması.
- Girmeyen: yurt dışı sitelerle oran karşılaştırması ve Polymarket (16.12 "yalnız İddaa" kuralı; kanal sahibi "polymarket olmasın" dedi), NFL/NBA/NHL/beyzbol araçları. Kalibrasyon zaten Karne'de var.

## 29 Aralık 2026, güncelleme düğmeye bağlandı
Kanal sahibi: "sürekli kullanmıyorum. Sadece kullanacağım zaman güncel olsa yeterli". `guncelle.yml` ve `kadro.yml` saatleri kaldırıldı; sitedeki Güncelle düğmesi `guncelle.yml`'i başlatır.
- Bedeli: düğmeye basılmayan günlerin maçlarında karneye canlı tahmin yazılmaz (geriye dönük eklenir) ve İddaa kapanış oranı birikmez.
