# Anime Listem 📱✨

**Anime Listem**, anime severlerin popüler serileri keşfedebileceği, kişisel izleme listelerini ve favorilerini yönetebileceği, bölüm ilerlemelerini ve puanlarını takip edebileceği **Expo / React Native** tabanlı modern bir mobil uygulamadır.

---

## 🚀 Öne Çıkan Özellikler

### 🏠 Keşfet (Ana Sayfa)
- **Canlı Katalog:** Tenrai API (ve otomatik Jikan v4 fallback) üzerinden popüler anime verilerini dinamik olarak çeker.
- **2 Sütunlu Poster Grid:** Poster görselleri, puan rozetleri, favori işaretleri ve izleme ilerleme çubukları.
- **Sayfalama (Pagination) & Yenileme:** Aşağı kaydırdıkça yeni sayfaları otomatik yükler (`onEndReached`), aşağı çekerek yenileme (`RefreshControl`) destekler.

### ❤️ Favoriler & Kişisel Liste (MAL Tarzı Liste Görünümü)
- **Yatay Kategori Sekmeleri:** `All`, `Watching`, `Completed`, `On Hold`, `Dropped`, `Plan to Watch` ve `Favorites` sekmeleri arasında alt gösterge çizgili akıcı geçiş.
- **Dinamik Özet & Kontrol Çubuğu:** Seçili kategoriye göre anlık hesaplanan toplam kayıt sayısı (`X Entries`), istatistik ikonu ve filtreleme/sıralama butonu.
- **Detaylı Liste Satırları:**
  - Orantılı kapak posteri (yükleme ve hata durumu yer tutucuları ile).
  - Anime adı, format, yayın yılı/sezonu (`TV · 2017 fall`) ve `Airing` / durum etiketi.
  - Duruma göre renklenen yatay izleme ilerleme çubuğu (`Watching` yeşil, `Completed` mavi, `On Hold` amber, `Dropped` kırmızı, `Plan to Watch` gri).
  - Yıldız puanı, tek dokunuşla favori ekleme/çıkarma ve `izlenen / toplam ep` (`?? ep` desteğiyle) bilgisi.
  - Hızlı düzenleme butonu ve tamamlanmamış seriler için tek tıkla `+1` bölüm artırma butonu.

### 🎛️ Çok Kriterli Filtreleme ve Sıralama Paneli
- Liste içi anime adına göre anlık arama (İngilizce ve Japonca başlık desteği).
- İzlenme durumuna, yayın yılına ve anime türüne göre birbirleriyle uyumlu filtreleme.
- Puan, ad (A-Z / Z-A), bölüm sayısı ve ilerleme oranına göre artan/azalan sıralama.

### 📝 Anime Detay & Takip Modalı
- İzlenen bölüm sayısını artırma/azaltma, izleme durumunu değiştirme, kişisel puan verme (1-10), favoriye ekleme/çıkarma ve listeden kaldırma işlemleri.

### 👤 Profil & İstatistikler
- Toplam seri sayısı, izlenen toplam bölüm, tahmini harcanan gün, ortalama puan ve liste durumu dağılım çubukları.

### 🎨 Arayüz & Tema
- **Dark Theme Ağırlıklı Tasarım:** Siyah/koyu gri zemin üzerinde mavi ve mor vurgu renkleri; tek dokunuşla **Dark Mode / Light Mode** geçişi.
- **İki Parçalı Yüzen Alt Navigasyon (Split-Pill Dock):** Solda bağımsız `Home` dairesi, sağda `Favori` (dinamik sayaç rozetli) ve `Profil` sekmeleri.
- **Özel Vektörel İkonlar:** Harici ikon fontu gerektirmeyen, saf React Native bileşenleriyle çizilmiş cross-platform ikon seti.

---

## 🛠️ Kullanılan Teknolojiler

