// Spor Salonu Üye Takip Sistemi - LocalStorage ile
class GymMemberSystem {
    constructor() {
        this.storageKey = 'gymMembers';
        this.counters = {}; // Aktif sayaçları saklamak için
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadMembers();
        await this.updateStats();
        this.startAutoUpdate();
        this.startAllActiveCounters(); // Aktif sayaçları başlat
    }

    startAutoUpdate() {
        // Her 30 saniyede bir salonda olan üyelerin süresini güncelle
        setInterval(() => {
            this.loadMembers();
            this.updateStats();
        }, 30000);
    }

    setupEventListeners() {
        // Yeni üye ekleme modal
        const addMemberBtn = document.getElementById('addMemberBtn');
        const modal = document.getElementById('addMemberModal');
        const closeBtn = document.querySelector('.close');
        const cancelBtn = document.getElementById('cancelAdd');
        const addMemberForm = document.getElementById('addMemberForm');

        addMemberBtn.addEventListener('click', () => {
            modal.style.display = 'block';
        });

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        cancelBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        addMemberForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addMember();
        });

        // Üye çıkış modal
        const memberExitBtn = document.getElementById('memberExitBtn');
        const exitModal = document.getElementById('memberExitModal');
        const closeExitBtn = document.querySelector('.close-exit');
        const exitMemberSearch = document.getElementById('exitMemberSearch');

        memberExitBtn.addEventListener('click', () => {
            // Üye çıkış modalını aç
            exitModal.style.display = 'block';
            this.loadAllMembersForExit();
        });

        closeExitBtn.addEventListener('click', () => {
            exitModal.style.display = 'none';
            exitMemberSearch.value = '';
            document.getElementById('exitMemberResults').innerHTML = '';
        });

        window.addEventListener('click', (e) => {
            if (e.target === exitModal) {
                exitModal.style.display = 'none';
                exitMemberSearch.value = '';
                document.getElementById('exitMemberResults').innerHTML = '';
            }
        });

        exitMemberSearch.addEventListener('input', (e) => {
            this.searchMembersForExit(e.target.value);
        });

        // Arama
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', (e) => {
            this.searchMembers(e.target.value);
        });
    }

    async addMember() {
        const name = document.getElementById('memberName').value;
        const phone = document.getElementById('memberPhone').value;
        const gender = document.getElementById('memberGender').value;
        const duration = parseInt(document.getElementById('membershipDuration').value);

        if (!name || !phone || !gender || !duration) {
            this.showMessage('Lütfen tüm alanları doldurun!', 'error');
            return;
        }

        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + duration);

        const memberData = {
            id: Date.now(), // Basit ID oluşturma
            name: name.trim(),
            phone: phone.trim(),
            gender: gender,
            membership_start: startDate.toISOString(),
            membership_end: endDate.toISOString(),
            last_visit: null,
            total_visits: 0,
            is_currently_in: false,
            current_check_in_time: null
        };

        try {
            // Mevcut üyeleri al
            const existingMembers = this.getAllMembersFromStorage();
            
            // Telefon numarası kontrolü
            if (existingMembers.some(member => member.phone === memberData.phone)) {
                this.showMessage('Bu telefon numarası zaten kayıtlı!', 'error');
                return;
            }

            // Yeni üyeyi ekle
            existingMembers.push(memberData);
            this.saveMembersToStorage(existingMembers);

            this.showMessage('Üye başarıyla eklendi!', 'success');
            document.getElementById('addMemberForm').reset();
            document.getElementById('addMemberModal').style.display = 'none';
            this.loadMembers();
            this.updateStats();
        } catch (error) {
            this.showMessage('Üye eklenirken hata oluştu: ' + error.message, 'error');
        }
    }

    // LocalStorage fonksiyonları
    getAllMembersFromStorage() {
        const members = localStorage.getItem(this.storageKey);
        return members ? JSON.parse(members) : [];
    }

    saveMembersToStorage(members) {
        localStorage.setItem(this.storageKey, JSON.stringify(members));
    }

    async loadMembers() {
        try {
            const members = this.getAllMembersFromStorage();
            this.displayMembers(members);
        } catch (error) {
            console.error('Üyeler yüklenirken hata:', error);
            this.showMessage('Üyeler yüklenirken hata oluştu', 'error');
        }
    }

    displayMembers(members) {
        const tbody = document.getElementById('membersTableBody');
        tbody.innerHTML = '';

        if (members.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align: center; padding: 40px; color: #7f8c8d;">
                        <i class="fas fa-users" style="font-size: 3rem; margin-bottom: 15px; display: block;"></i>
                        Henüz üye bulunmuyor. İlk üyeyi eklemek için "Yeni Üye Ekle" butonuna tıklayın.
                    </td>
                </tr>
            `;
            return;
        }

        members.forEach(member => {
            const row = this.createMemberRow(member);
            tbody.appendChild(row);
        });
    }

    createMemberRow(member) {
        const row = document.createElement('tr');
        row.setAttribute('data-member-id', member.id);
        
        const now = new Date();
        const membershipEnd = new Date(member.membership_end);
        const daysLeft = Math.ceil((membershipEnd - now) / (1000 * 60 * 60 * 24));
        
        let status = 'active';
        let statusText = 'Aktif';
        
        if (daysLeft < 0) {
            status = 'expired';
            statusText = 'Süresi Dolmuş';
        } else if (daysLeft <= 7) {
            status = 'warning';
            statusText = 'Süresi Dolmak Üzere';
        }

        // Eğer üye şu anda salonda ise durumu güncelle
        if (member.is_currently_in) {
            status = 'active';
            statusText = 'Salonda';
        }

        const lastVisitText = member.last_visit ? 
            new Date(member.last_visit).toLocaleString('tr-TR') : 
            'Henüz giriş yapmadı';

        // Çıkış yapmamış süreyi hesapla
        let currentSessionTime = '';
        if (member.is_currently_in && member.current_check_in_time) {
            const checkInTime = new Date(member.current_check_in_time);
            const sessionDuration = Math.floor((now - checkInTime) / (1000 * 60)); // dakika
            const hours = Math.floor(sessionDuration / 60);
            const minutes = sessionDuration % 60;
            currentSessionTime = `${hours}s ${minutes}dk`;
        }

        row.innerHTML = `
            <td>${member.id}</td>
            <td><strong>${member.name}</strong></td>
            <td>${member.phone}</td>
            <td>${new Date(member.membership_start).toLocaleDateString('tr-TR')}</td>
            <td>${new Date(member.membership_end).toLocaleDateString('tr-TR')}</td>
            <td><strong>${daysLeft > 0 ? daysLeft : 0} gün</strong></td>
            <td>${lastVisitText}</td>
            <td>
                <span class="status ${status}">${statusText}</span>
                ${member.is_currently_in ? `<br><small style="color: #27ae60; font-weight: bold;">${currentSessionTime}</small>` : ''}
            </td>
            <td class="actions">
                ${!member.is_currently_in ? 
                    `<button class="btn btn-success" onclick="gymSystem.checkIn(${member.id})" 
                            ${status === 'expired' ? 'disabled' : ''}>
                        <i class="fas fa-sign-in-alt"></i> Giriş Yap
                    </button>` :
                    `<button class="btn btn-danger" onclick="gymSystem.checkOut(${member.id})">
                        <i class="fas fa-sign-out-alt"></i> Çıkış Yap
                    </button>`
                }
                <button class="btn btn-warning" onclick="gymSystem.extendMembership(${member.id})">
                    <i class="fas fa-calendar-plus"></i> Uzat
                </button>
            </td>
        `;

        return row;
    }

    async checkIn(memberId) {
        try {
            const members = this.getAllMembersFromStorage();
            const member = members.find(m => m.id == memberId);
            
            if (!member) {
                this.showMessage('Üye bulunamadı!', 'error');
                return;
            }

            if (member.is_currently_in) {
                this.showMessage(`${member.name} zaten salonda!`, 'error');
                return;
            }

            const now = new Date();
            const membershipEnd = new Date(member.membership_end);
            
            if (now > membershipEnd) {
                this.showMessage('Üyelik süresi dolmuş! Önce üyeliği uzatın.', 'error');
                return;
            }
            
            // Üyenin durumunu güncelle
            member.last_visit = now.toISOString();
            member.total_visits = (member.total_visits || 0) + 1;
            member.is_currently_in = true;
            member.current_check_in_time = now.toISOString();
            
            this.saveMembersToStorage(members);

            this.showMessage(`${member.name} başarıyla giriş yaptı! Sayaç başladı.`, 'success');
            this.loadMembers();
            this.updateStats();
            
            // Gerçek zamanlı sayaç başlat
            this.startRealTimeCounter(memberId);
        } catch (error) {
            this.showMessage('Giriş kaydı oluşturulurken hata: ' + error.message, 'error');
        }
    }

    async checkOut(memberId) {
        try {
            const members = this.getAllMembersFromStorage();
            const member = members.find(m => m.id == memberId);
            
            if (!member) {
                this.showMessage('Üye bulunamadı!', 'error');
                return;
            }

            if (!member.is_currently_in) {
                this.showMessage(`${member.name} zaten salonda değil!`, 'error');
                return;
            }

            const now = new Date();
            const checkInTime = new Date(member.current_check_in_time);
            const duration = Math.floor((now - checkInTime) / (1000 * 60)); // dakika
            
            // Üyenin durumunu güncelle
            member.is_currently_in = false;
            member.current_check_in_time = null;
            
            this.saveMembersToStorage(members);

            // Sayaç durdur
            this.stopRealTimeCounter(memberId);

            // Çıkış detay sayfasını göster
            this.showCheckoutDetailsPage(member, duration);

            this.loadMembers();
            this.updateStats();
        } catch (error) {
            this.showMessage('Çıkış kaydı oluşturulurken hata: ' + error.message, 'error');
        }
    }

    async extendMembership(memberId) {
        try {
            const members = this.getAllMembersFromStorage();
            const member = members.find(m => m.id == memberId);
            
        if (!member) {
            this.showMessage('Üye bulunamadı!', 'error');
            return;
        }

        const duration = prompt(`${member.name} için kaç gün uzatmak istiyorsunuz?`, '30');
        if (!duration || isNaN(duration) || duration <= 0) {
            return;
        }

            const currentEnd = new Date(member.membership_end);
        const newEnd = new Date(currentEnd.getTime() + (parseInt(duration) * 24 * 60 * 60 * 1000));
        
            member.membership_end = newEnd.toISOString();
            this.saveMembersToStorage(members);
        
            this.showMessage(`${member.name} üyeliği ${duration} gün uzatıldı!`, 'success');
            this.loadMembers();
        } catch (error) {
            this.showMessage('Üyelik uzatılırken hata: ' + error.message, 'error');
        }
    }

    async deleteMember(memberId) {
        try {
            const members = this.getAllMembersFromStorage();
            const member = members.find(m => m.id == memberId);
            
        if (!member) {
            this.showMessage('Üye bulunamadı!', 'error');
            return;
        }

        if (!confirm(`${member.name} üyesini silmek istediğinizden emin misiniz?`)) {
            return;
        }

            const updatedMembers = members.filter(m => m.id != memberId);
            this.saveMembersToStorage(updatedMembers);

            this.showMessage(`${member.name} üyesi silindi!`, 'success');
            this.loadMembers();
            this.updateStats();
        } catch (error) {
            this.showMessage('Üye silinirken hata: ' + error.message, 'error');
        }
    }

    async searchMembers(query) {
        try {
            const allMembers = this.getAllMembersFromStorage();
            const filteredMembers = allMembers.filter(member => 
                member.name.toLowerCase().includes(query.toLowerCase()) ||
                member.phone.includes(query)
            );
            this.displayMembers(filteredMembers);
        } catch (error) {
            console.error('Arama sırasında hata:', error);
        }
    }

    async updateStats() {
        try {
            const members = this.getAllMembersFromStorage();
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            const totalMembers = members.length;
            const activeMembers = members.filter(member => {
                const membershipEnd = new Date(member.membership_end);
                return membershipEnd > now;
            }).length;
            
            const todayVisits = members.filter(member => {
                if (!member.last_visit) return false;
                const lastVisit = new Date(member.last_visit);
                const lastVisitDate = new Date(lastVisit.getFullYear(), lastVisit.getMonth(), lastVisit.getDate());
                return lastVisitDate.getTime() === today.getTime();
            }).length;

            const currentlyInGym = members.filter(member => member.is_currently_in).length;

            document.getElementById('totalMembers').textContent = totalMembers;
            document.getElementById('activeMembers').textContent = activeMembers;
            document.getElementById('currentlyIn').textContent = currentlyInGym;
            document.getElementById('todayVisits').textContent = todayVisits;
        } catch (error) {
            console.error('İstatistikler güncellenirken hata:', error);
        }
    }

    async loadAllMembersForExit() {
        try {
            const members = this.getAllMembersFromStorage();
            this.displayMembersForExit(members);
        } catch (error) {
            console.error('Üyeler yüklenirken hata:', error);
        }
    }

    displayMembersForExit(members) {
        const resultsContainer = document.getElementById('exitMemberResults');
        resultsContainer.innerHTML = '';

        if (members.length === 0) {
            resultsContainer.innerHTML = `
                <div class="no-results">
                    <i class="fas fa-users" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    Henüz üye bulunmuyor.
                </div>
            `;
            return;
        }

        members.forEach(member => {
            const memberItem = this.createMemberExitItem(member);
            resultsContainer.appendChild(memberItem);
        });
    }

    createMemberExitItem(member) {
        const item = document.createElement('div');
        item.className = 'member-result-item';
        
        const now = new Date();
        const membershipEnd = new Date(member.membership_end);
        const daysLeft = Math.ceil((membershipEnd - now) / (1000 * 60 * 60 * 24));
        
        let statusText = 'Salonda Değil';
        let statusClass = 'not-in-gym';
        
        if (member.is_currently_in) {
            statusText = 'Salonda';
            statusClass = 'in-gym';
        }

        item.innerHTML = `
            <div class="member-info">
                <h4>${member.name}</h4>
                <p>${member.phone} • ${daysLeft > 0 ? daysLeft + ' gün kaldı' : 'Süresi dolmuş'}</p>
            </div>
            <div class="member-status ${statusClass}">
                ${statusText}
            </div>
            <button class="btn btn-danger exit-btn" onclick="gymSystem.processMemberExit(${member.id})">
                <i class="fas fa-user-times"></i> Sistemden Çıkar
            </button>
        `;

        return item;
    }

    async searchMembersForExit(query) {
        try {
            const allMembers = this.getAllMembersFromStorage();
            const filteredMembers = allMembers.filter(member => 
                member.name.toLowerCase().includes(query.toLowerCase()) ||
                member.phone.includes(query)
            );
            this.displayMembersForExit(filteredMembers);
        } catch (error) {
            console.error('Arama sırasında hata:', error);
        }
    }

    async processMemberExit(memberId) {
        try {
            const members = this.getAllMembersFromStorage();
            const member = members.find(m => m.id == memberId);
            
            if (!member) {
                this.showMessage('Üye bulunamadı!', 'error');
                return;
            }

            // Evet/Hayır seçenekli uyarı göster
            const confirmMessage = `${member.name} üyesini sistemden çıkarmak istediğinizden emin misiniz?`;
            if (!confirm(confirmMessage)) {
                return; // Hayır seçildi, çıkış yapma
            }

            // Üyeyi sistemden çıkar (sil)
            const updatedMembers = members.filter(m => m.id != memberId);
            this.saveMembersToStorage(updatedMembers);

            // Aktif sayaç varsa durdur
            this.stopRealTimeCounter(memberId);

            this.showMessage(`${member.name} üyesi sistemden çıkarıldı!`, 'success');
            
            // Modal'ı kapat ve listeyi güncelle
            document.getElementById('memberExitModal').style.display = 'none';
            document.getElementById('exitMemberSearch').value = '';
            this.loadMembers();
            this.updateStats();
        } catch (error) {
            this.showMessage('Üye çıkarılırken hata: ' + error.message, 'error');
        }
    }

    // Aktif sayaçları başlat
    startAllActiveCounters() {
        const members = this.getAllMembersFromStorage();
        members.forEach(member => {
            if (member.is_currently_in) {
                this.startRealTimeCounter(member.id);
            }
        });
    }

    // Gerçek zamanlı sayaç fonksiyonları
    startRealTimeCounter(memberId) {
        // Önceki sayaç varsa durdur
        this.stopRealTimeCounter(memberId);
        
        // Yeni sayaç başlat
        this.counters[memberId] = setInterval(() => {
            this.updateMemberCounter(memberId);
        }, 1000); // Her saniye güncelle
    }

    stopRealTimeCounter(memberId) {
        if (this.counters[memberId]) {
            clearInterval(this.counters[memberId]);
            delete this.counters[memberId];
        }
    }

    updateMemberCounter(memberId) {
        const members = this.getAllMembersFromStorage();
        const member = members.find(m => m.id == memberId);
        
        if (!member || !member.is_currently_in) {
            this.stopRealTimeCounter(memberId);
            return;
        }

        const now = new Date();
        const checkInTime = new Date(member.current_check_in_time);
        const sessionDuration = Math.floor((now - checkInTime) / 1000); // saniye
        
        const hours = Math.floor(sessionDuration / 3600);
        const minutes = Math.floor((sessionDuration % 3600) / 60);
        const seconds = sessionDuration % 60;
        
        // Tablodaki süreyi güncelle
        const row = document.querySelector(`tr[data-member-id="${memberId}"]`);
        if (row) {
            const statusCell = row.querySelector('.status');
            if (statusCell) {
                statusCell.innerHTML = `Salonda<br><small style="color: #27ae60; font-weight: bold;">${hours}s ${minutes}dk ${seconds}sn</small>`;
            }
        }
    }

    // Çıkış detay sayfası göster
    showCheckoutDetailsPage(member, duration) {
        const hours = Math.floor(duration / 60);
        const minutes = duration % 60;
        const checkInTime = new Date(member.current_check_in_time);
        const checkOutTime = new Date();
        
        // Saniye hesaplama
        const totalSeconds = Math.floor((checkOutTime - checkInTime) / 1000);
        const seconds = totalSeconds % 60;
        
        // Tüm sayfa içeriğini gizle
        document.body.innerHTML = '';
        
        // Çıkış detay sayfası oluştur
        document.body.innerHTML = `
            <div style="
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 100vh;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                margin: 0;
                padding: 20px;
            ">
                <div style="
                    background: rgba(255, 255, 255, 0.95);
                    padding: 50px 60px;
                    border-radius: 20px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    text-align: center;
                    backdrop-filter: blur(10px);
                    max-width: 600px;
                    width: 100%;
                ">
                    <div style="
                        font-size: 4rem;
                        color: #27ae60;
                        margin-bottom: 30px;
                    ">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <h1 style="
                        color: #2c3e50;
                        font-size: 2.2rem;
                        margin-bottom: 20px;
                        font-weight: 700;
                    ">
                        Çıkış Başarılı
                    </h1>
                    
                    <div style="
                        background: #f8f9fa;
                        padding: 30px;
                        border-radius: 15px;
                        margin: 30px 0;
                        border-left: 5px solid #27ae60;
                    ">
                        <h2 style="
                            color: #2c3e50;
                            font-size: 1.5rem;
                            margin-bottom: 20px;
                            font-weight: 600;
                        ">
                            ${member.name}
                        </h2>
                        
                        <div style="
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 20px;
                            margin-bottom: 20px;
                        ">
                            <div style="
                                background: white;
                                padding: 15px;
                                border-radius: 10px;
                                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                            ">
                                <div style="color: #7f8c8d; font-size: 0.9rem; margin-bottom: 5px;">Giriş Zamanı</div>
                                <div style="color: #2c3e50; font-weight: 600;">${checkInTime.toLocaleString('tr-TR')}</div>
                            </div>
                            <div style="
                                background: white;
                                padding: 15px;
                                border-radius: 10px;
                                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                            ">
                                <div style="color: #7f8c8d; font-size: 0.9rem; margin-bottom: 5px;">Çıkış Zamanı</div>
                                <div style="color: #2c3e50; font-weight: 600;">${checkOutTime.toLocaleString('tr-TR')}</div>
                            </div>
                        </div>
                        
                        <div style="
                            background: linear-gradient(45deg, #27ae60, #2ecc71);
                            color: white;
                            padding: 20px;
                            border-radius: 10px;
                            margin-top: 20px;
                        ">
                            <div style="font-size: 0.9rem; margin-bottom: 5px;">Salonda Kalma Süresi</div>
                            <div style="font-size: 2rem; font-weight: 700;">
                                ${hours} saat ${minutes} dakika ${seconds} saniye
                            </div>
                        </div>
                    </div>
                    
                    <p style="
                        color: #7f8c8d;
                        font-size: 1rem;
                        margin-bottom: 30px;
                    ">
                        Üye başarıyla çıkış yaptı. Teşekkürler!
                    </p>
                    
                    <button onclick="location.reload()" style="
                        background: linear-gradient(45deg, #3498db, #2980b9);
                        color: white;
                        border: none;
                        padding: 15px 30px;
                        border-radius: 10px;
                        font-size: 1.1rem;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.3s ease;
                    " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0)'">
                        <i class="fas fa-home"></i> Ana Sayfaya Dön
                    </button>
                </div>
            </div>
        `;
    }

    // Çıkış sayfası göster
    showExitPage() {
        // Tüm sayfa içeriğini gizle
        document.body.innerHTML = '';
        
        // Çıkış sayfası oluştur
        document.body.innerHTML = `
            <div style="
                display: flex;
                justify-content: center;
                align-items: center;
                height: 100vh;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                margin: 0;
                padding: 0;
            ">
                <div style="
                    background: rgba(255, 255, 255, 0.95);
                    padding: 60px 80px;
                    border-radius: 20px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    text-align: center;
                    backdrop-filter: blur(10px);
                ">
                    <div style="
                        font-size: 4rem;
                        color: #e74c3c;
                        margin-bottom: 30px;
                    ">
                        <i class="fas fa-sign-out-alt"></i>
                    </div>
                    <h1 style="
                        color: #2c3e50;
                        font-size: 2.5rem;
                        margin-bottom: 20px;
                        font-weight: 700;
                    ">
                        Çıkış Yaptınız
                    </h1>
                    <p style="
                        color: #7f8c8d;
                        font-size: 1.2rem;
                        margin-bottom: 40px;
                    ">
                        Spor salonu üye takip sisteminden başarıyla çıkış yaptınız.
                    </p>
                </div>
            </div>
        `;
    }

    showMessage(message, type) {
        // Önceki mesajları temizle
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;
        messageDiv.style.display = 'block';

        const container = document.querySelector('.container');
        container.insertBefore(messageDiv, container.firstChild);

        // 3 saniye sonra mesajı kaldır
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
}

// Sistem başlat
let gymSystem;
document.addEventListener('DOMContentLoaded', () => {
    try {
        gymSystem = new GymMemberSystem();
        console.log('Sistem başarıyla başlatıldı');
    } catch (error) {
        console.error('Sistem başlatılırken hata:', error);
    }
});