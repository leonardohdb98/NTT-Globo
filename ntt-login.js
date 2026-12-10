/*!
 * NTT Login — tela de acesso padrão das aplicações NTT DATA (Supabase)
 * Versão 1.0
 *
 * Uso:
 *   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 *   <script src="ntt-login.js"></script>
 *   NTTLogin.mount({
 *     supabase: supabase.createClient(URL, CHAVE_PUBLICA),
 *     app: { tag, titulo, subtitulo, itens:[...], versao, logoSrc },
 *     onLogin: ctx => { ctx.user, ctx.perfil, ctx.isAdmin },
 *     onLogout: () => {}
 *   });
 *   NTTLogin.logout() · NTTLogin.trocarSenha() · NTTLogin.abrirUsuarios() · NTTLogin.pendentes()
 *
 * Requer no banco o arquivo auth.sql (tabela perfis + funções de aprovação).
 */
(function () {
  'use strict';
  const CSS = `
.ntl,.ntl *{box-sizing:border-box;min-width:0}
.ntl{position:fixed;inset:0;z-index:1000;display:flex;font-family:Manrope,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8eef7;background:#0b1730;overflow:auto;-webkit-font-smoothing:antialiased}
.ntl[hidden]{display:none}
.ntl-l{position:relative;flex:1 1 52%;overflow:hidden;color:#fff;padding:28px 34px;display:flex;flex-direction:column;
 background:radial-gradient(900px 600px at 90% 75%,#1b63d8 0%,transparent 60%),linear-gradient(135deg,#052346 0%,#0b3f97 45%,#1559cb 100%)}
.ntl-l::before,.ntl-l::after{content:"";position:absolute;border-radius:50%;pointer-events:none}
.ntl-l::before{width:760px;height:760px;right:-300px;top:50%;transform:translateY(-46%);border:70px solid rgba(255,255,255,.045)}
.ntl-l::after{width:420px;height:420px;right:-130px;top:50%;transform:translateY(-40%);border:2px solid rgba(255,255,255,.06)}
.ntl-logo{position:relative;z-index:1;align-self:flex-start;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px;border:1.5px solid rgba(255,255,255,.85);border-radius:6px;background:#0d5ad6;font-weight:800;font-size:15px;letter-spacing:.04em;color:#fff}
.ntl-logo img{height:30px;display:block}.ntl-logo.img{border:0;background:transparent;padding:0;height:auto}
.ntl-hero{position:relative;z-index:1;margin:auto 0;max-width:520px;padding:40px 0}
.ntl-hero h1{margin:0 0 14px;font-size:clamp(26px,2.6vw,36px);line-height:1.15;font-weight:800;letter-spacing:-.01em;white-space:pre-line}
.ntl-hero p{margin:0 0 22px;font-size:15px;line-height:1.55;color:rgba(255,255,255,.86);max-width:460px}
.ntl-hero ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.ntl-hero li{display:flex;align-items:center;gap:12px;font-size:14.5px;color:rgba(255,255,255,.92)}
.ntl-hero li i{flex:none;width:26px;height:26px;border-radius:7px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.18);display:grid;place-items:center}
.ntl-hero li svg{width:14px;height:14px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ntl-foot{position:relative;z-index:1;font-size:11px;line-height:1.5;color:rgba(255,255,255,.72);max-width:560px}
.ntl-foot b{display:block;color:#fff;font-size:11px;letter-spacing:.12em;margin-bottom:6px}
.ntl-r{position:relative;flex:1 1 48%;display:flex;align-items:center;justify-content:center;padding:70px 24px 90px;overflow:hidden;
 background:radial-gradient(520px 420px at 50% 45%,rgba(30,110,200,.16),transparent 70%),
 linear-gradient(rgba(70,130,200,.07) 1px,transparent 1px) 0 0/46px 46px,linear-gradient(90deg,rgba(70,130,200,.07) 1px,transparent 1px) 0 0/46px 46px,#0b1730}
.ntl-top{position:absolute;top:14px;right:18px;display:flex;gap:18px;align-items:center;font:600 11.5px "JetBrains Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em}
.ntl-clock{color:#7fd3ff}.ntl-sys{color:#35d07f;display:flex;align-items:center;gap:7px}
.ntl-sys i{width:8px;height:8px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
.ntl-sys.warn{color:#f5b301}.ntl-sys.err{color:#ff6b6b}
.ntl-pulse{position:absolute;left:0;right:0;bottom:26px;height:60px;width:100%;pointer-events:none;opacity:.55}
.ntl-card{position:relative;z-index:1;width:min(420px,100%);background:linear-gradient(180deg,rgba(18,40,66,.92),rgba(12,28,50,.92));border:1px solid rgba(110,170,230,.22);border-radius:14px;padding:24px 26px 18px;box-shadow:0 30px 80px -30px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.04)}
.ntl-tag{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.13em;color:#5ec8f0;text-transform:uppercase;margin-bottom:8px}
.ntl-tag i{width:7px;height:7px;border-radius:50%;background:#2fb4ec;box-shadow:0 0 8px #2fb4ec}
.ntl-card h2{margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:-.01em}
.ntl-sub{margin:4px 0 18px;font-size:13.5px;color:#9db0c8}
.ntl-f{display:grid;gap:6px;margin-bottom:14px}
.ntl-f label{font-size:13px;font-weight:600;color:#dfe8f3}
.ntl-in{position:relative}
.ntl input{width:100%;height:44px;border-radius:8px;border:1px solid #2b4565;background:#1d3150;color:#fff;font:15px Manrope,Inter,system-ui,sans-serif;padding:0 14px;outline:none;transition:border-color .15s,box-shadow .15s}
.ntl input::placeholder{color:#7d93ae}
.ntl input:focus{border-color:#3aa8f0;box-shadow:0 0 0 3px rgba(58,168,240,.22)}
.ntl input[aria-invalid=true]{border-color:#ff6b6b}
.ntl-in input{padding-right:78px}
.ntl-show{position:absolute;right:6px;top:6px;height:32px;padding:0 10px;border:0;background:transparent;color:#5ec8f0;font:600 13px Manrope,sans-serif;cursor:pointer;border-radius:6px}
.ntl-show:hover{background:rgba(94,200,240,.1)}
.ntl-hint{font-size:12px;color:#8ea3bd;margin-top:-2px}
.ntl-caps{font-size:12px;color:#f5b301}
.ntl-btn{width:100%;height:46px;border:0;border-radius:8px;cursor:pointer;color:#fff;font:700 15px Manrope,sans-serif;margin-top:4px;
 background:linear-gradient(90deg,#0ba5e1 0%,#2468ed 100%);box-shadow:0 10px 24px -12px #1d8be6;transition:filter .15s,transform .05s}
.ntl-btn:hover{filter:brightness(1.08)}.ntl-btn:active{transform:translateY(1px)}.ntl-btn[disabled]{opacity:.6;cursor:progress}
.ntl-btn.ghost{background:transparent;border:1px solid #2b4565;box-shadow:none;color:#cfe3f7}
.ntl-links{display:grid;justify-items:center;gap:8px;margin-top:16px}
.ntl-link{border:0;background:none;color:#8fd0ff;font:600 13px Manrope,sans-serif;cursor:pointer;padding:4px 6px;border-radius:6px}
.ntl-link:hover{color:#bfe6ff;text-decoration:underline}
.ntl-ver{border-top:1px solid rgba(120,160,210,.18);margin-top:16px;padding-top:12px;text-align:center;font-size:12px;color:#7d93ae}
.ntl-msg{font-size:13px;line-height:1.45;border-radius:8px;padding:10px 12px;margin:0 0 14px}
.ntl-msg:empty{display:none}
.ntl-msg.err{background:rgba(255,90,90,.1);border:1px solid rgba(255,107,107,.35);color:#ffb4b4}
.ntl-msg.ok{background:rgba(53,208,127,.1);border:1px solid rgba(53,208,127,.35);color:#9ff0c4}
.ntl-msg.info{background:rgba(94,200,240,.08);border:1px solid rgba(94,200,240,.3);color:#bfe6ff}
.ntl-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ntl :focus-visible{outline:2px solid #5ec8f0;outline-offset:2px}
@media (max-width:900px){.ntl{flex-direction:column-reverse}.ntl-l{flex:none;padding:24px 22px}.ntl-hero{padding:18px 0 22px}.ntl-r{flex:none;min-height:100vh;padding:64px 16px 80px}.ntl-l::before{width:520px;height:520px;right:-260px}}
@media (max-width:480px){.ntl-row2{grid-template-columns:1fr}.ntl-top{gap:10px;font-size:10.5px}}
@media (prefers-reduced-motion:no-preference){.ntl-card{animation:ntlin .35s ease-out}@keyframes ntlin{from{opacity:0;transform:translateY(8px)}}}
/* modais (trocar senha / usuários) */
.ntm{position:fixed;inset:0;z-index:1001;background:rgba(3,8,16,.65);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:6vh 14px;overflow:auto;font-family:Manrope,Inter,system-ui,sans-serif;color:#e8eef7}
.ntm[hidden]{display:none}
.ntm .ntl-card{width:min(440px,100%)}.ntm .ntl-card.wide{width:min(1080px,100%)}
.ntm-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:8px;border:1px solid #2b4565;background:transparent;color:#cfe3f7;font-size:18px;cursor:pointer}
.ntu-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0 14px}
.ntu-chip{font:700 12px Manrope,sans-serif;padding:8px 14px;border-radius:999px;border:1px solid #2b4565;background:#132a47;color:#cfe3f7;cursor:pointer}
.ntu-chip[aria-pressed=true]{background:#0f3c63;border-color:#3aa8f0;color:#7fd3ff}
.ntu-bar input{flex:1 1 220px;height:38px;width:auto}
.ntu-wrap{overflow-x:auto}
.ntu{width:100%;border-collapse:collapse;font-size:13px}
.ntu th{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#8ea3bd;text-align:left;padding:8px;border-bottom:1px solid #233b5a;white-space:nowrap}
.ntu td{padding:9px 8px;border-bottom:1px solid #1c3150;vertical-align:middle}
.ntu td.m{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12px;color:#a9bdd6;white-space:nowrap}
.ntu-st{display:inline-block;font:800 10.5px Manrope,sans-serif;letter-spacing:.06em;padding:3px 9px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
.ntu-st.pendente{color:#f5b301}.ntu-st.aprovado{color:#35d07f}.ntu-st.rejeitado,.ntu-st.bloqueado{color:#ff6b6b}
.ntu-act{display:flex;gap:6px;flex-wrap:wrap}
.ntu-act button{font:700 11.5px Manrope,sans-serif;padding:6px 10px;border-radius:7px;border:1px solid #2b4565;background:#132a47;color:#dfe8f3;cursor:pointer;white-space:nowrap}
.ntu-act button.ok{border-color:#2f8f5f;color:#7ef0b4}.ntu-act button.no{border-color:#8f3a3a;color:#ffb4b4}
.ntu-act button:hover{filter:brightness(1.2)}
.ntu-empty{padding:24px;text-align:center;color:#8ea3bd}
.ntu-pw{display:flex;gap:6px;align-items:center;margin-top:6px}.ntu-pw input{height:34px;font-size:13px;width:180px}
`;
  const ICONS = {
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/></svg>'
  };
  const AVISO = 'Conteúdo de uso exclusivo. É expressamente proibida a reprodução, alteração, distribuição, clonagem ou utilização não autorizada deste sistema. Todo acesso é monitorado e auditado. Sujeito às penalidades previstas na Lei nº 9.609/1998 e na Lei nº 9.610/1998.';
  const RX_USER = /^[a-z0-9._-]{3,30}$/;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const senhaOk = s => s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);
  const REGRA = 'Mínimo de 8 caracteres, com letras e números.';

  let sb = null, O = null, root = null, card = null, ctx = null, recovering = false, tick = null;

  function injectCSS() {
    if (document.getElementById('ntl-css')) return;
    if (!document.querySelector('link[href*="Manrope"]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap';
      document.head.appendChild(l);
    }
    const s = document.createElement('style'); s.id = 'ntl-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  function shell() {
    const a = O.app || {};
    const itens = (a.itens || []).slice(0, 4);
    const ic = ['check', 'clock', 'lock', 'check'];
    root = document.createElement('div'); root.className = 'ntl'; root.setAttribute('role', 'main');
    root.innerHTML = `
<section class="ntl-l" aria-label="Sobre o sistema">
  <div class="ntl-logo" id="ntlLogo">NTT DATA</div>
  <div class="ntl-hero"><h1>${esc(a.titulo || '')}</h1><p>${esc(a.subtitulo || '')}</p>
    <ul>${itens.map((t, i) => `<li><i aria-hidden="true">${ICONS[ic[i]]}</i>${esc(t)}</li>`).join('')}</ul></div>
  <div class="ntl-foot"><b>NTT DATA · ACESSO MONITORADO E AUDITADO</b>${esc(a.aviso || AVISO)}</div>
</section>
<section class="ntl-r">
  <div class="ntl-top"><span class="ntl-clock" id="ntlClock"></span><span class="ntl-sys" id="ntlSys"><i></i>SISTEMA OPERACIONAL</span></div>
  <div class="ntl-card" id="ntlCard" aria-live="polite"></div>
  <svg class="ntl-pulse" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#3d8fd8" stroke-width="1.4" points="0,40 120,40 150,40 165,12 180,52 195,40 330,40 360,40 372,30 384,46 396,40 560,40 590,40 604,8 620,56 636,40 780,40 800,40 812,28 826,48 840,40 1000,40"/></svg>
</section>`;
    document.body.appendChild(root);
    card = root.querySelector('#ntlCard');
    if (a.logoSrc) {
      const img = new Image(); img.alt = 'NTT DATA';
      img.onload = () => { const L = root.querySelector('#ntlLogo'); L.textContent = ''; L.classList.add('img'); L.appendChild(img); };
      img.src = a.logoSrc;
    }
    const clk = () => { const d = new Date(); const el = root.querySelector('#ntlClock'); if (el) el.textContent = d.toLocaleDateString('pt-BR') + ' · ' + d.toLocaleTimeString('pt-BR'); };
    clk(); tick = setInterval(clk, 1000);
    if (!sb) setSys('err', 'CONFIGURAÇÃO PENDENTE');
  }
  function setSys(cls, txt) { const s = root.querySelector('#ntlSys'); s.className = 'ntl-sys ' + (cls || ''); s.innerHTML = '<i></i>' + esc(txt); }

  const head = (titulo, sub) => `<div class="ntl-tag"><i></i>${esc((O.app && O.app.tag) || 'NTT DATA')}</div><h2>${esc(titulo)}</h2><p class="ntl-sub">${esc(sub)}</p><p class="ntl-msg" id="ntlMsg" role="alert"></p>`;
  const foot = links => `<div class="ntl-links">${links}</div><div class="ntl-ver">Versão ${esc((O.app && O.app.versao) || '1.0')}</div>`;
  const pwField = (id, label, ac, extra = '') => `<div class="ntl-f"><label for="${id}">${label}</label><div class="ntl-in"><input id="${id}" type="password" autocomplete="${ac}" required ${extra}><button type="button" class="ntl-show" data-for="${id}">mostrar</button></div>${id === 'ntlP' ? '<span class="ntl-caps" id="ntlCaps" hidden>Caps Lock ativado</span>' : ''}</div>`;
  const txtField = (id, label, type, ac, ph = '', extra = '') => `<div class="ntl-f"><label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${ac}" placeholder="${esc(ph)}" required ${extra}></div>`;

  function msg(t, cls = 'err') { const m = card.querySelector('#ntlMsg'); if (m) { m.className = 'ntl-msg ' + cls; m.textContent = t || ''; } }
  function busy(b, on, label) { if (!b) return; b.disabled = on; if (label) b.textContent = label; }
  function wire() {
    card.querySelectorAll('.ntl-show').forEach(b => b.onclick = () => { const i = card.querySelector('#' + b.dataset.for); const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'ocultar' : 'mostrar'; i.focus(); });
    const p = card.querySelector('#ntlP'), caps = card.querySelector('#ntlCaps');
    if (p && caps) ['keydown', 'keyup'].forEach(ev => p.addEventListener(ev, e => { caps.hidden = !(e.getModifierState && e.getModifierState('CapsLock')); }));
    card.querySelectorAll('[data-go]').forEach(b => b.onclick = () => view(b.dataset.go));
  }

  async function emailDe(ident) {
    ident = String(ident || '').trim();
    if (ident.includes('@')) return ident.toLowerCase();
    const { data, error } = await sb.rpc('email_do_usuario', { p_usuario: ident.toLowerCase() });
    if (error) throw error;
    return data || null;
  }

  /* ---------------- telas ---------------- */
  function view(v, info, cls) {
    if (!sb) {
      card.innerHTML = head('Acesso ao portal', 'Configuração pendente.') + foot('');
      msg('Preencha o arquivo config.js com a URL e a chave pública do projeto Supabase.', 'err'); return;
    }
    if (v === 'login') {
      card.innerHTML = `<form id="ntlF" novalidate>${head('Acesso ao portal', 'Use o seu usuário do portal.')}
        ${txtField('ntlU', 'Usuário', 'text', 'username', 'usuário ou e-mail', 'autocapitalize="none" spellcheck="false"')}
        ${pwField('ntlP', 'Senha', 'current-password')}
        <button class="ntl-btn" id="ntlGo" type="submit">Entrar</button></form>
        ${foot('<button class="ntl-link" type="button" data-go="esqueci">Esqueci minha senha</button><button class="ntl-link" type="button" data-go="cadastro">Primeiro acesso? Criar usuário</button>')}`;
      wire();
      const u = card.querySelector('#ntlU'); u.value = ls.get('ntl-user') || '';
      (u.value ? card.querySelector('#ntlP') : u).focus();
      card.querySelector('#ntlF').onsubmit = doLogin;
    } else if (v === 'cadastro') {
      card.innerHTML = `<form id="ntlF" novalidate>${head('Criar usuário', 'Seu acesso será liberado após a aprovação de um administrador.')}
        ${txtField('ntlN', 'Nome completo', 'text', 'name')}
        <div class="ntl-row2">${txtField('ntlU', 'Usuário', 'text', 'username', 'ex.: giba', 'autocapitalize="none" spellcheck="false" maxlength="30"')}${txtField('ntlE', 'E-mail corporativo', 'email', 'email', 'nome@empresa.com')}</div>
        <p class="ntl-hint" style="margin:-8px 0 12px">Usuário: 3 a 30 caracteres, letras minúsculas, números, ponto, hífen ou sublinhado.</p>
        ${pwField('ntlP', 'Senha', 'new-password')}${pwField('ntlP2', 'Confirmar senha', 'new-password')}
        <p class="ntl-hint" style="margin:-6px 0 12px">${REGRA}</p>
        <button class="ntl-btn" id="ntlGo" type="submit">Solicitar acesso</button></form>
        ${foot('<button class="ntl-link" type="button" data-go="login">Já tenho usuário · Entrar</button>')}`;
      wire(); card.querySelector('#ntlN').focus();
      const u = card.querySelector('#ntlU'); u.oninput = () => { u.value = u.value.toLowerCase().replace(/\s/g, ''); };
      card.querySelector('#ntlF').onsubmit = doCadastro;
    } else if (v === 'esqueci') {
      card.innerHTML = `<form id="ntlF" novalidate>${head('Esqueci minha senha', 'Enviaremos um link para o e-mail cadastrado.')}
        ${txtField('ntlU', 'Usuário ou e-mail', 'text', 'username', '', 'autocapitalize="none" spellcheck="false"')}
        <button class="ntl-btn" id="ntlGo" type="submit">Enviar link</button></form>
        <p class="ntl-hint" style="margin-top:12px;text-align:center">Sem acesso ao e-mail? Peça a um administrador para redefinir a sua senha.</p>
        ${foot('<button class="ntl-link" type="button" data-go="login">Voltar para o login</button>')}`;
      wire(); const u = card.querySelector('#ntlU'); u.value = ls.get('ntl-user') || ''; u.focus();
      card.querySelector('#ntlF').onsubmit = doEsqueci;
    } else if (v === 'nova') {
      card.innerHTML = `<form id="ntlF" novalidate>${head('Definir nova senha', 'Escolha uma nova senha para o seu usuário.')}
        ${pwField('ntlP', 'Nova senha', 'new-password')}${pwField('ntlP2', 'Confirmar nova senha', 'new-password')}
        <p class="ntl-hint" style="margin:-6px 0 12px">${REGRA}</p>
        <button class="ntl-btn" id="ntlGo" type="submit">Salvar nova senha</button></form>${foot('')}`;
      wire(); card.querySelector('#ntlP').focus();
      card.querySelector('#ntlF').onsubmit = doNova;
    } else if (v === 'aviso') {
      card.innerHTML = `${head('Acesso ao portal', '')}<button class="ntl-btn" type="button" data-go="login">Voltar para o login</button>${foot('')}`;
      wire();
    }
    if (info) msg(info, cls || 'info');
  }

  async function doLogin(e) {
    e.preventDefault(); const b = card.querySelector('#ntlGo');
    const ident = card.querySelector('#ntlU').value.trim(), pw = card.querySelector('#ntlP').value;
    if (!ident || !pw) { msg('Informe usuário e senha.'); return; }
    busy(b, true, 'Entrando…');
    try {
      const email = await emailDe(ident);
      if (!email) throw { code: 'inv' };
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) throw error;
      ls.set('ntl-user', ident);
      const r = await validar(data.user);
      if (!r.ok) { await sb.auth.signOut(); view('login', r.msg, r.cls); return; }
      entrar(r.ctx);
    } catch (err) {
      const m = String(err && (err.message || err.code) || '');
      busy(b, false, 'Entrar');
      if (/confirm/i.test(m)) msg('Seu acesso ainda não foi liberado. Aguarde a aprovação de um administrador (ou confirme o e-mail pelo link enviado no cadastro).', 'info');
      else if (/rate|too many/i.test(m)) msg('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
      else if (/perfis|email_do_usuario|schema cache|function/i.test(m)) msg('O banco ainda não tem a estrutura de login (rode o auth.sql no Supabase).');
      else msg('Usuário ou senha inválidos.');
      const p = card.querySelector('#ntlP'); if (p) { p.value = ''; p.focus(); }
    }
  }

  async function doCadastro(e) {
    e.preventDefault(); const b = card.querySelector('#ntlGo');
    const nome = card.querySelector('#ntlN').value.trim(), usuario = card.querySelector('#ntlU').value.trim().toLowerCase(),
      email = card.querySelector('#ntlE').value.trim().toLowerCase(), p1 = card.querySelector('#ntlP').value, p2 = card.querySelector('#ntlP2').value;
    if (nome.length < 3) return msg('Informe o seu nome completo.');
    if (!RX_USER.test(usuario)) return msg('Usuário inválido. ' + 'Use 3 a 30 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return msg('Informe um e-mail válido.');
    if (!senhaOk(p1)) return msg('Senha fraca. ' + REGRA);
    if (p1 !== p2) return msg('As senhas não conferem.');
    busy(b, true, 'Enviando…');
    try {
      const { data: livre, error: e1 } = await sb.rpc('usuario_disponivel', { p_usuario: usuario });
      if (e1) throw e1;
      if (!livre) { busy(b, false, 'Solicitar acesso'); return msg('Esse usuário já existe. Escolha outro.'); }
      const { data, error } = await sb.auth.signUp({ email, password: p1, options: { data: { usuario, nome }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw { message: 'already registered' };
      if (data && data.session) await sb.auth.signOut();
      ls.set('ntl-user', usuario);
      view('aviso', `Solicitação enviada! Um administrador precisa aprovar o seu acesso. ${data && data.session ? '' : 'Se receber um e-mail de confirmação, abra o link. '}Depois da aprovação, entre com o usuário "${usuario}".`, 'ok');
    } catch (err) {
      busy(b, false, 'Solicitar acesso'); const m = String(err && err.message || '');
      if (/already|registered|exists/i.test(m)) msg('Esse e-mail já está cadastrado. Use "Esqueci minha senha" se precisar.');
      else if (/signup.*disabled|not allowed/i.test(m)) msg('O cadastro está desativado no Supabase (Allow new users to sign up).');
      else if (/password/i.test(m)) msg('Senha recusada pelo servidor. ' + REGRA);
      else if (/rate|too many/i.test(m)) msg('Muitas solicitações. Aguarde alguns minutos e tente de novo.');
      else msg('Não foi possível enviar a solicitação: ' + m);
    }
  }

  async function doEsqueci(e) {
    e.preventDefault(); const b = card.querySelector('#ntlGo'); const ident = card.querySelector('#ntlU').value.trim();
    if (!ident) return msg('Informe o usuário ou o e-mail.');
    busy(b, true, 'Enviando…');
    try {
      const email = await emailDe(ident);
      if (email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '?ntl=recovery' }); if (error && /rate|too many/i.test(error.message)) throw error; }
      view('aviso', 'Se o usuário existir, enviamos um link para o e-mail cadastrado. Abra o link neste mesmo navegador para definir a nova senha.', 'ok');
    } catch (err) { busy(b, false, 'Enviar link'); msg(/rate|too many/i.test(String(err.message)) ? 'Muitas solicitações. Aguarde alguns minutos.' : 'Não foi possível enviar agora. Tente mais tarde ou fale com um administrador.'); }
  }

  async function doNova(e) {
    e.preventDefault(); const b = card.querySelector('#ntlGo'); const p1 = card.querySelector('#ntlP').value, p2 = card.querySelector('#ntlP2').value;
    if (!senhaOk(p1)) return msg('Senha fraca. ' + REGRA);
    if (p1 !== p2) return msg('As senhas não conferem.');
    busy(b, true, 'Salvando…');
    const { error } = await sb.auth.updateUser({ password: p1 });
    if (error) { busy(b, false, 'Salvar nova senha'); return msg(/same|different/i.test(error.message) ? 'A nova senha precisa ser diferente da anterior.' : 'O link expirou ou é inválido. Peça um novo em "Esqueci minha senha".'); }
    recovering = false; try { history.replaceState(null, '', location.pathname); } catch (x) { }
    await sb.auth.signOut();
    view('login', 'Senha alterada. Entre com a nova senha.', 'ok');
  }

  /* ---------------- sessão ---------------- */
  async function validar(user) {
    const { data: p, error } = await sb.from('perfis').select('usuario,nome,email,status,papel').eq('id', user.id).maybeSingle();
    if (error) return { ok: false, msg: /perfis|schema cache/i.test(error.message) ? 'O banco ainda não tem a estrutura de login (rode o auth.sql no Supabase).' : 'Não foi possível verificar o seu acesso: ' + error.message, cls: 'err' };
    if (!p) return { ok: false, msg: 'Seu usuário não tem perfil de acesso. Fale com um administrador.', cls: 'err' };
    if (p.status === 'pendente') return { ok: false, msg: 'Seu acesso está aguardando a aprovação de um administrador.', cls: 'info' };
    if (p.status === 'rejeitado') return { ok: false, msg: 'Sua solicitação de acesso foi recusada. Fale com um administrador.', cls: 'err' };
    if (p.status === 'bloqueado') return { ok: false, msg: 'Seu acesso está bloqueado. Fale com um administrador.', cls: 'err' };
    let isAdmin = p.papel === 'admin';
    try { const { data } = await sb.rpc('is_admin'); isAdmin = !!data; } catch (x) { }
    return { ok: true, ctx: { user, perfil: p, isAdmin } };
  }
  function entrar(c) { ctx = c; NTTLogin.perfil = c.perfil; NTTLogin.isAdmin = c.isAdmin; root.hidden = true; document.documentElement.style.overflow = ''; try { O.onLogin && O.onLogin(c); } catch (e) { console.error(e); } }
  function mostrar(v, info, cls) { root.hidden = false; view(v, info, cls); }

  async function mount(opts) {
    O = opts || {}; sb = O.supabase || null;
    injectCSS(); shell();
    if (!sb) { view('login'); return; }
    recovering = /type=recovery/.test(location.hash) || /type=recovery|ntl=recovery/.test(location.search);
    sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; setTimeout(() => mostrar('nova'), 0); } });
    const errHash = (location.hash.match(/error_description=([^&]+)/) || [])[1];
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (recovering && session) { mostrar('nova'); return; }
      if (errHash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (x) { } mostrar('login', decodeURIComponent(errHash.replace(/\+/g, ' ')) + ' — peça um novo link.', 'err'); return; }
      if (session) { const r = await validar(session.user); if (r.ok) return entrar(r.ctx); await sb.auth.signOut(); return mostrar('login', r.msg, r.cls); }
      mostrar('login');
    } catch (err) { setSys('err', 'SEM CONEXÃO'); mostrar('login', 'Não foi possível conectar ao servidor. Verifique a internet e tente de novo.', 'err'); }
  }

  async function logout() { ctx = null; try { await sb.auth.signOut(); } catch (e) { } mostrar('login', 'Você saiu do sistema.', 'info'); try { O.onLogout && O.onLogout(); } catch (e) { } }

  /* ---------------- modal genérico ---------------- */
  function modal(html, wide) {
    const m = document.createElement('div'); m.className = 'ntm';
    m.innerHTML = `<div class="ntl-card${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><button class="ntm-x" type="button" aria-label="Fechar">×</button>${html}</div>`;
    document.body.appendChild(m);
    const close = () => { m.remove(); removeEventListener('keydown', k, true); };
    const k = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
    addEventListener('keydown', k, true);
    m.querySelector('.ntm-x').onclick = close; m.onclick = e => { if (e.target === m) close(); };
    m.querySelectorAll('.ntl-show').forEach(b => b.onclick = () => { const i = m.querySelector('#' + b.dataset.for); const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'ocultar' : 'mostrar'; });
    return { el: m, close, msg: (t, c = 'err') => { const x = m.querySelector('.ntl-msg'); x.className = 'ntl-msg ' + c; x.textContent = t; } };
  }
  const mhead = (t, s) => `<div class="ntl-tag"><i></i>${esc((O.app && O.app.tag) || 'NTT DATA')}</div><h2>${esc(t)}</h2><p class="ntl-sub">${esc(s)}</p><p class="ntl-msg" role="alert"></p>`;

  function trocarSenha() {
    if (!ctx) return;
    const M = modal(`<form novalidate>${mhead('Trocar senha', 'Usuário: ' + (ctx.perfil.usuario || ctx.user.email))}
      ${pwField('ntmA', 'Senha atual', 'current-password')}${pwField('ntmP', 'Nova senha', 'new-password')}${pwField('ntmP2', 'Confirmar nova senha', 'new-password')}
      <p class="ntl-hint" style="margin:-6px 0 12px">${REGRA}</p><button class="ntl-btn" type="submit">Salvar nova senha</button></form>`);
    const f = M.el.querySelector('form'), b = f.querySelector('.ntl-btn'); f.querySelector('#ntmA').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const a = f.querySelector('#ntmA').value, p1 = f.querySelector('#ntmP').value, p2 = f.querySelector('#ntmP2').value;
      if (!senhaOk(p1)) return M.msg('Senha fraca. ' + REGRA); if (p1 !== p2) return M.msg('As senhas não conferem.'); if (p1 === a) return M.msg('A nova senha precisa ser diferente da atual.');
      busy(b, true, 'Salvando…');
      const { error: e1 } = await sb.auth.signInWithPassword({ email: ctx.user.email, password: a });
      if (e1) { busy(b, false, 'Salvar nova senha'); return M.msg('Senha atual incorreta.'); }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) { busy(b, false, 'Salvar nova senha'); return M.msg('Não foi possível trocar a senha: ' + error.message); }
      f.innerHTML = mhead('Trocar senha', ''); M.msg('Senha alterada com sucesso.', 'ok');
      setTimeout(M.close, 1600);
    };
  }

  async function pendentes() {
    if (!ctx || !ctx.isAdmin) return 0;
    const { data, error } = await sb.rpc('listar_usuarios'); if (error) return 0;
    return (data || []).filter(u => u.status === 'pendente').length;
  }

  function abrirUsuarios(onChange) {
    if (!ctx || !ctx.isAdmin) return;
    const M = modal(`${mhead('Usuários e acessos', 'Aprove solicitações, bloqueie acessos, defina administradores e redefina senhas.')}
      <div class="ntu-bar" id="ntuBar"></div><div class="ntu-wrap"><table class="ntu" id="ntuTab"></table></div>`, true);
    let filtro = 'pendente', lista = [], q = '';
    const fmt = d => d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
    const carregar = async () => {
      const { data, error } = await sb.rpc('listar_usuarios');
      if (error) return M.msg('Erro ao listar usuários: ' + error.message);
      lista = data || []; if (filtro === 'pendente' && !lista.some(u => u.status === 'pendente')) filtro = 'todos'; render();
    };
    const acao = async (id, st, papel, txt) => {
      const { error } = await sb.rpc('admin_atualizar_usuario', { p_id: id, p_status: st, p_papel: papel });
      if (error) return M.msg(error.message.replace(/^.*?:\s*/, ''));
      M.msg(txt, 'ok'); await carregar(); onChange && onChange();
    };
    function render() {
      const n = s => lista.filter(u => s === 'todos' || u.status === s).length;
      const F = [['pendente', 'Pendentes'], ['aprovado', 'Aprovados'], ['bloqueado', 'Bloqueados'], ['rejeitado', 'Recusados'], ['todos', 'Todos']];
      M.el.querySelector('#ntuBar').innerHTML = F.map(([k, l]) => `<button class="ntu-chip" type="button" aria-pressed="${k === filtro}" data-f="${k}">${l} (${n(k)})</button>`).join('') + `<input type="search" id="ntuQ" placeholder="Buscar nome, usuário ou e-mail" value="${esc(q)}">`;
      M.el.querySelectorAll('.ntu-chip').forEach(b => b.onclick = () => { filtro = b.dataset.f; render(); });
      const qi = M.el.querySelector('#ntuQ'); qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; render(); const n2 = M.el.querySelector('#ntuQ'); n2.focus(); n2.setSelectionRange(pos, pos); };
      const rows = lista.filter(u => (filtro === 'todos' || u.status === filtro) && (!q || [u.nome, u.usuario, u.email].join(' ').toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => (a.status === 'pendente' ? -1 : 0) - (b.status === 'pendente' ? -1 : 0) || String(a.nome || a.usuario).localeCompare(String(b.nome || b.usuario), 'pt-BR'));
      const me = ctx.user.id;
      M.el.querySelector('#ntuTab').innerHTML = rows.length ? `<thead><tr><th>Nome</th><th>Usuário</th><th>E-mail</th><th>Status</th><th>Papel</th><th>Solicitado</th><th>Último acesso</th><th>Ações</th></tr></thead><tbody>` + rows.map(u => {
        const self = u.id === me, a = [];
        if (u.status === 'pendente') a.push(`<button class="ok" data-a="aprovar">Aprovar</button><button class="no" data-a="rejeitar">Recusar</button>`);
        if (u.status === 'aprovado' && !self) a.push(`<button class="no" data-a="bloquear">Bloquear</button>`);
        if (u.status === 'bloqueado' || u.status === 'rejeitado') a.push(`<button class="ok" data-a="aprovar">Liberar</button>`);
        if (u.status === 'aprovado' && !self) a.push(u.papel === 'admin' ? `<button data-a="leitor">Remover admin</button>` : `<button data-a="admin">Tornar admin</button>`);
        if (!self) a.push(`<button data-a="senha">Redefinir senha</button>`);
        return `<tr data-id="${esc(u.id)}"><td>${esc(u.nome || '—')}${self ? ' <span class="ntl-hint">(você)</span>' : ''}</td><td class="m">${esc(u.usuario)}</td><td class="m">${esc(u.email)}</td><td><span class="ntu-st ${esc(u.status)}">${esc(String(u.status).toUpperCase())}</span></td><td>${u.papel === 'admin' ? 'Administrador' : 'Leitor'}</td><td class="m">${fmt(u.criado_em)}</td><td class="m">${fmt(u.ultimo_acesso)}</td><td><div class="ntu-act">${a.join('')}</div><div class="ntu-slot"></div></td></tr>`;
      }).join('') + '</tbody>' : `<tbody><tr><td class="ntu-empty">Nenhum usuário neste filtro.</td></tr></tbody>`;
      M.el.querySelectorAll('.ntu-act button').forEach(b => b.onclick = () => {
        const tr = b.closest('tr'), id = tr.dataset.id, u = lista.find(x => x.id === id), nm = u.nome || u.usuario;
        const A = b.dataset.a;
        if (A === 'aprovar') acao(id, 'aprovado', null, `Acesso de ${nm} liberado.`);
        else if (A === 'rejeitar') acao(id, 'rejeitado', null, `Solicitação de ${nm} recusada.`);
        else if (A === 'bloquear') acao(id, 'bloqueado', null, `${nm} bloqueado.`);
        else if (A === 'admin') acao(id, null, 'admin', `${nm} agora é administrador.`);
        else if (A === 'leitor') acao(id, null, 'leitor', `${nm} agora é leitor.`);
        else if (A === 'senha') {
          const slot = tr.querySelector('.ntu-slot');
          slot.innerHTML = `<div class="ntu-pw"><input type="text" placeholder="nova senha temporária" autocomplete="off"><div class="ntu-act"><button class="ok" type="button">Salvar</button></div></div>`;
          const inp = slot.querySelector('input'); inp.focus();
          slot.querySelector('button').onclick = async () => {
            if (!senhaOk(inp.value)) return M.msg('Senha fraca. ' + REGRA);
            const { error } = await sb.rpc('admin_redefinir_senha', { p_id: id, p_senha: inp.value });
            if (error) return M.msg(error.message.replace(/^.*?:\s*/, ''));
            M.msg(`Senha de ${nm} redefinida. Passe a senha temporária para a pessoa e peça para ela trocar em "Trocar senha".`, 'ok'); slot.innerHTML = '';
          };
        }
      });
    }
    carregar();
  }

  window.NTTLogin = { mount, logout, trocarSenha, abrirUsuarios, pendentes, perfil: null, isAdmin: false };
})();
