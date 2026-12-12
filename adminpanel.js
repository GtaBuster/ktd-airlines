(() => {
    'use strict';

    const $ = selector => document.querySelector(selector);
    const getArray = key => {
        try {
            const value = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(value) ? value : [];
        } catch (error) {
            console.error(`Yönetim verisi okunamadı: ${key}`, error);
            return [];
        }
    };
    const setArray = (key, value) => localStorage.setItem(key, JSON.stringify(value));
    const readObject = key => {
        try {
            const value = JSON.parse(localStorage.getItem(key) || 'null');
            return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
        } catch (error) {
            console.error(`Yönetim ayarı okunamadı: ${key}`, error);
            return null;
        }
    };
    const admin = readObject('ktd_active_user');
    const knownAdmins = {
        'admin-demir': { name: 'Mehmet Demir', role: 'Tasarım yöneticisi', panel: 'appearance' },
        'admin-karaca': { name: 'Mahmut Karaca', role: 'İçerik yöneticisi', panel: 'content' },
        'admin-tanriverdi': { name: 'Arif Tanrıverdi', role: 'Operasyon yöneticisi', panel: 'operations' }
    };
    const identity = admin?.admin ? knownAdmins[admin.username] : null;
    if (!identity) {
        location.replace('index.html');
        return;
    }
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const userKey = (name, username) => `ktd_${name}_${encodeURIComponent(username)}`;
    const displayDate = value => value ? new Date(value).toLocaleString('tr-TR') : '—';
    const tierFor = username => {
        const flights = getArray('ktd_tickets').filter(ticket => ticket.owner === username && !ticket.cancelledAt).length;
        return flights >= 7 ? 'Gold' : flights >= 3 ? 'Silver' : 'Classic';
    };

    $('#adminName').textContent = identity.name;
    $('#adminRole').textContent = identity.role;
    $('#welcomeName').textContent = identity.name.split(' ')[0];
    $('#roleSummary').innerHTML = `
        <div><strong>YOLCU & KAYITLAR</strong>Tüm yöneticiler kullanıcı ve rezervasyon ayrıntılarını inceleyip düzenleyebilir.</div>
        <div><strong>ÖZEL ALANINIZ</strong>${identity.panel === 'appearance' ? 'Renk, yazı tipi ve yerleşim tercihlerini yayınlayabilirsiniz.' : identity.panel === 'content' ? 'Başlık, açıklama, kampanya ve bağlantı içeriklerini düzenleyebilirsiniz.' : 'Uçuş kapasitesi, koltuk, AI ve hizmet kayıtlarını yönetebilirsiniz.'}</div>
        <div class="admin-warning">Değişiklikler bu tarayıcıda localStorage ile saklanır. Statik sitede panel, sunucudaki HTML/CSS/JS dosyalarını doğrudan değiştiremez; kalıcı yayın için sunucu/API veya dosya dağıtım altyapısı gerekir.</div>`;

    const setPanel = name => {
        const navButton = $(`.admin-nav button[data-panel="${name}"]`);
        if (!navButton) return;
        document.querySelectorAll('.admin-nav button').forEach(button => button.classList.toggle('active', button === navButton));
        document.querySelectorAll('.admin-panel').forEach(panel => panel.classList.toggle('active', panel.id === `panel-${name}`));
        $('#pageTitle').textContent = navButton.textContent.trim();
    };
    document.querySelectorAll('.admin-nav button').forEach(button => button.addEventListener('click', () => setPanel(button.dataset.panel)));
    document.querySelectorAll('[data-open-panel]').forEach(button => button.addEventListener('click', () => setPanel(button.dataset.openPanel)));
    $('#adminLogout').addEventListener('click', () => {
        localStorage.removeItem('ktd_active_user');
        location.replace('index.html');
    });
    $('#adminRefresh').addEventListener('click', () => renderAll());

    const renderOverview = () => {
        const users = getArray('ktd_users');
        const tickets = getArray('ktd_tickets');
        const support = getArray('ktd_support_requests');
        $('#statUsers').textContent = users.length.toLocaleString('tr-TR');
        $('#statTickets').textContent = tickets.filter(ticket => !ticket.cancelledAt).length.toLocaleString('tr-TR');
        $('#statPoints').textContent = users.reduce((sum, user) => sum + (Number(user.points) || 0), 0).toLocaleString('tr-TR');
        $('#statSupport').textContent = support.filter(item => item.status !== 'closed').length.toLocaleString('tr-TR');
        const recent = tickets.slice().reverse().slice(0, 5);
        $('#recentTickets').innerHTML = recent.length ? recent.map(ticket => `
            <div class="admin-activity"><span><strong>${escapeHtml(ticket.from)} → ${escapeHtml(ticket.to)}</strong><small>${escapeHtml(ticket.pnr)} · ${escapeHtml(ticket.ownerName || ticket.owner)}</small></span><span>${Number(ticket.total || 0).toLocaleString('tr-TR')} TL</span></div>`).join('') : '<div class="admin-empty">Henüz bilet kaydı yok.</div>';
    };

    const renderUsers = () => {
        const query = ($('#userSearch').value || '').trim().toLocaleLowerCase('tr-TR');
        const users = getArray('ktd_users').filter(user => `${user.name} ${user.username} ${user.email}`.toLocaleLowerCase('tr-TR').includes(query));
        $('#usersTable').innerHTML = users.map(user => `<tr>
            <td><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.status || 'active') === 'suspended' ? 'Askıya alınmış' : 'Kayıtlı yolcu'}</small></td>
            <td>${escapeHtml(user.username)}</td><td>${escapeHtml(user.email || '—')}</td>
            <td>${(Number(user.points) || 0).toLocaleString('tr-TR')}</td><td><span class="admin-status">${tierFor(user.username)}</span></td>
            <td><button class="admin-action" data-edit-user="${encodeURIComponent(user.username)}">Dosyayı aç</button></td></tr>`).join('');
        $('#usersEmpty').classList.toggle('hidden', users.length > 0);
        document.querySelectorAll('[data-edit-user]').forEach(button => button.addEventListener('click', () => {
            location.href = `admin-user-edit.html?username=${button.dataset.editUser}`;
        }));
    };
    $('#userSearch').addEventListener('input', renderUsers);

    const renderTickets = () => {
        const query = ($('#ticketSearch').value || '').trim().toLocaleLowerCase('tr-TR');
        const tickets = getArray('ktd_tickets').filter(ticket => `${ticket.pnr} ${ticket.ownerName} ${ticket.owner} ${ticket.from} ${ticket.to}`.toLocaleLowerCase('tr-TR').includes(query));
        $('#ticketsTable').innerHTML = tickets.slice().reverse().map(ticket => `<tr>
            <td><strong>${escapeHtml(ticket.pnr)}</strong><small>${escapeHtml(ticket.flightCode)}</small></td>
            <td>${escapeHtml(ticket.ownerName || ticket.owner)}</td>
            <td>${escapeHtml(ticket.from)} → ${escapeHtml(ticket.to)}</td><td>${escapeHtml(ticket.date)}</td>
            <td>${Number(ticket.total || 0).toLocaleString('tr-TR')} TL</td>
            <td><span class="admin-status ${ticket.cancelledAt ? 'cancelled' : ticket.refundStatus === 'pending' ? 'pending' : ''}">${ticket.cancelledAt ? 'İptal / iade bekliyor' : 'Aktif'}</span></td></tr>`).join('');
        $('#ticketsEmpty').classList.toggle('hidden', tickets.length > 0);
    };
    $('#ticketSearch').addEventListener('input', renderTickets);

    const fleetDefaults = [
        { code: 'KTD-001', model: 'Boeing 787-9 Dreamliner', capacity: 300, status: 'Aktif' },
        { code: 'KTD-002', model: 'Airbus A350-900', capacity: 342, status: 'Aktif' },
        { code: 'KTD-003', model: 'Airbus A321neo', capacity: 190, status: 'Aktif' },
        { code: 'KTD-004', model: 'Boeing 737 MAX 8', capacity: 168, status: 'Aktif' },
        { code: 'KTD-005', model: 'Airbus A330-300', capacity: 280, status: 'Bakımda' }
    ];
    const renderOperations = () => {
        const fleet = getArray('ktd_fleet_config');
        const items = fleet.length ? fleet : fleetDefaults;
        $('#fleetAdminList').innerHTML = items.map((plane, index) => `<form class="admin-activity fleet-edit" data-fleet-index="${index}"><span><strong>${escapeHtml(plane.code)} · ${escapeHtml(plane.model)}</strong><small>Kapasite / durum</small></span><input aria-label="Koltuk kapasitesi" name="capacity" type="number" min="1" value="${Number(plane.capacity) || 0}"><select name="status"><option ${plane.status === 'Aktif' ? 'selected' : ''}>Aktif</option><option ${plane.status === 'Bakımda' ? 'selected' : ''}>Bakımda</option></select><button class="admin-action" type="submit">Kaydet</button></form>`).join('');
        document.querySelectorAll('.fleet-edit').forEach(form => form.addEventListener('submit', event => {
            event.preventDefault();
            if (identity.panel !== 'operations') return;
            const all = getArray('ktd_fleet_config').length ? getArray('ktd_fleet_config') : fleetDefaults;
            const item = all[Number(form.dataset.fleetIndex)];
            item.capacity = Number(form.elements.capacity.value);
            item.status = form.elements.status.value;
            setArray('ktd_fleet_config', all);
            alert('Filo ayarı bu tarayıcıya kaydedildi.');
        }));
        const transfers = getArray('ktd_transfers');
        $('#transfersAdminList').innerHTML = transfers.length ? transfers.slice().reverse().map(transfer => `<div class="admin-activity"><span><strong>${escapeHtml(transfer.from)} → ${escapeHtml(transfer.to)}</strong><small>${escapeHtml(transfer.username)} · ${escapeHtml(transfer.date)} · ${escapeHtml(transfer.kind)}</small></span><span>${Number(transfer.price || 0).toLocaleString('tr-TR')} TL</span></div>`).join('') : '<div class="admin-empty">Transfer talebi yok.</div>';
        const alerts = getArray('ktd_price_alerts');
        $('#alertsAdminList').innerHTML = alerts.length ? alerts.slice().reverse().map(alert => `<div class="admin-activity"><span><strong>${escapeHtml(alert.from)} → ${escapeHtml(alert.to)}</strong><small>${escapeHtml(alert.username)} · hedef ${Number(alert.target).toLocaleString('tr-TR')} TL</small></span></div>`).join('') : '<div class="admin-empty">Fiyat uyarısı yok.</div>';
    };

    const defaultCampaigns = [
        { from: 'İstanbul', to: 'Londra', price: '2.450 TL', code: 'KTD1AL1BEDAVA', badge: '1 Alana 1 Bedava', img: 'ucak.png' },
        { from: 'İstanbul', to: 'Paris', price: '1.200 TL', code: 'KTD50INDIRIM', badge: '%50 İndirim', img: 'ucak.png' },
        { from: 'İstanbul', to: 'New York', price: '3.800 TL', code: 'KTDNYC', badge: 'Fırsat', img: 'ucak.png' },
        { from: 'Ankara', to: 'İzmir', price: '900 TL', code: 'KTDIC', badge: 'Yurt İçi', img: 'ucak.png' },
        { from: 'İstanbul', to: 'Tokyo', price: '12.500 TL', code: 'KTDTOKYO', badge: 'Uzak Doğu', img: 'ucak.png' },
        { from: 'İzmir', to: 'Berlin', price: '2.100 TL', code: 'KTDBERLIN', badge: 'Avrupa', img: 'ucak.png' },
        { from: 'Antalya', to: 'Moskova', price: '3.200 TL', code: 'KTDMOSKOVA', badge: 'Kış Fırsatı', img: 'ucak.png' },
        { from: 'İstanbul', to: 'Dubai', price: '4.500 TL', code: 'KTDDUBAI', badge: 'Körfez', img: 'ucak.png' },
        { from: 'Trabzon', to: 'İstanbul', price: '750 TL', code: 'KTDTRABZON', badge: 'Yurt İçi', img: 'ucak.png' },
        { from: 'İstanbul', to: 'Roma', price: '2.800 TL', code: 'KTROMA', badge: 'Kültür Turu', img: 'ucak.png' }
    ];
    const renderCampaigns = () => {
        const campaigns = getArray('ktd_campaigns').length ? getArray('ktd_campaigns') : defaultCampaigns;
        $('#campaignAdminList').innerHTML = campaigns.map((campaign, index) => `<div class="admin-activity"><span><strong>${escapeHtml(campaign.from)} → ${escapeHtml(campaign.to)}</strong><small>${escapeHtml(campaign.badge || campaign.title || 'Kampanya')} · ${escapeHtml(campaign.code)}</small></span><span>${escapeHtml(campaign.price)} <button class="admin-action" data-remove-campaign="${index}" aria-label="Kampanyayı kaldır">×</button></span></div>`).join('') || '<div class="admin-empty">Yayında kampanya yok.</div>';
        document.querySelectorAll('[data-remove-campaign]').forEach(button => button.addEventListener('click', () => {
            if (identity.panel !== 'content' || !confirm('Bu kampanya yayından kaldırılsın mı?')) return;
            const all = getArray('ktd_campaigns').length ? getArray('ktd_campaigns') : defaultCampaigns;
            all.splice(Number(button.dataset.removeCampaign), 1);
            setArray('ktd_campaigns', all);
            renderCampaigns();
        }));
    };
    $('#campaignForm').addEventListener('submit', event => {
        event.preventDefault();
        if (identity.panel !== 'content') return;
        const campaigns = getArray('ktd_campaigns').length ? getArray('ktd_campaigns') : defaultCampaigns;
        campaigns.unshift({
            from: $('#campaignRoute').value.split(/[→>-]/)[0].trim(),
            to: $('#campaignRoute').value.split(/[→>-]/).slice(1).join(' ').trim() || 'Yeni rota',
            price: `${Number($('#campaignPrice').value).toLocaleString('tr-TR')} TL`,
            code: $('#campaignCode').value.trim().toUpperCase(),
            badge: $('#campaignTitle').value.trim(),
            img: 'ucak.png'
        });
        setArray('ktd_campaigns', campaigns);
        const message = `Yeni kampanya: ${campaigns[0].from} → ${campaigns[0].to} · ${campaigns[0].badge}`;
        getArray('ktd_users').forEach(user => {
            const key = `ktd_notifications_${encodeURIComponent(user.username)}`;
            const notifications = getArray(key);
            notifications.unshift({ id: `campaign-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, icon: 'fa-tag', text: message, createdAt: new Date().toISOString() });
            localStorage.setItem(key, JSON.stringify(notifications));
        });
        event.target.reset();
        renderCampaigns();
        alert('Kampanya kaydedildi.');
    });

    const renderCouponHistory = () => {
        const rows = [];
        getArray('ktd_users').forEach(user => {
            const coupons = getArray(userKey('reward_coupons', user.username));
            coupons.forEach(coupon => {
                rows.push({ user: user.name, code: coupon.code, pnr: coupon.ticketPnr || '—', status: coupon.refundedAt ? 'İade edildi' : coupon.used ? 'Kullanıldı' : 'Kullanılabilir', date: coupon.usedAt || coupon.createdAt });
            });
        });
        getArray('ktd_tickets').filter(ticket => ticket.couponCode).forEach(ticket => {
            if (!rows.some(row => row.code === ticket.couponCode && row.pnr === ticket.pnr)) rows.push({ user: ticket.ownerName || ticket.owner, code: ticket.couponCode, pnr: ticket.pnr, status: ticket.cancelledAt ? 'İptal / kupon iade' : 'Bilette kullanıldı', date: ticket.cancelledAt || ticket.createdAt });
        });
        $('#couponHistoryTable').innerHTML = rows.length ? rows.reverse().map(row => `<tr><td>${escapeHtml(row.user)}</td><td><strong>${escapeHtml(row.code)}</strong></td><td>${escapeHtml(row.pnr)}</td><td>${escapeHtml(row.status)}</td><td>${escapeHtml(displayDate(row.date))}</td></tr>`).join('') : '<tr><td colspan="5" class="admin-empty">Kupon hareketi yok.</td></tr>';
    };

    const renderSupport = () => {
        const requests = getArray('ktd_support_requests');
        $('#supportAdminList').innerHTML = requests.length ? requests.slice().reverse().map((request, index) => `<article class="admin-request"><h3>${escapeHtml(request.subject)}</h3><p>${escapeHtml(request.topic)}</p><small>${escapeHtml(request.ownerName)} · ${escapeHtml(request.username)} · ${escapeHtml(displayDate(request.createdAt))}</small><div class="admin-activity"><span>${escapeHtml(request.attachmentName || 'Ek dosya yok')}</span><button class="admin-action" data-close-request="${requests.length - 1 - index}">${request.status === 'closed' ? 'Kapalı' : 'Talebi kapat'}</button></div></article>`).join('') : '<div class="admin-surface admin-empty">Henüz destek talebi bulunmuyor.</div>';
        const reviews = getArray('ktd_site_reviews').slice().reverse();
        $('#reviewAdminList').innerHTML = reviews.length ? reviews.map(review => {
            const rating = Math.min(5, Math.max(1, Number(review.rating) || 0));
            const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
            return `<article class="admin-request admin-review">
                <div class="admin-review-heading"><strong>${escapeHtml(review.displayName || 'Misafir')}</strong><span>${stars} <small>${rating}/5</small></span></div>
                <p>${escapeHtml(review.comment)}</p>
                <div class="admin-review-suggestion"><strong>Öneri</strong><p>${escapeHtml(review.suggestion)}</p></div>
                <small>${escapeHtml(review.username || 'guest')} · ${escapeHtml(displayDate(review.createdAt))}</small>
            </article>`;
        }).join('') : '<div class="admin-surface admin-empty">Henüz oylama veya öneri gönderilmedi.</div>';
        document.querySelectorAll('[data-close-request]').forEach(button => button.addEventListener('click', () => {
            const all = getArray('ktd_support_requests');
            all[Number(button.dataset.closeRequest)].status = 'closed';
            setArray('ktd_support_requests', all);
            renderSupport();
            renderOverview();
        }));
    };

    const applyContent = content => {
        $('#contentHeroTitle').value = content.title || 'KTD AIRLINES ile Dünyayı Keşfet';
        $('#contentHeroSubtitle').value = content.subtitle || 'En uygun uçak biletleri ve geniş filo ağımızla güvenli seyahat.';
        $('#contentSupportEmail').value = content.email || 'destek@ktdairlines.com';
        $('#contentBookLabel').value = content.bookLabel || 'Bilet Al & Koltuk Seç';
    };
    $('#contentForm').addEventListener('submit', event => {
        event.preventDefault();
        if (identity.panel !== 'content') return;
        localStorage.setItem('ktd_site_content', JSON.stringify({
            title: $('#contentHeroTitle').value.trim(),
            subtitle: $('#contentHeroSubtitle').value.trim(),
            email: $('#contentSupportEmail').value.trim(),
            bookLabel: $('#contentBookLabel').value.trim()
        }));
        alert('Ana sayfa içeriği kaydedildi. Yenileyince sitede görünür.');
    });

    const defaultAppearance = { brand: '#d90429', dark: '#0a1c3a', accent: '#f5c518', font: 'Montserrat', radius: 16 };
    const applyAppearance = appearance => {
        $('#appearanceBrand').value = appearance.brand || defaultAppearance.brand;
        $('#appearanceDark').value = appearance.dark || defaultAppearance.dark;
        $('#appearanceAccent').value = appearance.accent || defaultAppearance.accent;
        $('#appearanceFont').value = appearance.font || defaultAppearance.font;
        $('#appearanceRadius').value = appearance.radius || defaultAppearance.radius;
    };
    $('#appearanceForm').addEventListener('submit', event => {
        event.preventDefault();
        if (identity.panel !== 'appearance') return;
        localStorage.setItem('ktd_design_config', JSON.stringify({
            brand: $('#appearanceBrand').value,
            dark: $('#appearanceDark').value,
            accent: $('#appearanceAccent').value,
            font: $('#appearanceFont').value,
            radius: Number($('#appearanceRadius').value)
        }));
        alert('Görünüm kaydedildi. Ana siteyi yenileyince uygulanır.');
    });
    $('#resetAppearance').addEventListener('click', () => {
        if (identity.panel !== 'appearance') return;
        localStorage.removeItem('ktd_design_config');
        applyAppearance(defaultAppearance);
    });

    const defaultOperations = { seatRows: 30, frontPrice: 300, middlePrice: 100, assistantMode: 'local' };
    const operationSettings = readObject('ktd_operation_config') || defaultOperations;
    $('#operationSeatRows').value = operationSettings.seatRows || defaultOperations.seatRows;
    $('#operationFrontPrice').value = operationSettings.frontPrice ?? defaultOperations.frontPrice;
    $('#operationMiddlePrice').value = operationSettings.middlePrice ?? defaultOperations.middlePrice;
    $('#operationAssistantMode').value = operationSettings.assistantMode || defaultOperations.assistantMode;
    $('#operationConfigForm').addEventListener('submit', event => {
        event.preventDefault();
        if (identity.panel !== 'operations') return;
        localStorage.setItem('ktd_operation_config', JSON.stringify({
            seatRows: Math.min(60, Math.max(5, Number($('#operationSeatRows').value))),
            frontPrice: Math.max(0, Number($('#operationFrontPrice').value)),
            middlePrice: Math.max(0, Number($('#operationMiddlePrice').value)),
            assistantMode: $('#operationAssistantMode').value
        }));
        alert('Operasyon ayarları kaydedildi. Ana siteyi yenileyince uygulanır.');
    });

    const renderAll = () => {
        renderOverview();
        renderUsers();
        renderTickets();
        renderOperations();
        renderCampaigns();
        renderCouponHistory();
        renderSupport();
    };
    applyContent(readObject('ktd_site_content') || {});
    applyAppearance(readObject('ktd_design_config') || defaultAppearance);
    renderAll();

    const permissions = {
        appearance: identity.panel === 'appearance',
        content: identity.panel === 'content',
        operations: identity.panel === 'operations'
    };
    document.querySelectorAll('.admin-nav button[data-panel="appearance"]').forEach(button => button.classList.toggle('admin-restricted', !permissions.appearance));
    document.querySelectorAll('.admin-nav button[data-panel="content"]').forEach(button => button.classList.toggle('admin-restricted', !permissions.content));
    document.querySelectorAll('.admin-nav button[data-panel="operations"]').forEach(button => button.classList.toggle('admin-restricted', !permissions.operations));
    if (!permissions.appearance || !permissions.content || !permissions.operations) {
        $('#permissionNotice').textContent = `Yetki alanınız: ${identity.role}. Diğer alanları görüntüleyebilirsiniz; ilgili özel düzenleme kaydetme işlemi yalnızca sorumlu admin tarafından yapılır.`;
        $('#permissionNotice').classList.remove('hidden');
    }
    document.querySelectorAll('#campaignForm input,#campaignForm button,#contentForm input,#contentForm textarea,#contentForm button,#appearanceForm input,#appearanceForm select,#appearanceForm button').forEach(element => {
        const form = element.closest('form');
        const key = form?.id === 'campaignForm' || form?.id === 'contentForm' ? 'content' : 'appearance';
        element.disabled = !permissions[key];
    });
    document.querySelectorAll('#operationConfigForm input,#operationConfigForm select,#operationConfigForm button').forEach(element => {
        element.disabled = !permissions.operations;
    });
    document.querySelectorAll('.fleet-edit input,.fleet-edit select,.fleet-edit button').forEach(element => {
        element.disabled = !permissions.operations;
    });
})();
