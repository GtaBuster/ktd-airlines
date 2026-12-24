(() => {
    'use strict';

    const $ = selector => document.querySelector(selector);
    const readObject = key => {
        try {
            return JSON.parse(localStorage.getItem(key) || 'null');
        } catch (error) {
            console.error(`Kullanıcı kaydı okunamadı: ${key}`, error);
            return null;
        }
    };
    const getArray = key => {
        try {
            const data = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error(`Kullanıcı listesi okunamadı: ${key}`, error);
            return [];
        }
    };
    const setArray = (key, value) => localStorage.setItem(key, JSON.stringify(value));
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const userKey = (name, username) => `ktd_${name}_${encodeURIComponent(username)}`;
    const currentAdmin = readObject('ktd_active_user');
    const queryUsername = new URLSearchParams(location.search).get('username');
    const username = queryUsername ? decodeURIComponent(queryUsername) : '';
    const guard = $('#userEditGuard');
    const users = getArray('ktd_users');
    let user = users.find(item => item.username === username);

    const redirectUnlessAdmin = () => {
        if (!currentAdmin?.admin || !['admin-demir', 'admin-karaca', 'admin-tanriverdi'].includes(currentAdmin.username)) {
            location.replace('index.html');
            return false;
        }
        return true;
    };
    if (!redirectUnlessAdmin()) return;

    if (!user) {
        guard.textContent = 'Bu kullanıcı hesabı bulunamadı veya daha önce silinmiş.';
        guard.classList.remove('hidden');
        return;
    }

    $('#userEditContent').classList.remove('hidden');
    const ticketsKey = 'ktd_tickets';
    const tier = () => {
        const flights = getArray(ticketsKey).filter(ticket => ticket.owner === username && !ticket.cancelledAt).length;
        return flights >= 7 ? 'Gold' : flights >= 3 ? 'Silver' : 'Classic';
    };
    const setUserIdentity = value => {
        $('#editPageName').textContent = value.name;
        $('#editPageUsername').textContent = `@${value.username}`;
        $('#editPagePoints').textContent = (Number(value.points) || 0).toLocaleString('tr-TR');
        $('#editOriginalUsername').value = value.username;
        $('#editUserName').value = value.name || '';
        $('#editUserUsername').value = value.username || '';
        $('#editUserEmail').value = value.email || '';
        $('#editUserPassword').value = '';
        $('#editUserPoints').value = Number(value.points) || 0;
        $('#editUserStatus').value = value.status === 'suspended' ? 'suspended' : 'active';
    };
    const renderHistory = () => {
        const tickets = getArray(ticketsKey).filter(ticket => ticket.owner === username);
        const coupons = getArray(userKey('reward_coupons', username));
        const redemptions = getArray(userKey('point_redemptions', username));
        const travelers = getArray(userKey('travelers', username));
        const transfers = getArray('ktd_transfers').filter(transfer => transfer.username === username);
        const alerts = getArray('ktd_price_alerts').filter(alert => alert.username === username);
        const requests = getArray('ktd_support_requests').filter(request => request.username === username);
        const activeTickets = tickets.filter(ticket => !ticket.cancelledAt).length;
        $('#userAccountSummary').innerHTML = [
            ['Hesap durumu', user.status === 'suspended' ? 'Askıya alınmış' : 'Aktif'],
            ['Üyelik seviyesi', tier()],
            ['Kayıt tarihi', user.createdAt ? new Date(user.createdAt).toLocaleString('tr-TR') : 'Kayıt tarihi tutulmamış'],
            ['Bilet sayısı', `${tickets.length} toplam / ${activeTickets} aktif`],
            ['Transfer talepleri', transfers.length],
            ['Fiyat uyarıları', alerts.length],
            ['Destek kayıtları', requests.length],
            ['Kayıtlı yolcu profilleri', travelers.length],
            ['Kuponlar', `${coupons.length} toplam · ${coupons.filter(item => item.used).length} kullanılmış`]
        ].map(([label, value]) => `<div class="admin-detail-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');

        $('#userTicketsTable').innerHTML = tickets.length ? tickets.slice().reverse().map(ticket => `
            <tr><td><strong>${escapeHtml(ticket.pnr)}</strong><small>${escapeHtml(ticket.flightCode)}</small></td>
                <td>${escapeHtml(ticket.from)} → ${escapeHtml(ticket.to)}<small>${escapeHtml(ticket.date)}</small></td>
                <td>${escapeHtml(ticket.seat || 'Atanmadı')}</td>
                <td>${Number(ticket.total || 0).toLocaleString('tr-TR')} TL<small>${ticket.refundStatus === 'pending' ? `${Number(ticket.refundAmount || ticket.total).toLocaleString('tr-TR')} TL iade bekliyor` : 'İade kaydı yok'}</small></td>
                <td><span class="admin-status ${ticket.cancelledAt ? 'cancelled' : ''}">${ticket.cancelledAt ? 'İptal edildi' : 'Aktif'}</span><small>${escapeHtml(ticket.baggageTag || 'Bagaj etiketi yok')} · ${escapeHtml(ticket.baggageStatus || 'Etiket oluşturuldu')}</small></td>
                <td><form class="ticket-admin-edit" data-pnr="${escapeHtml(ticket.pnr)}">
                    <input name="date" aria-label="Uçuş tarihi" value="${escapeHtml(ticket.date)}">
                    <input name="seat" aria-label="Koltuk" value="${escapeHtml(ticket.seat)}">
                    <input name="total" type="number" min="0" aria-label="Tutar" value="${Number(ticket.total) || 0}">
                    <select name="cancelled"><option value="false" ${ticket.cancelledAt ? '' : 'selected'}>Aktif</option><option value="true" ${ticket.cancelledAt ? 'selected' : ''}>İptal</option></select>
                    <select name="baggageStatus" aria-label="Bagaj durumu"><option ${ticket.baggageStatus === 'Etiket oluşturuldu' ? 'selected' : ''}>Etiket oluşturuldu</option><option ${ticket.baggageStatus === 'Bagaj kabul edildi' ? 'selected' : ''}>Bagaj kabul edildi</option><option ${ticket.baggageStatus === 'Uçağa yüklendi' ? 'selected' : ''}>Uçağa yüklendi</option><option ${ticket.baggageStatus === 'Teslim edildi' ? 'selected' : ''}>Teslim edildi</option></select>
                    <button class="admin-action" type="submit">Bilet kaydını güncelle</button>
                </form></td></tr>`).join('') : '<tr><td colspan="6" class="admin-empty">Bu hesapta bilet yok.</td></tr>';

        document.querySelectorAll('.ticket-admin-edit').forEach(form => form.addEventListener('submit', event => {
            event.preventDefault();
            if (!confirm('Bu rezervasyon kaydını güncellemek istediğinizden emin misiniz?')) return;
            const all = getArray(ticketsKey);
            const ticket = all.find(item => item.pnr === form.dataset.pnr && item.owner === username);
            if (!ticket) return alert('Bilet kaydı bulunamadı.');
            const previousDate = ticket.date;
            ticket.date = form.elements.date.value.trim();
            ticket.seat = form.elements.seat.value.trim();
            ticket.total = Number(form.elements.total.value);
            ticket.baggageStatus = form.elements.baggageStatus.value;
            if (form.elements.cancelled.value === 'true' && !ticket.cancelledAt) {
                ticket.cancelledAt = new Date().toISOString();
                ticket.refundAmount = ticket.total;
                ticket.refundStatus = 'pending';
            } else if (form.elements.cancelled.value === 'false') {
                delete ticket.cancelledAt;
                delete ticket.refundAmount;
                delete ticket.refundStatus;
            }
            setArray(ticketsKey, all);
            if (previousDate !== ticket.date) {
                const notificationKey = `ktd_notifications_${encodeURIComponent(username)}`;
                const notifications = getArray(notificationKey);
                notifications.unshift({ id: `flight-update-${Date.now()}`, icon: 'fa-plane', text: `Uçuş bilgileriniz güncellendi (${ticket.pnr}). Yeni tarih: ${ticket.date}`, createdAt: new Date().toISOString() });
                setArray(notificationKey, notifications);
            }
            renderHistory();
        }));

        $('#userCouponsList').innerHTML = `<h4 class="admin-eyebrow">KUPONLAR</h4>` + (coupons.length ? coupons.map(coupon => `<div class="admin-activity"><span><strong>${escapeHtml(coupon.code)}</strong><small>${escapeHtml(coupon.category)} · ${coupon.used ? 'Kullanıldı' : 'Kullanılabilir'} · ${escapeHtml(coupon.usedAt ? new Date(coupon.usedAt).toLocaleDateString('tr-TR') : '—')}</small></span><button class="admin-action" data-toggle-coupon="${escapeHtml(coupon.id)}">${coupon.used ? 'Kullanılmadı yap' : 'Kullanıldı yap'}</button></div>`).join('') : '<div class="admin-empty">Kupon kaydı yok.</div>');
        document.querySelectorAll('[data-toggle-coupon]').forEach(button => button.addEventListener('click', () => {
            const all = getArray(userKey('reward_coupons', username));
            const coupon = all.find(item => item.id === button.dataset.toggleCoupon);
            if (!coupon) return;
            coupon.used = !coupon.used;
            coupon.usedAt = coupon.used ? new Date().toISOString() : '';
            setArray(userKey('reward_coupons', username), all);
            renderHistory();
        }));
        $('#userPointsHistory').innerHTML = '<h4 class="admin-eyebrow" style="margin-top:16px">PUAN HAREKETLERİ</h4>' + (redemptions.length ? redemptions.slice().reverse().map(record => `<div class="admin-activity"><span><strong>${escapeHtml(record.reward)}</strong><small>${escapeHtml(record.code || '—')} · ${record.createdAt ? new Date(record.createdAt).toLocaleDateString('tr-TR') : ''}</small></span><span>${record.type === 'refund' ? '+' : '−'}${Number(record.points || 0).toLocaleString('tr-TR')}</span></div>`).join('') : '<div class="admin-empty">Puan hareketi yok.</div>');
        $('#userTravelersList').innerHTML = '<h4 class="admin-eyebrow">SIK KULLANILAN YOLCULAR</h4>' + (travelers.length ? travelers.map(traveler => `<div class="admin-activity"><span><strong>${escapeHtml(traveler.name)}</strong><small>${escapeHtml(traveler.type || 'Yolcu')}</small></span></div>`).join('') : '<div class="admin-empty">Kayıtlı yolcu tercihi yok.</div>');
        $('#userTransfersList').innerHTML = '<h4 class="admin-eyebrow" style="margin-top:14px">TRANSFERLER</h4>' + (transfers.length ? transfers.map(transfer => `<div class="admin-activity"><span><strong>${escapeHtml(transfer.from)} → ${escapeHtml(transfer.to)}</strong><small>${escapeHtml(transfer.kind)} · ${escapeHtml(transfer.date)}</small></span><span>${Number(transfer.price || 0).toLocaleString('tr-TR')} TL</span></div>`).join('') : '<div class="admin-empty">Transfer talebi yok.</div>');
        $('#userAlertsList').innerHTML = '<h4 class="admin-eyebrow" style="margin-top:14px">FİYAT UYARILARI</h4>' + (alerts.length ? alerts.map(alert => `<div class="admin-activity"><span><strong>${escapeHtml(alert.from)} → ${escapeHtml(alert.to)}</strong><small>Hedef: ${Number(alert.target).toLocaleString('tr-TR')} TL</small></span></div>`).join('') : '<div class="admin-empty">Uyarı yok.</div>');
    };

    setUserIdentity(user);
    renderHistory();
    $('#userDetailsForm').addEventListener('submit', event => {
        event.preventDefault();
        const nextUsername = $('#editUserUsername').value.trim();
        if (!nextUsername) return alert('Kullanıcı adı boş olamaz.');
        const allUsers = getArray('ktd_users');
        if (nextUsername !== username && allUsers.some(item => item.username === nextUsername)) return alert('Bu kullanıcı adı zaten kullanımda.');
        const index = allUsers.findIndex(item => item.username === username);
        if (index < 0) return alert('Kullanıcı kaydı bulunamadı.');
        const updated = {
            ...allUsers[index],
            name: $('#editUserName').value.trim(),
            username: nextUsername,
            email: $('#editUserEmail').value.trim(),
            points: Number($('#editUserPoints').value),
            status: $('#editUserStatus').value
        };
        if ($('#editUserPassword').value) updated.password = $('#editUserPassword').value;
        allUsers[index] = updated;
        setArray('ktd_users', allUsers);
        if (nextUsername !== username) {
            const prefixes = ['reward_coupons', 'point_redemptions', 'service_rewards', 'travelers'];
            prefixes.forEach(prefix => {
                const oldKey = userKey(prefix, username);
                const value = localStorage.getItem(oldKey);
                if (value !== null) {
                    localStorage.setItem(userKey(prefix, nextUsername), value);
                    localStorage.removeItem(oldKey);
                }
            });
            ['ktd_tickets', 'ktd_transfers', 'ktd_price_alerts', 'ktd_support_requests'].forEach(key => {
                const records = getArray(key);
                records.forEach(record => {
                    if (record.owner === username) record.owner = nextUsername;
                    if (record.username === username) record.username = nextUsername;
                });
                setArray(key, records);
            });
            user = updated;
            location.replace(`admin-user-edit.html?username=${encodeURIComponent(nextUsername)}`);
            return;
        }
        user = updated;
        setUserIdentity(user);
        renderHistory();
        alert('Yolcu hesabı güncellendi.');
    });

    $('#pointsAdjustForm').addEventListener('submit', event => {
        event.preventDefault();
        const change = Number($('#pointsAdjustment').value);
        if (!Number.isFinite(change) || !change) return alert('Sıfırdan farklı bir puan değişimi girin.');
        const all = getArray('ktd_users');
        const item = all.find(entry => entry.username === username);
        if (!item || Number(item.points || 0) + change < 0) return alert('Puan bakiyesi sıfırın altına inemez.');
        item.points = Number(item.points || 0) + change;
        setArray('ktd_users', all);
        user = item;
        const history = getArray(userKey('point_redemptions', username));
        history.push({ reward: $('#pointsReason').value.trim(), points: Math.abs(change), type: change > 0 ? 'refund' : 'admin-adjustment', createdAt: new Date().toISOString() });
        setArray(userKey('point_redemptions', username), history);
        $('#pointsAdjustForm').reset();
        setUserIdentity(user);
        renderHistory();
    });

    $('#deleteUserAccount').addEventListener('click', () => {
        if (!confirm(`“${user.name}” hesabını ve bu kullanıcıya ait bilet, kupon, puan ve tercih kayıtlarını kalıcı olarak silmek istediğinizden emin misiniz?`)) return;
        setArray('ktd_users', getArray('ktd_users').filter(item => item.username !== username));
        setArray(ticketsKey, getArray(ticketsKey).filter(item => item.owner !== username));
        ['ktd_transfers', 'ktd_price_alerts', 'ktd_support_requests'].forEach(key => setArray(key, getArray(key).filter(item => item.username !== username && item.owner !== username)));
        ['reward_coupons', 'point_redemptions', 'service_rewards', 'travelers', 'notifications'].forEach(key => localStorage.removeItem(userKey(key, username)));
        location.replace('adminpaneli.html');
    });
    $('#editLogout').addEventListener('click', () => {
        localStorage.removeItem('ktd_active_user');
        location.replace('index.html');
    });
})();