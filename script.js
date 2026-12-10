document.addEventListener('DOMContentLoaded', () => {

    // ================== BİLDİRİM YÖNETİMİ ==================
    let notifications = [
        { id: 1, icon: 'fa-envelope', text: 'E-postanı doğrula' },
        { id: 2, icon: 'fa-plane', text: 'Hazır mısın? Uçuş ayarla' },
        { id: 3, icon: 'fa-compass', text: 'Keşfet: Yeni rotalar' },
        { id: 4, icon: 'fa-star', text: 'KTD Puan fırsatları' },
        { id: 5, icon: 'fa-tag', text: 'Sana özel indirimler' }
    ];

    const notifList = document.getElementById('notifList');
    const notifBadge = document.getElementById('notifBadge');

    function renderNotifications() {
        if (!notifList) return;
        notifList.innerHTML = '';
        
        if (notifications.length === 0) {
            notifList.innerHTML = '<div class="notif-empty">Yeni bildiriminiz yok.</div>';
            notifBadge.style.display = 'none';
        } else {
            notifBadge.style.display = 'flex';
            notifBadge.textContent = notifications.length;
            
            notifications.forEach(n => {
                const item = document.createElement('div');
                item.className = 'notif-item';
                item.innerHTML = `<i class="fas ${n.icon}"></i> ${n.text}`;
                item.addEventListener('click', () => {
                    item.classList.add('removing');
                    setTimeout(() => {
                        notifications = notifications.filter(x => x.id !== n.id);
                        renderNotifications();
                    }, 300);
                });
                notifList.appendChild(item);
            });
        }
    }
    renderNotifications();

    // ================== HEADER KÜÇÜLME EFEKTİ ==================
    const mainHeader = document.getElementById('mainHeader');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            mainHeader.classList.add('shrink');
        } else {
            mainHeader.classList.remove('shrink');
        }
    });

    // ================== ÇARKIFELEK MANTIĞI ==================
    const wheel = document.getElementById('wheel');
    const spinBtn = document.getElementById('spinBtn');
    
    // Çark dilimlerine denk gelen ödüller (8 dilim)
    const wheelPrizes = [
        { text: "100 Puan", type: "points", value: 100 },
        { text: "Boş", type: "empty", value: 0 },
        { text: "500 Puan", type: "points", value: 500 },
        { text: "50 TL İndirim", type: "coupon", value: "KTD50TL" },
        { text: "200 Puan", type: "points", value: 200 },
        { text: "Boş", type: "empty", value: 0 },
        { text: "1000 Puan", type: "points", value: 1000 },
        { text: "Bilet İndirimi", type: "coupon", value: "KTD1AL1BEDAVA" }
    ];

    // Çarkın üzerindeki yazıları oluştur
    function setupWheelText() {
        if(!wheel) return;
        wheel.innerHTML = ''; // Önceki yazıları temizle
        
        // Dilim açısı 45 derece (360/8)
        const segmentAngle = 45;
        
        wheelPrizes.forEach((prize, index) => {
            const span = document.createElement('span');
            span.className = 'wheel-text';
            span.textContent = prize.text;
            
            // Açıyı hesapla: Dilimin merkezine denk gelecek şekilde
            const angle = (index * segmentAngle) + (segmentAngle / 2);
            
            // Transform origin'i ayarla ve döndür
            // Çark merkezine göre yerleştiriyoruz
            span.style.transform = `translate(-50%, -50%) rotate(${angle}deg) translateY(-110px) rotate(180deg)`;
            
            // Yazı rengi ve boyutu için stil
            if (index % 2 === 0) {
                span.style.color = '#ffffff'; // Kırmızı zemin üzerine beyaz
            } else {
                span.style.color = '#f5c518'; // Koyu zemin üzerine sarı
            }
            
            wheel.appendChild(span);
        });
    }
    setupWheelText();

    let isSpinning = false;
    window.spinWheel = () => {
        if (!currentUser) {
            alert("Çarkı çevirmek için lütfen giriş yapın veya üye olun!");
            document.getElementById('openLoginModal').click();
            return;
        }
        if (isSpinning) return;
        
        // Günlük limit kontrolü
        const today = new Date().toISOString().split('T')[0];
        const lastSpinDate = localStorage.getItem('ktd_last_spin_date');
        
        if (lastSpinDate === today) {
            alert("Bugünkü çevirme hakkınızı kullandınız. Lütfen yarın tekrar gelin!");
            return;
        }
        
        isSpinning = true;
        spinBtn.disabled = true;
        spinBtn.textContent = "...";
        
        // Rastgele bir dönüş açısı (6 tam tur = 2160 + rastgele)
        const randomDegrees = 2160 + Math.random() * 360;
        
        wheel.style.transform = `rotate(${randomDegrees}deg)`;
        
        // Dönüş bittikten sonra (6 saniye) ödülü hesapla
        setTimeout(() => {
            const normalizedAngle = randomDegrees % 360;
            const segmentIndex = Math.floor(normalizedAngle / 45);
            
            // Pointer yukarıda olduğu için, saat yönünün tersine hesaplama
            const adjustedIndex = 7 - segmentIndex;
            
            const prize = wheelPrizes[adjustedIndex % 8];

            // Ödülü ver
            processPrize(prize);
            
            // Limiti kaydet
            localStorage.setItem('ktd_last_spin_date', today);
            
            // Sıfırla
            setTimeout(() => {
                isSpinning = false;
                spinBtn.disabled = true; // Bir daha çeviremesin (limit doldu)
                spinBtn.textContent = "Yarın";
                wheel.style.transition = 'none';
                wheel.style.transform = `rotate(0deg)`;
                setTimeout(() => { wheel.style.transition = 'transform 6s cubic-bezier(0.1, 0.7, 0.1, 1)'; }, 50);
            }, 500);

        }, 6000); // 6 saniye bekle
    };

    // Sayfa yüklendiğinde limit kontrolü
    function checkSpinLimit() {
        const today = new Date().toISOString().split('T')[0];
        const lastSpinDate = localStorage.getItem('ktd_last_spin_date');
        
        if (lastSpinDate === today) {
            spinBtn.disabled = true;
            spinBtn.textContent = "Yarın";
        }
    }
    checkSpinLimit();

    function processPrize(prize) {
        const modal = document.getElementById('wheelResultModal');
        const winText = document.getElementById('wheelWinText');
        const winDesc = document.getElementById('wheelWinDesc');

        if (prize.type === 'empty') {
            winText.textContent = "Maalesef Boş Çıktı!";
            winDesc.textContent = "Bir dahaki sefere şansınız daha yaver gidebilir. Yarın tekrar deneyin!";
        } else if (prize.type === 'points') {
            currentUser.points = (currentUser.points || 0) + prize.value;
            
            let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
            const uIdx = users.findIndex(u => u.username === currentUser.username);
            if(uIdx !== -1) {
                users[uIdx].points = currentUser.points;
                localStorage.setItem('ktd_users', JSON.stringify(users));
            }
            localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
            
            winText.textContent = `${prize.value} KTD Puan Kazandınız!`;
            winDesc.textContent = "Puanlarınız anında hesabınıza yüklendi. Tebrikler!";
            
            updateUIForUser();
        } else if (prize.type === 'coupon') {
            winText.textContent = "İndirim Kuponu Kazandınız!";
            winDesc.innerHTML = `Kupon Kodunuz: <strong style="color:var(--brand-red); font-size:16px;">${prize.value}</strong><br>Ödeme adımında bu kodu kullanabilirsiniz.`;
        }

        modal.classList.add('active');
    }

    // ================== ESKİ SAHİPSİZ BİLETLERİ TEMİZLE ==================
    let allTickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
    let validTickets = allTickets.filter(t => t.owner && t.owner !== 'guest' && t.owner !== undefined);
    if (allTickets.length !== validTickets.length) {
        localStorage.setItem('ktd_tickets', JSON.stringify(validTickets));
    }

    // ================== SSS (Sıkça Sorulan Sorular) AKORDEON ==================
    window.toggleFaq = (element) => {
        const answer = element.nextElementSibling;
        const icon = element.querySelector('span');
        
        if (answer.style.maxHeight) {
            answer.style.maxHeight = null;
            icon.textContent = '▼';
        } else {
            document.querySelectorAll('.faq-answer').forEach(el => el.style.maxHeight = null);
            document.querySelectorAll('.faq-question span').forEach(el => el.textContent = '▼');
            
            answer.style.maxHeight = answer.scrollHeight + "px";
            icon.textContent = '▲';
        }
    };

    // ================== YOLCU SAYISI ==================
    let adults = 1;
    let children = 0;
    
    window.togglePassengerMenu = () => {
        const menu = document.getElementById('passengerMenu');
        menu.classList.toggle('hidden');
    };

    window.updatePassenger = (type, change) => {
        if (type === 'adult') {
            adults += change;
            if (adults < 1) adults = 1;
            if (adults > 8) adults = 8;
            document.getElementById('adultCount').textContent = adults;
        } else if (type === 'child') {
            children += change;
            if (children < 0) children = 0;
            if (children > 8) children = 8;
            document.getElementById('childCount').textContent = children;
        }
        
        let summary = `${adults} Yetişkin`;
        if (children > 0) summary += `, ${children} Çocuk`;
        document.getElementById('passengerSummary').textContent = summary;
    };

    // ================== VERİLER ==================
    const turkeyCities = ["Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"];

    const campaigns = [
        { from: "İstanbul", to: "Londra", price: "2.450 TL", code: "KTD1AL1BEDAVA", badge: "1 Alana 1 Bedava", img: "ucak.png" },
        { from: "İstanbul", to: "Paris", price: "1.200 TL", code: "KTD50INDIRIM", badge: "%50 İndirim", img: "ucak.png" },
        { from: "İstanbul", to: "New York", price: "3.800 TL", code: "KTDNYC", badge: "Fırsat", img: "ucak.png" },
        { from: "Ankara", to: "İzmir", price: "900 TL", code: "KTDIC", badge: "Yurt İçi", img: "ucak.png" },
        { from: "İstanbul", to: "Tokyo", price: "12.500 TL", code: "KTDTOKYO", badge: "Uzak Doğu", img: "ucak.png" },
        { from: "İzmir", to: "Berlin", price: "2.100 TL", code: "KTDBERLIN", badge: "Avrupa", img: "ucak.png" },
        { from: "Antalya", to: "Moskova", price: "3.200 TL", code: "KTDMOSKOVA", badge: "Kış Fırsatı", img: "ucak.png" },
        { from: "İstanbul", to: "Dubai", price: "4.500 TL", code: "KTDDUBAI", badge: "Körfez", img: "ucak.png" },
        { from: "Trabzon", to: "İstanbul", price: "750 TL", code: "KTDTRABZON", badge: "Yurt İçi", img: "ucak.png" },
        { from: "İstanbul", to: "Roma", price: "2.800 TL", code: "KTROMA", badge: "Kültür Turu", img: "ucak.png" }
    ];

    const coupons = [
        { code: "KTDKASIM", desc: "500 TL İndirim" },
        { code: "ILKUYE1000", desc: "İlk Üyeye 1000 TL İndirim" },
        { code: "ILKMISAFIR", desc: "İlk Misafir Bedava" },
        { code: "UYGULAMA1200", desc: "Uygulamaya Özel 1200 TL" },
        { code: "KTD50INDIRIM", desc: "%50 İndirim" },
        { code: "KTD1AL1BEDAVA", desc: "1 Alana 1 Bedava" }
    ];

    const fleet = [
        { model: "Boeing 787-9 Dreamliner", code: "KTD-001", capacity: 300, image: "ucak.png", status: "Aktif", speed: "903 km/s", hours: "08:00 - 22:00", desc: "Uzun menzilli, yakıt tasarruflu ve konforlu geniş gövde." },
        { model: "Airbus A350-900", code: "KTD-002", capacity: 342, image: "ucak.png", status: "Aktif", speed: "950 km/s", hours: "06:00 - 23:00", desc: "Yeni nesil motorlar ve geniş kabin ile sessiz uçuş." },
        { model: "Airbus A321neo", code: "KTD-003", capacity: 190, image: "ucak.png", status: "Aktif", speed: "830 km/s", hours: "07:00 - 21:00", desc: "Kısa ve orta menzil için ideal, modern tek koridor." },
        { model: "Boeing 737 MAX 8", code: "KTD-004", capacity: 168, image: "ucak.png", status: "Aktif", speed: "840 km/s", hours: "05:00 - 20:00", desc: "Yüksek yakıt verimliliği ve gelişmiş aerodinamik." },
        { model: "Airbus A330-300", code: "KTD-005", capacity: 280, image: "ucak.png", status: "Pasif (Bakımda)", speed: "870 km/s", hours: "Bakımda", desc: "Geniş gövde, uzun menzilli, şu an ağır bakımda." },
        { model: "Boeing 777-300ER", code: "KTD-006", capacity: 349, image: "ucak.png", status: "Pasif (Bakımda)", speed: "905 km/s", hours: "Bakımda", desc: "Yüksek kapasiteli, uzun menzilli, motor yenilemesinde." },
        { model: "Airbus A320neo", code: "KTD-007", capacity: 158, image: "ucak.png", status: "Aktif", speed: "833 km/s", hours: "06:00 - 22:00", desc: "Yakıt tasarrufu ve düşük emisyon." },
        { model: "Boeing 787-10 Dreamliner", code: "KTD-008", capacity: 330, image: "ucak.png", status: "Aktif", speed: "910 km/s", hours: "07:00 - 23:00", desc: "Dreamliner ailesinin en uzun versiyonu." },
        { model: "Airbus A319-100", code: "KTD-009", capacity: 132, image: "ucak.png", status: "Aktif", speed: "820 km/s", hours: "08:00 - 20:00", desc: "Kısa pistlerde dahi yüksek performans." },
        { model: "Boeing 737-800", code: "KTD-010", capacity: 166, image: "ucak.png", status: "Aktif", speed: "840 km/s", hours: "05:30 - 21:30", desc: "Klasik ve güvenilir, orta menzil." },
        { model: "Airbus A380-800", code: "KTD-011", capacity: 500, image: "ucak.png", status: "Pasif (Yıllık Bakım)", speed: "900 km/s", hours: "Bakımda", desc: "Dünyanın en büyük yolcu uçağı, çift katlı." },
        { model: "Boeing 767-300ER", code: "KTD-012", capacity: 269, image: "ucak.png", status: "Aktif", speed: "850 km/s", hours: "06:00 - 22:00", desc: "Orta-kısa menzil, geniş gövde." }
    ];

    let isUserLoggedIn = false;
    let currentUser = JSON.parse(localStorage.getItem('ktd_active_user') || 'null');
    if(currentUser) isUserLoggedIn = true;

    let selectedSeat = null;
    let currentTotal = 0; 
    let basePrice = 0;
    let pointsUsed = false;
    
    let currentBookingFrom = "İstanbul";
    let currentBookingTo = "Londra";
    let currentBookingDate = "15 Kasım 2026";
    let selectedAircraft = "Boeing 787-9 Dreamliner (KTD-001)";

    // ================== DİL ÇEVİRİSİ ==================
    let currentLang = localStorage.getItem('ktd_lang') || 'tr';
    function applyLanguage(lang) {
        document.querySelectorAll('[data-tr]').forEach(el => {
            el.textContent = el.getAttribute(`data-${lang}`);
        });
        document.getElementById('currentLang').textContent = lang.toUpperCase();
        localStorage.setItem('ktd_lang', lang);
    }
    applyLanguage(currentLang);

    const langToggle = document.getElementById('langToggle');
    if(langToggle) {
        langToggle.addEventListener('click', () => {
            currentLang = currentLang === 'tr' ? 'en' : 'tr';
            applyLanguage(currentLang);
        });
    }

    // ================== ARAMA ÇUBUĞU ==================
    const siteSearch = document.getElementById('siteSearch');
    if(siteSearch) {
        siteSearch.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = siteSearch.value.trim();
                if (query) {
                    const found = window.find(query);
                    if (!found) alert(`"${query}" bulunamadı.`);
                }
            }
        });
    }

    // ================== BİLDİRİM DROPDOWN TOGGLE ==================
    const notifBtn = document.getElementById('notifBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    if(notifBtn) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('active');
        });
    }
    document.addEventListener('click', (e) => {
        if(notifDropdown && !notifDropdown.contains(e.target) && e.target !== notifBtn) {
            notifDropdown.classList.remove('active');
        }
    });

    // ================== ÇEREZ YÖNETİMİ ==================
    const cookieBanner = document.getElementById('cookieBanner');
    if (!localStorage.getItem('ktd_cookie_consent') && cookieBanner) {
        setTimeout(() => cookieBanner.style.display = 'block', 1500);
    }
    window.acceptCookies = (accepted) => {
        localStorage.setItem('ktd_cookie_consent', accepted ? 'all' : 'required');
        if(cookieBanner) cookieBanner.style.display = 'none';
    };

    // ================== SEKMELER ==================
    const wTabs = document.querySelectorAll('.w-tab');
    const wPanes = document.querySelectorAll('.w-pane');

    if (wTabs.length > 0) {
        wTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                wTabs.forEach(t => t.classList.remove('active'));
                wPanes.forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                const targetId = tab.getAttribute('data-target');
                const targetPane = document.getElementById(`pane-${targetId}`);
                if (targetPane) targetPane.classList.add('active');
            });
        });
    }

    // ================== PANOYA KOPYALAMA ==================
    function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text);
        } else {
            const textArea = document.createElement("textarea");
            textArea.value = text;
            textArea.style.position = "absolute";
            textArea.style.left = "-999999px";
            document.body.prepend(textArea);
            textArea.select();
            try { document.execCommand('copy'); } catch (error) { console.error(error); } finally { textArea.remove(); }
        }
        alert(`"${text}" kodu panoya kopyalandı!`);
    }

    // ================== TEMA YÖNETİMİ ==================
    const themeToggleBtn = document.getElementById('themeToggle');
    let currentTheme = localStorage.getItem('ktd_theme') || 'light';
    function applyTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('ktd_theme', theme);
        if(themeToggleBtn) themeToggleBtn.innerHTML = theme === 'light' ? '🌙 Karanlık Mod' : '☀️ Aydınlık Mod';
    }
    applyTheme(currentTheme);
    
    if(themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            currentTheme = currentTheme === 'light' ? 'dark' : 'light';
            applyTheme(currentTheme);
        });
    }

    // ================== KULLANICI DURUMU VE KTD PUAN ==================
    const btnLogin = document.getElementById('openLoginModal');
    const btnProfile = document.getElementById('userProfileBtn');
    const milesBadge = document.getElementById('milesBadge');

    function updateUIForUser() {
        if (currentUser) {
            btnLogin.classList.add('hidden');
            btnProfile.classList.remove('hidden');
            btnProfile.innerHTML = `<i class="fas fa-user"></i> ${currentUser.name}`;
            isUserLoggedIn = true;
            if(currentUser.points !== undefined) {
                milesBadge.style.display = 'block';
                milesBadge.innerHTML = `⭐ ${currentUser.points} KTD Puan`;
            }
        } else {
            btnLogin.classList.remove('hidden');
            btnProfile.classList.add('hidden');
            milesBadge.style.display = 'none';
            isUserLoggedIn = false;
        }
    }
    updateUIForUser();

    // ================== ŞEHİR SEÇİMİ ==================
    const fromSelect = document.getElementById('fromCity');
    const toSelect = document.getElementById('toCity');
    if (fromSelect && toSelect) {
        turkeyCities.forEach(city => {
            fromSelect.add(new Option(city, city));
            toSelect.add(new Option(city, city));
        });
        fromSelect.value = "İstanbul";
        toSelect.value = "Londra"; 
    }

    const swapBtn = document.querySelector('.swap-btn');
    if(swapBtn && fromSelect && toSelect) {
        swapBtn.addEventListener('click', () => {
            const temp = fromSelect.value;
            fromSelect.value = toSelect.value;
            toSelect.value = temp;
        });
    }

    // ================== KAMPANYALAR ==================
    const track = document.getElementById('campaignTrack');
    if (track) {
        campaigns.forEach(c => {
            const card = document.createElement('div');
            card.className = 'price-card';
            card.style.minWidth = '280px';
            
            card.addEventListener('click', () => {
                if(fromSelect && toSelect) {
                    if (!Array.from(fromSelect.options).some(o => o.value === c.from)) fromSelect.add(new Option(c.from, c.from));
                    if (!Array.from(toSelect.options).some(o => o.value === c.to)) toSelect.add(new Option(c.to, c.to));
                    fromSelect.value = c.from;
                    toSelect.value = c.to;
                    startBooking(c.from, c.to, "15 Kasım 2026", "Boeing 787-9 Dreamliner (KTD-001)");
                }
            });

            card.innerHTML = `
                <div class="price-img" style="background-image: url('${c.img}');">
                    <div class="campaign-badge">${c.badge}</div>
                    <div class="price-tag">${c.price}</div>
                </div>
                <div class="price-body">
                    <h3>${c.from} ➔ ${c.to}</h3>
                    <p>Kod: <strong>${c.code}</strong></p>
                </div>
            `;
            track.appendChild(card);
        });

        let scrollAmount = 0;
        let slideTimer = setInterval(() => {
            if (track.matches(':hover')) return;
            scrollAmount += 1;
            track.scrollLeft = scrollAmount;
            if (scrollAmount >= (track.scrollWidth - track.clientWidth)) scrollAmount = 0;
        }, 30); 
    }

    const prevBtn = document.getElementById('prevCampaign');
    const nextBtn = document.getElementById('nextCampaign');
    if(prevBtn) prevBtn.addEventListener('click', () => track.scrollBy({ left: -300, behavior: 'smooth' }));
    if(nextBtn) nextBtn.addEventListener('click', () => track.scrollBy({ left: 300, behavior: 'smooth' }));

    // ================== İNDİRİM KODLARI ==================
    const couponGrid = document.getElementById('couponGrid');
    if (couponGrid) {
        coupons.forEach(c => {
            const div = document.createElement('div');
            div.className = 'coupon-card'; 
            div.innerHTML = `<div class="coupon-desc">${c.desc}</div><div class="coupon-code">${c.code}</div>`;
            div.addEventListener('click', () => copyToClipboard(c.code));
            couponGrid.appendChild(div);
        });
    }

    // ================== FİLO SAYFASI ==================
    const fleetGrid = document.getElementById('fleetGrid');
    if(fleetGrid) {
        fleet.forEach(f => {
            const card = document.createElement('div');
            card.className = 'fleet-card';
            const statusColor = f.status.includes('Pasif') ? 'var(--brand-red)' : 'var(--success)';
            const isPassive = f.status.includes('Pasif');
            
            card.innerHTML = `
                <div class="fleet-img" style="background-image: url('${f.image}');"></div>
                <div class="fleet-info">
                    <h3>${f.model}</h3>
                    <p><strong>Kod:</strong> ${f.code}</p>
                    <p><strong>Kapasite:</strong> ${f.capacity} koltuk</p>
                    <p><strong>Hız:</strong> ${f.speed}</p>
                    <p><strong>Çalışma Saatleri:</strong> ${f.hours}</p>
                    <p><strong>Durum:</strong> <span style="color:${statusColor}; font-weight:bold;">${f.status}</span></p>
                    <p style="margin-top: 10px; font-size: 13px; font-style: italic;">"${f.desc}"</p>
                    <button class="btn-submit" style="margin-top: 15px; padding: 10px; font-size: 14px;" ${isPassive ? 'disabled' : `onclick="startBooking('İstanbul', 'Londra', '15 Kasım 2026', '${f.model} (${f.code})')"`}>
                        ${isPassive ? 'Bakımda' : 'Uçuşunu Ayarla'}
                    </button>
                </div>
            `;
            fleetGrid.appendChild(card);
        });
    }

    const showFleetSection = () => {
        document.getElementById('mainHome').classList.add('hidden');
        document.getElementById('bookingWizard').classList.add('hidden');
        document.getElementById('profileSection').classList.add('hidden');
        document.getElementById('fleetSection').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});
    };

    if(document.getElementById('navFleet')) document.getElementById('navFleet').addEventListener('click', showFleetSection);
    if(document.getElementById('quickFleet')) document.getElementById('quickFleet').addEventListener('click', showFleetSection);
    if(document.getElementById('footerFleet')) document.getElementById('footerFleet').addEventListener('click', showFleetSection);
    if(document.getElementById('backFromFleetBtn')) document.getElementById('backFromFleetBtn').addEventListener('click', () => {
        document.getElementById('fleetSection').classList.add('hidden');
        document.getElementById('mainHome').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});
    });

    // ================== PROFİL SAYFASI ==================
    const showProfileSection = () => {
        if(!currentUser) {
            document.getElementById('loginModal').classList.add('active');
            return;
        }
        
        document.getElementById('mainHome').classList.add('hidden');
        document.getElementById('bookingWizard').classList.add('hidden');
        document.getElementById('fleetSection').classList.add('hidden');
        document.getElementById('profileSection').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});

        document.getElementById('profileDisplayName').textContent = currentUser.name;
        document.getElementById('profileDisplayUsername').textContent = "@" + currentUser.username;
        document.getElementById('profileDisplayPoints').textContent = `⭐ ${currentUser.points || 0} KTD Puan`;
        document.getElementById('editName').value = currentUser.name;
        document.getElementById('editEmail').value = currentUser.email || '';
        document.getElementById('editPassword').value = '';

        renderTickets();
    };

    if(btnProfile) btnProfile.addEventListener('click', showProfileSection);
    if(document.getElementById('backFromProfileBtn')) document.getElementById('backFromProfileBtn').addEventListener('click', () => {
        document.getElementById('profileSection').classList.add('hidden');
        document.getElementById('mainHome').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});
    });

    // BİLETLERİ LİSTELEME
    const renderTickets = () => {
        const list = document.getElementById('myTicketsList');
        list.innerHTML = '';
        
        if (!currentUser) return;

        let tickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
        tickets = tickets.filter(t => t.owner === currentUser.username);

        if (tickets.length === 0) {
            list.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; background: var(--bg); border-radius: 16px; border: 1px dashed var(--border);">
                    <i class="fas fa-plane-slash" style="font-size: 40px; color: var(--text-light); margin-bottom: 15px;"></i>
                    <p style="color: var(--text-light); margin-bottom: 20px;">Henüz satın alınmış bir biletiniz bulunmamaktadır.</p>
                    <button class="btn-submit" style="width: auto; padding: 10px 30px;" onclick="goHome();">Ucuz Uçuş Ara</button>
                </div>
            `;
            return;
        }

        tickets.forEach(t => {
            const card = document.createElement('div');
            card.className = 'ticket-card';
            card.innerHTML = `
                <h4>${t.from} ➔ ${t.to} <span style="font-size: 14px; background: var(--bg); padding: 3px 8px; border-radius: 5px;">PNR: ${t.pnr}</span></h4>
                <div class="ticket-detail-row"><span>Uçuş Numarası:</span><span>${t.flightCode}</span></div>
                <div class="ticket-detail-row"><span>Uçuş Durumu:</span><span style="color: var(--success);">Zamanında</span></div>
                <div class="ticket-detail-row"><span>Tarih:</span><span>${t.date}</span></div>
                <div class="ticket-grid">
                    <div>
                        <div class="ticket-detail-row"><span>Kalkış:</span><span>${t.from} (${t.departTime || '09:00'})</span></div>
                        <div class="ticket-detail-row"><span>Terminal / Kapı:</span><span>${t.terminal || 'A'} / ${t.gate || '1'}</span></div>
                    </div>
                    <div>
                        <div class="ticket-detail-row"><span>Varış:</span><span>${t.to} (${t.arriveTime || '11:00'})</span></div>
                        <div class="ticket-detail-row"><span>Biniş Saati:</span><span>${t.boardingTime || '08:30'}</span></div>
                    </div>
                </div>
                <div class="ticket-detail-row" style="margin-top: 15px;"><span>Yolcu Adı:</span><span>${currentUser.name}</span></div>
                <div class="ticket-detail-row"><span>Koltuk:</span><span>${t.seat}</span></div>
                <div class="ticket-detail-row"><span>Uçak:</span><span>${t.aircraft}</span></div>
                <div class="ticket-detail-row"><span>Yolcu Sayısı:</span><span>${t.adults} Yetişkin, ${t.children} Çocuk</span></div>
                <div class="ticket-detail-row"><span>Bagaj Hakkı:</span><span>20 kg + 8 kg Kabin</span></div>
                <div class="ticket-detail-row"><span>Toplam Tutar:</span><span style="color: var(--brand-red);">${t.total.toLocaleString('tr-TR')} TL</span></div>
            `;
            list.appendChild(card);
        });
    };

    if(document.getElementById('saveProfileChangesBtn')) {
        document.getElementById('saveProfileChangesBtn').addEventListener('click', () => {
            const newName = document.getElementById('editName').value.trim();
            const newEmail = document.getElementById('editEmail').value.trim();
            const newPass = document.getElementById('editPassword').value.trim();
            const msg = document.getElementById('editProfileMsg');

            if (!newName) {
                msg.style.color = 'var(--brand-red)';
                msg.textContent = "Ad Soyad boş bırakılamaz.";
                return;
            }

            let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
            const idx = users.findIndex(u => u.username === currentUser.username);
            
            if (idx !== -1) {
                users[idx].name = newName;
                users[idx].email = newEmail;
                if (newPass) users[idx].password = newPass;
                
                localStorage.setItem('ktd_users', JSON.stringify(users));
                
                currentUser.name = newName;
                currentUser.email = newEmail;
                localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
                
                msg.style.color = 'var(--success)';
                msg.textContent = "Bilgiler başarıyla güncellendi!";
                updateUIForUser();
                document.getElementById('profileDisplayName').textContent = newName;
                renderTickets();
            }
        });
    }

    if(document.getElementById('logoutProfileBtn')) {
        document.getElementById('logoutProfileBtn').addEventListener('click', () => {
            localStorage.removeItem('ktd_active_user');
            currentUser = null;
            updateUIForUser();
            document.getElementById('profileSection').classList.add('hidden');
            document.getElementById('mainHome').classList.remove('hidden');
            alert("Çıkış yapıldı.");
        });
    }

    // ================== NAVİGASYON ==================
    window.goHome = () => {
        document.getElementById('mainHome').classList.remove('hidden');
        document.getElementById('bookingWizard').classList.add('hidden');
        document.getElementById('fleetSection').classList.add('hidden');
        document.getElementById('profileSection').classList.add('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});
        resetBooking();
    };

    if(document.getElementById('logoHomeBtn')) document.getElementById('logoHomeBtn').addEventListener('click', goHome);
    if(document.getElementById('footerLogo')) document.getElementById('footerLogo').addEventListener('click', goHome);
    if(document.getElementById('backToHomeBtn')) document.getElementById('backToHomeBtn').addEventListener('click', goHome);

    if(document.getElementById('navBook')) {
        document.getElementById('navBook').addEventListener('click', () => {
            goHome();
            const widget = document.getElementById('mainSearchWidget');
            if(widget) {
                widget.scrollIntoView({ behavior: 'smooth', block: 'center' });
                widget.classList.add('highlight-border');
                setTimeout(() => { widget.classList.remove('highlight-border'); }, 2000);
            }
        });
    }

    if(document.getElementById('navSupport')) {
        document.getElementById('navSupport').addEventListener('click', () => {
            goHome();
            setTimeout(() => document.getElementById('supportSection').scrollIntoView({ behavior: 'smooth' }), 100);
        });
    }
    
    if(document.getElementById('quickSupport')) {
        document.getElementById('quickSupport').addEventListener('click', () => {
            goHome();
            setTimeout(() => document.getElementById('supportSection').scrollIntoView({ behavior: 'smooth' }), 100);
        });
    }

    if(document.getElementById('navContact')) document.getElementById('navContact').addEventListener('click', () => document.getElementById('contactModal').classList.add('active'));

    // CHECK-IN İŞLEMİ
    if(document.getElementById('checkinBtn')) {
        document.getElementById('checkinBtn').addEventListener('click', () => {
            const code = document.getElementById('checkinCode').value.trim().toUpperCase();
            const surname = document.getElementById('checkinSurname').value.trim().toUpperCase();
            
            if(!code || !surname) {
                alert("Lütfen PNR kodu ve soyadınızı girin.");
                return;
            }
            
            let tickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
            const ticket = tickets.find(t => t.pnr === code);
            
            if (!ticket) {
                alert("Bu PNR koduna ait bir bilet bulunamadı.");
                return;
            }

            document.getElementById('bpName').textContent = ticket.owner.toUpperCase() + " " + surname;
            document.getElementById('bpFlight').textContent = ticket.flightCode;
            document.getElementById('bpFrom').textContent = ticket.from;
            document.getElementById('bpTo').textContent = ticket.to;
            document.getElementById('bpDate').textContent = ticket.date;
            document.getElementById('bpTime').textContent = ticket.boardingTime;
            document.getElementById('bpSeat').textContent = ticket.seat;
            document.getElementById('bpGate').textContent = ticket.gate;
            
            document.getElementById('checkinResultModal').classList.add('active');
        });
    }

    // UÇUŞ YÖNETİMİ İŞLEMİ
    let ticketToCancel = null;
    if(document.getElementById('manageBtn')) {
        document.getElementById('manageBtn').addEventListener('click', () => {
            const code = document.getElementById('manageCode').value.trim().toUpperCase();
            if(!code) {
                alert("Lütfen PNR kodu girin.");
                return;
            }
            
            let tickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
            const ticket = tickets.find(t => t.pnr === code);
            
            if (!ticket) {
                alert("Bu PNR koduna ait bir bilet bulunamadı.");
                return;
            }
            
            ticketToCancel = ticket;
            
            document.getElementById('manageDetails').innerHTML = `
                <p><strong>PNR:</strong> ${ticket.pnr}</p>
                <p><strong>Rota:</strong> ${ticket.from} ➔ ${ticket.to}</p>
                <p><strong>Tarih:</strong> ${ticket.date}</p>
                <p><strong>Uçuş Kodu:</strong> ${ticket.flightCode}</p>
                <p><strong>Yolcu:</strong> ${ticket.owner}</p>
            `;
            
            document.getElementById('manageResultModal').classList.add('active');
        });
    }

    window.cancelTicket = () => {
        if (!ticketToCancel) return;
        
        let tickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
        tickets = tickets.filter(t => t.pnr !== ticketToCancel.pnr);
        localStorage.setItem('ktd_tickets', JSON.stringify(tickets));
        
        alert("Biletiniz iptal edilmiştir. Ücret iadeniz 3-5 iş günü içinde yapılacaktır.");
        document.getElementById('manageResultModal').classList.remove('active');
        document.getElementById('manageCode').value = '';
        
        if (document.getElementById('profileSection').classList.contains('hidden') === false) {
            renderTickets();
        }
    };

    // UÇUŞ DURUMU SORGULAMA (MODAL İLE)
    if(document.getElementById('statusBtn')) {
        document.getElementById('statusBtn').addEventListener('click', () => {
            const code = document.getElementById('statusFlightCode').value.trim().toUpperCase();
            if(!code) {
                alert("Lütfen uçuş kodu girin.");
                return;
            }
            
            const statuses = ["Zamanında", "Rötarlı (+15 Dk)", "Rötarlı (+45 Dk)", "Kapı Değişikliği"];
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
            
            document.getElementById('flightStatusContent').innerHTML = `
                <div class="ticket-detail-row" style="font-size: 16px; margin-bottom: 15px; border-bottom: 2px solid var(--border); padding-bottom: 10px;">
                    <span>Uçuş Kodu:</span><span style="color: var(--brand-red); font-size: 18px;">${code}</span>
                </div>
                <div class="ticket-detail-row"><span>Kalkış:</span><span>İstanbul (IST)</span></div>
                <div class="ticket-detail-row"><span>Varış:</span><span>Londra (LHR)</span></div>
                <div class="ticket-detail-row"><span>Planlanan Kalkış:</span><span>14:30</span></div>
                <div class="ticket-detail-row"><span>Terminal / Kapı:</span><span>Terminal D / Kapı 12</span></div>
                <div class="ticket-detail-row" style="margin-top: 15px; padding-top: 15px; border-top: 1px solid var(--border);">
                    <span>Durum:</span>
                    <span style="color: ${randomStatus.includes('Zamanında') ? 'var(--success)' : 'var(--brand-red)'}; font-weight: bold; font-size: 16px;">
                        ${randomStatus}
                    </span>
                </div>
            `;
            
            document.getElementById('flightStatusResultModal').classList.add('active');
        });
    }

    // ================== CANLI UÇUŞ TAKİBİ ==================
    let mapInitialized = false;
    if(document.getElementById('quickLiveFlights')) {
        document.getElementById('quickLiveFlights').addEventListener('click', () => {
            document.getElementById('liveFlightsModal').classList.add('active');
            if (!mapInitialized) {
                const map = L.map('map').setView([39.9334, 32.8597], 3);
                L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);
                const planeIcon = L.divIcon({ html: '<div style="font-size: 24px; transform: rotate(45deg);">✈️</div>', className: 'custom-plane-icon', iconSize: [30, 30] });
                const routes = [
                    { from: [41.0082, 28.9784], to: [51.5074, -0.1278], name: "İstanbul - Londra" },
                    { from: [41.0082, 28.9784], to: [40.7128, -74.0060], name: "İstanbul - New York" },
                    { from: [41.0082, 28.9784], to: [25.2048, 55.2708], name: "İstanbul - Dubai" }
                ];
                routes.forEach(route => {
                    L.polyline([route.from, route.to], {color: '#d90429', weight: 2, dashArray: '5, 10'}).addTo(map);
                    const randomProgress = Math.random() * 0.8 + 0.1;
                    const currentLat = route.from[0] + (route.to[0] - route.from[0]) * randomProgress;
                    const currentLng = route.from[1] + (route.to[1] - route.from[1]) * randomProgress;
                    L.marker([currentLat, currentLng], {icon: planeIcon}).addTo(map).bindPopup(`<b>${route.name}</b><br>Uçuş Devam Ediyor...`);
                });
                mapInitialized = true;
            }
        });
    }

    // ================== GİRİŞ / ÜYE OL / ADMİN ==================
    const loginModal = document.getElementById('loginModal');
    if(document.getElementById('openLoginModal')) {
        document.getElementById('openLoginModal').addEventListener('click', () => {
            loginModal.classList.add('active');
            switchTab('user');
        });
    }
    if(document.getElementById('closeLoginModal')) document.getElementById('closeLoginModal').addEventListener('click', () => loginModal.classList.remove('active'));

    const switchTab = (tab) => {
        document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
        document.getElementById('formUserLogin').classList.add('hidden');
        document.getElementById('formRegister').classList.add('hidden');
        document.getElementById('formAdmin').classList.add('hidden');
        
        if (tab === 'user') {
            document.getElementById('tabUser').classList.add('active');
            document.getElementById('formUserLogin').classList.remove('hidden');
        } else if (tab === 'register') {
            document.getElementById('tabRegister').classList.add('active');
            document.getElementById('formRegister').classList.remove('hidden');
        } else if (tab === 'admin') {
            document.getElementById('tabAdmin').classList.add('active');
            document.getElementById('formAdmin').classList.remove('hidden');
        }
    };

    document.getElementById('tabUser').addEventListener('click', () => switchTab('user'));
    document.getElementById('tabRegister').addEventListener('click', () => switchTab('register'));
    document.getElementById('tabAdmin').addEventListener('click', () => switchTab('admin'));
    document.getElementById('switchToRegister').addEventListener('click', (e) => { e.preventDefault(); switchTab('register'); });
    document.getElementById('switchToAdmin').addEventListener('click', (e) => { e.preventDefault(); switchTab('admin'); });
    document.getElementById('switchToUser').addEventListener('click', (e) => { e.preventDefault(); switchTab('user'); });

    document.getElementById('demoRegisterBtn').addEventListener('click', () => {
        const name = document.getElementById('regName').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const user = document.getElementById('regUsername').value.trim();
        const pass = document.getElementById('regPassword').value.trim();
        const err = document.getElementById('regError');
        
        if (!name || !email || !user || !pass) { 
            err.textContent = "Lütfen tüm alanları doldurun."; 
            return; 
        }
        
        let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
        if (users.find(u => u.username === user)) { 
            err.textContent = "Bu kullanıcı adı alınmış!"; 
            return; 
        }
        
        const newUser = { name, email, username: user, password: pass, points: 500 };
        users.push(newUser);
        localStorage.setItem('ktd_users', JSON.stringify(users));
        
        localStorage.setItem('ktd_active_user', JSON.stringify(newUser));
        currentUser = newUser;
        
        alert("Kayıt Başarılı! Hesabınıza 500 KTD Puan yüklendi. Otomatik giriş yapıldı.");
        updateUIForUser();
        loginModal.classList.remove('active');
    });

    document.getElementById('demoUserLoginBtn').addEventListener('click', () => {
        const user = document.getElementById('loginUsername').value.trim();
        const pass = document.getElementById('loginPassword').value.trim();
        const err = document.getElementById('loginError');
        if (!user || !pass) { err.textContent = "Lütfen bilgileri girin."; return; }
        let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
        const foundUser = users.find(u => u.username === user && u.password === pass);
        
        if (foundUser) {
            currentUser = foundUser;
            localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
            updateUIForUser();
            alert(`Hoş geldiniz, ${foundUser.name}!`);
            loginModal.classList.remove('active');
        } else { err.textContent = "Hatalı kullanıcı adı veya şifre!"; }
    });

    document.getElementById('doAdminLoginBtn').addEventListener('click', () => {
        const user = document.getElementById('adminUser').value.toUpperCase().trim();
        const pass = document.getElementById('adminPass').value.toUpperCase().trim();
        const errorDiv = document.getElementById('adminError');
        if (user === 'ADMİN') {
            if (pass === 'KARACA' || pass === 'TANRIVERDİ' || pass === 'DEMİR') {
                
                currentUser = { name: pass, username: 'admin', points: 9999 };
                localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
                isUserLoggedIn = true;
                
                updateUIForUser();
                alert(`Giriş Başarılı! Hoş geldin Yönetici ${pass}.`);
                loginModal.classList.remove('active');
            } else { errorDiv.textContent = "Hatalı şifre!"; }
        } else { errorDiv.textContent = "Hatalı kullanıcı adı!"; }
    });

    // ================== REZERVASYON ==================
    const mainHome = document.getElementById('mainHome');
    const bookingWizard = document.getElementById('bookingWizard');
    const step1 = document.getElementById('step1_seat');
    const step2 = document.getElementById('step2_services');
    const paymentModal = document.getElementById('paymentModal');
    const ticketModal = document.getElementById('ticketModal');

    const initSeatMap = () => {
        const grid = document.getElementById('seatGrid');
        grid.innerHTML = '';
        for (let i = 1; i <= 30; i++) {
            const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
            cols.forEach((col, index) => {
                if (index === 3) {
                    const aisle = document.createElement('div');
                    aisle.className = 'seat aisle';
                    grid.appendChild(aisle);
                }
                const seatCode = i + col;
                const seatDiv = document.createElement('div');
                seatDiv.className = 'seat';
                seatDiv.textContent = seatCode;
                let zoneClass = '', extraPrice = 0, zoneName = '';
                if (i >= 1 && i <= 5) { zoneClass = 'front'; extraPrice = 300; zoneName = 'Ön Bölge'; }
                else if (i >= 6 && i <= 20) { zoneClass = 'middle'; extraPrice = 100; zoneName = 'Orta Bölge'; }
                else { zoneClass = 'rear'; extraPrice = 0; zoneName = 'Arka Bölge'; }
                seatDiv.classList.add(zoneClass);
                seatDiv.dataset.extraPrice = extraPrice;
                seatDiv.dataset.zoneName = zoneName;
                if (Math.random() < 0.2) { seatDiv.classList.add('occupied'); } 
                else { seatDiv.addEventListener('click', () => selectSeat(seatDiv, seatCode, extraPrice, zoneName)); }
                grid.appendChild(seatDiv);
            });
        }
    };

    const selectSeat = (element, code, extraPrice, zoneName) => {
        if (selectedSeat) selectedSeat.classList.remove('selected');
        element.classList.add('selected');
        selectedSeat = element;
        document.getElementById('selectedSeatText').textContent = code;
        document.getElementById('seatPriceInfo').textContent = `(${zoneName} - +${extraPrice} TL)`;
        document.getElementById('paySeat').textContent = code;
        
        const totalBasePrice = (adults * basePrice) + (children * basePrice * 0.5);
        currentTotal = totalBasePrice + extraPrice;
        
        document.getElementById('totalPriceText').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
        document.getElementById('finalAmount').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
    };

    const resetBooking = () => {
        if(selectedSeat) { selectedSeat.classList.remove('selected'); selectedSeat = null; }
        document.getElementById('selectedSeatText').textContent = 'Yok';
        document.getElementById('seatPriceInfo').textContent = '';
        document.querySelectorAll('.extra-service-checkbox').forEach(cb => cb.checked = false);
        pointsUsed = false;
        
        basePrice = Math.floor(Math.random() * (5000 - 2500 + 1)) + 2500;
        
        const totalBasePrice = (adults * basePrice) + (children * basePrice * 0.5);
        currentTotal = totalBasePrice;
        
        document.getElementById('totalPriceText').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
        document.getElementById('finalAmount').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
        step1.classList.remove('hidden');
        step2.classList.add('hidden');
        
        document.getElementById('modalUserPoints').textContent = currentUser ? (currentUser.points || 0) : 0;
        document.getElementById('redeemPointsBtn').disabled = false;
        document.getElementById('pointsUsedMsg').style.display = 'none';
    };

    window.startBooking = (customFrom, customTo, customDate, aircraftModel) => {
        mainHome.classList.add('hidden');
        document.getElementById('fleetSection').classList.add('hidden');
        document.getElementById('profileSection').classList.add('hidden');
        bookingWizard.classList.remove('hidden');
        
        resetBooking();
        if (!document.getElementById('seatGrid').hasChildNodes()) initSeatMap();
        window.scrollTo({top: 0, behavior: 'smooth'});
        
        if (customFrom && customTo) {
            currentBookingFrom = customFrom;
            currentBookingTo = customTo;
            if (customDate) currentBookingDate = customDate;
        } else if (fromSelect && toSelect) {
            currentBookingFrom = fromSelect.value;
            currentBookingTo = toSelect.value;
            const dateInput = document.getElementById('departDate').value;
            if(dateInput) {
                const d = new Date(dateInput);
                currentBookingDate = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
            } else {
                currentBookingDate = "15 Kasım 2026";
            }
        }
        
        if (aircraftModel) {
            selectedAircraft = aircraftModel;
        } else {
            selectedAircraft = "Boeing 787-9 Dreamliner (KTD-001)";
        }
        
        const passengerText = `${adults} Yetişkin${children > 0 ? ', ' + children + ' Çocuk' : ''}`;
        document.getElementById('bookingRouteText').textContent = `${currentBookingFrom} ➔ ${currentBookingTo} | ${currentBookingDate} | ${selectedAircraft} | ${passengerText}`;
    };

    if(document.getElementById('searchFlightBtn')) {
        document.getElementById('searchFlightBtn').addEventListener('click', () => {
            const dateVal = document.getElementById('departDate').value;
            if (!dateVal) {
                alert("Lütfen gidiş tarihini seçin!");
                return;
            }
            startBooking();
        });
    }
    
    if(document.getElementById('quickSeat')) document.getElementById('quickSeat').addEventListener('click', () => startBooking());

    if(document.getElementById('toStep2Btn')) {
        document.getElementById('toStep2Btn').addEventListener('click', () => {
            if (!selectedSeat) return alert("Lütfen önce bir koltuk seçin!");
            step1.classList.add('hidden');
            step2.classList.remove('hidden');
        });
    }

    if(document.getElementById('backToStep1Btn')) {
        document.getElementById('backToStep1Btn').addEventListener('click', () => {
            step1.classList.remove('hidden');
            step2.classList.add('hidden');
        });
    }

    document.querySelectorAll('.extra-service-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            if (e.target.checked) currentTotal += val;
            else currentTotal -= val;
            document.getElementById('totalPriceText').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
            document.getElementById('finalAmount').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
        });
    });

    if(document.getElementById('toPaymentBtn')) document.getElementById('toPaymentBtn').addEventListener('click', () => {
        document.getElementById('modalUserPoints').textContent = currentUser ? (currentUser.points || 0) : 0;
        paymentModal.classList.add('active');
    });
    if(document.getElementById('closePaymentModal')) document.getElementById('closePaymentModal').addEventListener('click', () => paymentModal.classList.remove('active'));

    window.redeemPoints = () => {
        if (!currentUser) {
            alert("Puan kullanmak için giriş yapmalısınız.");
            return;
        }
        if (pointsUsed) {
            alert("Puanınızı zaten kullandınız.");
            return;
        }
        const pointsNeeded = 500;
        const discountAmount = 100;
        
        if (currentUser.points >= pointsNeeded) {
            currentUser.points -= pointsNeeded;
            currentTotal = Math.max(0, currentTotal - discountAmount);
            
            let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
            const uIdx = users.findIndex(u => u.username === currentUser.username);
            if(uIdx !== -1) {
                users[uIdx].points = currentUser.points;
                localStorage.setItem('ktd_users', JSON.stringify(users));
            }
            localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
            
            document.getElementById('modalUserPoints').textContent = currentUser.points;
            document.getElementById('finalAmount').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
            document.getElementById('redeemPointsBtn').disabled = true;
            document.getElementById('pointsUsedMsg').style.display = 'block';
            pointsUsed = true;
            
            updateUIForUser();
        } else {
            alert(`Yetersiz puan. ${pointsNeeded} puana ihtiyacınız var.`);
        }
    };

    if(document.getElementById('applyCouponBtn')) {
        document.getElementById('applyCouponBtn').addEventListener('click', () => {
            const code = document.getElementById('couponCode').value.toUpperCase();
            const msg = document.getElementById('couponMsg');
            let discount = 0;
            if (code === 'KTDKASIM') discount = 500;
            else if (code === 'KTD50INDIRIM') discount = currentTotal * 0.5;
            
            if (discount > 0) {
                msg.style.display = 'block'; msg.style.color = 'var(--success)';
                msg.textContent = `İndirim uygulandı: -${discount} TL`;
                currentTotal = Math.max(0, currentTotal - discount);
                document.getElementById('finalAmount').textContent = currentTotal.toLocaleString('tr-TR') + ' TL';
            } else {
                msg.style.display = 'block'; msg.style.color = 'var(--brand-red)';
                msg.textContent = "Geçersiz kupon!";
            }
        });
    }

    if(document.getElementById('completePaymentBtn')) {
        document.getElementById('completePaymentBtn').addEventListener('click', () => {
            const tcNo = document.getElementById('tcNo').value.trim();
            if (!tcNo || tcNo.length !== 11) {
                alert("Lütfen 11 haneli TC Kimlik Numaranızı girin."); return;
            }
            if (!document.getElementById('cardName').value || !document.getElementById('cardNumber').value) {
                alert("Lütfen kart bilgilerini doldurun."); return;
            }
            
            const flightCode = 'KTD' + Math.floor(100 + Math.random() * 900);
            const pnr = 'X' + Math.floor(10000 + Math.random() * 90000) + 'KTD';
            
            const from = currentBookingFrom;
            const to = currentBookingTo;
            const date = new Date().toLocaleDateString('tr-TR');
            
            const depHour = String(Math.floor(8 + Math.random() * 12)).padStart(2, '0');
            const departTime = `${depHour}:${Math.random() < 0.5 ? '00' : '30'}`;
            const arriveTime = `${String(parseInt(depHour) + 2).padStart(2, '0')}:${Math.random() < 0.5 ? '15' : '45'}`;
            const boardingTime = `${String(parseInt(depHour) - 1).padStart(2, '0')}:${Math.random() < 0.5 ? '00' : '30'}`;
            const terminal = 'Terminal ' + (Math.random() < 0.5 ? 'A' : 'D');
            const gate = 'Kapı ' + Math.floor(1 + Math.random() * 20);
            const aircraft = selectedAircraft;
            const seat = selectedSeat ? selectedSeat.textContent : 'Atanmadı';
            
            const ticket = { 
                flightCode, pnr, from, to, date, 
                departTime, arriveTime, boardingTime, 
                terminal, gate, aircraft, seat, 
                total: currentTotal, 
                owner: currentUser ? currentUser.username : 'guest',
                adults, children
            };
            
            let tickets = JSON.parse(localStorage.getItem('ktd_tickets') || '[]');
            tickets.push(ticket);
            localStorage.setItem('ktd_tickets', JSON.stringify(tickets));

            if (currentUser) {
                currentUser.points = (currentUser.points || 0) + 150;
                
                let users = JSON.parse(localStorage.getItem('ktd_users') || '[]');
                const uIdx = users.findIndex(u => u.username === currentUser.username);
                if(uIdx !== -1) {
                    users[uIdx].points = currentUser.points;
                    localStorage.setItem('ktd_users', JSON.stringify(users));
                }
                
                localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
                updateUIForUser();
            }

            document.getElementById('ticketPnr').textContent = ticket.pnr;
            document.getElementById('ticketFlightCode').textContent = ticket.flightCode;
            document.getElementById('ticketFrom').textContent = ticket.from;
            document.getElementById('ticketTo').textContent = ticket.to;
            document.getElementById('ticketDate').textContent = ticket.date;
            document.getElementById('ticketTime').textContent = ticket.departTime;
            document.getElementById('ticketAircraft').textContent = ticket.aircraft;
            document.getElementById('ticketSeat').textContent = ticket.seat;
            document.getElementById('ticketTotal').textContent = ticket.total.toLocaleString('tr-TR') + ' TL';

            paymentModal.classList.remove('active');
            ticketModal.classList.add('active');
        });
    }

    // ================== GELİŞMİŞ CHATBOT ==================
    const chatbotToggle = document.getElementById('chatbotToggle');
    const chatWindow = document.getElementById('chatWindow');
    const closeChatBtn = document.getElementById('closeChatBtn');
    const sendChatBtn = document.getElementById('sendChatBtn');
    const chatInput = document.getElementById('chatInput');
    const chatBody = document.getElementById('chatBody');

    if(chatbotToggle) {
        chatbotToggle.addEventListener('click', () => {
            chatWindow.classList.toggle('open');
        });
    }

    if(closeChatBtn) {
        closeChatBtn.addEventListener('click', () => {
            chatWindow.classList.remove('open');
        });
    }

    const temizle = (text) => {
        return text.toLowerCase()
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g," ")
            .replace(/\s{2,}/g," ")
            .trim();
    };

    const handleChatSend = () => {
        const rawText = chatInput.value.trim();
        if (!rawText) return;
        
        const text = temizle(rawText);
        
        const userMsg = document.createElement('div');
        userMsg.className = 'chat-msg user';
        userMsg.textContent = rawText;
        chatBody.appendChild(userMsg);
        chatInput.value = '';

        setTimeout(() => {
            const botMsg = document.createElement('div');
            botMsg.className = 'chat-msg bot';
            
            if (!isUserLoggedIn) {
                botMsg.innerHTML = "Size site hakkında detaylı bilgi verebilmem için lütfen önce <a href='javascript:void(0)' onclick='document.getElementById(\"openLoginModal\").click(); document.getElementById(\"chatWindow\").classList.remove(\"open\");' style='color:var(--brand-red); font-weight:bold; text-decoration:underline;'>giriş yapın</a> veya <a href='javascript:void(0)' onclick='document.getElementById(\"openLoginModal\").click(); document.getElementById(\"tabRegister\").click(); document.getElementById(\"chatWindow\").classList.remove(\"open\");' style='color:var(--brand-red); font-weight:bold; text-decoration:underline;'>üye olun</a>.";
                chatBody.appendChild(botMsg);
                chatBody.scrollTop = chatBody.scrollHeight;
                return;
            }

            let response = "";

            if (text.includes('merhaba') || text.includes('selam') || text.includes('gunaydin') || text.includes('iyi aksamlar') || text.includes('hey') || text.includes('naber')) {
                response = "Merhaba! Ben KTD Asistan. Size bilet alma, koltuk seçimi, KTD Puan kullanımı, check-in işlemleri, uçuş durumu veya filo bilgileri gibi konularda yardımcı olabilirim. Aklınıza takılanı sorabilirsiniz.";
            }
            else if (text.includes('bilet') || text.includes('bilet al') || text.includes('nasil alinir') || text.includes('ucus ara') || text.includes('arama yap') || text.includes('satin al')) {
                response = "Bilet almak için ana sayfadaki arama motorunu kullanabilirsiniz. 'Nereden', 'Nereye' ve 'Tarih' bilgilerini doldurup 'Ucuz Uçuş Ara' butonuna tıklayın. Açılan koltuk haritasından dilediğiniz yeri seçtikten sonra ödeme adımına geçebilirsiniz.";
            }
            else if (text.includes('koltuk') || text.includes('koltuk secimi') || text.includes('nerede oturacagim') || text.includes('koltuk ucreti') || text.includes('cam kenari') || text.includes('koridor')) {
                response = "Koltuk seçimi uçuş aramasından sonra açılan 30 sıralı uçak haritasında yapılır. Ön bölge (1-5. sıralar) +300 TL, orta bölge (6-20. sıralar) +100 TL ek ücretlidir. Arka bölge ise ücretsizdir. İsterseniz koltuk seçmeden de devam edebilirsiniz, sistem size rastgele bir koltuk atar.";
            }
            else if (text.includes('puan') || text.includes('ktd puan') || text.includes('mil') || text.includes('indirim kazan') || text.includes('puan kullan')) {
                response = "KTD Puan, her uçuşunuzda kazandığınız sadakat puanıdır. İlk üye olduğunuzda 500 puan hediye edilir. Ödeme adımında 500 puanınızı kullanarak 100 TL indirim kazanabilirsiniz. Ayrıca her bilet alımında 150 puan daha kazanırsınız.";
            }
            else if (text.includes('checkin') || text.includes('check in') || text.includes('binis karti') || text.includes('boarding pass') || text.includes('pnr') || text.includes('ucaga nasil binerim')) {
                response = "Online check-in işlemleriniz için üst menüdeki 'Online Check-in' sekmesine tıklayın. PNR kodunuzu ve soyadınızı girerek uçağa biniş kartınızı (Boarding Pass) görüntüleyebilirsiniz. Check-in işlemleri uçuşunuzdan 24 saat önce açılır.";
            }
            else if (text.includes('ucus durumu') || text.includes('rotar') || text.includes('gecikme') || text.includes('iptal mi') || text.includes('ucus kodu') || text.includes('nerede ucak')) {
                response = "Uçuş durumunuzu öğrenmek için üst menüdeki 'Uçuş Durumu' sekmesini kullanabilirsiniz. Uçuş kodunuzu girdiğinizde size rötar, kapı değişikliği veya zamanında kalkış bilgilerini anında gösterecektir.";
            }
            else if (text.includes('filo') || text.includes('ucak') || text.includes('ucaklar') || text.includes('model') || text.includes('kapasite') || text.includes('hiz') || text.includes('bakimda')) {
                response = "Filomuzda 12 adet farklı uçak modeli bulunmaktadır. 'Filo' sekmesine tıklayarak her uçağın hızı, kapasitesi, çalışma saatleri ve bakım durumu hakkında detaylı bilgi alabilirsiniz. Bakımda olan uçaklar için rezervasyon yapılamaz.";
            }
            else if (text.includes('kayit') || text.includes('uye') || text.includes('giris') || text.includes('hesap') || text.includes('sifre') || text.includes('admin')) {
                response = "Sisteme kayıt olmak için sağ üstteki 'Giriş Yap / Üye Ol' butonuna tıklayabilirsiniz. Üye olduğunuzda 500 KTD Puan hediye edilir. Admin girişi için aynı ekrandan 'Yönetici Girişi' sekmesine geçebilirsiniz.";
            }
            else if (text.includes('iletisim') || text.includes('destek') || text.includes('yardim') || text.includes('telefon') || text.includes('mail') || text.includes('musteri hizmetleri')) {
                response = "Bize 444 0 849 numaralı çağrı merkezimizden veya destek@ktdairlines.com e-posta adresimizden ulaşabilirsiniz. Ayrıca ana sayfadaki 'Destek & İletişim' bölümünden de bize yazabilirsiniz.";
            }
            else if (text.includes('iptal') || text.includes('iade') || text.includes('degisiklik') || text.includes('bileti iptal')) {
                response = "Biletinizi uçuşunuzdan 24 saat öncesine kadar 'Uçuşunu Yönet' sekmesinden PNR kodunuzu girerek iptal edebilirsiniz. İptal işlemi sonrası ücret iadeniz 3-5 iş günü içinde yapılır.";
            }
            else if (text.includes('sss') || text.includes('sikca sorulan') || text.includes('sorular')) {
                response = "Sıkça sorulan sorulara ana sayfanın alt kısmından ulaşabilirsiniz. Bagaj hakkı, iptal koşulları, check-in zamanı gibi birçok sorunun cevabı orada mevcut.";
            }
            else if (text.includes('tesekkur') || text.includes('sagol') || text.includes('ellerine saglik') || text.includes('harika') || text.includes('super')) {
                response = "Rica ederim! Size yardımcı olabildiysem ne mutlu bana. İyi uçuşlar dilerim. Başka bir sorunuz olursa buradayım!";
            }
            else {
                response = "Bunu tam olarak anlayamadım. Ben bir KTD AIRLINES asistanıyım ve sadece sitemizle ilgili konularda size yardımcı olabilirim. Bilet alımı, koltuk seçimi, KTD Puan, check-in veya uçuş durumu gibi konularda soru sorabilirsiniz.";
            }
            
            botMsg.textContent = response;
            chatBody.appendChild(botMsg);
            chatBody.scrollTop = chatBody.scrollHeight;
        }, 600);
        
        chatBody.scrollTop = chatBody.scrollHeight;
    };

    if(sendChatBtn) sendChatBtn.addEventListener('click', handleChatSend);
    if(chatInput) chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleChatSend(); });
});
