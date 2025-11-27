-- SQL Server Veritabanı Kolon Düzeltme Scripti
-- Bu script'i SQL Server Management Studio'da çalıştır

-- Önce mevcut tablo yapısını kontrol et
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN ('members', 'Uye', 'Uyeler')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- Tablo adını kontrol et (members, Uye veya Uyeler olabilir)
-- Hangi tablo adı varsa ona göre düzelt

-- Eğer tablo adı 'members' ise:
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'members')
BEGIN
    -- PaketBaslangicTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE members ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT 'PaketBaslangicTarihi kolonu eklendi (members tablosu)';
    END
    ELSE
        PRINT 'PaketBaslangicTarihi kolonu zaten mevcut (members tablosu)';

    -- PaketBitisTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE members ADD PaketBitisTarihi DATETIME NULL;
        PRINT 'PaketBitisTarihi kolonu eklendi (members tablosu)';
    END
    ELSE
        PRINT 'PaketBitisTarihi kolonu zaten mevcut (members tablosu)';

    -- UyelikTuru kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'members' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE members ADD UyelikTuru VARCHAR(50) NULL;
        PRINT 'UyelikTuru kolonu eklendi (members tablosu)';
    END
    ELSE
        PRINT 'UyelikTuru kolonu zaten mevcut (members tablosu)';
END

-- Eğer tablo adı 'Uye' ise:
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Uye')
BEGIN
    -- PaketBaslangicTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE Uye ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT 'PaketBaslangicTarihi kolonu eklendi (Uye tablosu)';
    END
    ELSE
        PRINT 'PaketBaslangicTarihi kolonu zaten mevcut (Uye tablosu)';

    -- PaketBitisTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE Uye ADD PaketBitisTarihi DATETIME NULL;
        PRINT 'PaketBitisTarihi kolonu eklendi (Uye tablosu)';
    END
    ELSE
        PRINT 'PaketBitisTarihi kolonu zaten mevcut (Uye tablosu)';

    -- UyelikTuru kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uye' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE Uye ADD UyelikTuru VARCHAR(50) NULL;
        PRINT 'UyelikTuru kolonu eklendi (Uye tablosu)';
    END
    ELSE
        PRINT 'UyelikTuru kolonu zaten mevcut (Uye tablosu)';
END

-- Eğer tablo adı 'Uyeler' ise:
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Uyeler')
BEGIN
    -- PaketBaslangicTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'PaketBaslangicTarihi')
    BEGIN
        ALTER TABLE Uyeler ADD PaketBaslangicTarihi DATETIME NULL;
        PRINT 'PaketBaslangicTarihi kolonu eklendi (Uyeler tablosu)';
    END
    ELSE
        PRINT 'PaketBaslangicTarihi kolonu zaten mevcut (Uyeler tablosu)';

    -- PaketBitisTarihi kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'PaketBitisTarihi')
    BEGIN
        ALTER TABLE Uyeler ADD PaketBitisTarihi DATETIME NULL;
        PRINT 'PaketBitisTarihi kolonu eklendi (Uyeler tablosu)';
    END
    ELSE
        PRINT 'PaketBitisTarihi kolonu zaten mevcut (Uyeler tablosu)';

    -- UyelikTuru kolonu yoksa ekle
    IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE TABLE_NAME = 'Uyeler' AND COLUMN_NAME = 'UyelikTuru')
    BEGIN
        ALTER TABLE Uyeler ADD UyelikTuru VARCHAR(50) NULL;
        PRINT 'UyelikTuru kolonu eklendi (Uyeler tablosu)';
    END
    ELSE
        PRINT 'UyelikTuru kolonu zaten mevcut (Uyeler tablosu)';
END

-- Son kontrol: Kolonların eklendiğini doğrula
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN ('members', 'Uye', 'Uyeler')
  AND COLUMN_NAME IN ('PaketBaslangicTarihi', 'PaketBitisTarihi', 'UyelikTuru')
ORDER BY TABLE_NAME, COLUMN_NAME;

PRINT 'Script tamamlandı! Artık backend çalışmalı.';

