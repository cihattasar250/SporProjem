const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 7080;
let db = null; // MySQL bağlantısı

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// TÜM İSTEKLERİ LOGLA (DEBUG İÇİN)
app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
        console.log('🌐 İSTEK GELDİ:', req.method, req.path);
        console.log('🌐 Query:', req.query);
        console.log('🌐 Body:', req.body);
    }
    next();
});

// ============================================================================
// ANTrenman Yönetimi Endpoint'leri - Middleware'lerden HEMEN SONRA (ÖNEMLİ!)
// ============================================================================
// Test endpoint - TÜM endpoint'lerin çalıştığını kontrol et
app.get('/api/test', (req, res) => {
    console.log('✅ Test endpoint çalışıyor!');
    res.json({ 
        message: 'API çalışıyor!', 
        timestamp: new Date().toISOString(),
        endpoints: {
            antrenman: '/api/Antrenman',
            performans: '/api/Performans',
            beslenme: '/api/Beslenme',
            hedef: '/api/Hedef'
        }
    });
});

// Test endpoint
app.get('/api/Antrenman/test', (req, res) => {
    console.log('✅ Test endpoint çalışıyor!');
    res.json({ message: 'Antrenman Yönetimi route çalışıyor!', timestamp: new Date().toISOString() });
});

// Antrenman kaydetme endpoint'i - KESIN ÇALIŞACAK ŞEKILDE
app.post('/api/Antrenman', async (req, res) => {
    // İLK SATIR - Route çalışıyor mu kontrol et
    console.log('🔥🔥🔥 ROUTE ÇALIŞTI! POST /api/Antrenman 🔥🔥🔥');
    console.log('═══════════════════════════════════════════════════════');
    console.log('📥 POST /api/Antrenman - İSTEK ALINDI!');
    console.log('📋 Request URL:', req.url);
    console.log('📋 Request Method:', req.method);
    console.log('📋 Request Body:', JSON.stringify(req.body, null, 2));
    console.log('📋 Request Headers Authorization:', req.headers.authorization ? 'VAR' : 'YOK');
    console.log('═══════════════════════════════════════════════════════');
    
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı');
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        console.log('🔑 Token (ilk 30 karakter):', token.substring(0, 30) + '...');
        
        const userId = extractUserIdFromToken(token);
        console.log('🔑 Token çözümlendi, userId:', userId);
        console.log('🔑 Token parçaları:', token.split('-'));
        
        if (!userId) {
            console.log('❌ Geçersiz token - userId çıkarılamadı');
            console.log('❌ Token formatı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        const { tarih, antrenmanAdi, antrenmanTuru, egzersizAdi, setSayisi, tekrarSayisi, agirlik, sure, notlar } = req.body;
        
        console.log('📋 Gelen veri:', { tarih, antrenmanAdi, antrenmanTuru, egzersizAdi, setSayisi, tekrarSayisi, agirlik, sure, notlar });
        
        if (!tarih || !antrenmanAdi) {
            console.log('❌ Eksik veri: tarih veya antrenmanAdi yok');
            return res.status(400).json({ message: "Tarih ve antrenman adı gerekli" });
        }
        
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Veri kaydedilemiyor');
            console.log('⚠️ MySQL bağlantısı kurulmamış. Lütfen MySQL\'i başlatın veya sunucuyu yeniden başlatın.');
            return res.status(503).json({ 
                message: "MySQL bağlantısı yok. Veriler kaydedilemiyor. Lütfen MySQL'i başlatın veya sunucuyu yeniden başlatın.",
                error: "DATABASE_CONNECTION_ERROR"
            });
        }
        
        try {
            console.log('💾 Veritabanına kaydediliyor...');
            console.log('💾 SQL Parametreleri:', {
                userId,
                tarih,
                antrenmanAdi,
                antrenmanTuru: antrenmanTuru || null,
                egzersizAdi: egzersizAdi || null,
                setSayisi: setSayisi || null,
                tekrarSayisi: tekrarSayisi || null,
                agirlik: agirlik || null,
                sure: sure || null,
                notlar: notlar || null
            });
            
            const [result] = await db.execute(
                `INSERT INTO antrenmanYonetimi (uyeId, tarih, antrenmanAdi, antrenmanTuru, egzersizAdi, setSayisi, tekrarSayisi, agirlik, sure, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, tarih, antrenmanAdi, antrenmanTuru || null, egzersizAdi || null, setSayisi || null, tekrarSayisi || null, agirlik || null, sure || null, notlar || null]
            );
            
            console.log('✅ Antrenman kaydedildi:', { 
                userId, 
                tarih, 
                antrenmanAdi, 
                insertId: result.insertId 
            });
            
            res.json({ 
                message: "Antrenman başarıyla kaydedildi",
                uyeId: userId,
                tarih,
                antrenmanAdi,
                id: result.insertId
            });
        } catch (sqlErr) {
            console.error('⚠️ MySQL antrenman kaydetme hatası:', sqlErr);
            console.error('⚠️ SQL Hata detayı:', sqlErr.message);
            console.error('⚠️ SQL Hata kodu:', sqlErr.code);
            console.error('⚠️ SQL Hata SQL State:', sqlErr.sqlState);
            console.error('⚠️ SQL Hata stack:', sqlErr.stack);
            
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + sqlErr.message,
                code: sqlErr.code,
                sqlState: sqlErr.sqlState
            });
        }
    } catch (error) {
        console.error('💥 Antrenman kaydetme hatası:', error);
        console.error('💥 Hata stack:', error.stack);
        console.error('💥 Hata tipi:', error.name);
        console.error('💥 Hata mesajı:', error.message);
        
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.toString()
        });
    }
});

// Performans Takibi endpoint'i - Middleware'lerden hemen sonra
app.post('/api/Performans', async (req, res) => {
    console.log('🔥🔥🔥 ROUTE ÇALIŞTI! POST /api/Performans 🔥🔥🔥');
    console.log('═══════════════════════════════════════════════════════');
    console.log('📥 POST /api/Performans - İSTEK ALINDI!');
    console.log('📋 Request URL:', req.url);
    console.log('📋 Request Method:', req.method);
    console.log('📋 Request Body:', JSON.stringify(req.body, null, 2));
    console.log('📋 Request Headers Authorization:', req.headers.authorization ? 'VAR' : 'YOK');
    console.log('═══════════════════════════════════════════════════════');
    
    try {
        // Token kontrolü
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı');
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        console.log('🔑 Token (ilk 30 karakter):', token.substring(0, 30) + '...');
        
        const userId = extractUserIdFromToken(token);
        console.log('🔑 Token çözümlendi, userId:', userId);
        console.log('🔑 Token parçaları:', token.split('-'));
        
        if (!userId) {
            console.log('❌ Geçersiz token - userId çıkarılamadı');
            console.log('❌ Token formatı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        const { tarih, kilo, vucutYagOrani, kasKutlesi, kardiyoSuresi, notlar } = req.body;
        
        console.log('📋 Gelen veri:', { tarih, kilo, vucutYagOrani, kasKutlesi, kardiyoSuresi, notlar });
        
        if (!tarih) {
            console.log('❌ Tarih bilgisi yok');
            return res.status(400).json({ message: "Tarih bilgisi gerekli" });
        }
        
        // MySQL'e kaydet
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Veri kaydedilemiyor');
            console.log('⚠️ MySQL bağlantısı kurulmamış. Lütfen MySQL\'i başlatın veya sunucuyu yeniden başlatın.');
            return res.status(503).json({ 
                message: "MySQL bağlantısı yok. Veriler kaydedilemiyor. Lütfen MySQL'i başlatın veya sunucuyu yeniden başlatın.",
                error: "DATABASE_CONNECTION_ERROR"
            });
        }
        
        try {
            console.log('💾 Veritabanına kaydediliyor...');
            console.log('💾 SQL Parametreleri:', {
                userId,
                tarih,
                kilo: kilo || null,
                vucutYagOrani: vucutYagOrani || null,
                kasKutlesi: kasKutlesi || null,
                kardiyoSuresi: kardiyoSuresi || null,
                notlar: notlar || null
            });
            
            const [result] = await db.execute(
                `INSERT INTO performansTakibi (uyeId, tarih, kilo, vucutYagOrani, kasKutlesi, kardiyoSuresi, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [userId, tarih, kilo || null, vucutYagOrani || null, kasKutlesi || null, kardiyoSuresi || null, notlar || null]
            );
            
            console.log('✅ Performans takibi kaydedildi:', { 
                userId, 
                tarih,
                insertId: result.insertId 
            });
            
            res.json({ 
                message: "Performans takibi başarıyla kaydedildi",
                uyeId: userId,
                tarih,
                kilo,
                vucutYagOrani,
                kasKutlesi,
                kardiyoSuresi,
                notlar,
                id: result.insertId
            });
        } catch (sqlErr) {
            console.error('⚠️ MySQL performans takibi kaydetme hatası:', sqlErr);
            console.error('⚠️ SQL Hata detayı:', sqlErr.message);
            console.error('⚠️ SQL Hata kodu:', sqlErr.code);
            console.error('⚠️ SQL Hata SQL State:', sqlErr.sqlState);
            console.error('⚠️ SQL Hata stack:', sqlErr.stack);
            
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + sqlErr.message,
                code: sqlErr.code,
                sqlState: sqlErr.sqlState
            });
        }
    } catch (error) {
        console.error('💥 Performans takibi kaydetme hatası:', error);
        console.error('💥 Hata stack:', error.stack);
        console.error('💥 Hata tipi:', error.name);
        console.error('💥 Hata mesajı:', error.message);
        
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.toString()
        });
    }
});

