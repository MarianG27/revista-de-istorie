/* Salvează conținutul public în data/copie-rezerva.json (rulează cu: node tools/copie-rezerva.mjs).
   Interogările țin baza gratuită activă, iar fișierul este afișat pe site dacă baza nu răspunde. */
import fs from 'node:fs';
const FISIER = new URL('../data/copie-rezerva.json', import.meta.url);
const config = fs.readFileSync(new URL('../js/config.js', import.meta.url), 'utf8');
const ia = nume => config.match(new RegExp(`${nume}:\\s*"([^"]+)"`))[1];
const url = ia('SUPABASE_URL'), cheie = ia('SUPABASE_KEY');

const tabele = {};
for (const t of ['articole', 'categorii', 'proiecte', 'subiecte_bac', 'setari']) {
    const r = await fetch(`${url}/rest/v1/${t}?select=*${t === 'setari' ? '' : '&order=id.desc'}`, { headers: { apikey: cheie } });
    if (!r.ok) throw new Error(`${t}: HTTP ${r.status}. Verifică dacă proiectul Supabase este în pauză.`);
    tabele[t] = await r.json();
}

/* Rescriem fișierul doar dacă s-a schimbat conținutul (vizualizările nu contează) sau după 7 zile. */
const faraVizualizari = t => JSON.stringify(t, (k, v) => (k === 'vizualizari' ? undefined : v));
let veche = null;
try { veche = JSON.parse(fs.readFileSync(FISIER, 'utf8')); } catch { /* prima rulare */ }
const varsta = veche ? Date.now() - new Date(veche.salvat_la) : Infinity;
if (veche && varsta < 7 * 864e5 && faraVizualizari(veche.tabele) === faraVizualizari(tabele)) {
    console.log('Fără modificări.');
} else {
    fs.writeFileSync(FISIER, JSON.stringify({ salvat_la: new Date().toISOString(), tabele }, null, 1) + '\n');
    console.log('Copie salvată:', Object.entries(tabele).map(([t, r]) => `${t}=${r.length}`).join(', '));
}
