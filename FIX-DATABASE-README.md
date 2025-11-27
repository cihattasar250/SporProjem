# Veritabanı Düzeltme Kılavuzu

## Sorun
Backend'de şu kolonlar aranıyor ama SQL Server'da yok:
- `PaketBaslangicTarihi`
- `PaketBitisTarihi`
- `UyelikTuru`

## Çözüm

### Adım 1: SQL Server Management Studio'yu Aç
1. SQL Server Management Studio (SSMS) programını aç
2. Backend'in bağlandığı veritabanına bağlan

### Adım 2: SQL Script'ini Çalıştır
1. `fix-database-columns.sql` dosyasını aç
2. Tüm içeriği kopyala
3. SSMS'de "New Query" butonuna tıkla
4. SQL script'ini yapıştır
5. "Execute" (F5) butonuna bas

### Adım 3: Sonucu Kontrol Et
- Script başarıyla çalışırsa "Script tamamlandı!" mesajı görünecek
- Hata varsa hata mesajını kontrol et

### Adım 4: Backend'i Yeniden Başlat
1. C# backend uygulamasını durdur
2. Tekrar başlat
3. Üye girişini tekrar dene

## Alternatif: Manuel Ekleme

Eğer script çalışmazsa, SSMS'de şu komutları manuel çalıştır:

```sql
-- Tablo adını öğren (members, Uye veya Uyeler)
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME LIKE '%uye%' OR TABLE_NAME LIKE '%member%';

-- Tablo adına göre kolonları ekle (örnek: members tablosu için)
ALTER TABLE members ADD PaketBaslangicTarihi DATETIME NULL;
ALTER TABLE members ADD PaketBitisTarihi DATETIME NULL;
ALTER TABLE members ADD UyelikTuru VARCHAR(50) NULL;
```

## Not
- Bu kolonlar NULL olabilir (mevcut veriler etkilenmez)
- Script güvenli - sadece eksik kolonları ekler, mevcut verileri silmez

