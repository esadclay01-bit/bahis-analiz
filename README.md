# Bahis Analiz

**Avrupa'nın 18 ligi ve kupası için maç maç istatistik beklentisi.** Şut, isabetli şut, korner, kart, faul, ofsayt, gol ve kaleci kurtarışı, iki takımın ve hakemin geçmişinden hesaplanır. Veri, sitedeki **Güncelle** düğmesine basılınca yenilenir.

🔗 **Site:** https://esadclay01-bit.github.io/bahis-analiz/

Telefonda açıp tarayıcı menüsünden "Ana ekrana ekle" dersen uygulama gibi açılır.

---

## Neler var?

| Ekran | Ne gösterir |
|---|---|
| **Maçlar** | Seçtiğin liglerin haftalık ya da günlük maçları. Her maçta kazanma ihtimali ve öne çıkan işaretler. |
| **Maç sayfası** | Özet, senaryo (gol olursa sayılar nasıl değişir), hakem seçimi, maçın 10.000 kez oynatıldığı simülasyon, ilk 11, İddaa oranları, aralarındaki geçmiş. |
| **Hakemler** | Bütün hakemler, iki sezonuyla: maç başına kart, faul, maçları beklenenden ne kadar sert ya da yumuşak yönettiği. |
| **Derbiler** | 120 derbinin geçmişi. Derbilerde kart ve faul sezon ortalamasından çok aralarındaki maçlara bakılarak hesaplanır. |
| **Oyuncular** | Oyuncuların maç başına şut, faul, kart, ofsayt sayıları. |
| **Ligler** | Takımların ortalamaları, ligin haritası, sezon sonu ve kupalarda lig aşaması tahmini. |
| **Karne** | Sitenin geçmişte söyledikleri tuttu mu? |
| **Veri durumu** | Verinin ne zaman güncellendiği, eksik maç var mı, tek tıkla güncelleme. |

## Ligler

Premier Lig, Championship, Bundesliga, 2. Bundesliga, Serie A, Serie B, La Liga, İspanya 2. Lig, Ligue 1, Süper Lig, Eredivisie, Portekiz, Belçika, Danimarka, İskoçya, **Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi**.

## Veri ve güncelleme

- **Kaynak:** [API-Football](https://www.api-football.com/) (maçlar, istatistikler, kadrolar, hakemler) ve İddaa bülteni. Oran olarak yalnız İddaa kullanılır; yurt dışı bahis sitelerinin oranları alınmaz, gösterilmez, bu sitelere bağlantı verilmez.
- **Güncelleme yalnız düğmeyle** (29.12.2026): sitenin üstündeki **Güncelle** düğmesi GitHub Actions'taki `guncelle.yml`'i başlatır; maçlar, istatistikler, hakemler, ilk 11'ler, sakatlar ve İddaa oranları birlikte yenilenir. Bilgisayarın açık olması gerekmez. Saatli çalışma yoktur; koda push gelince de çalışır.
- Düğme her cihazda bir kez GitHub izin kodu ister (yalnız bu depo, yalnız Actions: Read and write). Kod o cihazın tarayıcısında durur, depoya girmez.

## Nasıl hesaplıyor?

1. Her takımın her sayıdaki gücü, ligin ortalamasına göre ölçülür (hücumda yaptığı, savunmada rakibine yaptırdığı). Az maç oynamış takım lig ortalamasına ve geçen sezonki gücüne çekilir.
2. Hakemin kart ve faul etkisi, yönettiği maçlarda takımlardan beklenenle karşılaştırılarak bulunur.
3. Maç 10.000 kez oynatılır; bütün sayılar birlikte çıkar, "birlikte tutar mı" sorusu cevaplanır.
4. Avrupa kupalarında, kupada geçmişi olmayan takımın başlangıç noktası ülke ligindeki gücüdür, lig seviyesine göre düzeltilir.

**Kural:** Bir hesap, sonraki maçları daha iyi tahmin ettiği eski maçlarla gösterilmeden siteye girmez. Sınamalar depodaki `sina-*.mjs` dosyalarında, sonuçları [GELISTIRME.md](GELISTIRME.md)'de.

## Bilmen gerekenler

- Site **ihtimal** söyler, kesinlik söylemez. Kaynak verisi bazen gecikir ya da hatalı olur; eksik maçlar **Veri durumu** sayfasında görünür ve hesaptan çıkarılır.
- Bu bir analiz aracıdır, **bahis tavsiyesi değildir**. Ne oynayacağına ve ne kadar oynayacağına sen karar verirsin. 18 yaş altı için değildir.
- "Kuponlarım" bölümü yalnız senin cihazında, şifreli durur; depoya ve başka kimseye gitmez.

## Kendi bilgisayarında çalıştırmak

Node.js 20 ve bir API-Football anahtarı gerekir.

```bash
APIFOOTBALL_KEY=anahtarın node cek.mjs   # veriyi çeker → site/veri.json
node sayfa-yap.mjs                        # sayfayı hazırlar → _site/
```

| Dosya | İşi |
|---|---|
| `cek.mjs` | Veriyi çeker (tam ya da `hafif`: yalnız ilk 11, hakem, İddaa) |
| `site/model.mjs` | Bütün hesap: takım gücü, hakem, senaryo, simülasyon |
| `site/index.html` | Sayfa |
| `site/grafik.mjs` | Grafikler |
| `kupa.mjs` | Avrupa kupalarında ülke ligi gücü |
| `sina-*.mjs` | Sınamalar |
| `.github/workflows/` | Güncelleme ve yayın |
