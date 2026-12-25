/* Setări: parola contului, export de siguranță, starea protecțiilor. */
(function () {
    'use strict';
    const A = window.Admin, { esc, ic, $ } = A;
    A.sectiuni.setari = {
        titlu: 'Setări', icoana: 'settings',
        arata(zona) {
            zona.innerHTML = `<div class="ingust">
            <section class="card"><h2>Schimbă parola</h2><p>Cont: <b>${esc(A.utilizator.email)}</b></p><form id="f-parola">
                <input type="email" autocomplete="username" value="${esc(A.utilizator.email)}" hidden>
                <div class="camp"><label for="p-actuala">Parola actuală</label><input type="password" id="p-actuala" autocomplete="current-password" required></div>
                <div class="camp"><label for="p-noua">Parola nouă</label><input type="password" id="p-noua" autocomplete="new-password" minlength="12" required><small>Cel puțin 12 caractere. Patru cuvinte fără legătură între ele sunt ușor de ținut minte și greu de ghicit.</small></div>
                <div class="camp"><label for="p-iar">Parola nouă, încă o dată</label><input type="password" id="p-iar" autocomplete="new-password" required></div>
                <button class="b b-p">Schimbă parola</button></form></section>
            <section class="card"><h2>Copie de siguranță</h2><p>Descarcă toate textele, ciornele, coșul și setările într-un fișier JSON. Imaginile și documentele rămân în Supabase; fișierul conține adresele lor.</p><button type="button" class="b" id="export">${ic('download')} Descarcă copia</button></section>
            <section class="card"><h2>Protecție</h2><ul class="protectie"><li>${ic('check')} Doar conturile din lista de administratori pot modifica site-ul. Un cont nou nu primește niciun drept.</li><li>${ic('check')} Ciornele, programările și coșul sunt ascunse vizitatorilor chiar în baza de date.</li><li>${ic('check')} Ștergerea trece întâi prin coș, iar cea definitivă cere confirmare.</li><li>${ic('check')} Se pot încărca doar imagini, documente, arhive ZIP și MP4, până la 50 MB.</li></ul></section></div>`;
            $('f-parola').addEventListener('submit', e => {
                e.preventDefault();
                A.cuButon(e.submitter, async () => {
                    const v = $('p-noua').value;
                    if (v.length < 12) throw new Error('Parola nouă are nevoie de cel puțin 12 caractere.');
                    if (v !== $('p-iar').value) throw new Error('Cele două parole noi nu sunt la fel.');
                    if (v === $('p-actuala').value) throw new Error('Alege o parolă diferită de cea actuală.');
                    const { error } = await A.db.auth.signInWithPassword({ email: A.utilizator.email, password: $('p-actuala').value });
                    if (error) throw new Error(/invalid login/i.test(error.message) ? 'Parola actuală nu este corectă.' : error.message);
                    await A.cere(A.db.auth.updateUser({ password: v }));
                    e.target.reset(); A.mesaj('Parola a fost schimbată.');
                });
            });
            $('export').addEventListener('click', e => A.cuButon(e.currentTarget, async () => {
                await A.reincarca();
                const a = document.createElement('a'), { articole, proiecte, subiecte_bac, categorii, reclame, site, panou, liste, publicitate } = A.date;
                a.href = URL.createObjectURL(new Blob([JSON.stringify({ salvat_la: new Date().toISOString(), articole, proiecte, subiecte_bac, categorii, reclame, setari: { site, panou, liste, publicitate } }, null, 1)], { type: 'application/json' }));
                a.download = `revista-de-istorie-${new Date().toISOString().slice(0, 10)}.json`; a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000); A.mesaj('Copia a fost descărcată.');
            }));
        }
    };
})();
