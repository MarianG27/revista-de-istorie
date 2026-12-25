/* Autentificarea și pornirea panoului. */
(function () {
    'use strict';
    const A = window.Admin, { $, ic, db } = A;
    $('iesire').innerHTML = ic('log-out'); $('btn-lateral').innerHTML = ic('menu');
    A.deseneazaMarcaImplicit = () => { const s = window.RevistaSetari.curente, e = document.querySelector('.intrare-marca'), l = A.urlSigur(s.logo); e.innerHTML = l ? `<img src="${A.esc(l)}" alt="${A.esc(s.titlu)}">` : `<span>${A.esc(s.titlu)}</span>`; };
    const arataIntrarea = m => { $('panou').hidden = true; $('intrare').hidden = false; $('mesaj-intrare').textContent = m || ''; A.deseneazaMarcaImplicit(); $('email').focus(); };

    async function intra(utilizator) {
        /* Verificarea reală se face în baza de date; aici doar nu arătăm un panou care n-ar funcționa. */
        const admin = await A.cere(db.from('administratori').select('user_id'));
        if (!admin.length) { await db.auth.signOut({ scope: 'local' }); return arataIntrarea('Acest cont nu are drept de administrator.'); }
        A.utilizator = utilizator;
        await A.reincarca();
        $('profil-email').textContent = utilizator.email; $('avatar').textContent = utilizator.email[0].toUpperCase();
        $('intrare').hidden = true; $('panou').hidden = false;
        await A.porneste();
    }
    $('form-intrare').addEventListener('submit', async e => {
        e.preventDefault();
        const b = e.submitter; b.disabled = true; $('mesaj-intrare').textContent = '';
        try {
            const { user } = await A.cere(db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('parola').value }));
            $('parola').value = '';
            await intra(user);
        } catch (err) { $('mesaj-intrare').textContent = /invalid login/i.test(err.message) ? 'Email sau parolă greșită.' : A.explica(err); }
        finally { b.disabled = false; }
    });
    $('iesire').addEventListener('click', async () => {
        if (!await A.confirma('Te deconectezi?', A.nesalvat ? 'Modificările nesalvate se pierd.' : 'Vei avea nevoie de parolă ca să intri din nou.', 'Deconectează-mă')) return;
        A.nesalvat = false; await db.auth.signOut({ scope: 'local' }); location.hash = ''; location.reload();
    });
    $('btn-lateral').addEventListener('click', () => A.meniu(!$('lateral').classList.contains('deschis')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') A.meniu(false); });
    document.querySelector('.zona').addEventListener('pointerdown', e => { if (!e.target.closest('#btn-lateral')) A.meniu(false); });

    db.auth.getSession().then(({ data }) => data.session ? intra(data.session.user) : arataIntrarea()).catch(e => arataIntrarea(A.explica(e)));
})();
