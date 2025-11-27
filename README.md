# Spor Salonu Üye Takip Sistemi

Bu proje, spor salonu üyelerinin giriş-çıkış takibini yapmak için geliştirilmiş bir web uygulamasıdır.

## 🎯 Özellikler

- ✅ Üye ekleme, düzenleme ve silme
- ✅ Üye giriş-çıkış takibi
- ✅ Üyelik süresi takibi
- ✅ Gerçek zamanlı istatistikler
- ✅ Arama ve filtreleme
- ✅ **Tamamen local çalışma** - Dosya tabanlı veri saklama
- ✅ SQL veritabanı entegrasyonu (opsiyonel)
- ✅ Responsive tasarım

## 🚀 Hızlı Başlangıç (Local Çalışma)

### 1. Gereksinimler

- **Node.js (v14 veya üzeri)** - Sadece bu yeterli!
- npm veya yarn
- **SQL veritabanı GEREKMEZ** - Veriler dosya tabanlı saklanır

### 2. Proje Kurulumu

```bash
# Bağımlılıkları yükleyin
npm install

# Sunucuyu başlatın
npm start
```

### 3. Uygulamayı Çalıştırma

```bash
# Geliştirme modu (otomatik yeniden başlatma)
npm run dev

# Üretim modu
npm start
```

Uygulama **`http://localhost:7080`** adresinde çalışacaktır.

### 4. Veri Saklama

- **Veriler `data/` klasöründe JSON dosyalarında saklanır:**
  - `data/admins.json` - Admin bilgileri
  - `data/members.json` - Üye bilgileri
- **SQL veritabanı OPSİYONEL** - Sadece `USE_SQL=true` environment variable ile etkinleştirilebilir

## 📁 Veri Yapısı

### Local Dosya Tabanlı Sistem (Varsayılan)

Tüm veriler `data/` klasöründe JSON formatında saklanır:
- Admin ve üye bilgileri otomatik olarak dosyalara kaydedilir
- SQL bağlantısı olmadan tamamen çalışır
- Veriler backend'den çekilir ve frontend'e API üzerinden sunulur

### SQL Veritabanı (Opsiyonel)

SQL kullanmak isterseniz:

```bash
# Environment variable ile SQL'i etkinleştirin
USE_SQL=true npm start
```

MySQL veya MSSQL bağlantı ayarları `server.js` dosyasında environment variable'lar ile yapılandırılabilir.

## API Endpoints

### Üyeler

- `GET /api/members` - Tüm üyeleri getir
- `POST /api/members` - Yeni üye ekle
- `PUT /api/members/:id` - Üye güncelle
- `DELETE /api/members/:id` - Üye sil

### Giriş-Çıkış

- `POST /api/members/:id/checkin` - Üye girişi
- `POST /api/members/:id/checkout` - Üye çıkışı

### İstatistikler

- `GET /api/stats` - Genel istatistikler

## Veritabanı Yapısı

### members Tablosu

- `id` - Birincil anahtar
- `name` - Üye adı
- `phone` - Telefon numarası (benzersiz)
- `membership_start` - Üyelik başlangıç tarihi
- `membership_end` - Üyelik bitiş tarihi
- `last_visit` - Son ziyaret tarihi
- `total_visits` - Toplam ziyaret sayısı
- `is_currently_in` - Şu anda salonda mı?
- `current_check_in_time` - Mevcut giriş zamanı

### visits Tablosu

- `id` - Birincil anahtar
- `member_id` - Üye ID'si (foreign key)
- `visit_date` - Ziyaret tarihi
- `check_in_time` - Giriş zamanı
- `check_out_time` - Çıkış zamanı
- `duration_minutes` - Kalış süresi (dakika)

## Kullanım

1. **Yeni Üye Ekleme**: "Yeni Üye Ekle" butonuna tıklayın ve formu doldurun
2. **Üye Girişi**: Tablodaki "Giriş Yap" butonuna tıklayın
3. **Üye Çıkışı**: "Üye Çıkış" butonuna tıklayın, üyeyi bulun ve çıkış yapın
4. **Arama**: Arama çubuğunu kullanarak üyeleri filtreleyin
5. **İstatistikler**: Ana sayfadaki kartlarda gerçek zamanlı istatistikleri görün

## ⚙️ Önemli Notlar

- ✅ **Tamamen local çalışır** - SQL veritabanı gerekmez
- ✅ Veriler `data/` klasöründe JSON dosyalarında saklanır
- ✅ Backend'den veri çekilir - Frontend API üzerinden backend'e bağlanır
- ✅ Üye çıkışı yaparken onay uyarısı gösterilir
- ✅ Süresi dolmuş üyeler giriş yapamaz
- ✅ Uygulama responsive tasarıma sahiptir

## 🔧 Sorun Giderme

### Port Hatası

- 7080 portu kullanımda ise `PORT` environment variable ile farklı port belirleyin
- Örnek: `PORT=3001 npm start`

### Veri Kaybı

- Veriler `data/` klasöründe saklanır - Bu klasörü yedekleyin
- SQL kullanmıyorsanız, dosya tabanlı sistem otomatik çalışır

### Backend Bağlantı Hatası

- Sunucunun çalıştığından emin olun: `npm start`
- Tarayıcıda `http://localhost:7080` adresini kontrol edin
- Console'da hata mesajlarını kontrol edin

## Lisans

MIT License
