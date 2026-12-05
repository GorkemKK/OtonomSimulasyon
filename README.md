# OtonomSimulasyon

Yapay sinir ağları (Neural Networks) ve genetik algoritma kullanarak otonom araç sürüşünü simüle eden, gerçek zamanlı trafik yönetimi ve interaktif harita editörü içeren **Electron** tabanlı masaüstü uygulaması.

> Mesleki Proje / Bitirme Projesi kapsamında geliştirilmiştir.

---

## Özellikler

- **Yapay Zeka Sürüşü (Genetik Algoritma + Yapay Sinir Ağı):**
  - Ayarlanabilir popülasyon boyutu ile çoklu otonom araç eğitimi.
  - **13 ışınlı sensör sistemi** (11 ön + 2 arka ışın) ile duvar, diğer araçlar ve kırmızı ışık algılama (her ışın için nesne tipi bazlı 3 kanal + hız bilgisi = 40 giriş, 24 gizli düğüm, 4 çıkış).
  - Elitizm, çaprazlama (crossover) ve mutasyon ile nesiller arası öğrenme.
  - Şerit ortalama, rota ilerlemesi ve hedefe ulaşma ödüllendirmesi (`FitnessSystem`) ile takılma/döngü tespiti.
  - `localStorage` üzerinden en iyi beyinleri isimlendirerek kaydetme, yükleme ve sıfırlama desteği.
- **Canlı Görselleştirme Paneli:**
  - Gerçek zamanlı yapay sinir ağı aktivasyon ve ağırlık görselleştiricisi.
  - Tam ekran açılabilir dinamik **MiniMap** navigasyonu.
  - Nesillere göre en yüksek skoru gösteren canlı öğrenme grafiği (`LearningGraph`).
- **Gerçek Zamanlı Trafik Yönetimi:**
  - Harita grafı üzerinde aynı ve karşı şeritte ilerleyen, trafik ışıklarına ve öndeki araçlara duyarlı akıllı trafik araçları (`TrafficManager`).
  - Menü üzerinden trafik yoğunluğu ve hız çarpanı ayarlanabilmesi.
- **Serbest Sürüş (Manuel Mod):**
  - Yapay zekayı devre dışı bırakıp klavye (`WASD` / yön tuşları) ile aracı kontrol etme, hız göstergesi (KM/H) ve RPM paneli.
- **İnteraktif Harita Editörü (World Editor):**
  - Sürükle-bırak yol ağı oluşturma, dur/yol ver/yaya geçidi/park/trafik ışığı/başlangıç ve hedef işaretlemeleri.
  - **OpenStreetMap (OSM)** verisi içe aktarma ve `.world` dosyası olarak dışa/içe aktarma.
  - Binalar, ağaçlar ve `SpatialHash` ile optimize edilmiş çarpışma/çizim altyapısı.

---

## Kurulum ve Çalıştırma

### Gereksinimler

- [Node.js](https://nodejs.org/) (LTS önerilir)
- npm

### Adımlar

```bash
# Depoyu klonlayın
git clone https://github.com/GorkemKK/OtonomSimulasyon.git
cd OtonomSimulasyon

# Bağımlılıkları yükleyin
npm install

# Electron uygulamasını başlatın
npm start
```

---

## Proje Yapısı

```text
├── main.js                 # Electron ana süreç (BrowserWindow yapılandırması)
├── preload.js              # Electron preload betiği
├── package.json            # Bağımlılıklar ve Electron / electron-builder ayarları
├── logo.png                # Uygulama ikonu
└── src/
    ├── menu.html           # Ana menü, ayarlar modalı ve arka plan simülasyonu
    ├── menu-sim.js         # Menü arka planı trafik döngüsü
    └── sim/
        ├── index.html      # Simülasyon ve manuel sürüş arayüzü
        ├── style.css       # HUD, sağ panel ve gösterge stilleri
        ├── config.js       # Fizik, sensör, beyin, mutasyon ve trafik ayarları
        ├── main.js         # Ana simülasyon döngüsü ve genetik algoritma akışı
        ├── car.js          # Araç fiziği, çarpışma ve beyin entegrasyonu
        ├── sensor.js       # 13 ışınlı çarpışma ve mesafe sensörü
        ├── network.js      # İleri beslemeli yapay sinir ağı, mutasyon ve crossover
        ├── controls.js     # Klavye ve AI kontrol yöneticisi
        ├── fitnessSystem.js# Rota/şerit tabanlı skorlama sistemi
        ├── trafficManager.js# Trafik araçları ve şerit takibi
        ├── learningGraph.js# Nesil bazlı skor grafiği
        ├── miniMap.js      # Mini harita çizimi
        ├── visualizer.js   # Sinir ağı görselleştiricisi
        ├── storage.js      # Kayıt/yükleme (localStorage) yöneticisi
        ├── uiManager.js    # HUD, sekme ve bildirim yönetimi
        ├── utils.js        # Yardımcı matematik/kesişim fonksiyonları
        └── world/          # Harita editörü, OSM içe aktarma, geometri ve kayıtlı haritalar
```

---

## Teşekkür ve Kaynakça

Bu proje, Radu Mariescu-Istodor'un *Self-Driving Car* ve *Virtual World* eğitim serilerinden esinlenilerek uyarlanmış; üzerine Electron masaüstü uygulaması, çoklu nesil genetik eğitim akışı, akıllı trafik yöneticisi, rota tabanlı fitness sistemi, serbest sürüş göstergeleri ve Türkçe arayüz eklenerek geliştirilmiştir.

---

## Lisans

Bu proje [ISC](package.json) lisansı altındadır.