// Beslenme Takibi endpoint'i - Middleware'lerden hemen sonra
app.post('/api/Beslenme', async (req, res) => {
    console.log('🔥🔥🔥 ROUTE ÇALIŞTI! POST /api/Beslenme 🔥🔥🔥');
    console.log('═══════════════════════════════════════════════════════');
    console.log('📥 POST /api/Beslenme - İSTEK ALINDI!');
    console.log('📋 Request URL:', req.url);
    console.log('📋 Request Method:', req.method);
    console.log('📋 Request Body:', JSON.stringify(req.body, null, 2));
    console.log('📋 Request Headers Authorization:', req.headers.authorization ? 'VAR' : 'YOK');
    console.log('═══════════════════════════════════════════════════════');
    
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı');
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        console.log('🔑 Token (ilk 30 karakter):', token.substring(0, 30) + '...');
        
        const userId = extractUserIdFromToken(token);
        console.log('🔑 Token çözümlendi, userId:', userId);
        console.log('🔑 Token parçaları:', token.split('-'));
        
        if (!userId) {
            console.log('❌ Geçersiz token - userId çıkarılamadı');
            console.log('❌ Token formatı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        const { tarih, ogun, yemekAdi, kalori, protein, karbonhidrat, yag, miktar, notlar } = req.body;
        
        console.log('📋 Gelen veri:', { tarih, ogun, yemekAdi, kalori, protein, karbonhidrat, yag, miktar, notlar });
        
        if (!tarih || !ogun || !yemekAdi) {
            console.log('❌ Eksik veri: tarih, öğün veya yemek adı yok');
            return res.status(400).json({ message: "Tarih, öğün ve yemek adı gerekli" });
        }
        
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Veri kaydedilemiyor');
            console.log('⚠️ MySQL bağlantısı kurulmamış. Lütfen MySQL\'i başlatın veya sunucuyu yeniden başlatın.');
            return res.status(503).json({ 
                message: "MySQL bağlantısı yok. Veriler kaydedilemiyor. Lütfen MySQL'i başlatın veya sunucuyu yeniden başlatın.",
                error: "DATABASE_CONNECTION_ERROR"
            });
        }
        
        try {
            console.log('💾 Veritabanına kaydediliyor...');
            console.log('💾 SQL Parametreleri:', {
                userId,
                tarih,
                ogun,
                yemekAdi,
                kalori: kalori || null,
                protein: protein || null,
                karbonhidrat: karbonhidrat || null,
                yag: yag || null,
                miktar: miktar || null,
                notlar: notlar || null
            });
            
            const [result] = await db.execute(
                `INSERT INTO beslenmeTakibi (uyeId, tarih, ogun, yemekAdi, kalori, protein, karbonhidrat, yag, miktar, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, tarih, ogun, yemekAdi, kalori || null, protein || null, karbonhidrat || null, yag || null, miktar || null, notlar || null]
            );
            
            console.log('✅ Beslenme kaydedildi:', { 
                userId, 
                tarih, 
                ogun, 
                yemekAdi,
                insertId: result.insertId 
            });
            
            res.json({ 
                message: "Beslenme kaydı başarıyla kaydedildi",
                uyeId: userId,
                tarih,
                ogun,
                yemekAdi,
                id: result.insertId
            });
        } catch (sqlErr) {
            console.error('⚠️ MySQL beslenme kaydetme hatası:', sqlErr);
            console.error('⚠️ SQL Hata detayı:', sqlErr.message);
            console.error('⚠️ SQL Hata kodu:', sqlErr.code);
            console.error('⚠️ SQL Hata SQL State:', sqlErr.sqlState);
            console.error('⚠️ SQL Hata stack:', sqlErr.stack);
            
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + sqlErr.message,
                code: sqlErr.code,
                sqlState: sqlErr.sqlState
            });
        }
    } catch (error) {
        console.error('💥 Beslenme kaydetme hatası:', error);
        console.error('💥 Hata stack:', error.stack);
        console.error('💥 Hata tipi:', error.name);
        console.error('💥 Hata mesajı:', error.message);
        
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.toString()
        });
    }
});

// Hedef Yönetimi endpoint'i - Middleware'lerden hemen sonra
app.post('/api/Hedef', async (req, res) => {
    console.log('🔥🔥🔥 ROUTE ÇALIŞTI! POST /api/Hedef 🔥🔥🔥');
    console.log('═══════════════════════════════════════════════════════');
    console.log('📥 POST /api/Hedef - İSTEK ALINDI!');
    console.log('📋 Request URL:', req.url);
    console.log('📋 Request Method:', req.method);
    console.log('📋 Request Body:', JSON.stringify(req.body, null, 2));
    console.log('📋 Request Headers Authorization:', req.headers.authorization ? 'VAR' : 'YOK');
    console.log('═══════════════════════════════════════════════════════');
    
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı');
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        console.log('🔑 Token (ilk 30 karakter):', token.substring(0, 30) + '...');
        
        const userId = extractUserIdFromToken(token);
        console.log('🔑 Token çözümlendi, userId:', userId);
        console.log('🔑 Token parçaları:', token.split('-'));
        
        if (!userId) {
            console.log('❌ Geçersiz token - userId çıkarılamadı');
            console.log('❌ Token formatı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        const { hedefAdi, hedefTuru, hedefDeger, mevcutDeger, baslangicTarihi, bitisTarihi, durum, notlar } = req.body;
        
        console.log('📋 Gelen veri:', { hedefAdi, hedefTuru, hedefDeger, mevcutDeger, baslangicTarihi, bitisTarihi, durum, notlar });
        
        if (!hedefAdi || !hedefTuru) {
            console.log('❌ Eksik veri: hedef adı veya türü yok');
            return res.status(400).json({ message: "Hedef adı ve türü gerekli" });
        }
        
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Veri kaydedilemiyor');
            console.log('⚠️ MySQL bağlantısı kurulmamış. Lütfen MySQL\'i başlatın veya sunucuyu yeniden başlatın.');
            return res.status(503).json({ 
                message: "MySQL bağlantısı yok. Veriler kaydedilemiyor. Lütfen MySQL'i başlatın veya sunucuyu yeniden başlatın.",
                error: "DATABASE_CONNECTION_ERROR"
            });
        }
        
        try {
            console.log('💾 Veritabanına kaydediliyor...');
            console.log('💾 SQL Parametreleri:', {
                userId,
                hedefAdi,
                hedefTuru,
                hedefDeger: hedefDeger || null,
                mevcutDeger: mevcutDeger || 0,
                baslangicTarihi: baslangicTarihi || null,
                bitisTarihi: bitisTarihi || null,
                durum: durum || 'Aktif',
                notlar: notlar || null
            });
            
            const [result] = await db.execute(
                `INSERT INTO hedefYonetimi (uyeId, hedefAdi, hedefTuru, hedefDeger, mevcutDeger, baslangicTarihi, bitisTarihi, durum, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, hedefAdi, hedefTuru, hedefDeger || null, mevcutDeger || 0, baslangicTarihi || null, bitisTarihi || null, durum || 'Aktif', notlar || null]
            );
            
            console.log('✅ Hedef kaydedildi:', { 
                userId, 
                hedefAdi, 
                hedefTuru,
                insertId: result.insertId 
            });
            
            res.json({ 
                message: "Hedef başarıyla kaydedildi",
                uyeId: userId,
                hedefAdi,
                hedefTuru,
                id: result.insertId
            });
        } catch (sqlErr) {
            console.error('⚠️ MySQL hedef kaydetme hatası:', sqlErr);
            console.error('⚠️ SQL Hata detayı:', sqlErr.message);
            console.error('⚠️ SQL Hata kodu:', sqlErr.code);
            console.error('⚠️ SQL Hata SQL State:', sqlErr.sqlState);
            console.error('⚠️ SQL Hata stack:', sqlErr.stack);
            
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + sqlErr.message,
                code: sqlErr.code,
                sqlState: sqlErr.sqlState
            });
        }
    } catch (error) {
        console.error('💥 Hedef kaydetme hatası:', error);
        console.error('💥 Hata stack:', error.stack);
        console.error('💥 Hata tipi:', error.name);
        console.error('💥 Hata mesajı:', error.message);
        
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.toString()
        });
    }
});

// Kayıt olan üyeleri saklamak için basit array (Backend'den yüklenecek)
let registeredMembers = [];

// Admin kayıt endpoint'i - GEÇİCİ OLARAK AÇILDI
const kayitliAdmin = [
    // ADMIN001 admin - Hemen giriş yapabilmek için
    {
        id: 125,
        ad: 'Admin',
        soyad: '001',
        email: 'admin001@sporsalonu.com',
        telefon: '05551111111',
        adminNumarasi: 'ADMIN001',
        sifre: '123456',
        kayitTarihi: new Date().toISOString(),
        sonGirisTarihi: null
    },
    // Test 2 admin
    {
        id: 124,
        ad: 'Test',
        soyad: '2',
        email: 'test2@sporsalonu.com',
        telefon: '05559876543',
        adminNumarasi: 'ADMINTEST2',
        sifre: '123456',
        kayitTarihi: new Date().toISOString(),
        sonGirisTarihi: null
    },
    // İstenen: ADMIN002 123456
    {
        id: 126,
        ad: 'Admin',
        soyad: '002',
        email: 'admin002@sporsalonu.com',
        telefon: '05552222222',
        adminNumarasi: 'ADMIN002',
        sifre: '123456',
        kayitTarihi: new Date().toISOString(),
        sonGirisTarihi: null
    }
]; // Geçici depolama

// Basit dosya tabanlı kalıcılık (DB yoksa)
const DATA_DIR = path.join(__dirname, 'data');
const ADMINS_FILE = path.join(DATA_DIR, 'admins.json');
const MEMBERS_FILE = path.join(DATA_DIR, 'members.json');

function ensureDataDir() {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        if (!fs.existsSync(ADMINS_FILE)) {
            fs.writeFileSync(ADMINS_FILE, '[]', 'utf8');
        }
        if (!fs.existsSync(MEMBERS_FILE)) {
            fs.writeFileSync(MEMBERS_FILE, '[]', 'utf8');
        }
    } catch (e) {
        console.log('⚠️ Veri klasörü oluşturulamadı:', e.message);
    }
}

function loadAdminsFromFile() {
    try {
        ensureDataDir();
        if (fs.existsSync(ADMINS_FILE)) {
            const raw = fs.readFileSync(ADMINS_FILE, 'utf8');
            const list = JSON.parse(raw);
            // Dosyada admin varsa, onları kullan
            if (list.length > 0) {
                kayitliAdmin.splice(0, kayitliAdmin.length, ...list);
                console.log(`📥 Dosyadan ${kayitliAdmin.length} admin yüklendi`);
            } else {
                // Dosya boşsa, default adminleri kaydet
                saveAdminsToFile();
                console.log(`📥 Varsayılan ${kayitliAdmin.length} admin hazır`);
            }
        } else {
            // Dosya yoksa, varsayılan adminleri kaydet
            saveAdminsToFile();
            console.log(`📥 Varsayılan ${kayitliAdmin.length} admin hazır`);
        }
    } catch (e) {
        console.log('⚠️ Adminleri dosyadan yüklerken hata:', e.message);
        // Hata durumunda varsayılan adminleri kaydet
        saveAdminsToFile();
    }
}

function saveAdminsToFile() {
    try {
        ensureDataDir();
        fs.writeFileSync(ADMINS_FILE, JSON.stringify(kayitliAdmin, null, 2), 'utf8');
        console.log('💾 Admin listesi dosyaya kaydedildi');
    } catch (e) {
        console.log('⚠️ Adminleri dosyaya kaydederken hata:', e.message);
    }
}

