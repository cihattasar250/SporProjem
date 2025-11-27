-- HIZLI DÜZELTME: SQL Server'da eksik kolonları ekle
-- Bu script'i SQL Server Management Studio'da çalıştır (F5)

-- Önce hangi tablo adını kullandığını bul
SELECT TABLE_NAME 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME LIKE '%uye%' OR TABLE_NAME LIKE '%member%' OR TABLE_NAME LIKE '%Uye%' OR TABLE_NAME LIKE '%Member%';

-- Yukarıdaki sorgu sonucuna göre tablo adını belirle
-- Genellikle: 'Uye', 'Uyeler' veya 'members' olabilir

-- EĞER TABLO ADI 'Uye' İSE (C# backend genellikle bu tabloyu kullanır):
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Uye')
BEGIN
    PRINT 'Uye tablosu bulundu, kolonlar ekleniyor...';
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE Uye ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT '✅ PaketBaslangicTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE Uye ADD PaketBitisTarihi DATETIME NULL;
        PRINT '✅ PaketBitisTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE Uye ADD UyelikTuru VARCHAR(50) NULL;
        PRINT '✅ UyelikTuru eklendi';
    END
    
    PRINT '✅ Uye tablosu düzeltildi!';
END

-- EĞER TABLO ADI 'Uyeler' İSE:
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Uyeler')
BEGIN
    PRINT 'Uyeler tablosu bulundu, kolonlar ekleniyor...';
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE Uyeler ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT '✅ PaketBaslangicTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE Uyeler ADD PaketBitisTarihi DATETIME NULL;
        PRINT '✅ PaketBitisTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE Uyeler ADD UyelikTuru VARCHAR(50) NULL;
        PRINT '✅ UyelikTuru eklendi';
    END
    
    PRINT '✅ Uyeler tablosu düzeltildi!';
END

-- EĞER TABLO ADI 'members' İSE:
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'members')
BEGIN
    PRINT 'members tablosu bulundu, kolonlar ekleniyor...';
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE members ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT '✅ PaketBaslangicTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE members ADD PaketBitisTarihi DATETIME NULL;
        PRINT '✅ PaketBitisTarihi eklendi';
    END
    
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE members ADD UyelikTuru VARCHAR(50) NULL;
        PRINT '✅ UyelikTuru eklendi';
    END
    
    PRINT '✅ members tablosu düzeltildi!';
END

-- Son kontrol
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN ('Uye', 'Uyeler', 'members')
  AND COLUMN_NAME IN ('PaketBaslangicTarihi', 'PaketBitisTarihi', 'UyelikTuru')
ORDER BY TABLE_NAME, COLUMN_NAME;

PRINT '';
PRINT '🎉 SCRIPT TAMAMLANDI!';
PRINT 'Şimdi C# backend uygulamanızı yeniden başlatın.';

