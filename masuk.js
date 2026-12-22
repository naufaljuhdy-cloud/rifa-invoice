/* ============================================================
   MASUK: login akun (Supabase Auth). Dipakai sama di semua aplikasi Rifa.
   Username diubah jadi email internal: admin -> admin@rifa.local
   Password TIDAK pernah ditulis di sini. Akun dikelola di Supabase > Authentication > Users.
   wajib:false = masa peralihan, ada tombol "Masuk nanti" dan database masih menerima akses lama.
   wajib:true  = tanpa login aplikasi tidak membaca atau mengirim data. Ubah HANYA bersamaan dengan penguncian database.
   ============================================================ */
const MASUK = (() => {
  const C = {
    kunci: 'rc_akun', nama: 'Rifa Invoice', wajib: true,
    latar: '#5c0f1c', warna: '#7a1526', fokus: '#d9b36a', logo: () => 'logo-rifa.jpg',
    sambungan: () => ({ url: SUPABASE_URL, key: SUPABASE_KEY }),
    sesudah: () => { tandaAkun(); loadMasterData(); }
  };
  const K = C.kunci, D = '@rifa.local';
  const baca = () => { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } };
  const tulis = s => { try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K); } catch (e) { } };
  const auth = async (jalur, isi) => {
    const { url, key } = C.sambungan();
    const r = await fetch(url.replace(/\/+$/, '') + '/auth/v1/' + jalur, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) { const e = new Error(j.msg || j.error_description || j.message || 'Gagal ' + r.status); e.kode = r.status; throw e; }
    return j;
  };
  const simpan = j => { const s = { a: j.access_token, r: j.refresh_token, x: Date.now() + (j.expires_in || 3600) * 1000, u: (j.user?.email || '').replace(D, '') }; tulis(s); return s; };
  let jalan = null;
  const perbarui = lama => jalan || (jalan = (async () => {
    const kerja = async () => {
      const s = baca(); if (!s) return null;
      if (s.a !== lama) return s.a;               // tab lain sudah memperbarui
      try { return simpan(await auth('token?grant_type=refresh_token', { refresh_token: s.r })).a; }
      catch (e) { if (e.kode >= 400 && e.kode < 500 && e.kode !== 429) { tulis(null); buka('Sesi habis. Masuk lagi, datanya aman.'); return null; } throw e; }
    };
    return navigator.locks ? navigator.locks.request(K, kerja) : kerja();
  })().finally(() => { jalan = null; }));
  const token = async () => { const s = baca(); if (!s) return null; return s.x - Date.now() > 60000 ? s.a : perbarui(s.a); };
  // pengganti fetch untuk database: menempelkan token, dan mencoba sekali lagi kalau tokennya ditolak
  const ambil = async (u, o = {}) => {
    let t = await token();
    if (!t && C.wajib) { buka(); throw new Error('Belum masuk akun'); }
    const kirim = t => fetch(u, { ...o, headers: t ? { ...o.headers, Authorization: 'Bearer ' + t } : o.headers });
    let r = await kirim(t);
    if (r.status === 401 && t) { t = await perbarui(t); if (t || !C.wajib) r = await kirim(t); }
    return r;
  };
  const LEWAT = K + '_nanti';
  function buka(pesan) {
    if (document.getElementById('masuk')) return;
    if (!document.body) return document.addEventListener('DOMContentLoaded', () => buka(pesan));
    const el = document.createElement('div'); el.id = 'masuk';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'masukJ');
    el.innerHTML = `<style>
#masuk{position:fixed;inset:0;z-index:2147483000;background:${C.latar};display:grid;place-items:center;padding:20px;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}
#masuk *{box-sizing:border-box}
#masuk form{width:100%;max-width:360px;background:#fff;color:#1d1a1a;border-radius:14px;padding:26px 24px 22px;margin:0}
#masuk img{display:block;height:64px;max-width:170px;object-fit:contain;margin:0 0 16px}
#masuk h1{font-weight:700;font-size:22px;line-height:1.25;font-family:inherit;margin:0 0 4px;color:#1d1a1a;letter-spacing:0}
#masuk p{margin:0 0 16px;font-size:14px;line-height:1.45;color:#5c5555}
#masuk label{display:block;font-size:14px;font-weight:600;margin:0 0 14px;color:#1d1a1a}
#masuk input{display:block;width:100%;height:46px;margin:6px 0 0;padding:0 12px;border:1px solid #a39b9b;border-radius:8px;background:#fff;color:#1d1a1a;font-weight:400;font-size:16px;line-height:normal;font-family:inherit}
#masuk .mp{position:relative}#masuk .mp input{padding-right:78px}
#masuk .mp button{position:absolute;right:4px;bottom:4px;height:38px;padding:0 10px;border:0;background:none;color:#4a4343;font-weight:600;font-size:13px;line-height:normal;font-family:inherit;cursor:pointer;width:auto;margin:0}
#masuk .mu{display:block;width:100%;height:46px;margin:0;border:0;border-radius:8px;background:${C.warna};color:#fff;font-weight:700;font-size:16px;line-height:normal;font-family:inherit;cursor:pointer}
#masuk .mu:disabled{opacity:.6}
#masuk .mn{display:block;width:100%;min-height:44px;margin:6px 0 0;border:0;background:none;color:#4a4343;font-weight:600;font-size:14px;line-height:normal;font-family:inherit;text-decoration:underline;cursor:pointer}
#masuk .me{margin:0 0 14px;color:#a3141f;font-weight:600}#masuk .me:empty{display:none}
#masuk :focus-visible{outline:3px solid ${C.fokus};outline-offset:2px}
</style><form novalidate><img alt="" src="${C.logo()}"><h1 id="masukJ">Masuk ke ${C.nama}</h1><p>Cukup sekali di perangkat ini.</p>
<label>Username<input id="masukU" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
<label class="mp">Password<input id="masukP" name="password" type="password" autocomplete="current-password"><button type="button" id="masukL" aria-pressed="false">Lihat</button></label>
<p class="me" role="alert"></p><button class="mu">Masuk</button>${C.wajib ? '' : '<button type="button" class="mn">Masuk nanti</button>'}</form>`;
    document.body.append(el);
    const q = s => el.querySelector(s), err = q('.me'); err.textContent = pesan || '';
    setTimeout(() => q('#masukU')?.focus(), 350);
    q('#masukL').onclick = e => { const p = q('#masukP'), l = p.type === 'password'; p.type = l ? 'text' : 'password'; e.target.textContent = l ? 'Tutup' : 'Lihat'; e.target.setAttribute('aria-pressed', l); };
    if (q('.mn')) q('.mn').onclick = () => { try { sessionStorage.setItem(LEWAT, '1'); } catch (e) { } el.remove(); };
    el.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key !== 'Tab') return; const f = [...el.querySelectorAll('input,button')], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    q('form').onsubmit = async e => {
      e.preventDefault(); e.stopPropagation();
      const u = q('#masukU').value.trim().toLowerCase(), p = q('#masukP').value, b = q('.mu');
      if (!u || !p) { err.textContent = 'Isi username dan password.'; return; }
      b.disabled = true; b.textContent = 'Memeriksa...'; err.textContent = '';
      try { simpan(await auth('token?grant_type=password', { email: u.includes('@') ? u : u + D, password: p })); if (C.wajib) return location.reload(); el.remove(); C.sesudah?.(); }
      catch (x) { err.textContent = x.kode === 400 ? 'Username atau password salah.' : x.kode === 429 ? 'Terlalu sering mencoba. Tunggu sebentar.' : x.kode ? 'Belum bisa masuk (' + x.message + ').' : 'Tidak ada sambungan internet. Coba lagi.'; b.disabled = false; b.textContent = 'Masuk'; }
    };
  }
  const keluar = () => {
    const n = C.antre?.() || 0;
    if (n) return alert('Masih ada ' + n + ' data yang belum terkirim. Tunggu sampai statusnya Online, baru keluar.');
    if (!confirm('Keluar dari akun di perangkat ini?')) return;
    tulis(null); try { sessionStorage.removeItem(LEWAT); } catch (e) { } location.reload();
  };
  const mulai = () => { let l = null; try { l = sessionStorage.getItem(LEWAT); } catch (e) { } if (!baca() && (C.wajib || !l)) buka(); };
  const tokenWajib = async () => { const t = await token(); if (!t && C.wajib) { buka(); throw new Error('Belum masuk akun'); } return t; };
  return { fetch: ambil, token: tokenWajib, keluar, buka, mulai, siapa: () => baca()?.u || '' };
})();
MASUK.mulai();