// Üyeleri dosyadan yükle
function loadMembersFromFile() {
    try {
        ensureDataDir();
        if (fs.existsSync(MEMBERS_FILE)) {
            const raw = fs.readFileSync(MEMBERS_FILE, 'utf8');
            const list = JSON.parse(raw);
            if (list.length > 0) {
                registeredMembers.splice(0, registeredMembers.length, ...list);
                console.log(`📥 Dosyadan ${registeredMembers.length} üye yüklendi`);
            }
        }
    } catch (e) {
        console.log('⚠️ Üye dosyası yüklenemedi:', e.message);
    }
}

// Üyeleri dosyaya kaydet
function saveMembersToFile() {
    try {
        ensureDataDir();
        fs.writeFileSync(MEMBERS_FILE, JSON.stringify(registeredMembers, null, 2), 'utf8');
        console.log('💾 Üyeler dosyaya kaydedildi');
    } catch (e) {
        console.log('⚠️ Üyeler dosyaya kaydedilemedi:', e.message);
    }
}

// Veritabanı bağlantısını başlat (SQL ÖNCELİKLİ - SQL'den veri çekilecek)
function initDatabase() {
    // Dosya tabanlı sistem kaldırıldı - Sadece MySQL kullanılıyor
    console.log('✅ Sadece MySQL kullanılıyor - Dosya tabanlı fallback yok');
    
    // MySQL bağlantısını otomatik dene - MySQL'den veri çekilecek
    console.log('🔍 MySQL bağlantısı deneniyor (MySQL ÖNCELİKLİ)...');
    initMySQL().catch(err => {
        console.log('⚠️ MySQL bağlantısı kurulamadı:', err.message);
    });
}

// MySQL BAĞLANTISI (TAMAMEN OPSİYONEL - LOCAL ÇALIŞMA İÇİN GEREKMEZ)
async function initMySQL() {
    try {
        const MYSQL_HOST = process.env.MYSQL_HOST || 'localhost';
        const MYSQL_USER = process.env.MYSQL_USER || 'root';
        const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || '';
        const MYSQL_DB = process.env.MYSQL_DATABASE || 'gymdb';

        // Sunucuya bağlan ve DB oluştur
        const serverConn = await mysql.createConnection({ host: MYSQL_HOST, user: MYSQL_USER, password: MYSQL_PASSWORD });
        await serverConn.execute(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_DB}\``);
        await serverConn.end();

        db = await mysql.createPool({
            host: MYSQL_HOST,
            user: MYSQL_USER,
            password: MYSQL_PASSWORD,
            database: MYSQL_DB,
            waitForConnections: true,
            connectionLimit: 5,
            queueLimit: 0
        });

        await ensureTables();
        await seedDefaultAdminsToSQL();
        console.log('✅ MySQL bağlantısı kuruldu ve tablolar hazır (OPSİYONEL)');
    } catch (error) {
        // Hata olsa bile devam et - dosya tabanlı sistem kullanılacak
        console.log('⚠️ MySQL bağlantısı kurulamadı (normal - local mod):', error.message);
        db = null; // db'yi null yap ki dosya tabanlı sistem kullanılsın
        throw error; // Hata fırlat ki catch bloğunda yakalansın
    }
}

// MSSQL kaldırıldı - Sadece MySQL kullanılıyor
async function ensureTables() {
    try {
        await db.execute(`CREATE TABLE IF NOT EXISTS admins (
            id BIGINT PRIMARY KEY,
            ad VARCHAR(100) NOT NULL,
            soyad VARCHAR(100) NOT NULL,
            email VARCHAR(200) NOT NULL,
            telefon VARCHAR(50) NOT NULL,
            adminNumarasi VARCHAR(100) NOT NULL UNIQUE,
            sifre VARCHAR(200) NOT NULL,
            kayitTarihi VARCHAR(50) NULL,
            sonGirisTarihi VARCHAR(50) NULL,
            durum VARCHAR(50) NULL
        )`);
    } catch (e) {
        console.log('⚠️ Admins tablosu oluşturma hatası:', e.message);
    }

    try {
        await db.execute(`CREATE TABLE IF NOT EXISTS members (
            id BIGINT PRIMARY KEY,
            ad VARCHAR(100),
            soyad VARCHAR(100),
            email VARCHAR(200),
            telefon VARCHAR(50),
            dogumTarihi VARCHAR(50),
            cinsiyet VARCHAR(50),
            adres TEXT,
            uyeNumarasi VARCHAR(100),
            sifre VARCHAR(200),
            kayitTarihi VARCHAR(50),
            aktif BOOLEAN DEFAULT TRUE,
            sonGirisTarihi VARCHAR(50),
            paket VARCHAR(50),
            paketBaslangicTarihi VARCHAR(50),
            paketBitisTarihi VARCHAR(50),
            sayac BIGINT DEFAULT 0
        )`);
    } catch (e) {
        console.log('⚠️ Members tablosu oluşturma hatası:', e.message);
    }
    
    // Sayac alanını ekle (eğer yoksa)
    try {
        const [columns] = await db.execute(`SHOW COLUMNS FROM members LIKE 'sayac'`);
        if (columns.length === 0) {
            await db.execute(`ALTER TABLE members ADD COLUMN sayac BIGINT DEFAULT 0`);
            console.log('✅ Sayac alanı eklendi');
        } else {
            console.log('✅ Sayac alanı zaten mevcut');
        }
    } catch (e) {
        console.log('⚠️ Sayac alanı kontrol hatası:', e.message);
    }

    // Performans takibi tablosu
    await db.execute(`CREATE TABLE IF NOT EXISTS performansTakibi (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        uyeId BIGINT NOT NULL,
        tarih VARCHAR(50) NOT NULL,
        kilo DECIMAL(10,2),
        vucutYagOrani DECIMAL(10,2),
        kasKutlesi DECIMAL(10,2),
        kardiyoSuresi INT,
        notlar TEXT,
        olusturmaTarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uyeId) REFERENCES members(id) ON DELETE CASCADE,
        INDEX idx_uyeId (uyeId),
        INDEX idx_tarih (tarih)
    )`);

    // Antrenman Yönetimi tablosu
    await db.execute(`CREATE TABLE IF NOT EXISTS antrenmanYonetimi (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        uyeId BIGINT NOT NULL,
        tarih VARCHAR(50) NOT NULL,
        antrenmanAdi VARCHAR(200) NOT NULL,
        antrenmanTuru VARCHAR(100),
        egzersizAdi VARCHAR(200),
        setSayisi INT,
        tekrarSayisi INT,
        agirlik DECIMAL(10,2),
        sure INT,
        notlar TEXT,
        olusturmaTarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uyeId) REFERENCES members(id) ON DELETE CASCADE,
        INDEX idx_uyeId (uyeId),
        INDEX idx_tarih (tarih)
    )`);

    // Beslenme Takibi tablosu
    await db.execute(`CREATE TABLE IF NOT EXISTS beslenmeTakibi (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        uyeId BIGINT NOT NULL,
        tarih VARCHAR(50) NOT NULL,
        ogun VARCHAR(50) NOT NULL,
        yemekAdi VARCHAR(200) NOT NULL,
        kalori DECIMAL(10,2),
        protein DECIMAL(10,2),
        karbonhidrat DECIMAL(10,2),
        yag DECIMAL(10,2),
        miktar VARCHAR(100),
        notlar TEXT,
        olusturmaTarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uyeId) REFERENCES members(id) ON DELETE CASCADE,
        INDEX idx_uyeId (uyeId),
        INDEX idx_tarih (tarih)
    )`);

    // Hedef Yönetimi tablosu
    await db.execute(`CREATE TABLE IF NOT EXISTS hedefYonetimi (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        uyeId BIGINT NOT NULL,
        hedefAdi VARCHAR(200) NOT NULL,
        hedefTuru VARCHAR(100) NOT NULL,
        hedefDeger DECIMAL(10,2),
        mevcutDeger DECIMAL(10,2) DEFAULT 0,
        baslangicTarihi VARCHAR(50),
        bitisTarihi VARCHAR(50),
        durum VARCHAR(50) DEFAULT 'Aktif',
        notlar TEXT,
        olusturmaTarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uyeId) REFERENCES members(id) ON DELETE CASCADE,
        INDEX idx_uyeId (uyeId),
        INDEX idx_durum (durum)
    )`);
}

async function seedDefaultAdminsToSQL() {
    if (!db) return;
    for (const a of kayitliAdmin) {
        await db.execute(
            `INSERT INTO admins (id, ad, soyad, email, telefon, adminNumarasi, sifre, kayitTarihi, sonGirisTarihi, durum)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE ad=VALUES(ad), soyad=VALUES(soyad), email=VALUES(email), telefon=VALUES(telefon), sifre=VALUES(sifre), sonGirisTarihi=VALUES(sonGirisTarihi), durum=VALUES(durum)`,
            [a.id, a.ad, a.soyad, a.email, a.telefon, a.adminNumarasi, a.sifre, a.kayitTarihi, a.sonGirisTarihi, a.durum || 'Aktif']
        );
    }
}

async function getMemberFromSQL(userId) {
    // SADECE MySQL'DEN BUL - Dosya tabanlı fallback yok
    if (!db) {
        console.log('⚠️ MySQL bağlantısı yok');
        return null;
    }
    
    try {
        // getMemberFromSQL - Sadece temel bilgileri çek
        const query = `SELECT id, ad, soyad, email, telefon, dogumTarihi, cinsiyet, adres, uyeNumarasi, sifre, kayitTarihi, aktif, sonGirisTarihi, paket, paketBaslangicTarihi, paketBitisTarihi, sayac FROM members WHERE id = ? OR uyeNumarasi = ? LIMIT 1`;
        
        const [rows] = await db.execute(query, [userId, userId]);
        if (rows && rows[0]) {
            const member = rows[0];
            // phone kolonu yok, telefon kullanılıyor
            console.log('✅ Üye MySQL\'den bulundu:', member.uyeNumarasi);
            return member;
        }
        console.log('⚠️ Üye MySQL\'de bulunamadı:', userId);
        return null;
    } catch (e) {
        console.log('⚠️ MySQL den üye alınamadı:', e.message);
        console.log('⚠️ Hata detayı:', e.stack);
        return null;
    }
}

// API Routes

// Ortak fonksiyonlar

