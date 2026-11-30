const $ = id => document.getElementById(id);

/* ---------------- modos de divisão ---------------- */
const MODES = {
  'tab-igual': {t:'Igualmente', p:'O total do evento dividido por todo mundo.', lines:[['Você','R$ 160,00'],['Ana','R$ 160,00'],['Caio','R$ 160,00']]},
  'tab-item': {t:'Por item', p:'Cada despesa só entre quem participou dela.', lines:[['Cerveja, R$ 90,00','Ana e Caio'],['Carne, R$ 300,00','todos'],['Gelo, R$ 18,00','todos']]},
  'tab-custom': {t:'Valor customizado', p:'Você define quanto cabe a cada um e o app mostra quanto falta distribuir.', lines:[['Você','R$ 200,00'],['Ana','R$ 150,00'],['Falta distribuir','R$ 130,00','muted']]}
};
const tabs = [...document.querySelectorAll('.seg [role=tab]')], panel = $('panel-modo');
function selectTab(btn, focus){
  tabs.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  panel.setAttribute('aria-labelledby', btn.id);
  const m = MODES[btn.id];
  panel.innerHTML = `<ul class="mode-lines">${m.lines.map(l => `<li${l[2] ? ' class="muted"' : ''}><span>${l[0]}</span><span>${l[1]}</span></li>`).join('')}</ul>`;
  if (focus) btn.focus();
}
tabs.forEach((b, i) => {
  b.addEventListener('click', () => selectTab(b));
  b.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d){ e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    if (e.key === 'Home'){ e.preventDefault(); selectTab(tabs[0], true); }
    if (e.key === 'End'){ e.preventDefault(); selectTab(tabs[tabs.length - 1], true); }
  });
});
selectTab(tabs[0]);

/* ---------------- lista de espera ----------------
   Grava no Supabase do Eldoro (tabela lista_espera, só INSERT para anon).
   SQL em site/README.md. Se a tabela ainda não existir, cai para e-mail. */
const SUPABASE_URL = 'https://dwxotibfpzdwkwpxxeoc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_v2tQR87b0f4rnPWOQucTCw_stqj6sVw';
const CONTATO = 'eldorofinance@gmail.com';
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

document.querySelectorAll('form.waitlist').forEach(form => {
  const input = form.querySelector('input[type=email]'), btn = form.querySelector('button'), msg = form.querySelector('.msg');
  const say = (text, tone) => { msg.textContent = text; msg.dataset.tone = tone || ''; };
  input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true'){ input.removeAttribute('aria-invalid'); say(''); }});
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim().toLowerCase();
    // Campo escondido: só robô preenche. Finge que deu certo e não envia.
    if (form.querySelector('input[name=site]').value) { form.classList.add('done'); say('Pronto! Você está na lista e recebe um e-mail no dia do lançamento.', 'ok'); return; }
    if (!EMAIL_OK.test(email)){
      input.setAttribute('aria-invalid', 'true');
      say('Confira o e-mail: falta o @ ou o domínio, como em voce@email.com.', 'error');
      input.focus();
      return;
    }
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Enviando…'; say('');
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/lista_espera`, {
        method: 'POST',
        headers: {'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'},
        body: JSON.stringify({email, origem: form.dataset.origem})
      });
      if (r.ok || r.status === 409){
        form.classList.add('done');
        say(r.status === 409 ? 'Esse e-mail já está na lista. A gente avisa no lançamento.' : 'Pronto! Você está na lista e recebe um e-mail no dia do lançamento.', 'ok');
        return;
      }
      if (r.status === 400) {
        say('Não deu para salvar agora. Confira o e-mail e tente de novo em instantes.', 'error');
        return;
      }
      throw new Error(String(r.status));
    } catch (err) {
      const assunto = encodeURIComponent('Lista de espera do Eldoro');
      const corpo = encodeURIComponent(`Quero ser avisado quando o Eldoro chegar às lojas: ${email}`);
      say('Não conseguimos salvar agora. Abrindo seu app de e-mail para você mandar direto para a gente…', 'error');
      setTimeout(() => { location.href = `mailto:${CONTATO}?subject=${assunto}&body=${corpo}`; }, 900);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });
});