- **Framework:** [Expo](https://expo.dev/) (SDK 58) & React Native `0.88.1`
- **Dil:** TypeScript `~6.0.3`
- **UI & Navigasyon:** React `19.3.0`, Expo Router (`~58.0.33`), `react-native-safe-area-context`
- **Görsel Yönetimi:** `expo-image`
- **Derleyici:** React Compiler (`reactCompiler: true`) & Typed Routes (`typedRoutes: true`)

---

## 🌐 API Mimarisi

Uygulama `src/services/tenraiApi.ts` üzerinden canlı veri çeker:
- **Birincil Kaynak:** `https://api.tenrai.org/v1`
- **Otomatik Yedek (Fallback):** Tenrai API erişilemez veya hız sınırına (`429`) takılırsa otomatik olarak `https://api.jikan.moe/v4` uç noktasına geçer.
- Eksik veya `null` gelebilen API alanları (`episodes`, `year`, `score`, `season`, `image`) uygulamayı çökertmeyecek şekilde normalize edilir.

---

## 📁 Proje Klasör Yapısı

```text
Anime-Listem/
├── app.json                         # Expo uygulama ve CNG yapılandırması
├── package.json                     # Bağımlılıklar ve npm scriptleri
├── assets/
│   └── images/
│       └── app-logo.jpg             # Üst header uygulama ikonu
└── src/
    ├── app/
    │   ├── _layout.tsx              # Kök SafeAreaProvider ve Stack navigasyonu
    │   └── index.tsx                # Ana ekran (Home grid, Favorites list, Profile)
    ├── components/
    │   ├── anime/
    │   │   ├── AnimeCard.tsx        # Keşfet grid kart bileşeni
    │   │   ├── AnimeDetailModal.tsx # Anime detay, durum ve bölüm düzenleme modalı
    │   │   ├── AnimeListRow.tsx     # MAL tarzı dikey liste satır bileşeni
    │   │   ├── CustomBottomBar.tsx  # İki parçalı yüzen alt navigasyon barı
    │   │   ├── Header.tsx           # Ortak üst bar (logo, tema değiştirici, profil)
    │   │   ├── ListsHeader.tsx      # Entries özeti ve çok kriterli filtre/sıralama paneli
    │   │   ├── ProfileView.tsx      # Kullanıcı istatistik ve profil görünümü
    │   │   ├── SearchBar.tsx        # Canlı arama çubuğu (modüler bayrak ile yönetilir)
    │   │   └── StatusTabs.tsx       # Yatay kaydırılabilir kategori sekmeleri
    │   └── icons/
    │       └── AppIcons.tsx         # Saf React Native vektörel ikonlar
    ├── context/
    │   └── AnimeContext.tsx         # Global liste, katalog, tema ve filtre state yönetimi
    ├── services/
    │   └── tenraiApi.ts             # Tenrai API / Jikan v4 istemcisi ve veri dönüştürücü
    └── types/
        └── anime.ts                 # TypeScript veri modelleri ve tipler
```

---

## ⚙️ Kurulum ve Çalıştırma

### 1. Bağımlılıkları Yükleyin

```bash
npm install
```

### 2. Geliştirme Sunucusunu Başlatın

```bash
npx expo start
```

Çalıştırdıktan sonra terminalden:
- **`a`** — Android Emülatörde aç
- **`i`** — iOS Simülatörde aç
- **`w`** — Web tarayıcıda aç
- **`r`** — Uygulamayı yenile

Önbelleği temizleyerek başlatmak için:

```bash
npx expo start -c
```

---

## 🧪 Doğrulama ve Kontrol Komutları

```bash
# TypeScript tip kontrolü
npx tsc --noEmit

# Expo lint kontrolü
npx expo lint

# Bağımlılık ve yapılandırma sağlığı kontrolü
npx expo-doctor
```

---

## 🧩 Modüler Yapılandırma Notu

Alt gezinme barındaki **Search** sekmesi şu anda modüler bir bayrak ile pasif konumdadır. Tekrar aktif etmek için `src/components/anime/CustomBottomBar.tsx` dosyasında aşağıdaki sabiti güncelleyebilirsiniz:

```ts
export const ENABLE_SEARCH_TAB = true;
```

---

## 📄 Lisans

Bu proje kişisel/eğitim amaçlı geliştirilmiştir. Detaylar için [LICENSE](./LICENSE) dosyasına göz atabilirsiniz.