// Token'dan üye ID'sini çıkar
function extractUserIdFromToken(token) {
    if (!token) return null;
    const tokenParts = token.split('-');
    // Token formatı: "uye-jwt-token-{userId}-{timestamp}"
    // Eski format: "uye-jwt-token-{timestamp}" (geriye dönük uyumluluk)
    if (tokenParts.length >= 4) {
        return tokenParts[tokenParts.length - 2]; // Yeni format: sondan bir önceki
    } else {
        return tokenParts[tokenParts.length - 1]; // Eski format: son
    }
}


// Admin giriş endpoint handler fonksiyonu
async function handleAdminGiris(req, res) {
    try {
        const { adminNumarasi, sifre } = req.body;
        
        console.log('🔍 Admin giriş denemesi:', { adminNumarasi, sifre: '***' });
        
        // MySQL bağlantısı kontrolü - Bağlantı yoksa giriş yapılamaz
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Giriş yapılamaz');
            return res.status(503).json({ 
                message: "MySQL veritabanı bağlantısı kurulamadı. Lütfen sistem yöneticisine başvurun." 
            });
        }
        
        // MySQL'den kontrol et
        let admin = null;
        try {
            const [rows] = await db.execute('SELECT * FROM admins WHERE adminNumarasi = ? AND sifre = ? LIMIT 1', [adminNumarasi, sifre]);
            if (rows && rows[0]) {
                admin = rows[0];
                console.log('✅ Admin MySQL\'den bulundu:', admin.ad, admin.soyad);
            }
        } catch (e) {
            console.log('⚠️ MySQL admin kontrol hatası:', e.message);
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + e.message 
            });
        }
        
        // Admin bulunamadı - Yanlış şifre veya kullanıcı adı
        if (!admin) {
            console.log('❌ Admin MySQL\'de bulunamadı - Yanlış şifre veya admin numarası:', adminNumarasi);
            return res.status(401).json({ 
                message: "Yanlış giriş yaptınız, tekrar deneyiniz." 
            });
        }
        
        // Giriş başarılı
        if (admin) {
            console.log('✅ Admin bulundu:', admin.ad, admin.soyad);
            admin.sonGirisTarihi = new Date().toISOString();
            saveAdminsToFile();
            // MySQL'de son giriş tarihini güncelle
            try {
                if (db) {
                    await db.execute('UPDATE admins SET sonGirisTarihi = ? WHERE id = ?', [admin.sonGirisTarihi, admin.id]);
                }
            } catch (e) {
                console.log('⚠️ MySQL son giriş güncelleme hatası:', e.message);
            }
            
            const response = {
                id: admin.id,
                ad: admin.ad,
                soyad: admin.soyad,
                email: admin.email,
                telefon: admin.telefon,
                adminNumarasi: admin.adminNumarasi,
                kayitTarihi: admin.kayitTarihi,
                sonGirisTarihi: admin.sonGirisTarihi,
                token: "admin-jwt-token-" + admin.id,
                message: "Giriş başarılı"
            };
            
            console.log('✅ Admin giriş başarılı, token oluşturuldu');
            res.json(response);
            return;
        }
    } catch (error) {
        console.error('💥 Admin giriş hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
}

// Admin giriş endpoint'leri - Hem küçük hem büyük harf desteği
app.post('/api/admin/giris', handleAdminGiris);
app.post('/api/Admin/giris', handleAdminGiris);

// Üye kayıt endpoint handler fonksiyonu
async function handleUyeKayit(req, res) {
    try {
        const { ad, soyad, email, telefon, sifre, cinsiyet, dogumTarihi, adres, uyelikTuru } = req.body;
        
        console.log('🔍 Üye kayıt isteği:', { ad, soyad, email, telefon, uyelikTuru });
        
        // Basit validasyon
        if (!ad || !soyad || !email || !telefon || !sifre) {
            return res.status(400).json({ message: "Gerekli alanlar eksik!" });
        }
        
        // Üyelik türü tamamen opsiyonel - 0, null, undefined veya geçersiz değerler için null yap
        let uyelikTuruValue = null;
        if (uyelikTuru !== undefined && uyelikTuru !== null && uyelikTuru !== 0 && uyelikTuru !== '0') {
            const uyelikTuruNum = parseInt(uyelikTuru);
            if ([1, 2, 3, 4].includes(uyelikTuruNum)) {
                uyelikTuruValue = uyelikTuruNum;
            }
        }
        
        // Üye kaydı
        const yeniUye = {
            id: Date.now(),
            ad: ad,
            soyad: soyad,
            email: email,
            telefon: telefon,
            sifre: sifre,
            cinsiyet: cinsiyet || 'Belirtilmemiş',
            dogumTarihi: dogumTarihi || null,
            adres: adres || '',
            uyeNumarasi: 'UYE' + String(Date.now()).slice(-6),
            uyelikTuru: uyelikTuruValue,
            kayitTarihi: new Date().toISOString(),
            sonGirisTarihi: null,
            durum: 'Aktif'
        };
        
        // Aynı üye numarası veya email varsa güncelle, yoksa ekle
        const mevcutUyeIndex = registeredMembers.findIndex(m => 
            m.uyeNumarasi === yeniUye.uyeNumarasi || m.email === yeniUye.email
        );
        
        if (mevcutUyeIndex !== -1) {
            // Mevcut üyeyi güncelle (ID'yi koru)
            yeniUye.id = registeredMembers[mevcutUyeIndex].id;
            registeredMembers[mevcutUyeIndex] = yeniUye;
            console.log('✅ Mevcut üye güncellendi:', yeniUye.ad, yeniUye.soyad);
        } else {
            // Yeni üye ekle
            registeredMembers.push(yeniUye);
            console.log('✅ Yeni üye kaydedildi:', yeniUye.ad, yeniUye.soyad);
        }
        
        // Dosyaya kaydet
        saveMembersToFile();
        
        // SQL'e kaydet
        try {
            if (db) {
                await db.execute(
                    `INSERT INTO members (id, ad, soyad, email, telefon, dogumTarihi, cinsiyet, adres, uyeNumarasi, sifre, kayitTarihi, aktif, sonGirisTarihi, paket, paketBaslangicTarihi, paketBitisTarihi)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE ad=VALUES(ad), soyad=VALUES(soyad), email=VALUES(email), telefon=VALUES(telefon), dogumTarihi=VALUES(dogumTarihi), cinsiyet=VALUES(cinsiyet), adres=VALUES(adres), sifre=VALUES(sifre), kayitTarihi=VALUES(kayitTarihi), aktif=VALUES(aktif), sonGirisTarihi=VALUES(sonGirisTarihi)`,
                    [
                        yeniUye.id, yeniUye.ad, yeniUye.soyad, yeniUye.email, yeniUye.telefon, 
                        yeniUye.dogumTarihi || null, yeniUye.cinsiyet || null, yeniUye.adres || null,
                        yeniUye.uyeNumarasi, yeniUye.sifre, yeniUye.kayitTarihi, 
                        yeniUye.aktif !== undefined ? yeniUye.aktif : true, yeniUye.sonGirisTarihi || null,
                        null, null, null
                    ]
                );
                console.log('✅ Üye MySQL\'e kaydedildi');
            }
        } catch (sqlErr) {
            console.log('⚠️ MySQL üye kaydetme hatası:', sqlErr.message);
        }
        
        console.log('📋 Toplam kayıtlı üye sayısı:', registeredMembers.length);
        
        res.status(201).json({
            message: "Üye kaydı başarılı!",
            uye: yeniUye
        });
    } catch (error) {
        console.error('💥 Üye kayıt hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
}

// Üye kayıt endpoint'leri - Hem küçük hem büyük harf desteği
app.post('/api/uye/kayit', handleUyeKayit);
app.post('/api/Uye/kayit', handleUyeKayit);

app.post('/api/admin/kayit', async (req, res) => {
    try {
        const { ad, soyad, email, telefon, sifre, adminNumarasi } = req.body;
        
        // Basit validasyon
        if (!ad || !soyad || !email || !telefon || !sifre || !adminNumarasi) {
            return res.status(400).json({ message: "Gerekli alanlar eksik!" });
        }
        
        // Admin kaydını kaydet
        const yeniAdmin = {
            id: Date.now(),
            ad: ad,
            soyad: soyad,
            email: email,
            telefon: telefon,
            sifre: sifre,
            adminNumarasi: adminNumarasi,
            kayitTarihi: new Date().toISOString(),
            sonGirisTarihi: null,
            durum: 'Aktif'
        };
        
        kayitliAdmin.push(yeniAdmin);
        // Dosyaya kaydet
        saveAdminsToFile();
        // SQL'e kaydet (opsiyonel)
        try {
            if (db) {
                await db.execute(
                    `INSERT INTO admins (id, ad, soyad, email, telefon, adminNumarasi, sifre, kayitTarihi, sonGirisTarihi, durum)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE ad=VALUES(ad), soyad=VALUES(soyad), email=VALUES(email), telefon=VALUES(telefon), sifre=VALUES(sifre), durum=VALUES(durum)`,
                    [yeniAdmin.id, yeniAdmin.ad, yeniAdmin.soyad, yeniAdmin.email, yeniAdmin.telefon, yeniAdmin.adminNumarasi, yeniAdmin.sifre, yeniAdmin.kayitTarihi, yeniAdmin.sonGirisTarihi, yeniAdmin.durum]
                );
            }
        } catch (sqlErr) {
            console.log('⚠️ Admin SQL kaydetme hatası:', sqlErr.message);
        }
        
        res.status(201).json({
            message: "Admin kaydı başarılı!",
            admin: yeniAdmin
        });
    } catch (error) {
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// RAW admin ekle (şifresiz hash, doğrudan SQL'e yaz)
app.post('/api/admin/ekle-raw', async (req, res) => {
    try {
        const { ad, soyad, email, telefon, adminNumarasi, sifre } = req.body;
        if (!ad || !soyad || !email || !telefon || !adminNumarasi || !sifre) {
            return res.status(400).json({ message: 'Gerekli alanlar eksik!' });
        }

        const yeniAdmin = {
            id: Date.now(),
            ad,
            soyad,
            email,
            telefon,
            adminNumarasi,
            sifre, // plaintext, istenildiği gibi hash'lenmiyor
            kayitTarihi: new Date().toISOString(),
            sonGirisTarihi: null,
            durum: 'Aktif'
        };

        // Bellek ve dosya
        const varMi = kayitliAdmin.find(a => a.adminNumarasi === adminNumarasi);
        if (varMi) {
            return res.status(409).json({ message: 'Bu admin numarası zaten kayıtlı' });
        }
        kayitliAdmin.push(yeniAdmin);
        saveAdminsToFile();

        // SQL
        try {
            if (db) {
                await db.execute(
                    `INSERT INTO admins (id, ad, soyad, email, telefon, adminNumarasi, sifre, kayitTarihi, sonGirisTarihi, durum)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [yeniAdmin.id, yeniAdmin.ad, yeniAdmin.soyad, yeniAdmin.email, yeniAdmin.telefon, yeniAdmin.adminNumarasi, yeniAdmin.sifre, yeniAdmin.kayitTarihi, yeniAdmin.sonGirisTarihi, yeniAdmin.durum]
                );
            }
        } catch (sqlErr) {
            console.log('⚠️ SQL kaydetme hatası (ekle-raw):', sqlErr.message);
        }

        res.status(201).json({ message: 'Admin eklendi (raw)', admin: yeniAdmin });
    } catch (e) {
        res.status(500).json({ message: 'Sunucu hatası', error: e.message });
    }
});

// Hızlı seed: ADMIN002'yi SQL ve dosyaya idempotent olarak yaz
app.post('/api/admin/seed-ADMIN002', async (req, res) => {
    try {
        const seed = {
            id: 126,
            ad: 'Admin',
            soyad: '002',
            email: 'admin002@sporsalonu.com',
            telefon: '05552222222',
            adminNumarasi: 'ADMIN002',
            sifre: '123456',
            kayitTarihi: new Date().toISOString(),
            sonGirisTarihi: null,
            durum: 'Aktif'
        };

        const exists = kayitliAdmin.find(a => a.adminNumarasi === seed.adminNumarasi);
        if (!exists) {
            kayitliAdmin.push(seed);
            saveAdminsToFile();
        }

        if (db) {
            await db.execute(
                `INSERT INTO admins (id, ad, soyad, email, telefon, adminNumarasi, sifre, kayitTarihi, sonGirisTarihi, durum)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE ad=VALUES(ad), soyad=VALUES(soyad), email=VALUES(email), telefon=VALUES(telefon), sifre=VALUES(sifre), durum=VALUES(durum)`,
                [seed.id, seed.ad, seed.soyad, seed.email, seed.telefon, seed.adminNumarasi, seed.sifre, seed.kayitTarihi, seed.sonGirisTarihi, seed.durum]
            );
        }

        res.json({ message: 'ADMIN002 seed tamam', admin: seed });
    } catch (e) {
        console.error('💥 ADMIN002 seed hatası:', e);
        res.status(500).json({ message: 'Seed hatası', error: e.message });
    }
});

// Üye giriş endpoint handler fonksiyonu
async function handleUyeGiris(req, res) {
    try {
        const { uyeNumarasi, sifre } = req.body;
        
        console.log('🔍 Üye giriş denemesi:', { uyeNumarasi, sifre: '***' });
        
        // Giriş bilgileri kontrolü
        if (!uyeNumarasi || !sifre) {
            console.log('❌ Giriş bilgileri eksik');
            return res.status(400).json({ 
                message: "Üye numarası ve şifre gereklidir." 
            });
        }
        
        // MySQL bağlantısı kontrolü - Bağlantı yoksa giriş yapılamaz
        if (!db) {
            console.log('❌ MySQL bağlantısı yok - Giriş yapılamaz');
            return res.status(503).json({ 
                message: "MySQL veritabanı bağlantısı kurulamadı. Lütfen sistem yöneticisine başvurun." 
            });
        }
        
        // MySQL'den kontrol et - SADECE GİRİŞ İÇİN GEREKLİ KOLONLAR
        let member = null;
        try {
            // Güvenli toUpperCase çağrısı
            const uyeNumarasiUpper = (uyeNumarasi && typeof uyeNumarasi === 'string') ? uyeNumarasi.toUpperCase() : uyeNumarasi;
            
            // Giriş için sadece gerekli kolonları seç
            const query = `SELECT id, ad, soyad, email, telefon, dogumTarihi, cinsiyet, adres, uyeNumarasi, sifre, kayitTarihi, aktif, sonGirisTarihi, paket, paketBaslangicTarihi, paketBitisTarihi, sayac FROM members WHERE (uyeNumarasi = ? OR uyeNumarasi = ?) AND sifre = ? LIMIT 1`;
            
            const [rows] = await db.execute(query, [uyeNumarasi, uyeNumarasiUpper, sifre]);
            if (rows && rows[0]) {
                member = rows[0];
                console.log('✅ Üye MySQL\'den bulundu:', member.ad, member.soyad);
            }
        } catch (e) {
            console.error('⚠️ MySQL üye kontrol hatası:', e);
            console.error('⚠️ Hata detayı:', e.stack);
            console.error('⚠️ Hata mesajı:', e.message);
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + (e.message || "Bilinmeyen hata"),
                error: e.message
            });
        }
        
        // Üye bulunamadı - Yanlış şifre veya üye numarası
        if (!member) {
            console.log('❌ Üye MySQL\'de bulunamadı - Yanlış şifre veya üye numarası:', uyeNumarasi);
            return res.status(401).json({ 
                message: "Yanlış giriş yaptınız, tekrar deneyiniz." 
            });
        }
        
        // Giriş başarılı
        if (member) {
            console.log('✅ Üye bulundu:', member.ad, member.soyad, 'ID:', member.id);
            
            // Son giriş tarihini güncelle
            const sonGirisTarihi = new Date().toISOString();
            member.sonGirisTarihi = sonGirisTarihi;
            
            // MySQL'de son giriş tarihini güncelle
            try {
                if (db) {
                    await db.execute('UPDATE members SET sonGirisTarihi = ? WHERE id = ?', [sonGirisTarihi, member.id]);
                }
            } catch (e) {
                console.log('⚠️ MySQL son giriş güncelleme hatası:', e.message);
            }
            
            // Dosyaya da kaydet (senkronizasyon için)
            const memberIndex = registeredMembers.findIndex(m => m.id === member.id || m.uyeNumarasi === member.uyeNumarasi);
            if (memberIndex !== -1) {
                registeredMembers[memberIndex] = member;
            } else {
                registeredMembers.push(member);
            }
            saveMembersToFile();
            
            const response = {
                id: member.id,
                ad: member.ad,
                soyad: member.soyad,
                email: member.email,
                telefon: member.telefon || member.phone,
                dogumTarihi: member.dogumTarihi,
                cinsiyet: member.cinsiyet,
                adres: member.adres,
                uyeNumarasi: member.uyeNumarasi,
                kayitTarihi: member.kayitTarihi,
                sonGirisTarihi: sonGirisTarihi,
                token: "uye-jwt-token-" + member.id + "-" + Date.now(),
                message: "Giriş başarılı"
            };
            
            console.log('✅ Giriş başarılı, token oluşturuldu:', response.token.substring(0, 20) + '...');
            res.json(response);
            return;
        }
    } catch (error) {
        console.error('💥 Üye giriş hatası:', error);
        console.error('💥 Hata detayı:', error.stack);
        console.error('💥 Hata tipi:', error.name);
        console.error('💥 Hata mesajı:', error.message);
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
}

// Üye giriş endpoint'leri - Hem küçük hem büyük harf desteği
app.post('/api/uye/giris', handleUyeGiris);
app.post('/api/Uye/giris', handleUyeGiris);

// Yardımcı: Tüm üyeleri kaynaklardan birleştir (ÖNCELİK SQL'DE)
async function getAllMembersCombined() {
    const list = [];
    // Yardımcı: farklı şema/kaynaklardan gelen üyeleri tek formata çevir
    const normalize = (m) => {
        if (!m) return null;
        
        // MySQL'den gelen veriyi normalize et (hem camelCase hem PascalCase desteği)
        const n = {
            id: m.id || m.Id || m.ID || m.uyeId || m.UyeId || Date.now(),
            ad: m.ad || m.Ad || m.AD || m.firstName || '',
            soyad: m.soyad || m.Soyad || m.SOYAD || m.lastName || '',
            email: m.email || m.Email || m.EMAIL || '',
            telefon: m.telefon || m.Telefon || m.TELEFON || m.phone || m.Phone || '',
            uyeNumarasi: m.uyeNumarasi || m.UyeNumarasi || m.UYENUMARASI || m.member_number || m.memberNumber || '',
            kayitTarihi: m.kayitTarihi || m.KayitTarihi || m.KAYITTARIHI || null,
            sonGirisTarihi: m.sonGirisTarihi || m.SonGirisTarihi || m.SONGIRISTARIHI || null,
            cinsiyet: m.cinsiyet || m.Cinsiyet || m.CINSIYET || null,
            dogumTarihi: m.dogumTarihi || m.DogumTarihi || m.DOGUMTARIHI || null,
            adres: m.adres || m.Adres || m.ADRES || null,
            aktif: m.aktif !== undefined ? m.aktif : (m.Aktif !== undefined ? m.Aktif : (m.AKTIF !== undefined ? m.AKTIF : true)),
            paket: m.paket || m.Paket || m.PAKET || null,
            paketBaslangicTarihi: m.paketBaslangicTarihi || m.PaketBaslangicTarihi || m.PAKETBASLANGICTARIHI || null,
            paketBitisTarihi: m.paketBitisTarihi || m.PaketBitisTarihi || m.PAKETBITISTARIHI || null,
            sayac: m.sayac || m.Sayac || m.SAYAC || 0
        };
        
        // Boş string'leri null'a çevir
        if (n.ad === '') n.ad = null;
        if (n.soyad === '') n.soyad = null;
        if (n.email === '') n.email = null;
        if (n.telefon === '') n.telefon = null;
        if (n.uyeNumarasi === '') n.uyeNumarasi = null;
        
        return n;
    };
    
    // ÖNCE MySQL'DEN ÇEK (MySQL ÖNCELİKLİ)
    // MySQL
    try {
        if (db) {
            // getAllMembersCombined - Sadece temel bilgileri çek
            const query = `SELECT id, ad, soyad, email, telefon, dogumTarihi, cinsiyet, adres, uyeNumarasi, sifre, kayitTarihi, aktif, sonGirisTarihi, paket, paketBaslangicTarihi, paketBitisTarihi, sayac FROM members ORDER BY id DESC`;
            
            const [rows] = await db.query(query);
            if (Array.isArray(rows) && rows.length > 0) {
                for (const m of rows) {
                    const normalized = normalize(m);
                    if (normalized) list.push(normalized);
                }
                console.log(`✅ ${list.length} üye MySQL'den yüklendi (MySQL ÖNCELİKLİ)`);
                // MySQL'den veri geldiyse, dosya tabanlı sistemi atla (MySQL öncelikli)
                return list;
            }
        }
    } catch (e) {
        console.log('⚠️ MySQL üyeleri alınamadı:', e.message);
    }
    
    // SADECE MySQL'DEN - Dosya tabanlı fallback yok
    if (list.length === 0) {
        console.log('⚠️ MySQL\'de üye bulunamadı - Sadece MySQL kullanılıyor');
    }
    
    // Basit benzersizleştirme (id veya uyeNumarasi)
    const seen = new Set();
    const unique = [];
    for (const m of list) {
        const key = (m.id ? String(m.id) : '') + '|' + (m.uyeNumarasi || '');
        if (key && !seen.has(key)) {
            seen.add(key);
            unique.push(m);
        }
    }
    
    return unique;
}

// Tüm üyeleri getir endpoint'i (küçük harf)
app.get('/api/uye', async (req, res) => {
    try {
        console.log('🔍 Tüm üyeler getiriliyor...');
        console.log('🔍 MySQL bağlantısı:', db ? 'Var' : 'Yok');
        
        const members = await getAllMembersCombined();
        console.log(`✅ ${members.length} üye bulundu`);
        
        if (members.length > 0) {
            console.log('✅ İlk üye örneği:', {
                id: members[0].id,
                ad: members[0].ad,
                soyad: members[0].soyad,
                email: members[0].email,
                telefon: members[0].telefon,
                uyeNumarasi: members[0].uyeNumarasi
            });
        } else {
            console.log('⚠️ Üye listesi boş! MySQL\'de üye var mı kontrol ediliyor...');
            if (db) {
                try {
                    const [countRows] = await db.execute('SELECT COUNT(*) as count FROM members');
                    const count = countRows[0]?.count || 0;
                    console.log(`🔍 MySQL'de toplam ${count} üye kaydı var`);
                } catch (e) {
                    console.log('⚠️ MySQL üye sayısı kontrol hatası:', e.message);
                }
            }
        }
        
        res.json(members);
    } catch (error) {
        console.error('💥 Üye listesi hatası:', error);
        console.error('💥 Hata detayı:', error.stack);
        res.status(500).json({ message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata") });
    }
});

// Admin panel endpoint handler fonksiyonu
async function handleAdminPanel(req, res) {
    try {
        console.log('🔍 Admin panel isteği alındı');
        
        // Token kontrolü (basit)
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı');
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        // Token'dan admin bilgisini al
        const token = authHeader.split(' ')[1];
        console.log('🔍 Token alındı:', token.substring(0, 20) + '...');
        
        // Token'dan admin ID'sini çıkarmaya çalış (basit token formatı: "admin-jwt-token-{id}")
        const tokenParts = token.split('-');
        const adminId = tokenParts[tokenParts.length - 1];
        console.log('🔍 Admin ID (token\'dan):', adminId);
        console.log('🔍 Token tam:', token);
        console.log('🔍 Token parçaları:', tokenParts);
        
        // Admin ID'yi hem string hem integer olarak dene
        const adminIdInt = parseInt(adminId);
        const adminIdStr = String(adminId);
        console.log('🔍 Admin ID (int):', adminIdInt, 'Admin ID (str):', adminIdStr);
        
        let adminData = null;
        
        // ÖNCE MySQL'DEN ÇEK (MySQL ÖNCELİKLİ)
        if (db) {
            try {
                console.log('🔍 MySQL\'den admin bilgisi çekiliyor...');
                // Hem string hem integer ID ile dene
                const [rows] = await db.execute('SELECT * FROM admins WHERE id = ? OR id = ? LIMIT 1', [adminIdInt, adminIdStr]);
                if (rows && rows.length > 0) {
                    const admin = rows[0];
                    // MySQL'den gelen veriyi normalize et (hem camelCase hem PascalCase desteği)
                    adminData = {
                        id: admin.id || admin.Id || admin.ID,
                        ad: admin.ad || admin.Ad || admin.AD,
                        soyad: admin.soyad || admin.Soyad || admin.SOYAD,
                        email: admin.email || admin.Email || admin.EMAIL,
                        telefon: admin.telefon || admin.Telefon || admin.TELEFON,
                        adminNumarasi: admin.adminNumarasi || admin.AdminNumarasi || admin.ADMINNUMARASI,
                        kayitTarihi: admin.kayitTarihi || admin.KayitTarihi || admin.KAYITTARIHI,
                        sonGirisTarihi: admin.sonGirisTarihi || admin.SonGirisTarihi || admin.SONGIRISTARIHI || new Date().toISOString()
                    };
                    
                    // Son giriş tarihini güncelle
                    const sonGirisTarihi = new Date().toISOString();
                    const updateId = admin.id || admin.Id || admin.ID;
                    await db.execute('UPDATE admins SET sonGirisTarihi = ? WHERE id = ?', [sonGirisTarihi, updateId]);
                    adminData.sonGirisTarihi = sonGirisTarihi;
                    
                    console.log('✅ Admin MySQL\'den bulundu:', adminData.ad, adminData.soyad);
                } else {
                    console.log('⚠️ Admin MySQL\'de bulunamadı, bellek array\'inden kontrol ediliyor...');
                }
            } catch (sqlErr) {
                console.error('⚠️ MySQL admin sorgu hatası:', sqlErr.message);
                // Hata olsa bile devam et, bellek array'inden dene
            }
        }
        
        // MySQL'de bulunamadıysa bellek array'inden dene
        if (!adminData) {
            console.log('🔍 Bellek array\'inden admin aranıyor...');
            // Hem string hem integer ID ile dene
            const admin = kayitliAdmin.find(a => 
                a.id.toString() === adminIdStr || 
                a.id.toString() === adminId || 
                a.id === adminIdInt ||
                a.id === parseInt(adminId)
            );
            
            if (admin) {
                // Bellek array'inden gelen veriyi normalize et
                adminData = {
                    id: admin.id || admin.Id || admin.ID,
                    ad: admin.ad || admin.Ad || admin.AD,
                    soyad: admin.soyad || admin.Soyad || admin.SOYAD,
                    email: admin.email || admin.Email || admin.EMAIL,
                    telefon: admin.telefon || admin.Telefon || admin.TELEFON,
                    adminNumarasi: admin.adminNumarasi || admin.AdminNumarasi || admin.ADMINNUMARASI,
                    kayitTarihi: admin.kayitTarihi || admin.KayitTarihi || admin.KAYITTARIHI,
                    sonGirisTarihi: admin.sonGirisTarihi || admin.SonGirisTarihi || admin.SONGIRISTARIHI || new Date().toISOString()
                };
                
                // Son giriş tarihini güncelle
                admin.sonGirisTarihi = new Date().toISOString();
                adminData.sonGirisTarihi = admin.sonGirisTarihi;
                
                // MySQL'e de kaydet (eğer varsa)
                if (db) {
                    try {
                        await db.execute('UPDATE admins SET sonGirisTarihi = ? WHERE id = ?', [adminData.sonGirisTarihi, admin.id]);
                    } catch (e) {
                        console.log('⚠️ MySQL son giriş güncelleme hatası:', e.message);
                    }
                }
                
                console.log('✅ Admin bellek array\'inden bulundu:', adminData.ad, adminData.soyad);
            } else {
                console.log('❌ Admin hiçbir yerde bulunamadı - ID:', adminId);
                console.log('🔍 Mevcut adminler:', kayitliAdmin.map(a => ({ id: a.id, adminNumarasi: a.adminNumarasi })));
            }
        }
        
        // İstatistikleri topla (üyeler birleşik kaynaklardan)
        let uyeSayisi = 0;
        let adminSayisi = 0;
        
        try {
            const combined = await getAllMembersCombined();
            uyeSayisi = Array.isArray(combined) ? combined.length : 0;
        } catch (e) {
            uyeSayisi = registeredMembers.length || 0;
        }
        
        // Admin sayısını hesapla
        if (db) {
            try {
                const [adminRows] = await db.execute('SELECT COUNT(*) as count FROM admins');
                adminSayisi = adminRows[0]?.count || kayitliAdmin.length || 0;
            } catch (e) {
                adminSayisi = kayitliAdmin.length || 0;
            }
        } else {
            adminSayisi = kayitliAdmin.length || 0;
        }
        
        const stats = {
            adminSayisi,
            uyeSayisi,
            sporcuSayisi: 0
        };
        
        // Admin bulunamadıysa hata döndür
        if (!adminData) {
            console.error('❌ Admin bilgisi bulunamadı - Token ID:', adminId);
            return res.status(404).json({ 
                message: "Admin bilgisi bulunamadı. Lütfen tekrar giriş yapın.",
                admin: null,
                istatistikler: stats
            });
        }
        
        console.log('✅ Admin panel verisi hazır:', {
            admin: adminData.adminNumarasi,
            stats: stats
        });
        
        res.json({
            admin: adminData,
            istatistikler: stats,
            message: "Admin paneline hoş geldiniz!"
        });
    } catch (error) {
        console.error('💥 Admin panel API hatası:', error);
        console.error('💥 Hata detayı:', error.stack);
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata"),
            error: error.message
        });
    }
}

// Admin panel endpoint'leri - Hem küçük hem büyük harf desteği
app.get('/api/admin/panel', handleAdminPanel);
app.get('/api/Admin/panel', handleAdminPanel);

// (Opsiyonel) Tüm adminleri getir - kontrol amaçlı
app.get('/api/admin', async (req, res) => {
    try {
        let list = [];
        try {
            if (db) {
                const [rows] = await db.query('SELECT * FROM admins');
                if (Array.isArray(rows)) list = rows;
            }
        } catch {}
        res.json(list);
    } catch (e) {
        res.status(500).json({ message: 'Sunucu hatası' });
    }
});

// DB durum kontrolü
app.get('/api/admin/db-status', async (req, res) => {
    try {
        if (!db) {
            return res.status(200).json({ connected: false, reason: 'db-not-initialized' });
        }
        const [rows] = await db.query('SELECT 1 AS ok');
        res.json({ connected: true, ok: rows && rows[0] && rows[0].ok === 1 });
    } catch (e) {
        res.status(200).json({ connected: false, error: e.message });
    }
});

// Paket seçimi endpoint'i
app.post('/api/Uye/paket', async (req, res) => {
    try {
        // Token kontrolü
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        const { gun, fiyat, uyelikUcreti, ucret, uyelikTuru } = req.body;
        
        if (!gun || !fiyat) {
            return res.status(400).json({ message: "Gün ve fiyat bilgisi gerekli" });
        }
        
        // MySQL bağlantısı kontrolü
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        // Üye bilgisini bul
        let member = await getMemberFromSQL(userId);
        
        if (!member) {
            return res.status(404).json({ message: "Üye bulunamadı" });
        }
        
        // Eğer daha önce paket seçilmişse kontrol et
        if (member.paket && member.paketBitisTarihi) {
            const bitisTarihi = new Date(member.paketBitisTarihi);
            const simdi = new Date();
            
            // Eğer paket süresi dolmadıysa, sadece üst paket seçilebilir
            if (bitisTarihi > simdi) {
                const mevcutGun = parseInt(member.paket) || 0;
                const yeniGun = parseInt(gun);
                
                // Yeni paket, mevcut paketten küçük veya eşitse engelle
                if (yeniGun <= mevcutGun) {
                    return res.status(400).json({ 
                        message: `Daha önce ${mevcutGun} günlük paketi seçtiniz. Alt paketlere geçiş yapamazsınız! Sadece üst paket seçebilirsiniz.` 
                    });
                }
            }
        }
        
        // Paket tarihlerini hesapla
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + parseInt(gun));
        
        // Sayacı hesapla (paket bitiş tarihinden şu anki tarihe kadar kalan süre - saniye cinsinden)
        const now = new Date();
        const kalanSaniye = Math.max(0, Math.floor((endDate - now) / 1000));
        
        // MySQL'e kaydet
        try {
            await db.execute(
                `UPDATE members SET 
                    paket = ?, paketBaslangicTarihi = ?, paketBitisTarihi = ?, sayac = ?
                 WHERE id = ?`,
                [gun.toString(), startDate.toISOString(), endDate.toISOString(), kalanSaniye, member.id]
            );
            
            console.log('✅ Paket bilgileri MySQL\'e kaydedildi:', {
                uyeId: member.id,
                paket: gun,
                paketBaslangicTarihi: startDate.toISOString(),
                paketBitisTarihi: endDate.toISOString(),
                sayac: kalanSaniye
            });
        } catch (e) {
            console.log('⚠️ MySQL paket güncelleme hatası:', e.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + e.message });
        }
        
        res.json({
            message: "Paket başarıyla kaydedildi",
            paket: gun,
            paketBaslangicTarihi: startDate.toISOString(),
            paketBitisTarihi: endDate.toISOString()
        });
    } catch (error) {
        console.error('💥 Paket kayıt hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Paket bilgisi getir endpoint'i
app.get('/api/Uye/paket', async (req, res) => {
    try {
        // Token kontrolü
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        // MySQL bağlantısı kontrolü
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        // Üye bilgisini bul
        try {
            const query = `SELECT paket, paketBaslangicTarihi, paketBitisTarihi FROM members WHERE id = ? OR uyeNumarasi = ? LIMIT 1`;
            
            const [rows] = await db.execute(query, [userId, userId]);
            
            if (rows && rows[0]) {
                const member = rows[0];
                return res.json({
                    paket: member.paket || null,
                    paketBaslangicTarihi: member.paketBaslangicTarihi || null,
                    paketBitisTarihi: member.paketBitisTarihi || null
                });
            }
        } catch (sqlError) {
            console.error('💥 Paket bilgisi SQL sorgu hatası:', sqlError);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlError.message });
        }
        
        return res.status(404).json({ message: "Üye bulunamadı" });
    } catch (error) {
        console.error('💥 Paket bilgisi getirme hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Üye panel endpoint'leri - Hem küçük hem büyük harf
app.get('/api/uye/panel', async (req, res) => {
    try {
        // Token kontrolü (basit)
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı veya geçersiz format');
            return res.status(401).json({ message: "Token gerekli. Lütfen tekrar giriş yapın." });
        }
        
        // Token'dan üye ID'sini çıkarmaya çalış
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            console.log('❌ Token\'dan userId çıkarılamadı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        console.log('🔍 Üye panel isteği - UserId:', userId);
        
        // MySQL bağlantısı kontrolü
        if (!db) {
            console.log('❌ MySQL bağlantısı yok');
            return res.status(503).json({ 
                message: "Veritabanı bağlantısı kurulamadı. Lütfen sistem yöneticisine başvurun." 
            });
        }
        
        // Üye bilgisini bul - ÖNCE SQL'DEN
        let member = null;
        try {
            member = await getMemberFromSQL(userId);
        } catch (sqlError) {
            console.error('💥 MySQL üye sorgu hatası:', sqlError);
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + (sqlError.message || "Bilinmeyen hata") 
            });
        }
        
        // SADECE MySQL'DEN - Dosya tabanlı fallback yok
        
        if (member) {
            // SQL'den gelen veriyi normalize et
            const normalizedMember = {
                id: member.id || member.Id,
                ad: member.ad || member.Ad,
                soyad: member.soyad || member.Soyad,
                email: member.email || member.Email,
                telefon: member.telefon || member.Telefon || member.phone || member.Phone,
                dogumTarihi: member.dogumTarihi || member.DogumTarihi,
                cinsiyet: member.cinsiyet || member.Cinsiyet,
                adres: member.adres || member.Adres,
                uyeNumarasi: member.uyeNumarasi || member.UyeNumarasi,
                kayitTarihi: member.kayitTarihi || member.KayitTarihi,
                sonGirisTarihi: member.sonGirisTarihi || member.SonGirisTarihi,
                aktif: member.aktif !== undefined ? member.aktif : (member.Aktif !== undefined ? member.Aktif : true),
                paket: member.paket || null,
                paketBaslangicTarihi: member.paketBaslangicTarihi || null,
                paketBitisTarihi: member.paketBitisTarihi || null,
                sayac: member.sayac || 0
            };
            
            console.log('✅ Üye bilgileri başarıyla döndürüldü:', normalizedMember.uyeNumarasi);
            
            res.json({
                uye: {
                    ...normalizedMember,
                    acilDurumIletisim: normalizedMember.telefon
                },
                message: "Üye paneline hoş geldiniz!"
            });
        } else {
            console.log('❌ Üye bulunamadı - UserId:', userId);
            return res.status(404).json({ 
                message: "Üye bulunamadı. Lütfen tekrar giriş yapın." 
            });
        }
    } catch (error) {
        console.error('💥 Üye panel endpoint hatası:', error);
        console.error('💥 Hata detayı:', error.stack);
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata") 
        });
    }
});

// Üye panel endpoint'i - Büyük harf versiyonu
app.get('/api/Uye/panel', async (req, res) => {
    try {
        // Token kontrolü (basit)
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('❌ Token bulunamadı veya geçersiz format');
            return res.status(401).json({ message: "Token gerekli. Lütfen tekrar giriş yapın." });
        }
        
        // Token'dan üye ID'sini çıkarmaya çalış
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            console.log('❌ Token\'dan userId çıkarılamadı:', token);
            return res.status(401).json({ message: "Geçersiz token. Lütfen tekrar giriş yapın." });
        }
        
        console.log('🔍 Üye panel isteği - UserId:', userId);
        
        // MySQL bağlantısı kontrolü
        if (!db) {
            console.log('❌ MySQL bağlantısı yok');
            return res.status(503).json({ 
                message: "Veritabanı bağlantısı kurulamadı. Lütfen sistem yöneticisine başvurun." 
            });
        }
        
        // Üye bilgisini bul - ÖNCE SQL'DEN
        let member = null;
        try {
            member = await getMemberFromSQL(userId);
        } catch (sqlError) {
            console.error('💥 MySQL üye sorgu hatası:', sqlError);
            return res.status(500).json({ 
                message: "Veritabanı hatası: " + (sqlError.message || "Bilinmeyen hata") 
            });
        }
        
        // SADECE MySQL'DEN - Dosya tabanlı fallback yok
        
        if (member) {
            // SQL'den gelen veriyi normalize et
            const normalizedMember = {
                id: member.id || member.Id,
                ad: member.ad || member.Ad,
                soyad: member.soyad || member.Soyad,
                email: member.email || member.Email,
                telefon: member.telefon || member.Telefon || member.phone || member.Phone,
                dogumTarihi: member.dogumTarihi || member.DogumTarihi,
                cinsiyet: member.cinsiyet || member.Cinsiyet,
                adres: member.adres || member.Adres,
                uyeNumarasi: member.uyeNumarasi || member.UyeNumarasi,
                kayitTarihi: member.kayitTarihi || member.KayitTarihi,
                sonGirisTarihi: member.sonGirisTarihi || member.SonGirisTarihi,
                aktif: member.aktif !== undefined ? member.aktif : (member.Aktif !== undefined ? member.Aktif : true),
                paket: member.paket || null,
                paketBaslangicTarihi: member.paketBaslangicTarihi || null,
                paketBitisTarihi: member.paketBitisTarihi || null,
                sayac: member.sayac || 0
            };
            
            console.log('✅ Üye bilgileri başarıyla döndürüldü:', normalizedMember.uyeNumarasi);
            
            res.json({
                uye: {
                    ...normalizedMember,
                    acilDurumIletisim: normalizedMember.telefon
                },
                message: "Üye paneline hoş geldiniz!"
            });
        } else {
            console.log('❌ Üye bulunamadı - UserId:', userId);
            return res.status(404).json({ 
                message: "Üye bulunamadı. Lütfen tekrar giriş yapın." 
            });
        }
    } catch (error) {
        console.error('💥 Üye panel endpoint hatası:', error);
        console.error('💥 Hata detayı:', error.stack);
        res.status(500).json({ 
            message: "Sunucu hatası: " + (error.message || "Bilinmeyen hata") 
        });
    }
});

// Eski endpoint'ler - Kullanılmıyor (geriye dönük uyumluluk için bırakıldı)
// Bu endpoint'ler frontend tarafından kullanılmıyor, sadece eski sistemlerle uyumluluk için
// İleride kaldırılabilir

// Tüm üyeleri getir (eski endpoint - /api/uye kullanılıyor)
app.get('/api/members', (req, res) => {
    try {
        res.json(registeredMembers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// İstatistikleri getir
app.get('/api/stats', (req, res) => {
    try {
        const now = new Date();
        // Kapsamlı listeyi asenkron toplayıp senkron cevap veremeyiz, bu endpoint sync tanımlı.
        // Basit çözüm: sadece bellek + varsayılan değerler; admin panel zaten /api/uye ile gerçek sayıyı güncelleyecek.
        const activeMembers = registeredMembers.filter(m => {
            const bitis = m.uyelikBitis || m.uyelikBitisTarihi || m.PaketBitisTarihi;
            return bitis && new Date(bitis) > now;
        });
        res.json({ totalMembers: registeredMembers.length, activeMembers: activeMembers.length, currentlyIn: 0, todayVisits: 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bu route yukarıda (middleware'lerden hemen sonra) tanımlı - duplicate silindi

// Bu route yukarıda tanımlı - duplicate silindi

app.get('/api/Antrenman/Panel', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            const [rows] = await db.execute(
                `SELECT * FROM antrenmanYonetimi WHERE uyeId = ? ORDER BY tarih DESC, olusturmaTarihi DESC`,
                [userId]
            );
            
            // Verileri normalize et (hem camelCase hem PascalCase desteği)
            const normalizedRows = (rows || []).map(row => ({
                id: row.id || row.Id || row.ID,
                uyeId: row.uyeId || row.UyeId || row.UYEID,
                tarih: row.tarih || row.Tarih || row.TARIH,
                antrenmanAdi: row.antrenmanAdi || row.AntrenmanAdi || row.ANTRENMANADI,
                antrenmanTuru: row.antrenmanTuru || row.AntrenmanTuru || row.ANTRENMANTURU,
                egzersizAdi: row.egzersizAdi || row.EgzersizAdi || row.EGZERSIZADI,
                setSayisi: row.setSayisi || row.SetSayisi || row.SETSAYISI,
                tekrarSayisi: row.tekrarSayisi || row.TekrarSayisi || row.TEKRARSAYISI,
                agirlik: row.agirlik || row.Agirlik || row.AGIRLIK,
                sure: row.sure || row.Sure || row.SURE,
                notlar: row.notlar || row.Notlar || row.NOTLAR
            }));
            
            console.log(`✅ ${normalizedRows.length} antrenman kaydı bulundu (Üye ID: ${userId})`);
            res.json(normalizedRows);
        } catch (sqlErr) {
            console.log('⚠️ MySQL antrenman listesi hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Antrenman listesi hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Bu route yukarıda (middleware'lerden hemen sonra) tanımlı - duplicate silindi
// Eski Beslenme Takibi endpoint'i
app.post('/api/BeslenmeTakibi-OLD', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        const { tarih, ogun, yemekAdi, kalori, protein, karbonhidrat, yag, miktar, notlar } = req.body;
        
        if (!tarih || !ogun || !yemekAdi) {
            return res.status(400).json({ message: "Tarih, öğün ve yemek adı gerekli" });
        }
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            await db.execute(
                `INSERT INTO beslenmeTakibi (uyeId, tarih, ogun, yemekAdi, kalori, protein, karbonhidrat, yag, miktar, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, tarih, ogun, yemekAdi, kalori || null, protein || null, karbonhidrat || null, yag || null, miktar || null, notlar || null]
            );
            
            console.log('✅ Beslenme kaydedildi:', { userId, tarih, ogun, yemekAdi });
            
            res.json({ 
                message: "Beslenme kaydı başarıyla kaydedildi",
                uyeId: userId,
                tarih,
                ogun,
                yemekAdi
            });
        } catch (sqlErr) {
            console.log('⚠️ MySQL beslenme kaydetme hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Beslenme kaydetme hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

app.get('/api/Beslenme/Panel', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            const [rows] = await db.execute(
                `SELECT * FROM beslenmeTakibi WHERE uyeId = ? ORDER BY tarih DESC, olusturmaTarihi DESC`,
                [userId]
            );
            
            // Verileri normalize et (hem camelCase hem PascalCase desteği)
            const normalizedRows = (rows || []).map(row => ({
                id: row.id || row.Id || row.ID,
                uyeId: row.uyeId || row.UyeId || row.UYEID,
                tarih: row.tarih || row.Tarih || row.TARIH,
                ogun: row.ogun || row.Ogun || row.OGUN,
                yemekAdi: row.yemekAdi || row.YemekAdi || row.YEMEKADI,
                kalori: row.kalori || row.Kalori || row.KALORI,
                protein: row.protein || row.Protein || row.PROTEIN,
                karbonhidrat: row.karbonhidrat || row.Karbonhidrat || row.KARBONHIDRAT,
                yag: row.yag || row.Yag || row.YAG,
                miktar: row.miktar || row.Miktar || row.MIKTAR,
                notlar: row.notlar || row.Notlar || row.NOTLAR
            }));
            
            console.log(`✅ ${normalizedRows.length} beslenme kaydı bulundu (Üye ID: ${userId})`);
            res.json(normalizedRows);
        } catch (sqlErr) {
            console.log('⚠️ MySQL beslenme listesi hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Beslenme listesi hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Bu route yukarıda (middleware'lerden hemen sonra) tanımlı - duplicate silindi
// Eski Hedef Yönetimi endpoint'i
app.post('/api/HedefYonetimi-OLD', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        const { hedefAdi, hedefTuru, hedefDeger, mevcutDeger, baslangicTarihi, bitisTarihi, durum, notlar } = req.body;
        
        if (!hedefAdi || !hedefTuru) {
            return res.status(400).json({ message: "Hedef adı ve türü gerekli" });
        }
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            await db.execute(
                `INSERT INTO hedefYonetimi (uyeId, hedefAdi, hedefTuru, hedefDeger, mevcutDeger, baslangicTarihi, bitisTarihi, durum, notlar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, hedefAdi, hedefTuru, hedefDeger || null, mevcutDeger || 0, baslangicTarihi || null, bitisTarihi || null, durum || 'Aktif', notlar || null]
            );
            
            console.log('✅ Hedef kaydedildi:', { userId, hedefAdi, hedefTuru });
            
            res.json({ 
                message: "Hedef başarıyla kaydedildi",
                uyeId: userId,
                hedefAdi,
                hedefTuru
            });
        } catch (sqlErr) {
            console.log('⚠️ MySQL hedef kaydetme hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Hedef kaydetme hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

app.get('/api/Hedef/Panel', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            const [rows] = await db.execute(
                `SELECT * FROM hedefYonetimi WHERE uyeId = ? ORDER BY olusturmaTarihi DESC`,
                [userId]
            );
            
            // Verileri normalize et (hem camelCase hem PascalCase desteği)
            const normalizedRows = (rows || []).map(row => ({
                id: row.id || row.Id || row.ID,
                uyeId: row.uyeId || row.UyeId || row.UYEID,
                hedefAdi: row.hedefAdi || row.HedefAdi || row.HEDEFADI,
                hedefTuru: row.hedefTuru || row.HedefTuru || row.HEDEFTURU,
                hedefDeger: row.hedefDeger || row.HedefDeger || row.HEDEFDEGER,
                mevcutDeger: row.mevcutDeger || row.MevcutDeger || row.MEVCUTDEGER,
                baslangicTarihi: row.baslangicTarihi || row.BaslangicTarihi || row.BASLANGICTARIHI,
                bitisTarihi: row.bitisTarihi || row.BitisTarihi || row.BITISTARIHI,
                durum: row.durum || row.Durum || row.DURUM,
                notlar: row.notlar || row.Notlar || row.NOTLAR
            }));
            
            console.log(`✅ ${normalizedRows.length} hedef kaydı bulundu (Üye ID: ${userId})`);
            res.json(normalizedRows);
        } catch (sqlErr) {
            console.log('⚠️ MySQL hedef listesi hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Hedef listesi hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

app.put('/api/HedefYonetimi/:id', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        const { id } = req.params;
        const { mevcutDeger, durum, notlar } = req.body;
        
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            await db.execute(
                `UPDATE hedefYonetimi SET mevcutDeger = ?, durum = ?, notlar = ? WHERE id = ? AND uyeId = ?`,
                [mevcutDeger || 0, durum || 'Aktif', notlar || null, id, userId]
            );
            
            console.log('✅ Hedef güncellendi:', { userId, id });
            
            res.json({ 
                message: "Hedef başarıyla güncellendi",
                id
            });
        } catch (sqlErr) {
            console.log('⚠️ MySQL hedef güncelleme hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Hedef güncelleme hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Performans takibi geçmişi endpoint'i
app.get('/api/Performans/Panel', async (req, res) => {
    try {
        // Token kontrolü
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: "Token gerekli" });
        }
        
        const token = authHeader.split(' ')[1];
        const userId = extractUserIdFromToken(token);
        
        if (!userId) {
            return res.status(401).json({ message: "Geçersiz token" });
        }
        
        // MySQL'den çek
        if (!db) {
            return res.status(503).json({ message: "MySQL bağlantısı yok" });
        }
        
        try {
            const [rows] = await db.execute(
                `SELECT * FROM performansTakibi WHERE uyeId = ? ORDER BY tarih DESC, olusturmaTarihi DESC`,
                [userId]
            );
            
            // Verileri normalize et (hem camelCase hem PascalCase desteği)
            const normalizedRows = (rows || []).map(row => ({
                id: row.id || row.Id || row.ID,
                uyeId: row.uyeId || row.UyeId || row.UYEID,
                tarih: row.tarih || row.Tarih || row.TARIH,
                kilo: row.kilo || row.Kilo || row.KILO,
                vucutYagOrani: row.vucutYagOrani || row.VucutYagOrani || row.VUCUTYAGORANI,
                kasKutlesi: row.kasKutlesi || row.KasKutlesi || row.KASKUTLESI,
                kardiyoSuresi: row.kardiyoSuresi || row.KardiyoSuresi || row.KARDIYOSURESI,
                notlar: row.notlar || row.Notlar || row.NOTLAR
            }));
            
            console.log(`✅ ${normalizedRows.length} performans kaydı bulundu (Üye ID: ${userId})`);
            res.json(normalizedRows);
        } catch (sqlErr) {
            console.log('⚠️ MySQL performans takibi getirme hatası:', sqlErr.message);
            return res.status(500).json({ message: "Veritabanı hatası: " + sqlErr.message });
        }
    } catch (error) {
        console.error('💥 Performans takibi getirme hatası:', error);
        res.status(500).json({ message: "Sunucu hatası" });
    }
});

// Static file serving - TÜM API route'larından SONRA olmalı
app.use(express.static('.'));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Sunucuyu başlat
app.listen(PORT, () => {
    console.log('═══════════════════════════════════════════════════════');
    console.log(`🚀 Sunucu başlatıldı!`);
    console.log(`📍 Local adres: http://localhost:${PORT}`);
    console.log(`💾 MySQL: ÖNCELİKLİ - Veriler MySQL'den çekilecek`);
    console.log(`⚠️ Fallback YOK: Sadece MySQL kullanılıyor`);
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ TÜM API ENDPOINT\'LERİ YÜKLENDİ:');
    console.log('   📍 POST /api/Antrenman');
    console.log('   📍 POST /api/Performans');
    console.log('   📍 POST /api/Beslenme');
    console.log('   📍 POST /api/Hedef');
    console.log('   📍 GET  /api/Antrenman/test');
    console.log('   📍 GET  /api/Antrenman/Panel');
    console.log('   📍 GET  /api/Performans/Panel');
    console.log('   📍 GET  /api/Beslenme/Panel');
    console.log('   📍 GET  /api/Hedef/Panel');
    console.log('═══════════════════════════════════════════════════════');
    initDatabase();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nSunucu kapatılıyor...');
    process.exit(0);
});
