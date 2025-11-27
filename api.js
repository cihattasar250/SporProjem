class SporSalonuAPI {
    constructor() {
        // API tabanı dinamik: localStorage > query string > '/api' > 'http://localhost:7080/api'
        const urlParams = new URLSearchParams(window.location.search);
        const qsApi = urlParams.get('api');
        const storedApi = (typeof localStorage !== 'undefined') ? localStorage.getItem('apiBaseUrl') : null;
        const fallbackApi = 'http://localhost:7080/api';
        this.baseURL = (storedApi && storedApi.trim()) || (qsApi && decodeURIComponent(qsApi)) || fallbackApi;
        this.token = null;
        this.defaultApiCandidates = [
            this.baseURL,
            storedApi,
            qsApi ? decodeURIComponent(qsApi) : null,
            'http://localhost:7080/api',
            'http://127.0.0.1:7080/api',
            'http://localhost:7043/api',
            'https://localhost:7043/api'
        ].filter(Boolean);
    }

    setApiBase(url) {
        if (!url) return;
        this.baseURL = url.replace(/\/+$/, '');
        try { localStorage.setItem('apiBaseUrl', this.baseURL); } catch (_) {}
        console.log('🔧 API base URL set:', this.baseURL);
    }

    getCandidateBaseUrls() {
        const storedApi = (typeof localStorage !== 'undefined') ? localStorage.getItem('apiBaseUrl') : null;
        const candidates = [
            this.baseURL,
            storedApi,
            ...this.defaultApiCandidates
        ].filter(Boolean);

        return [...new Set(candidates.map(url => url.replace(/\/+$/, '')))]; // unique & trim trailing slash
    }

    // Token Management
    saveToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
        
        // Token süresini uzat (24 saat)
        const tokenExpiry = new Date();
        tokenExpiry.setHours(tokenExpiry.getHours() + 24);
        localStorage.setItem('tokenExpiry', tokenExpiry.toISOString());
        
        console.log('✅ Token kaydedildi (24 saat geçerli):', token ? 'Mevcut' : 'Yok');
    }

    getToken() {
        if (!this.token) {
            this.token = localStorage.getItem('authToken');
        }
        
        // Token süresi kontrolü
        if (this.token && this.isTokenExpired()) {
            console.log('⚠️ Token süresi dolmuş, yenileniyor...');
            this.refreshToken();
        }
        
        return this.token;
    }

    isTokenExpired() {
        const expiry = localStorage.getItem('tokenExpiry');
        if (!expiry) return true;
        
        const now = new Date();
        const expiryDate = new Date(expiry);
        
        // 5 dakika kala yenile
        const refreshTime = new Date(expiryDate.getTime() - 5 * 60 * 1000);
        
        return now >= refreshTime;
    }

    async refreshToken() {
        try {
            console.log('🔄 Token yenileniyor...');
            
            // Mevcut token ile yenileme isteği
            const response = await fetch(`${this.baseURL}/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.saveToken(data.token);
                console.log('✅ Token başarıyla yenilendi');
                return true;
            } else {
                console.log('❌ Token yenilenemedi, çıkış yapılıyor');
                this.logout();
                return false;
            }
        } catch (error) {
            console.log('❌ Token yenileme hatası:', error);
            this.logout();
            return false;
        }
    }

    clearToken() {
        this.token = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('tokenExpiry');
        localStorage.removeItem('userType');
        localStorage.removeItem('userData');
        localStorage.removeItem('adminToken');
        localStorage.removeItem('uyeToken');
        localStorage.removeItem('adminInfo');
        // ⚠️ Üyelik sayaç verilerini TEMİZLEME - Çıkış yapıldığında da korunmalı
        // Çünkü bu veriler veritabanında da var ve tekrar giriş yapıldığında veritabanından çekiliyor
        // Ancak başka kullanıcıya ait sayaç bilgilerinin görünmemesi için giriş yaparken kontrol ediliyor
        // localStorage.removeItem('membershipEndDate');
        // localStorage.removeItem('membershipStartDate');
        // localStorage.removeItem('membershipExpired');
        // localStorage.removeItem('membershipCancelled');
        // localStorage.removeItem('selectedPackageDays');
        // localStorage.removeItem('highestSelectedPackageDays');
        // localStorage.removeItem('membershipMemberNumber');
        sessionStorage.clear();
        console.log('🗑️ Token ve kullanıcı verileri temizlendi (üyelik sayaç verileri korunuyor)');
    }

    getAuthHeaders() {
        const token = this.getToken();
        return {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        };
    }

    // Utility Functions
    showMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `alert alert-${type}`;
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 600;
            z-index: 10000;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;

        if (type === 'success') {
            messageDiv.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)';
        } else if (type === 'error') {
            messageDiv.style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';
        } else if (type === 'warning') {
            messageDiv.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
        } else {
            messageDiv.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
        }

        document.body.appendChild(messageDiv);

        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }

    showLoading(element) {
        if (element) {
            element.disabled = true;
            element.innerHTML = '<i class="fas fa-spinner fa-spin"></i> İşleniyor...';
        }
    }

    hideLoading(element, originalText) {
        if (element) {
            element.disabled = false;
            element.innerHTML = originalText || element.innerHTML;
        }
    }

    async makeRequest(endpoint, options = {}) {
        // Login endpoint'leri için token gönderme (henüz token yok)
        const isLoginEndpoint = endpoint.includes('/giris') || endpoint.includes('/Giris') || 
                               endpoint.includes('/Admin/giris') || endpoint.includes('/Uye/giris');
        
        const defaultOptions = {
            headers: isLoginEndpoint 
                ? { 'Content-Type': 'application/json' } 
                : this.getAuthHeaders()
        };

        const config = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        console.log('🔍 API Request:', endpoint, options.method || 'GET');
        
        // Request body varsa logla
        if (options.body) {
            try {
                const bodyObj = JSON.parse(options.body);
                console.log('📤 Request Body:', bodyObj);
                console.log('📤 Request Body (JSON):', JSON.stringify(bodyObj, null, 2));
            } catch (e) {
                console.log('📤 Request Body (raw):', options.body);
            }
        }
        
        const candidateBases = this.getCandidateBaseUrls();
        let lastNetworkError = null;

        for (const base of candidateBases) {
            const url = `${base}${endpoint}`;
            console.log('📡 API isteği gönderiliyor:', url);
            console.log('📡 Request Config:', {
                method: config.method || 'GET',
                headers: config.headers,
                body: config.body ? (typeof config.body === 'string' ? JSON.parse(config.body) : config.body) : undefined
            });

            try {
                const response = await fetch(url, config);
                console.log('📥 Response alındı:', response.status);
                
                if (!response.ok) {
                    console.error('❌ Response başarısız! Status:', response.status);
                    
                    // Response body'yi okumaya çalış
                    let errorData = {};
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        try {
                            errorData = await response.json();
                            console.error('❌ Error Data:', errorData);
                        } catch (e) {
                            console.error('❌ JSON parse hatası:', e);
                        }
                    } else {
                        // JSON değilse text olarak oku
                        try {
                            const text = await response.text();
                            console.error('❌ Error Text:', text);
                            if (text) {
                                errorData = { message: text };
                            }
                        } catch (e) {
                            console.error('❌ Text okuma hatası:', e);
                        }
                    }
                    
                    // Login endpoint'leri için 401 normal bir hata (yanlış şifre vs.)
                    // Bu durumda backend'den gelen mesajı kullan
                    const isLoginEndpoint = endpoint.includes('/giris') || endpoint.includes('/Giris') || 
                                           endpoint.includes('/Admin/giris') || endpoint.includes('/Uye/giris');
                    
                    if (response.status === 401) {
                        if (isLoginEndpoint) {
                            // Login endpoint'leri için backend'den gelen mesajı kullan
                            const errorMsg = errorData.message || errorData.error || 'Geçersiz üye numarası veya şifre!';
                            const error = new Error(errorMsg);
                            error.status = response.status;
                            error.data = errorData;
                            throw error;
                        } else {
                            // Authenticated endpoint'ler için token geçersiz - sessizce token temizle
                            console.log('⚠️ 401 Unauthorized - Token geçersiz, sessizce temizleniyor');
                            this.clearToken();
                            // Özel bir hata objesi oluştur ama mesaj gösterme
                            const error = new Error('UNAUTHORIZED');
                            error.status = 401;
                            error.silent = true; // Bu hatayı sessizce handle et
                            throw error;
                        }
                    }
                    
                    // 400 Bad Request hatası
                    if (response.status === 400) {
                        const errorMsg = errorData.message || errorData.error || 'Geçersiz istek!';
                        const error = new Error(errorMsg);
                        error.status = 400;
                        error.data = errorData;
                        throw error;
                    }
                    
                    // 500 hatası için özel mesaj
                    if (response.status === 500) {
                        console.error('❌ 500 Server Error - Backend hatası:', endpoint);
                        console.error('❌ Error Data (Full):', JSON.stringify(errorData, null, 2));
                        console.error('❌ Stack Trace:', errorData.stackTrace);
                        console.error('❌ Inner Exception:', errorData.innerException);
                        
                        // Inner exception nested object olabilir, string'e çevir
                        let innerExceptionStr = '';
                        if (errorData.innerException) {
                            if (typeof errorData.innerException === 'string') {
                                innerExceptionStr = errorData.innerException;
                            } else {
                                innerExceptionStr = JSON.stringify(errorData.innerException, null, 2);
                            }
                        } else if (errorData.InnerException) {
                            // C# PascalCase
                            if (typeof errorData.InnerException === 'string') {
                                innerExceptionStr = errorData.InnerException;
                            } else {
                                innerExceptionStr = JSON.stringify(errorData.InnerException, null, 2);
                            }
                        }
                        
                        // Yeni backend formatı için SQL error ve entries bilgilerini logla
                        if (errorData.sqlError) {
                            console.error('❌ SQL Error:', errorData.sqlError);
                        }
                        if (errorData.entries) {
                            console.error('❌ Entity Entries:', errorData.entries);
                        }
                        
                        const errorMsg = errorData.message || errorData.error || 'Sunucu hatası! Lütfen daha sonra tekrar deneyin.';
                        const error = new Error(errorMsg);
                        error.status = 500;
                        error.data = errorData;
                        error.endpoint = endpoint;
                        error.stackTrace = errorData.stackTrace || errorData.StackTrace;
                        error.innerException = innerExceptionStr || errorData.InnerException || errorData.innerException;
                        error.innerExceptionStackTrace = errorData.innerExceptionStackTrace;
                        error.sqlError = errorData.sqlError;
                        error.entries = errorData.entries;
                        error.exceptionType = errorData.exceptionType;
                        throw error;
                    }
                    
                    // Diğer hatalar için backend mesajını kullan
                    const errorMsg = errorData.message || errorData.error || `HTTP error! status: ${response.status}`;
                    const error = new Error(errorMsg);
                    error.status = response.status;
                    error.data = errorData;
                    error.endpoint = endpoint;
                    throw error;
                }
                
                const responseData = await response.json();
                console.log('✅ API Response başarılı:', endpoint);

                if (base !== this.baseURL) {
                    console.log(`🔄 API base URL ${base} olarak güncellendi (fallback başarılı)`);
                    this.setApiBase(base);
                }

                return responseData;
            } catch (error) {
                const isNetworkError = error.name === 'TypeError' && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'));
                if (isNetworkError) {
                    console.warn(`⚠️ ${base} adresine bağlanılamadı. Bir sonraki fallback denenecek...`);
                    lastNetworkError = error;
                    continue;
                }
                
                console.error('💥 API Request Error:', error.message);
                if (error.status === 500 && error.data) {
                    console.error('💥 500 Error Details:', {
                        message: error.data.message,
                        error: error.data.error,
                        stackTrace: error.data.stackTrace,
                        innerException: error.data.innerException
                    });
                }
                throw error;
            }
        }

        if (lastNetworkError) {
            console.error('💥 Tüm base URL denemeleri başarısız oldu. Son hata:', lastNetworkError.message);
            throw lastNetworkError;
        }

        throw new Error('Sunucuya bağlanılamadı!');
    }

    // Mock data fonksiyonu kaldırıldı - sadece backend kullanılacak

    // Form Validation
    validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return false;

        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;

        inputs.forEach(input => {
            const value = input.type === 'checkbox' ? input.checked : input.value;
            
            if (typeof value === 'string' && value.trim() === '') {
                this.showFieldError(input, 'Bu alan zorunludur');
                isValid = false;
            } else if (input.type === 'email' && value && !this.isValidEmail(value)) {
                this.showFieldError(input, 'Geçerli bir e-posta adresi girin');
                isValid = false;
            } else if (input.type === 'tel' && value && !this.isValidPhone(value)) {
                this.showFieldError(input, 'Geçerli bir telefon numarası girin');
                isValid = false;
            } else {
                this.clearFieldError(input);
            }
        });

        return isValid;
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    isValidPhone(phone) {
        return /^[0-9+\-\s()]{10,}$/.test(phone);
    }

    showFieldError(input, message) {
        this.clearFieldError(input);
        input.style.borderColor = '#e74c3c';
        const errorDiv = document.createElement('div');
        errorDiv.className = 'field-error';
        errorDiv.textContent = message;
        errorDiv.style.cssText = 'color: #e74c3c; font-size: 0.8rem; margin-top: 5px;';
        input.parentNode.appendChild(errorDiv);
    }

    clearFieldError(input) {
        input.style.borderColor = '';
        const errorDiv = input.parentNode.querySelector('.field-error');
        if (errorDiv) errorDiv.remove();
    }

    clearFormErrors() {
        document.querySelectorAll('.field-error').forEach(error => error.remove());
        document.querySelectorAll('input, select, textarea').forEach(input => {
            input.style.borderColor = '';
        });
    }

    // Session Management
    checkAuth() {
        // Token kontrolü tamamen kaldırıldı - Her zaman true döner
        console.log('🔍 Auth kontrolü: Her zaman geçerli');
        return true;
    }

    logout() {
        this.clearToken();
        this.showMessage('Çıkış yapıldı', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }

    // Admin API Functions
    async adminGiris(loginData) {
        const response = await this.makeRequest('/Admin/giris', {
            method: 'POST',
            body: JSON.stringify(loginData)
        });
        
        console.log('🔍 Admin Giriş Response:', response);
        
        if (response.token) {
            this.saveToken(response.token);
            localStorage.setItem('userType', 'admin');
            localStorage.setItem('userData', JSON.stringify(response));
            localStorage.setItem('adminToken', response.token);
            console.log('✅ Admin session kaydedildi');
        }
        
        return response;
    }

    async adminPanel() {
        const response = await this.makeRequest('/Admin/panel', {
            method: 'GET'
        });
        return response;
    }

    async tumAdminler() {
        return await this.makeRequest('/admin');
    }

    async adminDetay(id) {
        return await this.makeRequest(`/admin/${id}`);
    }

    // Üye API Functions
    async uyeKayit(uyeData) {
        // Swagger endpoint formatı (büyük harf U)
        // Swagger: http://localhost:7080/swagger/index.html -> POST /api/Uye/kayit
        
        console.log('🔍 uyeKayit fonksiyonu çağrıldı');
        console.log('📦 Uye Data:', uyeData);
        console.log('📦 Uye Data (JSON):', JSON.stringify(uyeData, null, 2));
        
        return await this.makeRequest('/Uye/kayit', {
            method: 'POST',
            body: JSON.stringify(uyeData)
        });
    }

    async uyeGiris(loginData) {
        // Swagger endpoint formatı (büyük harf U)
        const response = await this.makeRequest('/Uye/giris', {
            method: 'POST',
            body: JSON.stringify(loginData)
        });
        console.log('🔍 Üye Giriş Response:', response);
        
        if (response.token) {
            this.saveToken(response.token);
            localStorage.setItem('userType', 'member');
            localStorage.setItem('userData', JSON.stringify(response));
            localStorage.setItem('uyeToken', response.token);
            console.log('✅ Üye session kaydedildi');
        }
        return response;
    }

    async uyePanel() {
        // Swagger endpoint formatı (büyük harf U)
        const response = await this.makeRequest('/Uye/panel', {
            method: 'GET'
        });
        return response;
    }

    async performansKaydet(performansData) {
        return await this.makeRequest('/PerformansTakibi', {
            method: 'POST',
            body: JSON.stringify(performansData)
        });
    }

    async performansTakibiKayit(performansTakibiData) {
        return await this.makeRequest('/PerformansTakibi/kayit', {
            method: 'POST',
            body: JSON.stringify(performansTakibiData)
        });
    }

    async performansTakibiListe() {
        return await this.makeRequest('/PerformansTakibi/liste', {
            method: 'GET'
        });
    }

    async performansGecmisi() {
        // Performans geçmişi için liste endpoint'ini kullan
        return await this.makeRequest('/PerformansTakibi/liste', {
            method: 'GET'
        });
    }

    async uyePerformanslari(uyeId) {
        return await this.makeRequest(`/api/PerformansTakibi/Uye/${uyeId}`, {
            method: 'GET'
        });
    }

    async performansGuncelle(id, performansData) {
        return await this.makeRequest(`/api/PerformansTakibi/${id}`, {
            method: 'PUT',
            body: JSON.stringify(performansData)
        });
    }

    async performansSil(id) {
        return await this.makeRequest(`/api/PerformansTakibi/${id}`, {
            method: 'DELETE'
        });
    }

    async performansIstatistikleri(uyeId) {
        return await this.makeRequest(`/api/PerformansTakibi/Uye/${uyeId}/Istatistikler`, {
            method: 'GET'
        });
    }

    // Sporcu API Functions
    async sporcuKayit(sporcuData) {
        return await this.makeRequest('/Sporcu/kayit', {
            method: 'POST',
            body: JSON.stringify(sporcuData)
        });
    }

    async sporcuListe() {
        return await this.makeRequest('/Sporcu/liste', {
            method: 'GET'
        });
    }

    async sporcuDetay(id) {
        return await this.makeRequest(`/api/Sporcu/${id}`, {
            method: 'GET'
        });
    }

    async sporcuGuncelle(id, sporcuData) {
        return await this.makeRequest(`/api/Sporcu/${id}`, {
            method: 'PUT',
            body: JSON.stringify(sporcuData)
        });
    }

    // Antrenman API Functions
    async antrenmanKayit(antrenmanData) {
        return await this.makeRequest('/Antrenman/kayit', {
            method: 'POST',
            body: JSON.stringify(antrenmanData)
        });
    }

    async antrenmanListe() {
        return await this.makeRequest('/Antrenman/liste', {
            method: 'GET'
        });
    }

    async antrenmanDetay(id) {
        return await this.makeRequest(`/api/Antrenman/${id}`, {
            method: 'GET'
        });
    }

    async antrenmanGuncelle(id, antrenmanData) {
        return await this.makeRequest(`/api/Antrenman/${id}`, {
            method: 'PUT',
            body: JSON.stringify(antrenmanData)
        });
    }

    // Performans API Functions
    async performansKayit(performansData) {
        return await this.makeRequest('/Performans/kayit', {
            method: 'POST',
            body: JSON.stringify(performansData)
        });
    }

    async performansListe() {
        return await this.makeRequest('/Performans/liste', {
            method: 'GET'
        });
    }

    async performansDetay(id) {
        return await this.makeRequest(`/api/Performans/${id}`, {
            method: 'GET'
        });
    }

    async performansGuncelle(id, performansData) {
        return await this.makeRequest(`/api/Performans/${id}`, {
            method: 'PUT',
            body: JSON.stringify(performansData)
        });
    }

    // Beslenme API Functions
    async beslenmeKayit(beslenmeData) {
        return await this.makeRequest('/Beslenme/kayit', {
            method: 'POST',
            body: JSON.stringify(beslenmeData)
        });
    }

    async beslenmeListe() {
        return await this.makeRequest('/Beslenme/liste', {
            method: 'GET'
        });
    }

    async beslenmeDetay(id) {
        return await this.makeRequest(`/api/Beslenme/${id}`, {
            method: 'GET'
        });
    }

    async beslenmeGuncelle(id, beslenmeData) {
        return await this.makeRequest(`/api/Beslenme/${id}`, {
            method: 'PUT',
            body: JSON.stringify(beslenmeData)
        });
    }

    // Hedef API Functions
    async hedefKayit(hedefData) {
        return await this.makeRequest('/Hedef/kayit', {
            method: 'POST',
            body: JSON.stringify(hedefData)
        });
    }

    async hedefListe() {
        return await this.makeRequest('/Hedef/liste', {
            method: 'GET'
        });
    }

    async hedefDetay(id) {
        return await this.makeRequest(`/api/Hedef/${id}`, {
            method: 'GET'
        });
    }

    async hedefGuncelle(id, hedefData) {
        return await this.makeRequest(`/api/Hedef/${id}`, {
            method: 'PUT',
            body: JSON.stringify(hedefData)
        });
    }

    async hedefSil(id) {
        return await this.makeRequest(`/api/Hedef/${id}`, {
            method: 'DELETE'
        });
    }

    async uyeGuncelle(id, uyeData) {
        return await this.makeRequest(`/uye/${id}`, {
            method: 'PUT',
            body: JSON.stringify(uyeData)
        });
    }

    async uyeSil(id) {
        // Swagger'da /api/Uye/{id} olarak görünüyor (büyük harf U)
        return await this.makeRequest(`/Uye/${id}`, {
            method: 'DELETE'
        });
    }

    // Ücret ile ilgili tüm fonksiyonlar kaldırıldı (no-op)
    async uyelikPaketKaydet(paketData) {
        // Paket seçimi kaydetme endpoint'i
        // paketData: { gun: number, fiyat: number }
        return await this.makeRequest('/Uye/paket', {
            method: 'POST',
            body: JSON.stringify(paketData)
        });
    }

    async uyelikPaketGetir() {
        // Mevcut üyelik paketi bilgisini getir
        return await this.makeRequest('/Uye/paket', {
            method: 'GET'
        });
    }

    async uyelikUcretGuncelle(_feeData) { console.log('ℹ️ Ücret fonksiyonları devre dışı'); return null; }
    async mevcutUcretGetir(_uyeId) { console.log('ℹ️ Ücret fonksiyonları devre dışı'); return null; }
    async ucretArtisNedenleri() { console.log('ℹ️ Ücret fonksiyonları devre dışı'); return []; }
    async uyeUcretGecmisi(_uyeId) { console.log('ℹ️ Ücret fonksiyonları devre dışı'); return []; }

    // Utility Functions
    getUserData() {
        const userData = localStorage.getItem('userData');
        return userData ? JSON.parse(userData) : null;
    }

    getUserType() {
        return localStorage.getItem('userType');
    }
}

// Global API instance
const apiInstance = new SporSalonuAPI();
if (typeof window !== 'undefined') {
    window.api = apiInstance;
}
const api = apiInstance;