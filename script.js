document.addEventListener('DOMContentLoaded', () => {
    const savedDesign = (() => {
        try { return JSON.parse(localStorage.getItem('ktd_design_config') || 'null'); }
        catch (error) { console.error('Görünüm ayarı okunamadı:', error); return null; }
    })();
    const operationConfig = (() => {
        try { return JSON.parse(localStorage.getItem('ktd_operation_config') || 'null') || {}; }
        catch (error) { console.error('Operasyon ayarı okunamadı:', error); return {}; }
    })();
    if (savedDesign) {
        const root = document.documentElement;
        if (savedDesign.brand) root.style.setProperty('--brand-red', savedDesign.brand);
        if (savedDesign.dark) root.style.setProperty('--brand-dark', savedDesign.dark);
        if (savedDesign.accent) root.style.setProperty('--brand-yellow', savedDesign.accent);
        if (savedDesign.font) document.body.style.fontFamily = `${savedDesign.font}, sans-serif`;
        if (savedDesign.radius) root.style.setProperty('--admin-card-radius', `${Number(savedDesign.radius)}px`);
    }
    const showSiteToast = message => {
        let toast = document.getElementById('siteToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'siteToast';
            toast.className = 'site-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('visible');
        clearTimeout(toast.hideTimer);
        toast.hideTimer = setTimeout(() => toast.classList.remove('visible'), 4200);
    };
    const setPageTheme = page => {
        document.body.classList.remove('view-profile', 'view-fleet', 'view-booking');
        if (page) document.body.classList.add(`view-${page}`);
    };

    // ================== BİLDİRİM YÖNETİMİ ==================
    const defaultNotifications = [
        { id: 1, icon: 'fa-envelope', text: 'E-postanı doğrula' },
        { id: 2, icon: 'fa-plane', text: 'Uçuş değişiklikleri bu alanda gösterilir.' },
        { id: 3, icon: 'fa-ticket', text: 'Check-in uçuşunuzdan 24 saat önce açılır.' },
        { id: 4, icon: 'fa-star', text: 'KTD Puan fırsatlarını kaçırmayın.' },
        { id: 5, icon: 'fa-tag', text: 'Yeni kampanya bildirimleri burada görünür.' }
    ];
    let notifications = [];

    const notifContainer = document.getElementById('notifContainer');
    const notifList = document.getElementById('notifList');
    const notifBadge = document.getElementById('notifBadge');

    function notificationStorageKey() {
        return currentUser ? `ktd_notifications_${encodeURIComponent(currentUser.username)}` : null;
    }

    function loadNotifications() {
        const key = notificationStorageKey();
        if (!key) {
            notifications = [];
            return;
        }
        const saved = localStorage.getItem(key);
        if (saved === null) {
            notifications = [...defaultNotifications];
            localStorage.setItem(key, JSON.stringify(notifications));
            return;
        }
        try {
            const parsed = JSON.parse(saved);
            notifications = Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error('Bildirimler okunamadı:', error);
            notifications = [];
            localStorage.setItem(key, '[]');
        }
    }

    function renderNotifications() {
        if (!notifList) return;
        notifList.innerHTML = '';
        const storageKey = notificationStorageKey();
        if (!storageKey) {
            if (notifContainer) notifContainer.classList.add('hidden');
            notifBadge.style.display = 'none';
            return;
        }
        if (notifContainer) notifContainer.classList.remove('hidden');
        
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
                        localStorage.setItem(storageKey, JSON.stringify(notifications));
                        renderNotifications();
                    }, 300);
                });
                notifList.appendChild(item);
            });
        }
    }
    const pushNotification = (text, icon = 'fa-bell', username = currentUser?.username) => {
        if (!username) return;
        const key = `ktd_notifications_${encodeURIComponent(username)}`;
        let items = [];
        try {
            const stored = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(stored)) items = stored;
        } catch (error) {
            console.error('Bildirim listesi okunamadı:', error);
        }
        items.unshift({ id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, icon, text, createdAt: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(items));
        if (currentUser?.username === username) {
            notifications = items;
            renderNotifications();
        }
    };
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
    
    // Çark ödülleri
    const wheelPrizes = [
        { text: "250 Puan", type: "points", value: 250 },
        { text: "500 Puan", type: "points", value: 500 },
        { text: "500 TL", type: "coupon", value: "KTD500TL", discount: 500 },
        { text: "75 Puan", type: "points", value: 75 },
        { text: "1000 TL", type: "coupon", value: "KTD1000TL", discount: 1000 },
        { text: "1000 Puan", type: "points", value: 1000 },
        { text: "Joker", type: "joker", value: 1 },
        { text: "200 TL", type: "coupon", value: "KTD200TL", discount: 200 },
        { text: "%50 Bagaj", type: "coupon", value: "KTDBAGAJ50", category: "baggage" },
        { text: "%50 Uçuş", type: "coupon", value: "KTD50UCUS", discount: 0.5, category: "flight-percent" }
    ];

    // Çarkın üzerindeki yazıları oluştur
    function setupWheelText() {
        if(!wheel) return;
        wheel.innerHTML = ''; // Önceki yazıları temizle
        
        const segmentAngle = 360 / wheelPrizes.length;
        const colors = wheelPrizes.map((_, index) => index % 2 === 0 ? '#d90429' : '#1a1a2e');
        wheel.style.background = `conic-gradient(${colors.map((color, index) => `${color} ${index * segmentAngle}deg ${(index + 1) * segmentAngle}deg`).join(', ')})`;
        
        wheelPrizes.forEach((prize, index) => {
            const position = document.createElement('span');
            position.className = 'wheel-label-position';
            const label = document.createElement('span');
            label.className = 'wheel-text';
            label.textContent = prize.text;
            if (prize.text.length > 16) label.classList.add('wheel-text-extra-long');
            else if (prize.text.length > 12) label.classList.add('wheel-text-long');

            const centerAngle = index * segmentAngle + segmentAngle / 2;
            let textAngle = centerAngle - 90;
            if (textAngle > 90 || textAngle < -90) textAngle += 180;
            position.style.transform = `rotate(${centerAngle}deg) translateY(-115px)`;
            label.style.transform = `translate(-50%, -50%) rotate(${textAngle - centerAngle}deg)`;
            
            // Yazı rengi ve boyutu için stil
            if (index % 2 === 0) {
                label.style.color = '#ffffff'; // Kırmızı zemin üzerine beyaz
            } else {
                label.style.color = '#f5c518'; // Koyu zemin üzerine sarı
            }
            
            position.appendChild(label);
            wheel.appendChild(position);
        });
    }
    setupWheelText();

    let isSpinning = false;
    let currentWheelCouponCode = '';
    function wheelDate() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }

    function wheelStorageKey() {
        return currentUser ? `ktd_wheel_${encodeURIComponent(currentUser.username)}` : null;
    }

    function getWheelState() {
        if (!currentUser) return { date: wheelDate(), spins: 0, bonusSpins: 0 };
        const key = wheelStorageKey();
        try {
            const state = JSON.parse(localStorage.getItem(key) || 'null');
            if (state && state.date === wheelDate()) {
                return {
                    date: state.date,
                    spins: Number(state.spins) || 0,
                    bonusSpins: Number(state.bonusSpins) || 0
                };
            }
        } catch (error) {
            localStorage.removeItem(key);
        }
        return { date: wheelDate(), spins: 0, bonusSpins: 0 };
    }

    function saveWheelState(state) {
        if (currentUser) localStorage.setItem(wheelStorageKey(), JSON.stringify(state));
    }

    function updateWheelButton() {
        if (!spinBtn) return;
        if (!currentUser) {
            spinBtn.disabled = false;
            spinBtn.textContent = 'ÇEVİR';
            return;
        }
        const state = getWheelState();
        const remaining = Math.max(0, 1 + state.bonusSpins - state.spins);
        spinBtn.disabled = isSpinning || remaining === 0;
        spinBtn.textContent = isSpinning ? '...' : remaining === 0 ? 'YARIN' : remaining > 1 ? `ÇEVİR ×${remaining}` : 'ÇEVİR';
    }

    window.spinWheel = () => {
        if (!currentUser) {
            alert("Çarkı çevirmek için lütfen giriş yapın veya üye olun!");
            document.getElementById('openLoginModal').click();
            return;
        }
        if (isSpinning) return;
        
        const state = getWheelState();
        const remaining = 1 + state.bonusSpins - state.spins;
        if (remaining <= 0) {
            alert("Bugünkü çevirme hakkınızı kullandınız. Lütfen yarın tekrar gelin!");
            return;
        }
        
        isSpinning = true;
        state.spins += 1;
        saveWheelState(state);
        updateWheelButton();
        
        // Rastgele bir dönüş açısı (6 tam tur = 2160 + rastgele)
        const randomDegrees = 2160 + Math.random() * 360;
        
        wheel.style.transform = `rotate(${randomDegrees}deg)`;
        
        // Dönüş bittikten sonra (6 saniye) ödülü hesapla
        setTimeout(() => {
            const normalizedAngle = randomDegrees % 360;
            const segmentAngle = 360 / wheelPrizes.length;
            const segmentIndex = (360 - normalizedAngle) % 360;
            const prizeIndex = Math.floor(segmentIndex / segmentAngle) % wheelPrizes.length;
            const prize = wheelPrizes[prizeIndex];

            // Ödülü ver
            processPrize(prize);
            
            // Sıfırla
            setTimeout(() => {
                isSpinning = false;
                wheel.style.transition = 'none';
                wheel.style.transform = `rotate(0deg)`;
                setTimeout(() => { wheel.style.transition = 'transform 6s cubic-bezier(0.1, 0.7, 0.1, 1)'; }, 50);
                updateWheelButton();
            }, 500);

        }, 6000); // 6 saniye bekle
    };

    function processPrize(prize) {
        const modal = document.getElementById('wheelResultModal');
        const winText = document.getElementById('wheelWinText');
        const winDesc = document.getElementById('wheelWinDesc');
        document.getElementById('copyWheelCouponBtn').classList.add('hidden');

        if (prize.type === 'empty') {
            winText.textContent = "Maalesef Boş Çıktı!";
            winDesc.textContent = "Bir dahaki sefere şansınız daha yaver gidebilir. Yarın tekrar deneyin!";
        } else if (prize.type === 'points') {
            currentUser.points = (Number(currentUser.points) || 0) + prize.value;
            persistCurrentUser();
            
            winText.textContent = `${prize.value} KTD Puan Kazandınız!`;
            winDesc.textContent = "Puanlarınız anında hesabınıza yüklendi. Tebrikler!";
            
            updateUIForUser();
        } else if (prize.type === 'coupon') {
            const coupon = createUserCoupon(prize);
            currentWheelCouponCode = coupon.code;
            winText.textContent = prize.category === 'baggage'
                ? '%50 Bagaj İndirimi Kazandınız!'
                : prize.category === 'flight-percent'
                    ? '%50 Uçuş İndirimi Kazandınız!'
                    : `${prize.discount} TL İndirim Kazandınız!`;
            winDesc.innerHTML = `Kupon Kodunuz: <strong style="color:var(--brand-red); font-size:16px;">${coupon.code}</strong><br>Uçuş rezervasyonunda ödeme adımında kullanabilirsiniz.`;
            document.getElementById('copyWheelCouponBtn').classList.remove('hidden');
            pushNotification(`${winText} Kupon: ${coupon.code}`, 'fa-ticket');
        } else if (prize.type === 'joker') {
            const state = getWheelState();
            if (state.spins === 1) {
                state.bonusSpins = Math.max(state.bonusSpins, 1);
                saveWheelState(state);
            }
            winText.textContent = 'Joker! Ekstra çevirme hakkı kazandınız!';
            winDesc.textContent = state.spins === 1
                ? 'Bugün bir kez daha çarkı çevirebilirsiniz. Bildirimlerinize de eklendi.'
                : 'Joker hakkınız kullanıldı. Yarın tekrar deneyin.';
            pushNotification('Joker kazandınız! Bugün çarkı bir kez daha çevirebilirsiniz.', 'fa-wand-magic-sparkles');
            if (notifDropdown) notifDropdown.classList.add('active');
        }

        modal.classList.add('active');
    }

    // ================== GÜVENLİ LOCALSTORAGE OKUMA ==================
    const readStoredArray = (key) => {
        try {
            const value = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(value) ? value : [];
        } catch (error) {
            console.warn(`${key} verisi okunamadı; varsayılan değer kullanılıyor.`);
            localStorage.removeItem(key);
            return [];
        }
    };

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
    let cats = 0;
    let dogs = 0;
    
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
        } else if (type === 'cat') {
            cats += change;
            if (cats < 0) cats = 0;
            if (cats > 4) cats = 4;
            document.getElementById('catCount').textContent = cats;
        } else if (type === 'dog') {
            dogs += change;
            if (dogs < 0) dogs = 0;
            if (dogs > 4) dogs = 4;
            document.getElementById('dogCount').textContent = dogs;
        }
        
        const totalPassengers = adults + children;
        let summary = `${totalPassengers} Yolcu`;
        if (children > 0) summary += ` (${adults} yetişkin, ${children} çocuk)`;
        const petParts = [];
        if (cats > 0) petParts.push(`${cats} kedi`);
        if (dogs > 0) petParts.push(`${dogs} köpek`);
        if (petParts.length) summary += ` · ${petParts.join(', ')}`;
        document.getElementById('passengerSummary').textContent = summary;
    };

    // ================== VERİLER ==================
    const turkeyCities = ["Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"];
    const internationalCities = ["Amsterdam", "Atina", "Bakü", "Barcelona", "Berlin", "Dubai", "Frankfurt", "İslamabad", "Kahire", "Kopenhag", "Londra", "Madrid", "Moskova", "New York", "Paris", "Roma", "Tahran", "Tokyo", "Toronto", "Viyana"];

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
    try {
        const managedCampaigns = JSON.parse(localStorage.getItem('ktd_campaigns') || 'null');
        if (Array.isArray(managedCampaigns)) campaigns.splice(0, campaigns.length, ...managedCampaigns);
    } catch (error) {
        console.error('Yönetilen kampanyalar okunamadı:', error);
    }

    const coupons = [
        { code: "KTDYILBASI", desc: "500 TL Yılbaşı İndirimi" },
        { code: "ILKUYE1000", desc: "İlk Üyeye 1000 TL İndirim" },
        { code: "ILKMISAFIR", desc: "İlk Misafir Bedava" },
        { code: "UYGULAMA1200", desc: "Uygulamaya Özel 1200 TL" },
        { code: "KTD50INDIRIM", desc: "%50 İndirim" },
        { code: "KTD1AL1BEDAVA", desc: "1 Alana 1 Bedava" },
        { code: "KTDYAZ150", desc: "Yaz uçuşlarında 150 TL indirim" },
        { code: "KTDROTA250", desc: "Seçili rotalarda 250 TL indirim" },
        { code: "KTDBAGAJ", desc: "Ek bagajda 100 TL indirim" },
        { code: "KTDILKUCUS", desc: "İlk uçuşta 300 TL indirim" }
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
    try {
        const managedFleet = JSON.parse(localStorage.getItem('ktd_fleet_config') || 'null');
        if (Array.isArray(managedFleet)) {
            managedFleet.forEach(item => {
                const plane = fleet.find(existing => existing.code === item.code);
                if (plane) {
                    if (Number(item.capacity) > 0) plane.capacity = Number(item.capacity);
                    if (item.status) plane.status = item.status;
                }
            });
        }
    } catch (error) {
        console.error('Yönetilen filo ayarları okunamadı:', error);
    }

    let isUserLoggedIn = false;
    let currentUser = null;
    try {
        currentUser = JSON.parse(localStorage.getItem('ktd_active_user') || 'null');
    } catch (error) {
        localStorage.removeItem('ktd_active_user');
    }
    if(currentUser) isUserLoggedIn = true;

    const userStorageKey = (name) => currentUser
        ? `ktd_${name}_${encodeURIComponent(currentUser.username)}`
        : null;
    const readUserRecords = (name) => {
        const key = userStorageKey(name);
        if (!key) return [];
        try {
            const value = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(value) ? value : [];
        } catch (error) {
            console.error(`Kullanıcı verisi okunamadı (${name}):`, error);
            return [];
        }
    };
    const writeUserRecords = (name, value) => {
        const key = userStorageKey(name);
        if (key) localStorage.setItem(key, JSON.stringify(value));
    };
    const createUserCoupon = (prize) => {
        const coupon = {
            id: `reward-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            code: `${prize.value}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
            category: prize.category || 'flight',
            discount: Number(prize.discount) || 0,
            used: false,
            createdAt: new Date().toISOString()
        };
        const ownedCoupons = readUserRecords('reward_coupons');
        ownedCoupons.push(coupon);
        writeUserRecords('reward_coupons', ownedCoupons);
        return coupon;
    };
    const persistCurrentUser = () => {
        if (!currentUser) return;
        const users = readStoredArray('ktd_users');
        const index = users.findIndex(user => user.username === currentUser.username);
        if (index >= 0) {
            users[index] = { ...users[index], ...currentUser };
            if (!currentUser.profilePhoto) delete users[index].profilePhoto;
            localStorage.setItem('ktd_users', JSON.stringify(users));
        }
        localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
        updateUIForUser();
    };

    let selectedSeat = null;
    let selectedSeats = [];
    let currentTotal = 0; 
    let basePrice = 0;
    let pointsUsed = false;
    let couponApplied = false;
    let appliedCoupon = null;
    let selectedReward = null;
    let selectedBaggageRewardId = '';
    let selectedMealRewardId = '';
    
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
        if (lang === 'tr') {
            try {
                const content = JSON.parse(localStorage.getItem('ktd_site_content') || 'null');
                if (content) {
                    if (content.title) document.getElementById('heroTitle').textContent = content.title;
                    if (content.subtitle) document.getElementById('heroSubtitle').textContent = content.subtitle;
                    if (content.bookLabel) document.getElementById('navBook').textContent = content.bookLabel;
                    if (content.email) document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
                        link.href = `mailto:${content.email}`;
                        if (link.textContent.includes('@')) link.textContent = content.email;
                    });
                }
            } catch (error) {
                console.error('Sayfa içeriği okunamadı:', error);
            }
        }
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
    document.getElementById('copyWheelCouponBtn').addEventListener('click', () => {
        if (currentWheelCouponCode) copyToClipboard(currentWheelCouponCode);
    });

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

    const renderProfileAvatar = () => {
        const image = document.getElementById('profileAvatarImage');
        const fallback = document.getElementById('profileAvatarFallback');
        const removeButton = document.getElementById('removeProfilePhoto');
        if (!image || !fallback) return;
        const photo = currentUser?.profilePhoto;
        image.classList.toggle('hidden', !photo);
        fallback.classList.toggle('hidden', Boolean(photo));
        if (photo) image.src = photo;
        else image.removeAttribute('src');
        removeButton?.classList.toggle('hidden', !photo);
    };

    function updateUIForUser() {
        if (currentUser) {
            document.body.classList.add('user-logged-in');
            btnLogin.classList.add('hidden');
            btnProfile.classList.remove('hidden');
            btnProfile.innerHTML = `<i class="fas fa-user"></i> ${currentUser.name}`;
            isUserLoggedIn = true;
            if(currentUser.points !== undefined) {
                milesBadge.style.display = 'block';
                milesBadge.innerHTML = currentUser.admin
                    ? '⭐ ∞ Sınırsız KTD Puan'
                    : `⭐ ${currentUser.points} KTD Puan`;
                milesBadge.setAttribute('aria-label', currentUser.admin ? 'Sınırsız KTD puan' : `${currentUser.points} KTD puan`);
            }
            document.body.classList.toggle('admin-mode', Boolean(currentUser.admin));
            const adminLink = document.getElementById('adminDashboardLink');
            if (adminLink) adminLink.classList.toggle('hidden', !currentUser.admin);
            document.getElementById('floatingAdminLink')?.classList.toggle('hidden', !currentUser.admin);
            document.getElementById('deleteOwnAccountBtn')?.classList.toggle('hidden', Boolean(currentUser.admin));
            renderProfileAvatar();
            loadNotifications();
            renderNotifications();
        } else {
            document.body.classList.remove('user-logged-in');
            btnLogin.classList.remove('hidden');
            btnProfile.classList.add('hidden');
            milesBadge.style.display = 'none';
            isUserLoggedIn = false;
            document.body.classList.remove('admin-mode');
            document.getElementById('adminDashboardLink')?.classList.add('hidden');
            document.getElementById('floatingAdminLink')?.classList.add('hidden');
            document.getElementById('deleteOwnAccountBtn')?.classList.add('hidden');
            renderProfileAvatar();
            notifications = [];
            renderNotifications();
        }
        window.dispatchEvent(new Event('ktd-user-state-change'));
        updateWheelButton();
    }
    updateUIForUser();

    const rewardCatalog = {
        flight: {
            title: 'Uçuş İndirimi',
            description: 'İndirim kuponunuzu ödeme adımında kullanabilirsiniz.',
            options: [
                { label: '150 TL indirim', points: 150, type: 'coupon', category: 'flight', value: 150 },
                { label: '350 TL indirim', points: 350, type: 'coupon', category: 'flight', value: 350 },
                { label: '500 TL indirim', points: 500, type: 'coupon', category: 'flight', value: 500 },
                { label: '750 TL indirim', points: 750, type: 'coupon', category: 'flight', value: 750 },
                { label: '1.000 TL indirim', points: 1000, type: 'coupon', category: 'flight', value: 1000 },
                { label: '1.500 TL indirim', points: 1500, type: 'coupon', category: 'flight', value: 1500 },
                { label: '2.000 TL indirim', points: 2000, type: 'coupon', category: 'flight', value: 2000 }
            ]
        },
        baggage: {
            title: 'Valiz Yükseltme',
            description: 'Puanla aldığınız ek bagaj hakkını bir uçuş rezervasyonunda kullanabilirsiniz.',
            options: [
                { label: '10 kg ek bagaj', points: 1000, type: 'service', category: 'baggage', kg: 10 },
                { label: '20 kg ek bagaj', points: 2000, type: 'service', category: 'baggage', kg: 20 },
                { label: '30 kg ek bagaj', points: 3000, type: 'service', category: 'baggage', kg: 30 }
            ]
        },
        'dining-hotel': {
            title: 'Yemek Menüsü / Otel İndirimi',
            description: 'Yemek menüsü hakkı uçuşta kullanılabilir; otel kuponu demo rezervasyonları içindir.',
            options: [
                { label: 'Yemek menüsü', points: 1000, type: 'service', category: 'meal' },
                { label: '1 gece otelde 1.000 TL indirim', points: 5000, type: 'coupon', category: 'hotel', value: 1000, nights: 1 },
                { label: '2 gece otelde 2.000 TL indirim', points: 10000, type: 'coupon', category: 'hotel', value: 2000, nights: 2 }
            ]
        }
    };

    const renderPointsStore = () => {
        if (!currentUser) return;
        const balance = Number(currentUser.points) || 0;
        document.getElementById('storePointsBalance').textContent = currentUser.admin ? '∞ Sınırsız' : balance.toLocaleString('tr-TR');
        const list = document.getElementById('pointsSpendingList');
        const records = readUserRecords('point_redemptions').slice().reverse();
        list.replaceChildren();
        if (!records.length) {
            list.textContent = 'Henüz KTD puan harcamanız yok.';
            return;
        }
        records.forEach(record => {
            const row = document.createElement('div');
            row.className = 'points-spending-item';
            const description = document.createElement('span');
            description.textContent = `${record.reward}${record.code ? ` — Kupon: ${record.code}` : ''}`;
            const date = document.createElement('small');
            date.textContent = new Date(record.createdAt).toLocaleDateString('tr-TR');
            const amount = document.createElement('strong');
            const refunded = record.type === 'refund';
            amount.textContent = `${refunded ? '+' : '-'}${record.points.toLocaleString('tr-TR')} puan`;
            if (refunded) amount.style.color = 'var(--success)';
            row.append(description, date, amount);
            list.appendChild(row);
        });
    };

    const openRewardModal = (category) => {
        if (!currentUser) {
            document.getElementById('loginModal').classList.add('active');
            return;
        }
        const config = rewardCatalog[category];
        selectedReward = null;
        document.getElementById('rewardModalTitle').textContent = config.title;
        document.getElementById('rewardModalDescription').textContent = config.description;
        const options = document.getElementById('rewardOptions');
        options.replaceChildren();
        config.options.forEach((option, index) => {
            const label = document.createElement('label');
            label.className = 'reward-option';
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'rewardOption';
            radio.value = String(index);
            radio.addEventListener('change', () => {
                selectedReward = option;
                document.getElementById('claimRewardBtn').disabled = false;
            });
            const text = document.createElement('span');
            text.textContent = `${option.label} — ${option.points.toLocaleString('tr-TR')} KTD puan`;
            label.append(radio, text);
            options.appendChild(label);
        });
        document.getElementById('claimRewardBtn').disabled = true;
        document.getElementById('pointsRewardModal').classList.add('active');
    };

    document.querySelectorAll('.reward-open-btn').forEach(button => {
        button.addEventListener('click', () => openRewardModal(button.dataset.reward));
    });
    document.getElementById('closePointsRewardModal').addEventListener('click', () => {
        document.getElementById('pointsRewardModal').classList.remove('active');
    });
    document.getElementById('claimRewardBtn').addEventListener('click', () => {
        if (!currentUser || !selectedReward) return;
        const balance = Number(currentUser.points) || 0;
        if (!currentUser.admin && balance < selectedReward.points) {
            alert(`Bu ödül için ${selectedReward.points.toLocaleString('tr-TR')} puan gerekiyor.`);
            return;
        }
        if (!window.confirm(`${selectedReward.label} ödülünü ${selectedReward.points.toLocaleString('tr-TR')} KTD puan karşılığında almak istediğinizden emin misiniz?`)) return;
        if (!currentUser.admin) currentUser.points = balance - selectedReward.points;
        let rewardDetails = { ...selectedReward };
        if (selectedReward.type === 'coupon') {
            const coupon = createUserCoupon({
                value: selectedReward.category === 'hotel' ? 'KTDHOTEL' : 'KTDPuan',
                discount: selectedReward.value,
                category: selectedReward.category
            });
            rewardDetails.code = coupon.code;
        } else {
            const serviceRewards = readUserRecords('service_rewards');
            rewardDetails.id = `service-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            rewardDetails.used = false;
            serviceRewards.push(rewardDetails);
            writeUserRecords('service_rewards', serviceRewards);
        }
        const redemptions = readUserRecords('point_redemptions');
        redemptions.push({
            reward: selectedReward.label,
            points: selectedReward.points,
            code: rewardDetails.code || '',
            createdAt: new Date().toISOString()
        });
        writeUserRecords('point_redemptions', redemptions);
        persistCurrentUser();
        renderPointsStore();
        pushNotification(`${selectedReward.label} ödülünüz hazır.`, 'fa-star');
        document.getElementById('pointsRewardModal').classList.remove('active');
        alert(`Tebrikler! ${selectedReward.label}${rewardDetails.code ? ` (${rewardDetails.code})` : ''} ödülünüz hazır. Güzel günlerde kullanın!`);
    });

    // ================== ŞEHİR SEÇİMİ ==================
    const fromSelect = document.getElementById('fromCity');
    const toSelect = document.getElementById('toCity');
    if (fromSelect && toSelect) {
        const addOptionIfMissing = (select, city) => {
            if (!Array.from(select.options).some(option => option.value === city)) {
                select.add(new Option(city, city));
            }
        };
        [...turkeyCities, ...internationalCities].forEach(city => {
            addOptionIfMissing(fromSelect, city);
            addOptionIfMissing(toSelect, city);
        });
        fromSelect.value = "İstanbul";
        toSelect.value = "Londra"; 

        const destinationPopover = document.getElementById('destinationsPopover');
        const showDestinationsBtn = document.getElementById('showDestinationsBtn');
        if (destinationPopover && showDestinationsBtn) {
            [...turkeyCities, ...internationalCities].forEach(city => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'destination-chip';
                button.textContent = city;
                button.addEventListener('click', () => {
                    toSelect.value = city;
                    destinationPopover.classList.add('hidden');
                });
                destinationPopover.appendChild(button);
            });
            showDestinationsBtn.addEventListener('click', () => destinationPopover.classList.toggle('hidden'));
        }

        document.querySelectorAll('input[name="trip"]').forEach(input => {
            input.addEventListener('change', () => {
                document.getElementById('returnDateField').classList.toggle('hidden', input.value !== 'roundtrip');
                document.getElementById('tripTypeHint')?.remove();
                if (input.value === 'multi' || input.value === 'stopover') {
                    const hint = document.createElement('small');
                    hint.id = 'tripTypeHint';
                    hint.className = 'trip-type-hint';
                    hint.textContent = input.value === 'multi'
                        ? 'Çoklu uçuş seçimi demo rezervasyonunda ilk bacak için uygulanır.'
                        : 'İstanbul aktarmalı Stopover seçeneği demo amaçlıdır.';
                    document.querySelector('.flight-search-options').appendChild(hint);
                }
            });
        });
            document.getElementById('rewardTicket').addEventListener('change', (event) => {
                document.getElementById('rewardTicketInfo').classList.toggle('hidden', !event.target.checked);
            });
        const renderPreviousSearches = () => {
            const list = document.getElementById('previousSearches');
            list.innerHTML = '';
            const recentSearches = readStoredArray('ktd_recent_searches').slice(0, 5);
            if (!recentSearches.length) {
                list.textContent = 'Henüz önceki aramanız yok.';
                return;
            }
            recentSearches.forEach(search => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'previous-search-chip';
                button.textContent = `${search.from} → ${search.to} · ${search.date}`;
                button.addEventListener('click', () => {
                    fromSelect.value = search.from;
                    toSelect.value = search.to;
                    document.getElementById('departDate').value = search.dateValue;
                    list.classList.add('hidden');
                });
                list.appendChild(button);
            });
        };
        document.getElementById('previousSearchesBtn').addEventListener('click', () => {
            const list = document.getElementById('previousSearches');
            list.classList.toggle('hidden');
            document.getElementById('previousFlights').classList.add('hidden');
            if (!list.classList.contains('hidden')) renderPreviousSearches();
        });
        document.getElementById('previousFlightsBtn').addEventListener('click', () => {
            const list = document.getElementById('previousFlights');
            list.innerHTML = '';
            list.classList.toggle('hidden');
            document.getElementById('previousSearches').classList.add('hidden');
            if (list.classList.contains('hidden')) return;
            if (!currentUser) {
                list.textContent = 'Önceki uçuşlarınızı görmek için giriş yapın.';
                return;
            }
            const tickets = readStoredArray('ktd_tickets').filter(ticket => ticket.owner === currentUser.username);
            if (!tickets.length) {
                list.textContent = 'Hesabınızda önceki uçuş bulunmuyor.';
                return;
            }
            tickets.slice(-5).reverse().forEach(ticket => {
                const chip = document.createElement('span');
                chip.className = 'previous-search-chip';
                chip.textContent = `${ticket.from} → ${ticket.to} · ${ticket.date} · ${ticket.pnr}`;
                list.appendChild(chip);
            });
        });

        const recordFlightSearch = () => {
            const departDate = document.getElementById('departDate').value;
            if (!departDate) {
                alert('Lütfen gidiş tarihini seçin.');
                return false;
            }
            if (fromSelect.value === toSelect.value) {
                alert('Kalkış ve varış noktaları farklı olmalıdır.');
                return false;
            }
            const recent = readStoredArray('ktd_recent_searches');
            const item = {
                from: fromSelect.value,
                to: toSelect.value,
                dateValue: departDate,
                date: new Date(`${departDate}T12:00:00`).toLocaleDateString('tr-TR')
            };
            const filtered = recent.filter(search => !(search.from === item.from && search.to === item.to && search.dateValue === item.dateValue));
            localStorage.setItem('ktd_recent_searches', JSON.stringify([item, ...filtered].slice(0, 5)));
            return true;
        };
        document.getElementById('searchFlightBtn').addEventListener('click', () => {
            if (recordFlightSearch()) showFlightComparison(fromSelect.value, toSelect.value, document.getElementById('departDate').value);
        });
        document.getElementById('hotelSearchBtn').addEventListener('click', () => {
            if (recordFlightSearch()) {
                alert('Uçak + otel paketi araması demo modunda. Önce uçuş adımına geçiliyor.');
                startBooking();
            }
        });
    }

    const swapBtn = document.querySelector('.swap-btn');
    if(swapBtn && fromSelect && toSelect) {
        swapBtn.addEventListener('click', () => {
            const temp = fromSelect.value;
            fromSelect.value = toSelect.value;
            toSelect.value = temp;
        });
    }

    function showFlightComparison(from, to, dateValue) {
        const comparison = document.getElementById('flightComparison');
        const base = Math.floor(Math.random() * 2500) + 2500;
        const offers = [
            { name: 'Ekonomi · Direkt', duration: '3 sa 45 dk', stops: 'Aktarmasız', fare: base },
            { name: 'Esnek · Direkt', duration: '3 sa 45 dk', stops: 'Değişiklik hakkı dahil', fare: base + 650 },
            { name: 'Avantaj · 1 aktarma', duration: '5 sa 20 dk', stops: '1 aktarma', fare: Math.max(900, base - 380) }
        ];
        comparison.replaceChildren();
        const title = document.createElement('h3');
        title.textContent = `${from} → ${to} · Uçuş seçenekleri`;
        const grid = document.createElement('div');
        grid.className = 'flight-comparison-grid';
        offers.forEach(offer => {
            const card = document.createElement('article');
            card.className = 'flight-offer';
            const price = document.createElement('strong');
            price.textContent = `${offer.fare.toLocaleString('tr-TR')} TL`;
            const name = document.createElement('span');
            name.textContent = offer.name;
            const route = document.createElement('span');
            route.textContent = `${offer.duration} · ${offer.stops}`;
            const choose = document.createElement('button');
            choose.type = 'button';
            choose.textContent = 'Bu uçuşu seç';
            choose.addEventListener('click', () => {
                const formattedDate = dateValue
                    ? new Date(`${dateValue}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
                    : '15 Kasım 2026';
                startBooking(from, to, formattedDate, 'Boeing 787-9 Dreamliner (KTD-001)', offer.fare);
            });
            card.append(price, name, route, choose);
            grid.appendChild(card);
        });
        comparison.append(title, grid);
        comparison.classList.remove('hidden');

        const alerts = readStoredArray('ktd_price_alerts');
        let changed = false;
        alerts.forEach(alert => {
            if (!alert.triggeredAt && alert.from === from && alert.to === to && base <= Number(alert.target)) {
                alert.triggeredAt = new Date().toISOString();
                pushNotification(`${from} → ${to} uçuş fiyatı hedefinizin altına düştü: ${base.toLocaleString('tr-TR')} TL.`, 'fa-bell', alert.username);
                changed = true;
            }
        });
        if (changed) localStorage.setItem('ktd_price_alerts', JSON.stringify(alerts));
        comparison.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    document.getElementById('priceAlertForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!currentUser || currentUser.admin) {
            alert('Fiyat uyarısı kurmak için yolcu hesabıyla giriş yapın.');
            return;
        }
        const target = Number(document.getElementById('priceAlertTarget').value);
        if (!Number.isFinite(target) || target <= 0) return alert('Geçerli bir fiyat hedefi girin.');
        const alerts = readStoredArray('ktd_price_alerts');
        const from = fromSelect.value;
        const to = toSelect.value;
        if (from === to) return alert('Kalkış ve varış noktaları farklı olmalıdır.');
        const existing = alerts.find(alert => alert.username === currentUser.username && alert.from === from && alert.to === to && !alert.triggeredAt);
        if (existing) existing.target = target;
        else alerts.push({ id: `price-alert-${Date.now()}`, username: currentUser.username, from, to, target, createdAt: new Date().toISOString() });
        localStorage.setItem('ktd_price_alerts', JSON.stringify(alerts));
        document.getElementById('priceAlertMessage').textContent = `${from} → ${to} için ${target.toLocaleString('tr-TR')} TL hedefi kaydedildi. Fiyat kontrolü arama sırasında yapılır (demo).`;
    });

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

    }

    const prevBtn = document.getElementById('prevCampaign');
    const nextBtn = document.getElementById('nextCampaign');
    let campaignAutoTimer = null;
    let campaignResumeTimer = null;
    let campaignDirection = 1;
    const scrollCampaigns = direction => {
        if (!track) return;
        const card = track.querySelector('.price-card');
        const distance = card ? card.getBoundingClientRect().width + 20 : 300;
        const maxScroll = track.scrollWidth - track.clientWidth;
        if (direction > 0 && track.scrollLeft >= maxScroll - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
        else if (direction < 0 && track.scrollLeft <= 4) track.scrollTo({ left: maxScroll, behavior: 'smooth' });
        else track.scrollBy({ left: direction * distance, behavior: 'smooth' });
    };
    const startCampaignAuto = () => {
        if (campaignAutoTimer) clearInterval(campaignAutoTimer);
        campaignAutoTimer = setInterval(() => scrollCampaigns(campaignDirection), 3500);
    };
    const pauseCampaignAuto = () => {
        if (campaignAutoTimer) clearInterval(campaignAutoTimer);
        if (campaignResumeTimer) clearTimeout(campaignResumeTimer);
        campaignResumeTimer = setTimeout(startCampaignAuto, 3000);
    };
    if(prevBtn) prevBtn.addEventListener('click', () => {
        campaignDirection = -1;
        scrollCampaigns(-1);
        pauseCampaignAuto();
    });
    if(nextBtn) nextBtn.addEventListener('click', () => {
        campaignDirection = 1;
        scrollCampaigns(1);
        pauseCampaignAuto();
    });
    if (track) startCampaignAuto();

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
        setPageTheme('fleet');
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
        setPageTheme('');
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
        
        setPageTheme('profile');
        document.getElementById('mainHome').classList.add('hidden');
        document.getElementById('bookingWizard').classList.add('hidden');
        document.getElementById('fleetSection').classList.add('hidden');
        document.getElementById('profileSection').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});

        document.getElementById('profileDisplayName').textContent = currentUser.name;
        document.getElementById('profileDisplayUsername').textContent = "@" + currentUser.username;
        document.getElementById('profileDisplayPoints').textContent = currentUser.admin
            ? '⭐ ∞ Sınırsız KTD Puan'
            : `⭐ ${currentUser.points || 0} KTD Puan`;
        document.getElementById('editName').value = currentUser.name;
        document.getElementById('editEmail').value = currentUser.email || '';
        document.getElementById('editPassword').value = '';

        renderTickets();
        renderPointsStore();
        renderMembershipTier();
        renderTravelerProfiles();
        renderCouponHistory();
        renderRecommendations();
        renderTransferHistory();
    };

    if(btnProfile) btnProfile.addEventListener('click', showProfileSection);
    if (milesBadge) milesBadge.addEventListener('click', () => {
        showProfileSection();
        if (currentUser) setTimeout(() => {
            document.getElementById('pointsStoreSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    });
    if(document.getElementById('backFromProfileBtn')) document.getElementById('backFromProfileBtn').addEventListener('click', () => {
        setPageTheme('');
        document.getElementById('profileSection').classList.add('hidden');
        document.getElementById('mainHome').classList.remove('hidden');
        window.scrollTo({top: 0, behavior: 'smooth'});
    });

    const canManageTicket = ticket => currentUser
        ? ticket.owner === currentUser.username
        : ticket.owner === 'guest';

    const cancelOwnedTicket = pnr => {
        const tickets = readStoredArray('ktd_tickets');
        const ticket = tickets.find(item => item.pnr === pnr);
        if (!ticket || !canManageTicket(ticket)) {
            alert('Bu PNR koduna ait bilet hesabınızda bulunamadı.');
            return false;
        }
        if (ticket.cancelledAt) {
            alert('Bu bilet daha önce iptal edilmiş.');
            return false;
        }
        const refundAmount = Number(ticket.total) || 0;
        const confirmed = window.confirm(
            `${ticket.from} → ${ticket.to} uçuşunuzu (PNR: ${ticket.pnr}) iptal etmek istediğinizden emin misiniz?\n\n` +
            `${refundAmount.toLocaleString('tr-TR')} TL ücret iadeniz 2 iş günü içinde yapılacaktır.`
        );
        if (!confirmed) return false;

        ticket.cancelledAt = new Date().toISOString();
        ticket.refundAmount = refundAmount;
        ticket.refundStatus = 'pending';

        if (currentUser && Number(ticket.pointsRedeemed) > 0) {
            const refundedPoints = Number(ticket.pointsRedeemed);
            currentUser.points = (Number(currentUser.points) || 0) + refundedPoints;
            const redemptions = readUserRecords('point_redemptions');
            redemptions.push({
                reward: `İptal edilen ${ticket.pnr} PNR biletinin puan iadesi`,
                points: refundedPoints,
                type: 'refund',
                createdAt: new Date().toISOString()
            });
            writeUserRecords('point_redemptions', redemptions);
        }
        if (currentUser && Number(ticket.pointsEarned) > 0) {
            const removedPoints = Number(ticket.pointsEarned);
            currentUser.points = Math.max(0, (Number(currentUser.points) || 0) - removedPoints);
            const redemptions = readUserRecords('point_redemptions');
            redemptions.push({
                reward: `İptal edilen ${ticket.pnr} biletinin kazanılmış puan düzeltmesi`,
                points: removedPoints,
                type: 'clawback',
                createdAt: new Date().toISOString()
            });
            writeUserRecords('point_redemptions', redemptions);
        }

        if (currentUser && ticket.couponId) {
            const coupons = readUserRecords('reward_coupons');
            const coupon = coupons.find(item => item.id === ticket.couponId);
            if (coupon) {
                coupon.used = false;
                delete coupon.usedAt;
                writeUserRecords('reward_coupons', coupons);
            }
        }

        if (currentUser && Array.isArray(ticket.serviceRewardIds) && ticket.serviceRewardIds.length) {
            const rewards = readUserRecords('service_rewards');
            rewards.forEach(reward => {
                if (ticket.serviceRewardIds.includes(reward.id)) {
                    reward.used = false;
                    delete reward.usedAt;
                    delete reward.ticketPnr;
                }
            });
            writeUserRecords('service_rewards', rewards);
        }

        localStorage.setItem('ktd_tickets', JSON.stringify(tickets));
        if (currentUser && (Number(ticket.pointsRedeemed) > 0 || Number(ticket.pointsEarned) > 0)) persistCurrentUser();
        if (currentUser && ticket.owner !== 'guest') pushNotification(`PNR ${ticket.pnr} iptal edildi. Ücret iadesi 2 iş günü içinde (demo).`, 'fa-rotate-left', ticket.owner);
        if (!document.getElementById('profileSection').classList.contains('hidden')) {
            renderTickets();
            renderPointsStore();
            renderCouponHistory();
            renderMembershipTier();
            renderRecommendations();
        }
        alert(`Biletiniz iptal edildi. ${refundAmount.toLocaleString('tr-TR')} TL ücret iadeniz 2 iş günü içinde yapılacaktır. (Bu sitede ödeme/iade işlemi demo olarak gösterilir.)`);
        return true;
    };

    // BİLETLERİ LİSTELEME
    const renderTickets = () => {
        const list = document.getElementById('myTicketsList');
        list.innerHTML = '';
        
        if (!currentUser) return;

        let tickets = readStoredArray('ktd_tickets');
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
            card.className = `ticket-card${t.cancelledAt ? ' cancelled' : ''}`;
            card.innerHTML = `
                <h4>${t.from} ➔ ${t.to} <span style="font-size: 14px; background: var(--bg); padding: 3px 8px; border-radius: 5px;">PNR: ${t.pnr}</span></h4>
                <div class="ticket-detail-row"><span>Uçuş Numarası:</span><span>${t.flightCode}</span></div>
                <div class="ticket-detail-row"><span>Uçuş Durumu:</span><span style="color: ${t.cancelledAt ? 'var(--brand-red)' : 'var(--success)'};">${t.cancelledAt ? 'İptal edildi' : 'Zamanında'}</span></div>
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
                <div class="ticket-detail-row"><span>Evcil Hayvan:</span><span>${t.cats || 0} Kedi, ${t.dogs || 0} Köpek${(t.cats || t.dogs) ? ' · Ücret dahil (%10)' : ' · Yok'}</span></div>
                <div class="ticket-detail-row"><span>Bagaj Hakkı:</span><span>20 kg + 8 kg Kabin</span></div>
                <div class="ticket-detail-row"><span>Toplam Tutar:</span><span style="color: var(--brand-red);">${t.total.toLocaleString('tr-TR')} TL</span></div>
            `;
            if (t.cancelledAt) {
                const refund = document.createElement('p');
                refund.className = 'ticket-refund-note';
                refund.textContent = `İptal edildi. ${Number(t.refundAmount || t.total).toLocaleString('tr-TR')} TL ücret iadeniz 2 iş günü içinde yapılacaktır.`;
                card.appendChild(refund);
            } else {
                const changeButton = document.createElement('button');
                changeButton.type = 'button';
                changeButton.className = 'ticket-change-btn';
                changeButton.textContent = 'Tarih / saat / koltuk değiştir';
                changeButton.addEventListener('click', () => openTicketChange(t));
                card.appendChild(changeButton);
                const cancelButton = document.createElement('button');
                cancelButton.type = 'button';
                cancelButton.className = 'ticket-cancel-btn';
                cancelButton.textContent = 'Bileti İptal Et';
                cancelButton.addEventListener('click', () => cancelOwnedTicket(t.pnr));
                card.appendChild(cancelButton);
            }
            list.appendChild(card);
        });
    };

    const renderMembershipTier = () => {
        const completedFlights = readStoredArray('ktd_tickets').filter(ticket => ticket.owner === currentUser.username && !ticket.cancelledAt).length;
        const tier = completedFlights >= 7 ? 'Gold' : completedFlights >= 3 ? 'Silver' : 'Classic';
        const benefit = tier === 'Gold'
            ? 'Biletlerde %5 indirim · uçuş başına 250 puan'
            : tier === 'Silver' ? 'Biletlerde %3 indirim · uçuş başına 200 puan' : 'Uçuş başına 150 KTD Puan';
        document.getElementById('profileTier').textContent = `${tier.toLocaleUpperCase('tr-TR')} ÜYELİK · ${benefit}`;
        document.getElementById('profileTier').title = `${completedFlights} aktif uçuş · Gold için 7, Silver için 3 uçuş`;
    };

    const renderTravelerProfiles = () => {
        const list = document.getElementById('travelerList');
        const travelers = readUserRecords('travelers');
        list.replaceChildren();
        if (!travelers.length) {
            list.textContent = 'Henüz yolcu profili eklenmedi.';
            return;
        }
        travelers.forEach(traveler => {
            const row = document.createElement('div');
            row.className = 'profile-record';
            const info = document.createElement('span');
            info.innerHTML = `<strong>${traveler.name}</strong><small>${traveler.type}</small>`;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = 'Sil';
            remove.addEventListener('click', () => {
                writeUserRecords('travelers', travelers.filter(item => item.id !== traveler.id));
                renderTravelerProfiles();
            });
            row.append(info, remove);
            list.appendChild(row);
        });
    };

    const renderCouponHistory = () => {
        const list = document.getElementById('couponHistoryList');
        const tickets = readStoredArray('ktd_tickets').filter(ticket => ticket.owner === currentUser.username && ticket.couponCode);
        const coupons = readUserRecords('reward_coupons');
        const history = [
            ...coupons.map(coupon => {
                const ticket = tickets.find(item => item.couponId === coupon.id || item.couponCode === coupon.code);
                return { code: coupon.code, date: coupon.usedAt || coupon.createdAt, state: ticket?.cancelledAt ? 'İptal edildi · kupon geri yüklendi' : coupon.used ? 'Kullanıldı' : 'Kullanılabilir' };
            }),
            ...tickets.filter(ticket => !coupons.some(coupon => coupon.code === ticket.couponCode)).map(ticket => ({
                code: ticket.couponCode, date: ticket.cancelledAt || ticket.createdAt, state: ticket.cancelledAt ? 'Bilet iptal edildi' : 'Bilette kullanıldı'
            }))
        ];
        list.replaceChildren();
        if (!history.length) {
            list.textContent = 'Henüz kupon hareketi yok.';
            return;
        }
        history.slice().reverse().forEach(item => {
            const row = document.createElement('div');
            row.className = 'profile-record';
            row.innerHTML = `<span><strong>${item.code}</strong><small>${item.date ? new Date(item.date).toLocaleDateString('tr-TR') : 'Tarih yok'}</small></span><span>${item.state}</span>`;
            list.appendChild(row);
        });
    };

    const renderRecommendations = () => {
        const list = document.getElementById('recommendationList');
        const section = document.getElementById('homeRecommendations');
        const tickets = currentUser && !currentUser.admin
            ? readStoredArray('ktd_tickets').filter(ticket => ticket.owner === currentUser.username && !ticket.cancelledAt)
            : [];
        if (section) section.classList.toggle('hidden', !currentUser || currentUser.admin || tickets.length === 0);
        if (!currentUser || currentUser.admin || tickets.length === 0) {
            list.replaceChildren();
            return;
        }
        const routes = new Map();
        tickets.forEach(ticket => {
            const key = `${ticket.from}|${ticket.to}`;
            routes.set(key, (routes.get(key) || 0) + 1);
        });
        const frequent = [...routes.entries()].sort((a, b) => b[1] - a[1])[0];
        const recent = readStoredArray('ktd_recent_searches')[0];
        const personalized = frequent
            ? { from: frequent[0].split('|')[1], to: frequent[0].split('|')[0], note: `Daha önce ${frequent[1]} kez uçtuğunuz rotanın dönüşünü keşfedin.` }
            : recent
                ? { from: recent.to, to: recent.from, note: 'Son aramanızın dönüş rotasını keşfedin.' }
                : { from: 'İstanbul', to: 'Londra', note: 'Popüler uluslararası rota fırsatı.' };
        const seasonalSuggestion = frequent
            ? { from: frequent[0].split('|')[1] === 'İstanbul' ? 'Ankara' : 'İstanbul', to: 'İzmir', note: 'Farklı bir kısa rota: KTD kampanyalarına ek indirim fırsatı.' }
            : { from: 'İstanbul', to: 'Paris', note: 'Hafta sonu için farklı ve popüler bir alternatif.' };
        const suggestions = [personalized, seasonalSuggestion];
        list.replaceChildren();
        suggestions.forEach(item => {
            const card = document.createElement('article');
            card.className = 'recommendation-card';
            const title = document.createElement('strong');
            title.textContent = `${item.from} → ${item.to}`;
            const note = document.createElement('p');
            note.textContent = item.note;
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Uçuşları karşılaştır';
            button.addEventListener('click', () => {
                document.getElementById('mainHome').classList.remove('hidden');
                fromSelect.value = item.from;
                toSelect.value = item.to;
                document.getElementById('mainSearchWidget').scrollIntoView({ behavior: 'smooth', block: 'center' });
                document.getElementById('searchFlightBtn').click();
            });
            card.append(title, note, button);
            list.appendChild(card);
        });
    };
    window.addEventListener('ktd-user-state-change', renderRecommendations);
    renderRecommendations();

    const renderTransferHistory = () => {
        const list = document.getElementById('transferHistory');
        const transfers = readStoredArray('ktd_transfers').filter(transfer => transfer.username === currentUser.username).slice().reverse();
        list.replaceChildren();
        if (!transfers.length) {
            list.textContent = 'Henüz transfer talebiniz yok.';
            return;
        }
        transfers.forEach(transfer => {
            const item = document.createElement('div');
            item.className = 'profile-record';
            item.innerHTML = `<span><strong>${transfer.from} → ${transfer.to}</strong><small>${transfer.kind} · ${transfer.date}</small></span><span>${Number(transfer.price).toLocaleString('tr-TR')} TL · ${transfer.status}</span>`;
            list.appendChild(item);
        });
    };

    document.getElementById('travelerForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!currentUser || currentUser.admin) return alert('Yolcu profili eklemek için yolcu hesabıyla giriş yapın.');
        const name = document.getElementById('travelerName').value.trim();
        if (!name) return;
        const travelers = readUserRecords('travelers');
        travelers.push({ id: `traveler-${Date.now()}`, name, type: document.getElementById('travelerType').value, createdAt: new Date().toISOString() });
        writeUserRecords('travelers', travelers);
        event.target.reset();
        renderTravelerProfiles();
    });

    document.getElementById('transferForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!currentUser || currentUser.admin) return alert('Transfer talebi oluşturmak için yolcu hesabıyla giriş yapın.');
        const kind = document.getElementById('transferKind').value;
        const transfers = readStoredArray('ktd_transfers');
        const transfer = {
            id: `transfer-${Date.now()}`,
            username: currentUser.username,
            ownerName: currentUser.name,
            from: document.getElementById('transferFrom').value.trim(),
            to: document.getElementById('transferTo').value.trim(),
            date: document.getElementById('transferDate').value,
            kind,
            price: kind === 'Özel araç' ? 1200 : kind === 'Aile aracı' ? 900 : 450,
            status: 'Talep alındı',
            createdAt: new Date().toISOString()
        };
        transfers.push(transfer);
        localStorage.setItem('ktd_transfers', JSON.stringify(transfers));
        pushNotification('Transfer talebiniz alındı.', 'fa-car');
        event.target.reset();
        renderTransferHistory();
        alert(`Transfer talebiniz kaydedildi. Tahmini tutar: ${transfer.price.toLocaleString('tr-TR')} TL (demo).`);
    });

    let ticketBeingChanged = null;
    const openTicketChange = ticket => {
        ticketBeingChanged = ticket;
        document.getElementById('changeTicketRoute').textContent = `${ticket.from} → ${ticket.to} · PNR ${ticket.pnr}`;
        const dateField = document.getElementById('changeTicketDate');
        const dateValue = ticket.dateValue || (() => {
            const parsed = new Date(ticket.date);
            return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
        })();
        dateField.value = dateValue;
        dateField.min = new Date().toISOString().slice(0, 10);
        document.getElementById('changeTicketTime').value = ticket.departTime || '08:00';
        document.getElementById('changeTicketSeat').value = ticket.seat || '1A';
        updateChangeFare();
        document.getElementById('changeTicketModal').classList.add('active');
    };
    const updateChangeFare = () => {
        if (!ticketBeingChanged) return;
        const seatPrices = { '1A': 300, '6A': 100, '12C': 100, '18D': 0, '24F': 0, '30C': 0 };
        const oldSeat = (ticketBeingChanged.seat || '').split(',')[0];
        const oldSeatPrice = seatPrices[oldSeat] ?? 0;
        const newSeatPrice = seatPrices[document.getElementById('changeTicketSeat').value] ?? 0;
        const dateValue = document.getElementById('changeTicketDate').value;
        const selectedDate = dateValue ? new Date(`${dateValue}T12:00:00`) : null;
        const weekendSurcharge = selectedDate && [0, 6].includes(selectedDate.getDay()) ? 200 : 0;
        const originalDate = ticketBeingChanged.dateValue ? new Date(`${ticketBeingChanged.dateValue}T12:00:00`) : null;
        const oldSurcharge = originalDate && [0, 6].includes(originalDate.getDay()) ? 200 : 0;
        const newTotal = Math.max(0, Number(ticketBeingChanged.total || 0) - oldSeatPrice - oldSurcharge + newSeatPrice + weekendSurcharge);
        const difference = newTotal - Number(ticketBeingChanged.total || 0);
        document.getElementById('changeTicketFare').textContent = difference > 0
            ? `Tahmini fark ücreti: +${difference.toLocaleString('tr-TR')} TL`
            : difference < 0 ? `Tahmini iade: ${Math.abs(difference).toLocaleString('tr-TR')} TL (2 iş günü)` : 'Fiyat farkı yok.';
        return { newTotal, difference };
    };
    ['changeTicketDate', 'changeTicketSeat'].forEach(id => document.getElementById(id).addEventListener('change', updateChangeFare));
    document.getElementById('closeChangeTicket').addEventListener('click', () => document.getElementById('changeTicketModal').classList.remove('active'));
    document.getElementById('changeTicketForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!ticketBeingChanged) return;
        const { newTotal, difference } = updateChangeFare();
        if (!window.confirm(`Bilet değişikliğini onaylıyor musunuz?${difference > 0 ? `\nFiyat farkı: ${difference.toLocaleString('tr-TR')} TL.` : difference < 0 ? `\n${Math.abs(difference).toLocaleString('tr-TR')} TL iade 2 iş günü içinde yapılacaktır.` : ''}\n(Bu işlem demo kaydıdır.)`)) return;
        const tickets = readStoredArray('ktd_tickets');
        const ticket = tickets.find(item => item.pnr === ticketBeingChanged.pnr && item.owner === currentUser.username);
        if (!ticket || ticket.cancelledAt) return alert('Aktif bilet bulunamadı.');
        ticket.dateValue = document.getElementById('changeTicketDate').value;
        ticket.date = new Date(`${ticket.dateValue}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
        ticket.departTime = document.getElementById('changeTicketTime').value;
        ticket.seat = document.getElementById('changeTicketSeat').value;
        ticket.total = newTotal;
        ticket.changeHistory = [...(ticket.changeHistory || []), { changedAt: new Date().toISOString(), difference }];
        if (difference < 0) {
            ticket.refundAmount = Math.abs(difference);
            ticket.refundStatus = 'pending';
        }
        localStorage.setItem('ktd_tickets', JSON.stringify(tickets));
        pushNotification(`PNR ${ticket.pnr} biletiniz güncellendi.`, 'fa-plane');
        document.getElementById('changeTicketModal').classList.remove('active');
        ticketBeingChanged = null;
        renderTickets();
        renderMembershipTier();
        renderRecommendations();
        alert('Rezervasyon değişikliği kaydedildi. (Ödeme/iade işlemi demo olarak gösterilir.)');
    });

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

            let users = readStoredArray('ktd_users');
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

    const profilePhotoInput = document.getElementById('profilePhotoInput');
    profilePhotoInput.addEventListener('change', () => {
        const file = profilePhotoInput.files?.[0];
        const message = document.getElementById('profilePhotoMessage');
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            message.textContent = 'Lütfen bir görsel dosyası seçin.';
            profilePhotoInput.value = '';
            return;
        }
        if (file.size > 1024 * 1024) {
            message.textContent = 'Fotoğraf en fazla 1 MB olabilir.';
            profilePhotoInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => {
            message.textContent = 'Fotoğraf okunamadı. Başka bir görsel deneyin.';
            profilePhotoInput.value = '';
        };
        reader.onload = () => {
            const previousPhoto = currentUser.profilePhoto;
            currentUser.profilePhoto = String(reader.result);
            try {
                persistCurrentUser();
                message.textContent = 'Profil fotoğrafınız kaydedildi.';
            } catch (error) {
                currentUser.profilePhoto = previousPhoto;
                renderProfileAvatar();
                console.error('Profil fotoğrafı kaydedilemedi:', error);
                message.textContent = 'Fotoğraf kaydedilemedi. Tarayıcı depolama alanınızı kontrol edin.';
            }
            profilePhotoInput.value = '';
        };
        reader.readAsDataURL(file);
    });
    document.getElementById('removeProfilePhoto').addEventListener('click', () => {
        if (!currentUser?.profilePhoto) return;
        const previousPhoto = currentUser.profilePhoto;
        delete currentUser.profilePhoto;
        try {
            persistCurrentUser();
            document.getElementById('profilePhotoMessage').textContent = 'Profil fotoğrafı kaldırıldı.';
        } catch (error) {
            currentUser.profilePhoto = previousPhoto;
            renderProfileAvatar();
            console.error('Profil fotoğrafı kaldırılamadı:', error);
            document.getElementById('profilePhotoMessage').textContent = 'Fotoğraf kaldırılamadı. Lütfen tekrar deneyin.';
        }
    });

    const deleteAccountModal = document.getElementById('deleteAccountModal');
    document.getElementById('deleteOwnAccountBtn').addEventListener('click', () => {
        if (!currentUser || currentUser.admin) return;
        deleteAccountModal.classList.add('active');
    });
    document.getElementById('cancelDeleteAccountBtn').addEventListener('click', () => deleteAccountModal.classList.remove('active'));
    document.getElementById('confirmDeleteAccountBtn').addEventListener('click', () => {
        if (!currentUser || currentUser.admin) return;
        const username = currentUser.username;
        const encodedUsername = encodeURIComponent(username);
        const users = readStoredArray('ktd_users').filter(user => user.username !== username);
        localStorage.setItem('ktd_users', JSON.stringify(users));
        localStorage.setItem('ktd_tickets', JSON.stringify(readStoredArray('ktd_tickets').filter(ticket => ticket.owner !== username)));
        ['ktd_transfers', 'ktd_price_alerts', 'ktd_support_requests'].forEach(key => {
            const records = readStoredArray(key).filter(record => record.username !== username && record.owner !== username);
            localStorage.setItem(key, JSON.stringify(records));
        });
        const reviews = readStoredArray('ktd_site_reviews').filter(review => review.username !== username);
        localStorage.setItem('ktd_site_reviews', JSON.stringify(reviews));
        const userRecordKeys = ['reward_coupons', 'point_redemptions', 'service_rewards', 'travelers', 'notifications']
            .map(name => `ktd_${name}_${encodedUsername}`);
        userRecordKeys.forEach(key => localStorage.removeItem(key));
        for (let index = localStorage.length - 1; index >= 0; index--) {
            const key = localStorage.key(index);
            if (key?.startsWith('ktd_') && key.endsWith(`_${encodedUsername}`)) localStorage.removeItem(key);
        }
        localStorage.removeItem('ktd_active_user');
        currentUser = null;
        updateUIForUser();
        deleteAccountModal.classList.remove('active');
        setPageTheme('');
        document.getElementById('profileSection').classList.add('hidden');
        document.getElementById('mainHome').classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showSiteToast('Hesabınız ve bu tarayıcıdaki hesabınıza bağlı kayıtlar silindi.');
    });

    if(document.getElementById('logoutProfileBtn')) {
        document.getElementById('logoutProfileBtn').addEventListener('click', () => {
            document.getElementById('logoutConfirmModal').classList.add('active');
        });
    }
    document.getElementById('logoutCancelBtn').addEventListener('click', () => {
        document.getElementById('logoutConfirmModal').classList.remove('active');
    });
    document.getElementById('logoutConfirmBtn').addEventListener('click', () => {
        document.getElementById('logoutConfirmModal').classList.remove('active');
        localStorage.removeItem('ktd_active_user');
        currentUser = null;
        updateUIForUser();
        document.getElementById('profileSection').classList.add('hidden');
        document.getElementById('mainHome').classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.getElementById('logoutSuccessModal').classList.add('active');
        setTimeout(() => {
            document.getElementById('logoutSuccessModal').classList.remove('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 1500);
    });

    // ================== NAVİGASYON ==================
    window.goHome = () => {
        setPageTheme('');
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

    const liveSupportPage = document.getElementById('liveSupportPage');
    const openLiveSupport = () => {
        goHome();
        document.getElementById('mainHome').classList.add('hidden');
        liveSupportPage.classList.remove('hidden');
        document.body.classList.add('live-support-mode');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const closeLiveSupport = () => {
        liveSupportPage.classList.add('hidden');
        document.body.classList.remove('live-support-mode');
        goHome();
    };
    document.getElementById('openLiveSupport').addEventListener('click', openLiveSupport);
    document.getElementById('backFromLiveSupport').addEventListener('click', closeLiveSupport);
    document.getElementById('openSupportAssistant').addEventListener('click', () => {
        const chat = document.getElementById('chatWindow');
        if (chat) chat.classList.add('open');
    });

    const supportMedia = document.getElementById('supportMedia');
    supportMedia.addEventListener('change', () => {
        const file = supportMedia.files[0];
        document.getElementById('supportMediaName').textContent = file
            ? `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`
            : 'En fazla bir dosya, 10 MB.';
    });
    document.getElementById('liveSupportForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!currentUser) {
            alert('Canlı desteğe bağlanmak için önce oturum açmalısınız.');
            document.getElementById('openLoginModal').click();
            return;
        }
        const file = supportMedia.files[0];
        if (file && file.size > 10 * 1024 * 1024) {
            alert('Yükleyeceğiniz dosya 10 MB sınırını aşamaz.');
            return;
        }
        const subject = document.getElementById('supportSubject').value.trim();
        const topic = document.getElementById('supportTopic').value.trim();
        if (!subject || !topic) return;
        const requests = readStoredArray('ktd_support_requests');
        requests.push({
            id: `support-${Date.now()}`,
            username: currentUser.username,
            ownerName: currentUser.name,
            subject,
            topic,
            attachmentName: file?.name || '',
            status: 'open',
            createdAt: new Date().toISOString()
        });
        localStorage.setItem('ktd_support_requests', JSON.stringify(requests));
        pushNotification('Canlı destek talebiniz alındı.', 'fa-headset');

        const chat = document.getElementById('supportChat');
        chat.replaceChildren();
        chat.classList.remove('hidden');
        const heading = document.createElement('h2');
        heading.textContent = subject;
        const question = document.createElement('p');
        question.className = 'support-chat-question';
        question.textContent = topic;
        chat.append(heading, question);
        if (file) {
            const attachment = document.createElement('p');
            attachment.className = 'support-chat-attachment';
            attachment.textContent = `Ek dosya: ${file.name}`;
            chat.appendChild(attachment);
        }

        const normalizedTopic = temizle(`${subject} ${topic}`);
        const answers = [
            { terms: ['bavul', 'bagaj', 'valiz'], reply: 'Ek bagaj hizmetini rezervasyonun hizmetler adımında seçebilirsiniz. Puanla aldığınız bagaj hakkı varsa aynı ekrandan seçip uygulayın.' },
            { terms: ['bilet', 'ucus ara', 'rezervasyon', 'satin al'], reply: 'Bilet almak için ana sayfadaki arama alanında kalkış, varış ve tarih bilgilerini seçin; uçuşu arayıp koltuk ve ödeme adımlarını tamamlayın.' },
            { terms: ['koltuk', 'yolcu', 'cocuk'], reply: 'Koltuk seçimi ekranında her yolcu için bir koltuk seçin. Çocuk yolcular da toplam koltuk sayısına dahildir; çocuk indirimi ödeme dökümünde görünür.' },
            { terms: ['puan', 'kupon', 'indirim', 'odul'], reply: 'KTD puan ödüllerinizi profilinizdeki “KTD Puan Kullan” alanından seçebilirsiniz. Hesabınıza ait kullanılmamış kuponu ödeme adımında uygulayın.' },
            { terms: ['checkin', 'check in', 'pnr', 'binis'], reply: 'Check-in için ana sayfadaki Check-in sekmesine PNR kodunuzu ve soyadınızı girin. Demo biletlerinde PNR bilgisi profilinizde görünür.' },
            { terms: ['ucus durumu', 'rotar', 'gecikme'], reply: 'Uçuş durumunu ana sayfadaki “Uçuş Durumu” kartından veya arama panelindeki ilgili sekmeden uçuş koduyla sorgulayabilirsiniz.' },
            { terms: ['tarife', 'odeme', 'kart'], reply: 'Rezervasyonunuzu tamamlamak için koltuk ve ek hizmetleri seçtikten sonra ödeme adımındaki formu doldurun. Bu sitedeki ödeme akışı demo amaçlıdır.' }
        ];
        const answer = answers.find(item => item.terms.some(term => normalizedTopic.includes(term)));
        const reply = document.createElement('p');
        reply.className = 'support-chat-reply';
        reply.textContent = answer
            ? answer.reply
            : 'Talebinizi aldım. Bu demo asistanı KTD AIRLINES sitesindeki bilet, bagaj, puan, check-in ve uçuş durumu konularında yardımcı olabilir. Daha ayrıntılı bilgi için destek@ktdairlines.com adresine yazabilirsiniz.';
        chat.appendChild(reply);
        chat.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    if(document.getElementById('navContact')) document.getElementById('navContact').addEventListener('click', () => document.getElementById('contactModal').classList.add('active'));
    const ratingModal = document.getElementById('ratingModal');
    let selectedRating = 0;
    document.getElementById('openRatingModal').addEventListener('click', () => {
        if (!currentUser) {
            document.getElementById('loginModal').classList.add('active');
            document.getElementById('loginError').textContent = 'Bizi oylamak için giriş yapın veya hesap oluşturun.';
            return;
        }
        ratingModal.classList.add('active');
    });
    document.getElementById('closeRatingModal').addEventListener('click', () => ratingModal.classList.remove('active'));
    document.querySelectorAll('.rating-star').forEach(star => {
        star.addEventListener('click', () => {
            selectedRating = Number(star.dataset.rating);
            document.querySelectorAll('.rating-star').forEach(item => {
                const active = Number(item.dataset.rating) <= selectedRating;
                item.classList.toggle('selected', active);
                item.setAttribute('aria-checked', String(Number(item.dataset.rating) === selectedRating));
            });
            document.getElementById('ratingValue').textContent = `${selectedRating} / 5 yıldız`;
            document.getElementById('ratingFormMessage').textContent = '';
        });
    });
    document.getElementById('ratingForm').addEventListener('submit', event => {
        event.preventDefault();
        const message = document.getElementById('ratingFormMessage');
        if (!selectedRating) {
            message.textContent = 'Göndermeden önce yıldızlardan birini seçin.';
            return;
        }
        const reviews = readStoredArray('ktd_site_reviews');
        reviews.push({
            id: `review-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            username: currentUser?.username || 'guest',
            displayName: currentUser?.name || 'Misafir',
            rating: selectedRating,
            comment: document.getElementById('ratingComment').value.trim(),
            suggestion: document.getElementById('ratingSuggestion').value.trim(),
            createdAt: new Date().toISOString()
        });
        localStorage.setItem('ktd_site_reviews', JSON.stringify(reviews));
        event.target.reset();
        selectedRating = 0;
        document.querySelectorAll('.rating-star').forEach(item => {
            item.classList.remove('selected');
            item.setAttribute('aria-checked', 'false');
        });
        document.getElementById('ratingValue').textContent = 'Henüz puan verilmedi';
        message.textContent = 'Teşekkürler! Geri bildiriminiz kaydedildi.';
    });

    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mainNav = document.getElementById('mainNav');
    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener('click', () => {
            mainNav.classList.toggle('open');
            mobileMenuBtn.textContent = mainNav.classList.contains('open') ? '×' : '☰';
        });
        mainNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mainNav.classList.remove('open');
                mobileMenuBtn.textContent = '☰';
            });
        });
    }

    // CHECK-IN İŞLEMİ
    if(document.getElementById('checkinBtn')) {
        document.getElementById('checkinBtn').addEventListener('click', () => {
            const code = document.getElementById('checkinCode').value.trim().toUpperCase();
            const passengerName = document.getElementById('checkinSurname').value.trim();
            
            if(!code || !passengerName) {
                alert("Lütfen PNR kodunu ve biletteki yolcu adını girin.");
                return;
            }
            
            let tickets = readStoredArray('ktd_tickets');
            const ticket = tickets.find(t => t.pnr === code);
            
            if (!ticket) {
                alert("Bu PNR koduna ait bir bilet bulunamadı.");
                return;
            }
            if (ticket.cancelledAt) {
                alert("İptal edilmiş bilet için check-in yapılamaz.");
                return;
            }
            const normalizeName = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
            if (normalizeName(passengerName) !== normalizeName(ticket.passengerName || ticket.ownerName)) {
                alert("Girdiğiniz yolcu adı bu PNR kodundaki biletle eşleşmiyor.");
                return;
            }
            if (ticket.owner !== 'guest' && (!currentUser || currentUser.username !== ticket.owner)) {
                alert("Bu bilet için check-in yapmak üzere bilet sahibinin hesabıyla giriş yapın.");
                document.getElementById('openLoginModal').click();
                return;
            }
            if (ticket.dateValue && ticket.departTime) {
                const departure = new Date(`${ticket.dateValue}T${ticket.departTime}:00`);
                if (!Number.isNaN(departure.getTime()) && departure.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
                    alert('Online check-in uçuş saatinizden 24 saat önce açılır. Uygun zamanda tekrar deneyin.');
                    return;
                }
                if (!Number.isNaN(departure.getTime()) && departure.getTime() < Date.now()) {
                    alert('Uçuş tarihi geçmiş; bu bilet için check-in yapılamaz.');
                    return;
                }
            }

            ticket.checkedInAt = ticket.checkedInAt || new Date().toISOString();
            if (!ticket.baggageTag) ticket.baggageTag = `BAG-${ticket.pnr}`;
            ticket.baggageStatus = ticket.baggageStatus === 'Etiket oluşturuldu' ? 'Bagaj kabul edildi' : (ticket.baggageStatus || 'Bagaj kabul edildi');
            const allTickets = readStoredArray('ktd_tickets');
            const ticketIndex = allTickets.findIndex(item => item.pnr === ticket.pnr);
            if (ticketIndex >= 0) allTickets[ticketIndex] = ticket;
            localStorage.setItem('ktd_tickets', JSON.stringify(allTickets));
            document.getElementById('bpName').textContent = ticket.passengerName || ticket.ownerName;
            document.getElementById('bpFlight').textContent = ticket.flightCode;
            document.getElementById('bpFrom').textContent = ticket.from;
            document.getElementById('bpTo').textContent = ticket.to;
            document.getElementById('bpDate').textContent = ticket.date;
            document.getElementById('bpTime').textContent = ticket.boardingTime;
            document.getElementById('bpSeat').textContent = ticket.seat;
            document.getElementById('bpGate').textContent = ticket.gate;
            document.getElementById('bpBaggageStatus').textContent = ticket.baggageStatus;
            document.getElementById('bpBaggageTag').textContent = ticket.baggageTag;
            document.getElementById('bpPets').textContent = (ticket.cats || ticket.dogs)
                ? `${ticket.cats ? `${ticket.cats} kedi` : ''}${ticket.cats && ticket.dogs ? ', ' : ''}${ticket.dogs ? `${ticket.dogs} köpek` : ''}`
                : 'Yok';
            document.getElementById('bpPassengerCount').textContent = `${Number(ticket.adults) || 0} yetişkin${Number(ticket.children) ? `, ${ticket.children} çocuk` : ''}`;
            if (ticket.owner !== 'guest') pushNotification(`Check-in tamamlandı. Biniş kartınız hazır (${ticket.pnr}).`, 'fa-ticket', ticket.owner);
            
            document.getElementById('checkinResultModal').classList.add('active');
        });
    }

    document.getElementById('downloadBoardingPass').addEventListener('click', () => {
        const content = document.querySelector('#checkinResultModal .boarding-pass').cloneNode(true);
        content.querySelector('.modal-close')?.remove();
        content.querySelector('#downloadBoardingPass')?.remove();
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert('Biniş kartını yazdırmak için açılır pencereye izin verin.');
            return;
        }
        printWindow.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>KTD Biniş Kartı</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#1c2330}.boarding-pass{max-width:390px;margin:0 auto;border:1px solid #d5d9df;border-top:6px solid #d90429;border-radius:14px;overflow:hidden}.bp-header{display:flex;justify-content:space-between;padding:15px 20px;background:#d90429;color:#fff}.bp-body{padding:18px}.bp-row{display:flex;justify-content:space-between;gap:14px;margin:14px 0}.bp-item{flex:1}.bp-item label{display:block;color:#697386;font-size:10px;text-transform:uppercase}.bp-item strong{display:block;margin-top:3px;font-size:14px}.bp-barcode{padding-top:14px;border-top:1px dashed #bbb;text-align:center;color:#444}@media print{body{padding:0}}</style></head><body>${content.outerHTML}<script>window.onload=()=>window.print();<\\/script></body></html>`);
        printWindow.document.close();
    });

    document.getElementById('trackBaggageBtn').addEventListener('click', () => {
        const tag = document.getElementById('baggageTagInput').value.trim().toUpperCase();
        const result = document.getElementById('baggageTrackResult');
        if (!tag) return alert('Lütfen bagaj etiket numarası girin.');
        const ticket = readStoredArray('ktd_tickets').find(item => (item.baggageTag || '').toUpperCase() === tag);
        result.classList.remove('hidden');
        if (!ticket) {
            result.textContent = 'Bu etiketle eşleşen bagaj bulunamadı. Etiket BAG-PNR biçimindedir.';
            return;
        }
        const status = ticket.cancelledAt ? 'Rezervasyon iptal edildi' : ticket.baggageStatus || 'Etiket oluşturuldu';
        result.innerHTML = `<strong>${ticket.baggageTag}</strong><br>${ticket.from} → ${ticket.to} · ${ticket.date}<br>Durum: ${status}`;
    });

    // UÇUŞ YÖNETİMİ İŞLEMİ
    let ticketToCancel = null;
    if(document.getElementById('manageBtn')) {
        document.getElementById('manageBtn').addEventListener('click', () => {
            const code = document.getElementById('manageCode').value.trim().toUpperCase();
            if(!code) {
                alert("Lütfen PNR kodu girin.");
                return;
            }
            
            let tickets = readStoredArray('ktd_tickets');
            const ticket = tickets.find(t => t.pnr === code);
            
            if (!ticket) {
                alert("Bu PNR koduna ait bir bilet bulunamadı.");
                return;
            }
            if (!canManageTicket(ticket)) {
                alert("Yalnızca hesabınıza ait biletleri yönetebilirsiniz.");
                return;
            }
            if (ticket.cancelledAt) {
                alert("Bu bilet daha önce iptal edilmiş.");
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
        if (!cancelOwnedTicket(ticketToCancel.pnr)) return;
        ticketToCancel = null;
        document.getElementById('manageResultModal').classList.remove('active');
        document.getElementById('manageCode').value = '';
    };

    const showFlightStatus = (code) => {
        const content = document.getElementById('flightStatusContent');
        const ticket = readStoredArray('ktd_tickets').find(item => item.flightCode === code);
        const rows = ticket
            ? [
                ['Uçuş Kodu', ticket.flightCode], ['Kalkış', ticket.from], ['Varış', ticket.to],
                ['Tarih', ticket.date], ['Planlanan Kalkış', ticket.departTime],
                ['Terminal / Kapı', `${ticket.terminal} / ${ticket.gate}`],
                ['Durum', ticket.cancelledAt ? 'İptal edildi' : 'Planlandı']
            ]
            : [['Uçuş Kodu', code], ['Sonuç', 'Bu kodla eşleşen bir rezervasyon bulunamadı.']];
        content.replaceChildren();
        rows.forEach(([label, value]) => {
            const row = document.createElement('div');
            row.className = 'ticket-detail-row';
            const name = document.createElement('span');
            name.textContent = `${label}:`;
            const result = document.createElement('span');
            result.textContent = value;
            if (label === 'Durum') result.style.color = ticket?.cancelledAt ? 'var(--brand-red)' : 'var(--success)';
            row.append(name, result);
            content.appendChild(row);
        });
        document.getElementById('flightStatusResultModal').classList.add('active');
    };
    if(document.getElementById('statusBtn')) {
        document.getElementById('statusBtn').addEventListener('click', () => {
            const code = document.getElementById('statusFlightCode').value.trim().toUpperCase();
            if (!code) return alert("Lütfen uçuş kodunu girin.");
            showFlightStatus(code);
        });
    }
    document.getElementById('quickStatus').addEventListener('click', () => {
        document.querySelector('.w-tab[data-target="status"]').click();
        document.getElementById('statusFlightCode').focus();
        document.getElementById('mainSearchWidget').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // ================== CANLI UÇUŞ TAKİBİ ==================
    let mapInitialized = false;
    if(document.getElementById('quickLiveFlights')) {
        document.getElementById('quickLiveFlights').addEventListener('click', () => {
            document.getElementById('liveFlightsModal').classList.add('active');
            if (!mapInitialized) {
                const mapElement = document.getElementById('map');
                mapElement.innerHTML = `
                    <svg class="world-map" viewBox="0 0 1000 500" role="img" aria-label="Dünya haritası üzerinde hareket eden KTD uçuşları">
                        <defs>
                            <linearGradient id="ocean" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stop-color="#0b2f58"/><stop offset="1" stop-color="#071b35"/>
                            </linearGradient>
                            <pattern id="grid" width="100" height="62.5" patternUnits="userSpaceOnUse">
                                <path d="M100 0H0V62.5" fill="none" stroke="#77a8cb" stroke-opacity=".16" stroke-width="1"/>
                            </pattern>
                        </defs>
                        <rect width="1000" height="500" fill="url(#ocean)"/>
                        <rect width="1000" height="500" fill="url(#grid)"/>
                        <g class="continents">
                            <path d="M82 97 112 72 157 65 181 80 216 75 242 98 264 110 252 132 226 137 216 158 192 164 180 190 153 197 141 222 119 213 108 190 88 181 80 154 61 139 68 116Z"/>
                            <path d="M227 203 248 213 264 239 259 267 275 289 269 320 253 346 244 382 225 408 212 384 215 354 201 326 207 296 193 270 202 242Z"/>
                            <path d="M409 100 431 88 455 93 469 106 490 108 500 124 486 136 470 132 462 148 443 150 430 137 413 136Z"/>
                            <path d="M462 158 488 146 514 153 527 174 522 202 536 222 526 249 518 277 496 300 485 329 465 319 455 289 446 261 451 232 439 210 445 184Z"/>
                            <path d="M506 109 536 89 572 87 595 98 624 93 650 106 675 104 696 119 731 115 758 132 787 130 814 146 840 151 859 169 851 185 823 181 802 195 777 188 759 207 731 204 713 221 687 216 674 201 647 207 633 192 611 193 600 172 580 170 568 151 544 151 530 136 511 135Z"/>
                            <path d="M744 269 772 257 802 265 820 282 808 301 785 308 765 298 748 291Z"/>
                            <path d="M871 341 892 332 912 340 918 358 905 371 883 365Z"/>
                            <path d="M353 82 369 62 393 58 405 73 396 91 376 96Z"/>
                        </g>
                        <g class="flight-routes">
                            <path class="route-line" d="M580 137 Q535 78 500 107"/>
                            <path class="route-line" d="M580 137 Q405 59 294 136"/>
                            <path class="route-line" d="M580 137 Q643 129 653 180"/>
                            <path class="route-line" d="M580 137 Q529 180 543 229"/>
                            <text class="map-plane">✈<animateMotion dur="75s" path="M580 137 Q535 78 500 107" rotate="auto" repeatCount="indefinite"/></text>
                            <text class="map-plane">✈<animateMotion dur="105s" path="M580 137 Q405 59 294 136" rotate="auto" repeatCount="indefinite"/></text>
                            <text class="map-plane">✈<animateMotion dur="65s" path="M580 137 Q643 129 653 180" rotate="auto" repeatCount="indefinite"/></text>
                            <text class="map-plane">✈<animateMotion dur="85s" path="M580 137 Q529 180 543 229" rotate="auto" repeatCount="indefinite"/></text>
                        </g>
                        <g class="airport-markers">
                            <circle cx="580" cy="137" r="5"/><text x="588" y="129">İST</text>
                            <circle cx="500" cy="107" r="4"/><text x="482" y="98">LHR</text>
                            <circle cx="294" cy="136" r="4"/><text x="275" y="128">JFK</text>
                            <circle cx="653" cy="180" r="4"/><text x="659" y="194">DXB</text>
                            <circle cx="543" cy="229" r="4"/><text x="550" y="243">CAI</text>
                        </g>
                        <text class="map-status" x="24" y="34">KTD UÇUŞ AĞI · SİMÜLASYON</text>
                    </svg>
                    <div class="map-legend"><span><i></i> Uçuş rotası</span><span>✈ Hareket eden uçak</span><span>● Havalimanı</span></div>`;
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
        
        let users = readStoredArray('ktd_users');
        if (users.find(u => u.username === user)) { 
            err.textContent = "Bu kullanıcı adı alınmış!"; 
            return; 
        }
        
        const newUser = { name, email, username: user, password: pass, points: 500 };
        users.push(newUser);
        localStorage.setItem('ktd_users', JSON.stringify(users));
        
        localStorage.setItem('ktd_active_user', JSON.stringify(newUser));
        currentUser = newUser;
        
        updateUIForUser();
        loginModal.classList.remove('active');
        showSiteToast('Hesabınız hazır! Yeni rotaları keşfedip seyahat planınızı oluşturmaya başlayabilirsiniz. İlk uçuşunuzda 500 KTD Puan sizi bekliyor.');
    });

    document.getElementById('demoUserLoginBtn').addEventListener('click', () => {
        const user = document.getElementById('loginUsername').value.trim();
        const pass = document.getElementById('loginPassword').value.trim();
        const err = document.getElementById('loginError');
        if (!user || !pass) { err.textContent = "Lütfen bilgileri girin."; return; }
        let users = readStoredArray('ktd_users');
        const foundUser = users.find(u => u.username === user && u.password === pass && u.status !== 'suspended');
        
        if (foundUser) {
            currentUser = foundUser;
            localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
            updateUIForUser();
            loginModal.classList.remove('active');
            showSiteToast('Yeniden hoş geldiniz! Size özel uçuş fırsatlarına göz atabilir ve seyahat planınızı yapabilirsiniz.');
        } else { err.textContent = "Hatalı kullanıcı adı veya şifre!"; }
    });

    document.getElementById('doAdminLoginBtn').addEventListener('click', () => {
        const user = document.getElementById('adminUser').value.toLocaleUpperCase('tr-TR').trim();
        const pass = document.getElementById('adminPass').value.toLocaleUpperCase('tr-TR').trim();
        const errorDiv = document.getElementById('adminError');
        if (user === 'ADMİN') {
            const adminAccounts = {
                KARACA: { name: 'MAHMUT KARACA', username: 'admin-karaca', role: 'content' },
                'TANRIVERDİ': { name: 'ARİF TANRIVERDİ', username: 'admin-tanriverdi', role: 'operations' },
                DEMİR: { name: 'MEHMET DEMİR', username: 'admin-demir', role: 'appearance' }
            };
            if (adminAccounts[pass]) {
                const account = adminAccounts[pass];
                currentUser = { name: account.name, username: account.username, points: 9999, admin: true, adminRole: account.role };
                localStorage.setItem('ktd_active_user', JSON.stringify(currentUser));
                isUserLoggedIn = true;
                
                updateUIForUser();
                alert(`Merhaba Patron ${account.name}! 👑✨`);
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

    const passengerCount = () => Math.max(1, (Number(adults) || 0) + (Number(children) || 0));
    const renderPriceBreakdown = () => {
        const fullFare = basePrice * (adults + children);
        const childDiscount = basePrice * children * 0.5;
        const bagService = document.querySelector('.extra-service-checkbox[data-service="baggage"]');
        const mealService = document.querySelector('.extra-service-checkbox[data-service="meal"]');
        const bagPrice = bagService?.checked ? Number(bagService.value) : 0;
        const serviceTotal = [...document.querySelectorAll('.extra-service-checkbox')]
            .filter(input => input.checked)
            .reduce((sum, input) => sum + Number(input.value), 0);
        const baggageFree = selectedBaggageRewardId
            ? readUserRecords('service_rewards').find(reward => reward.id === selectedBaggageRewardId)
            : null;
        const mealFree = selectedMealRewardId
            ? readUserRecords('service_rewards').find(reward => reward.id === selectedMealRewardId)
            : null;
        const totalServices = Math.max(0, serviceTotal - (baggageFree && bagService?.checked ? Number(bagService.value) : 0)
            - (mealFree && mealService?.checked ? Number(mealService.value) : 0));
        const seatTotal = selectedSeats.reduce((sum, seat) => sum + seat.extraPrice, 0);
        const petFee = cats + dogs > 0 ? fullFare * 0.10 : 0;
        const subtotal = fullFare + petFee + seatTotal + totalServices;
        const proposedDiscounts = [];
        if (childDiscount > 0) proposedDiscounts.push(['Çocuk indirimi', childDiscount]);
        if (appliedCoupon?.category === 'baggage') {
            const discount = bagService?.checked ? bagPrice * 0.5 : 0;
            if (discount > 0) proposedDiscounts.push(['%50 bagaj indirimi', discount]);
        } else if (appliedCoupon?.category === 'baggage-fixed') {
            const discount = bagService?.checked ? Math.min(bagPrice, appliedCoupon.discount) : 0;
            if (discount > 0) proposedDiscounts.push(['Bagaj indirimi', discount]);
        } else         if (appliedCoupon && ['flight', 'flight-percent'].includes(appliedCoupon.category)) {
            const amount = appliedCoupon.category === 'flight-percent'
                ? basePrice * (adults + children) * appliedCoupon.discount
                : appliedCoupon.discount;
            proposedDiscounts.push(['Kupon indirimi', amount]);
        }
        if (currentUser && !currentUser.admin) {
            const completedFlights = readStoredArray('ktd_tickets').filter(ticket => ticket.owner === currentUser.username && !ticket.cancelledAt).length;
            const loyaltyRate = completedFlights >= 7 ? 0.05 : completedFlights >= 3 ? 0.03 : 0;
            if (loyaltyRate > 0) proposedDiscounts.push([completedFlights >= 7 ? 'Gold üye indirimi (%5)' : 'Silver üye indirimi (%3)', fullFare * loyaltyRate]);
        }
        if (pointsUsed) proposedDiscounts.push(['KTD puan indirimi', 100]);
        let remaining = subtotal;
        const discounts = proposedDiscounts.map(([label, amount]) => {
            const applied = Math.min(remaining, amount);
            remaining -= applied;
            return [label, applied];
        }).filter(([, amount]) => amount > 0);
        currentTotal = Math.max(0, remaining);
        document.getElementById('totalPriceText').textContent = `${currentTotal.toLocaleString('tr-TR')} TL`;
        document.getElementById('paymentBaseAmount').textContent = `${(fullFare + petFee + seatTotal + serviceTotal).toLocaleString('tr-TR')} TL`;
        const rows = document.getElementById('paymentDiscountRows');
        rows.replaceChildren();
        discounts.forEach(([label, amount]) => {
            const row = document.createElement('div');
            row.className = 'payment-total-row discount-row';
            const name = document.createElement('span');
            name.textContent = label;
            const value = document.createElement('strong');
            value.textContent = `−${amount.toLocaleString('tr-TR')} TL`;
            row.append(name, value);
            rows.appendChild(row);
        });
        document.getElementById('finalAmount').textContent = `${currentTotal.toLocaleString('tr-TR')} TL`;
    };

    const renderServiceRewards = () => {
        const notice = document.getElementById('serviceRewardsNotice');
        const rewards = readUserRecords('service_rewards').filter(reward => !reward.used);
        const baggage = rewards.filter(reward => reward.category === 'baggage');
        const meals = rewards.filter(reward => reward.category === 'meal');
        selectedBaggageRewardId = '';
        selectedMealRewardId = '';
        if (!rewards.length) {
            notice.classList.add('hidden');
            notice.replaceChildren();
            return;
        }
        notice.classList.remove('hidden');
        notice.replaceChildren();
        const addSelector = (labelText, items, onSelect) => {
            if (!items.length) return;
            const label = document.createElement('label');
            label.className = 'service-reward-select';
            label.textContent = labelText;
            const select = document.createElement('select');
            const none = new Option('Kullanma', '');
            select.add(none);
            items.forEach(item => {
                select.add(new Option(item.category === 'baggage' ? `${item.kg} kg bagaj hakkı` : 'Ücretsiz yemek menüsü', item.id));
            });
            select.addEventListener('change', () => {
                onSelect(select.value);
                const checkbox = document.querySelector(`.extra-service-checkbox[data-service="${items[0].category}"]`);
                if (checkbox) checkbox.checked = Boolean(select.value);
                if (items[0].category === 'baggage') {
                    const reward = items.find(item => item.id === select.value);
                    document.querySelector('[data-service="baggage"] + div strong').textContent =
                        reward ? `+${reward.kg} kg Ekstra Bagaj (puan ödülü)` : '+10 kg Ekstra Bagaj';
                }
                renderPriceBreakdown();
            });
            label.appendChild(select);
            notice.appendChild(label);
        };
        addSelector('Puanla aldığınız bagaj hakkı:', baggage, value => { selectedBaggageRewardId = value; });
        addSelector('Puanla aldığınız yemek hakkı:', meals, value => { selectedMealRewardId = value; });
    };

    const initSeatMap = () => {
        const grid = document.getElementById('seatGrid');
        grid.innerHTML = '';
        selectedSeats = [];
        selectedSeat = null;
        document.getElementById('selectedSeatText').textContent = `0 / ${passengerCount()}`;
        const seatRows = Math.min(60, Math.max(5, Number(operationConfig.seatRows) || 30));
        const frontPrice = Math.max(0, Number(operationConfig.frontPrice ?? 300));
        const middlePrice = Math.max(0, Number(operationConfig.middlePrice ?? 100));
        for (let i = 1; i <= seatRows; i++) {
            const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
            cols.forEach((col, index) => {
                const seatCode = i + col;
                const seatDiv = document.createElement('div');
                seatDiv.className = 'seat';
                seatDiv.textContent = seatCode;
                let zoneClass = '', extraPrice = 0, zoneName = '';
                if (i >= 1 && i <= 5) { zoneClass = 'front'; extraPrice = frontPrice; zoneName = 'Ön Bölge'; }
                else if (i >= 6 && i <= Math.max(20, Math.ceil(seatRows * 0.65))) { zoneClass = 'middle'; extraPrice = middlePrice; zoneName = 'Orta Bölge'; }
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
        const existing = selectedSeats.find(seat => seat.code === code);
        if (existing) {
            selectedSeats = selectedSeats.filter(seat => seat.code !== code);
            element.classList.remove('selected');
        } else {
            if (selectedSeats.length >= passengerCount()) return alert(`En fazla ${passengerCount()} koltuk seçebilirsiniz.`);
            selectedSeats.push({ code, extraPrice, zoneName, element });
            element.classList.add('selected');
        }
        selectedSeat = selectedSeats[0]?.element || null;
        document.getElementById('selectedSeatText').textContent = `${selectedSeats.length} / ${passengerCount()}${selectedSeats.length ? ` (${selectedSeats.map(seat => seat.code).join(', ')})` : ''}`;
        document.getElementById('seatPriceInfo').textContent = selectedSeats.length
            ? `Koltuk ek ücreti: ${selectedSeats.reduce((sum, seat) => sum + seat.extraPrice, 0).toLocaleString('tr-TR')} TL`
            : '';
        document.getElementById('paySeat').textContent = selectedSeats.map(seat => seat.code).join(', ') || 'Atanacak';
        renderPriceBreakdown();
    };

    const resetBooking = () => {
        selectedSeats.forEach(seat => seat.element.classList.remove('selected'));
        selectedSeats = [];
        selectedSeat = null;
        selectedBaggageRewardId = '';
        selectedMealRewardId = '';
        appliedCoupon = null;
        document.getElementById('selectedSeatText').textContent = `0 / ${passengerCount()}`;
        document.getElementById('seatPriceInfo').textContent = '';
        document.querySelectorAll('.extra-service-checkbox').forEach(cb => cb.checked = false);
        pointsUsed = false;
        couponApplied = false;
        document.getElementById('couponCode').value = '';
        document.getElementById('ownedCouponSelect').value = '';
        document.getElementById('couponMsg').style.display = 'none';
        
        basePrice = Math.floor(Math.random() * (5000 - 2500 + 1)) + 2500;
        if (document.getElementById('seatGrid').hasChildNodes()) initSeatMap();
        renderServiceRewards();
        document.getElementById('paySeat').textContent = 'Atanacak';
        step1.classList.remove('hidden');
        step2.classList.add('hidden');
        
        document.getElementById('modalUserPoints').textContent = currentUser?.admin ? '∞' : currentUser ? (currentUser.points || 0) : 0;
        document.getElementById('redeemPointsBtn').disabled = false;
        document.getElementById('pointsUsedMsg').style.display = 'none';
        document.getElementById('passengerFullName').value = currentUser && !currentUser.admin ? currentUser.name : '';
        renderPriceBreakdown();
    };

    window.startBooking = (customFrom, customTo, customDate, aircraftModel, fareOverride) => {
        setPageTheme('booking');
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
        if (Number.isFinite(Number(fareOverride)) && Number(fareOverride) > 0) {
            basePrice = Number(fareOverride);
            renderPriceBreakdown();
        }
        
        const petText = cats + dogs > 0
            ? ` · ${cats ? `${cats} Kedi` : ''}${cats && dogs ? ', ' : ''}${dogs ? `${dogs} Köpek` : ''} (yolcu ücretinde %10 ek)`
            : '';
        const passengerText = `${adults} Yetişkin${children > 0 ? ', ' + children + ' Çocuk' : ''}${petText}`;
        document.getElementById('bookingRouteText').textContent = `${currentBookingFrom} ➔ ${currentBookingTo} | ${currentBookingDate} | ${selectedAircraft} | ${passengerText}`;
    };

    if(document.getElementById('quickSeat')) document.getElementById('quickSeat').addEventListener('click', () => startBooking());

    if(document.getElementById('toStep2Btn')) {
        document.getElementById('toStep2Btn').addEventListener('click', () => {
            if (selectedSeats.length !== passengerCount()) return alert(`${passengerCount()} yolcu için ${passengerCount()} koltuk seçmelisiniz.`);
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
        cb.addEventListener('change', renderPriceBreakdown);
    });

    if(document.getElementById('toPaymentBtn')) document.getElementById('toPaymentBtn').addEventListener('click', () => {
        document.getElementById('modalUserPoints').textContent = currentUser?.admin ? '∞' : currentUser ? (currentUser.points || 0) : 0;
        document.getElementById('paySeat').textContent = selectedSeats.map(seat => seat.code).join(', ');
        renderOwnedCouponOptions();
        renderPriceBreakdown();
        paymentModal.classList.add('active');
    });
    if(document.getElementById('closePaymentModal')) document.getElementById('closePaymentModal').addEventListener('click', () => paymentModal.classList.remove('active'));

    const renderOwnedCouponOptions = () => {
        const select = document.getElementById('ownedCouponSelect');
        select.replaceChildren(new Option('Hesabımdaki ödül kuponları', ''));
        readUserRecords('reward_coupons').filter(coupon => !coupon.used).forEach(coupon => {
            const name = coupon.category === 'baggage'
                ? '%50 bagaj indirimi'
                : coupon.category === 'flight-percent'
                    ? '%50 uçuş indirimi'
                    : `${coupon.discount.toLocaleString('tr-TR')} TL ${coupon.category === 'hotel' ? 'otel ' : ''}indirimi`;
            select.add(new Option(`${coupon.code} — ${name}`, coupon.code));
        });
    };
    document.getElementById('ownedCouponSelect').addEventListener('change', event => {
        if (event.target.value) document.getElementById('couponCode').value = event.target.value;
    });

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
        if (!currentUser.admin && (Number(currentUser.points) || 0) < pointsNeeded) return alert(`Yetersiz puan. ${pointsNeeded} puana ihtiyacınız var.`);
        if (!window.confirm('500 KTD puan harcayıp biletinizde 100 TL indirim uygulamak istediğinizden emin misiniz?')) return;
        pointsUsed = true;
        document.getElementById('redeemPointsBtn').disabled = true;
        document.getElementById('pointsUsedMsg').style.display = 'block';
        renderPriceBreakdown();
    };

    if(document.getElementById('applyCouponBtn')) {
        document.getElementById('applyCouponBtn').addEventListener('click', () => {
            const code = document.getElementById('couponCode').value.trim().toUpperCase();
            const msg = document.getElementById('couponMsg');
            if (couponApplied) {
                msg.style.display = 'block';
                msg.style.color = 'var(--brand-red)';
                msg.textContent = "Bu rezervasyon için kupon zaten uygulanmış.";
                return;
            }
            const ownedCoupons = readUserRecords('reward_coupons');
            const owned = ownedCoupons.find(coupon => coupon.code.toUpperCase() === code && !coupon.used);
            const staticDiscounts = {
                KTDKASIM: { category: 'flight', discount: 500 },
                KTDYILBASI: { category: 'flight', discount: 500 },
                KTD500TL: { category: 'flight', discount: 500 },
                KTD200TL: { category: 'flight', discount: 200 },
                KTD1000TL: { category: 'flight', discount: 1000 },
                ILKUYE1000: { category: 'flight', discount: 1000 },
                ILKMISAFIR: { category: 'flight', discount: basePrice },
                UYGULAMA1200: { category: 'flight', discount: 1200 },
                KTD50INDIRIM: { category: 'flight-percent', discount: 0.5 },
                KTD1AL1BEDAVA: { category: 'flight', discount: basePrice },
                KTDYAZ150: { category: 'flight', discount: 150 },
                KTDROTA250: { category: 'flight', discount: 250 },
                KTDBAGAJ: { category: 'baggage-fixed', discount: 100 },
                KTDILKUCUS: { category: 'flight', discount: 300 }
            };
            const coupon = owned || staticDiscounts[code];
            const bagService = document.querySelector('.extra-service-checkbox[data-service="baggage"]');
            if (coupon?.category === 'hotel') {
                msg.textContent = 'Otel kuponu yalnızca otel rezervasyonunda kullanılabilir.';
            } else if (['baggage', 'baggage-fixed'].includes(coupon?.category) && !bagService.checked) {
                msg.textContent = 'Bu kupon için önce ek bagaj hizmetini seçin.';
            } else if (coupon) {
                appliedCoupon = {
                    ...coupon,
                    discount: Number(coupon.discount),
                    id: owned?.id || '',
                    code
                };
                couponApplied = true;
                msg.style.display = 'block'; msg.style.color = 'var(--success)';
                msg.textContent = coupon.category === 'baggage'
                    ? '%50 bagaj indirimi uygulandı.'
                    : coupon.category === 'baggage-fixed' ? `${coupon.discount} TL bagaj indirimi uygulandı.`
                    : `İndirim kuponu uygulandı: ${code}`;
                renderPriceBreakdown();
            } else {
                msg.textContent = 'Geçersiz, kullanılmış veya bu hesaba ait olmayan kupon.';
            }
            msg.style.display = 'block';
            if (!coupon || coupon.category === 'hotel' || (['baggage', 'baggage-fixed'].includes(coupon.category) && !bagService.checked)) msg.style.color = 'var(--brand-red)';
        });
    }

    if(document.getElementById('completePaymentBtn')) {
        document.getElementById('completePaymentBtn').addEventListener('click', () => {
            const tcNo = document.getElementById('tcNo').value.trim();
            if (!tcNo || tcNo.length !== 11) {
                alert("Lütfen 11 haneli TC Kimlik Numaranızı girin."); return;
            }
            if (!document.getElementById('cardName').value.trim() || !document.getElementById('cardNumber').value.trim()
                || !document.getElementById('cardExpiry').value.trim() || !document.getElementById('cardCvv').value.trim()) {
                alert("Lütfen kart bilgilerini doldurun."); return;
            }
            if (pointsUsed && (!currentUser || (!currentUser.admin && (Number(currentUser.points) || 0) < 500))) {
                alert('KTD puan bakiyeniz değişti. Puan indirimini kaldırıp tekrar deneyin.');
                return;
            }
            renderPriceBreakdown();
            const purchaseConfirmed = window.confirm(
                `${currentBookingFrom} → ${currentBookingTo} uçuşu için ${currentTotal.toLocaleString('tr-TR')} TL tutarındaki biletinizi satın almak istediğinizden emin misiniz?`
            );
            if (!purchaseConfirmed) return;
            
            const flightCode = 'KTD' + Math.floor(100 + Math.random() * 900);
            const pnr = 'X' + Math.floor(10000 + Math.random() * 90000) + 'KTD';
            
            const from = currentBookingFrom;
            const to = currentBookingTo;
            const date = currentBookingDate;
            
            const depHour = String(Math.floor(8 + Math.random() * 12)).padStart(2, '0');
            const departTime = `${depHour}:${Math.random() < 0.5 ? '00' : '30'}`;
            const arriveTime = `${String(parseInt(depHour) + 2).padStart(2, '0')}:${Math.random() < 0.5 ? '15' : '45'}`;
            const boardingTime = `${String(parseInt(depHour) - 1).padStart(2, '0')}:${Math.random() < 0.5 ? '00' : '30'}`;
            const terminal = 'Terminal ' + (Math.random() < 0.5 ? 'A' : 'D');
            const gate = 'Kapı ' + Math.floor(1 + Math.random() * 20);
            const aircraft = selectedAircraft;
            const seat = selectedSeats.map(item => item.code).join(', ') || 'Atanmadı';
            const activeFlightCount = currentUser
                ? readStoredArray('ktd_tickets').filter(item => item.owner === currentUser.username && !item.cancelledAt).length
                : 0;
            const pointsEarned = activeFlightCount >= 6 ? 250 : activeFlightCount >= 2 ? 200 : 150;
            
            const ticket = { 
                flightCode, pnr, from, to, date, 
                dateValue: document.getElementById('departDate').value || '',
                departTime, arriveTime, boardingTime, 
                terminal, gate, aircraft, seat, 
                total: currentTotal, 
                owner: currentUser ? currentUser.username : 'guest',
                ownerName: currentUser ? currentUser.name : 'Misafir',
                passengerName: document.getElementById('passengerFullName').value.trim(),
                adults, children,
                cats,
                dogs,
                petFee: cats + dogs > 0 ? Math.round(basePrice * (adults + children) * 0.10) : 0,
                couponCode: appliedCoupon?.code || '',
                couponId: appliedCoupon?.id || '',
                pointsRedeemed: pointsUsed ? 500 : 0,
                pointsEarned: currentUser ? pointsEarned : 0,
                serviceRewardIds: [selectedBaggageRewardId, selectedMealRewardId].filter(Boolean),
                seats: selectedSeats.map(item => item.code),
                services: [...document.querySelectorAll('.extra-service-checkbox:checked')].map(input => input.dataset.service),
                createdAt: new Date().toISOString()
            };
            ticket.baggageTag = `BAG-${pnr}`;
            ticket.baggageStatus = 'Etiket oluşturuldu';

            if (currentUser && pointsUsed && !currentUser.admin) {
                currentUser.points = (Number(currentUser.points) || 0) - 500;
                const redemptions = readUserRecords('point_redemptions');
                redemptions.push({ reward: 'Uçuşta KTD puan indirimi', points: 500, code: '', createdAt: new Date().toISOString() });
                writeUserRecords('point_redemptions', redemptions);
            }
            if (currentUser && appliedCoupon?.id) {
                const ownedCoupons = readUserRecords('reward_coupons');
                const coupon = ownedCoupons.find(item => item.id === appliedCoupon.id);
                if (!coupon || coupon.used) return alert('Bu kupon artık kullanılamıyor. Lütfen başka bir kupon seçin.');
                coupon.used = true;
                coupon.usedAt = new Date().toISOString();
                coupon.ticketPnr = pnr;
                writeUserRecords('reward_coupons', ownedCoupons);
            }
            if (currentUser && (selectedBaggageRewardId || selectedMealRewardId)) {
                const serviceRewards = readUserRecords('service_rewards');
                serviceRewards.forEach(reward => {
                    if (reward.id === selectedBaggageRewardId || reward.id === selectedMealRewardId) {
                        reward.used = true;
                        reward.usedAt = new Date().toISOString();
                        reward.ticketPnr = pnr;
                    }
                });
                writeUserRecords('service_rewards', serviceRewards);
            }
            
            let tickets = readStoredArray('ktd_tickets');
            tickets.push(ticket);
            localStorage.setItem('ktd_tickets', JSON.stringify(tickets));

            if (currentUser) {
                currentUser.points = (Number(currentUser.points) || 0) + pointsEarned;
                persistCurrentUser();
                pushNotification(`Biletiniz hazır: ${from} → ${to} (${pnr}). ${pointsEarned} KTD Puan kazandınız.`, 'fa-plane');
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
            document.getElementById('ticketPassengers').textContent = `${adults} yetişkin${children ? `, ${children} çocuk` : ''}`;
            document.getElementById('ticketPets').textContent = cats + dogs > 0
                ? `${cats ? `${cats} kedi` : ''}${cats && dogs ? ', ' : ''}${dogs ? `${dogs} köpek` : ''} · %10 ek ücret`
                : 'Yok';
            document.querySelector('#ticketModal .ticket-row:last-child strong').textContent = `+${ticket.pointsEarned || 0} KTD Puan`;
            renderRecommendations();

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
    if (operationConfig.assistantMode === 'disabled') {
        chatbotToggle?.classList.add('hidden');
        chatWindow?.classList.remove('open');
    }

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
                response = `Koltuk seçimi uçuş aramasından sonra açılan ${Math.min(60, Math.max(5, Number(operationConfig.seatRows) || 30))} sıralı uçak haritasında yapılır. Ön bölge ek ücreti ${Number(operationConfig.frontPrice ?? 300)} TL, orta bölge ek ücreti ${Number(operationConfig.middlePrice ?? 100)} TL’dir. Arka bölge ücretsizdir.`;
            }
            else if (text.includes('puan') || text.includes('ktd puan') || text.includes('mil') || text.includes('indirim kazan') || text.includes('puan kullan')) {
                response = "KTD Puan, her uçuşunuzda kazandığınız sadakat puanıdır. İlk üye olduğunuzda 500 puan hediye edilir. Ödeme adımında 500 puanınızı kullanarak 100 TL indirim kazanabilirsiniz. Classic uçuşlarda 150, Silver seviyede 200, Gold seviyede 250 puan kazanırsınız.";
            }
            else if (text.includes('checkin') || text.includes('check in') || text.includes('binis karti') || text.includes('boarding pass') || text.includes('pnr') || text.includes('ucaga nasil binerim')) {
                response = "Online check-in için Check-in sekmesine PNR kodunuzu ve biletteki tam yolcu adını girin. Uçuş sahibi hesabıyla doğrulama sonrası biniş kartını görüntüleyip yazdırabilir veya PDF olarak kaydedebilirsiniz.";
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
                response = "Bize 0850 000 00 00 numaralı çağrı merkezimizden veya destek@ktdairlines.com e-posta adresimizden ulaşabilirsiniz. Ayrıca ana sayfadaki 'Destek & İletişim' bölümünden de bize yazabilirsiniz.";
            }
            else if (text.includes('iptal') || text.includes('iade') || text.includes('degisiklik') || text.includes('bileti iptal')) {
                response = "Giriş yaptıktan sonra profilinizdeki biletler bölümünden veya 'Uçuşunu Yönet' sekmesinden size ait biletleri iptal edebilirsiniz. İptal onayından sonra ücret iadeniz 2 iş günü içinde yapılır.";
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
