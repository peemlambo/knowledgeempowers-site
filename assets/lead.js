/* KnowledgeEmpowers · optional "leave your WhatsApp number" box at the end of a free maths check report.
   The number goes to the Parent WhatsApp column of the Assessments tab, next to the saved check.
   KELead(el, { live, dev, id: function () { return saved check id or '' }, busy: function () { return true while the check is still saving }, info: {name, grade, recommended}, topic }) */
(function () {
  var css = '.kelead{margin-top:1.2rem;padding-top:1.1rem;border-top:1px solid var(--line,#EAE3E3)}' +
    '.kelead .lh{margin:0 0 .2rem;font-weight:700;font-size:.95rem}' +
    '.kelead .ls{margin:0 0 .7rem;font-size:.85rem;color:var(--soft,#6B6464)}' +
    '.kelead label.lf{display:block;font-size:.85rem;font-weight:600;margin:0 0 .3rem}' +
    '.kelead input[type=tel]{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;padding:.7rem .9rem;border:1px solid var(--line-strong,#D8CECE);border-radius:10px;background:#fff;color:var(--ink,#222)}' +
    '.kelead input[type=tel]:focus{outline:2px solid var(--maroon,#7A0000);outline-offset:1px;border-color:transparent}' +
    '.kelead .lo{display:flex;gap:.55rem;align-items:flex-start;margin:.7rem 0 .8rem;font-size:.82rem;color:var(--soft,#6B6464);line-height:1.4;cursor:pointer}' +
    '.kelead .lo input{width:18px;height:18px;margin:.1rem 0 0;flex:none;accent-color:var(--maroon,#7A0000)}' +
    '.kelead .btn{width:100%}' +
    '.kelead .lm{margin:.6rem 0 0;font-size:.88rem;min-height:1.2em}' +
    '.kelead.done .ls,.kelead.done .lf,.kelead.done input,.kelead.done .lo,.kelead.done .btn{display:none}' +
    '.kelead.kt{margin:.5rem 0 1rem;padding:.9rem 1.15rem;border:1px solid var(--line-strong,#D8CECE);border-radius:12px;background:#fff}' +
    '.kelead.kt .lh{font-size:.95rem;font-weight:600;margin:0 0 .6rem}' +
    '.kelead.kt .lr{display:flex;gap:.6rem}.kelead.kt .lr input{flex:1 1 auto;min-width:0}.kelead.kt .lr .btn{width:auto;flex:none}' +
    '.kelead.kt .lo{margin:.6rem 0 0}.kelead.kt .lm:empty{display:none}' +
    '.kelead.done .lr{display:none}' +
    '.kegate{max-width:34rem;margin:2.2rem auto 3rem}' +
    '.kegate h1{margin:.3rem 0 .5rem}' +
    '.kegate .gw{margin:0 0 1.3rem;color:var(--soft,#6B6464)}' +
    '.kegate label.lf{display:block;font-size:.9rem;font-weight:600;margin:0 0 .35rem}' +
    '.kegate input[type=tel]{width:100%;box-sizing:border-box;font:inherit;font-size:1.05rem;padding:.8rem .95rem;border:1px solid var(--line-strong,#D8CECE);border-radius:10px;background:#fff;color:var(--ink,#222)}' +
    '.kegate input[type=tel]:focus{outline:2px solid var(--maroon,#7A0000);outline-offset:1px;border-color:transparent}' +
    '.kegate .lo{display:flex;gap:.55rem;align-items:flex-start;margin:.8rem 0 1.1rem;font-size:.84rem;color:var(--soft,#6B6464);line-height:1.4;cursor:pointer}' +
    '.kegate .lo input{width:18px;height:18px;margin:.1rem 0 0;flex:none;accent-color:var(--maroon,#7A0000)}' +
    '.kegate .btn{width:100%}' +
    '.kegate .lm{margin:.6rem 0 0;font-size:.88rem;min-height:1.2em;color:var(--bad,#9A1C1C)}' +
    '.kegate .skip{display:block;text-align:center;margin:1rem 0 0;font-size:.95rem;color:var(--ink,#222)}' +
    '@media print{.kelead{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* The step between the last question and the report: ask once for a WhatsApp number, or skip.
     The number is kept here and saved by KELead once the report has saved the check. */
  window.KEGate = function (app, o, cont) {
    window.KEPending = null;
    var nm = String(o.name || '').replace(/[<>&"]/g, '');
    app.innerHTML = '<section class="kegate"><div class="kick">Done</div>' +
      '<h1>Where should we send ' + nm + '’s free practice plan?</h1>' +
      '<p class="gw">We’ll WhatsApp you what to practise first. Free.</p>' +
      '<label class="lf" for="ke-gate-wa">Parent’s WhatsApp number</label>' +
      '<input type="tel" id="ke-gate-wa" inputmode="tel" autocomplete="tel" placeholder="e.g. 082 123 4567">' +
      '<label class="lo"><input type="checkbox" id="ke-gate-ok"><span>KnowledgeEmpowers may keep this number with the report and message me on WhatsApp. I can ask for it to be deleted.</span></label>' +
      '<button type="button" class="btn" id="ke-gate-send">Send me the plan</button><p class="lm" id="ke-gate-msg" role="status"></p>' +
      '<a href="#" class="skip" id="ke-gate-skip">Skip, just show the report</a></section>';
    window.scrollTo(0, 0);
    var inp = document.getElementById('ke-gate-wa'), ok = document.getElementById('ke-gate-ok'), msg = document.getElementById('ke-gate-msg');
    document.getElementById('ke-gate-send').onclick = function () {
      var wa = inp.value.trim(), d = wa.replace(/\D/g, '');
      if (d.length < 9 || d.length > 15) { msg.textContent = 'Please type a full WhatsApp number, or skip.'; inp.focus(); return; }
      if (!ok.checked) { msg.textContent = 'Please tick the box to agree, or skip.'; return; }
      window.KEPending = { wa: wa };
      try { gtag('event', 'plan_number_given', { topic: o.topic || '' }); } catch (e) {}
      cont();
    };
    document.getElementById('ke-gate-skip').onclick = function (e) {
      e.preventDefault();
      try { gtag('event', 'plan_number_skipped', { topic: o.topic || '' }); } catch (e2) {}
      cont();
    };
  };

  window.KELead = function (el, o) {
    if (!el) return;
    el.className = 'kelead noprint' + (o.top ? ' kt' : '');
    el.innerHTML = o.top ?
      '<p class="lh">Rather we message you? Leave your WhatsApp number.</p>' +
      '<div class="lr"><input type="tel" id="ke-lead-wa" inputmode="tel" autocomplete="tel" aria-label="Parent’s WhatsApp number" placeholder="e.g. 082 123 4567">' +
      '<button type="button" class="btn sm" id="ke-lead-send">Send</button></div>' +
      '<label class="lo"><input type="checkbox" id="ke-lead-ok"><span>KnowledgeEmpowers may keep this number with the report and message me on WhatsApp. I can ask for it to be deleted.</span></label>' +
      '<p class="lm" id="ke-lead-msg" role="status"></p>' :
      '<p class="lh">Rather we message you?</p><p class="ls">Leave a WhatsApp number. Optional.</p>' +
      '<label class="lf" for="ke-lead-wa">Parent’s WhatsApp number</label>' +
      '<input type="tel" id="ke-lead-wa" inputmode="tel" autocomplete="tel" placeholder="e.g. 082 123 4567">' +
      '<label class="lo"><input type="checkbox" id="ke-lead-ok"><span>KnowledgeEmpowers may keep this number with the report and message me on WhatsApp. I can ask for it to be deleted.</span></label>' +
      '<button type="button" class="btn ghost" id="ke-lead-send">Send my number</button><p class="lm" id="ke-lead-msg" role="status"></p>';
    var pend = window.KEPending; window.KEPending = null;
    if (pend) el.querySelector('.lh').textContent = 'Sending the free practice plan to ' + pend.wa + '.';
    var box = el, inp = el.querySelector('#ke-lead-wa'), ok = el.querySelector('#ke-lead-ok'), btn = el.querySelector('#ke-lead-send'), msg = el.querySelector('#ke-lead-msg');
    function say(t, c) { msg.style.color = c || 'var(--soft,#6B6464)'; msg.textContent = t; }
    function bad(t) { say(t, 'var(--bad,#9A1C1C)'); btn.disabled = false; if (pend) { var r = el.querySelector('.lr'); if (r) r.style.display = ''; inp.style.display = ''; el.querySelector('.lo').style.display = ''; } }
    btn.onclick = function () {
      var wa = inp.value.trim(), d = wa.replace(/\D/g, '');
      if (d.length < 9 || d.length > 15) { bad('Please type a full WhatsApp number.'); inp.focus(); return; }
      if (!ok.checked) { bad('Please tick the box to agree, or leave the number out.'); return; }
      btn.disabled = true; say('Sending…');
      if (!o.live || !(window.google && google.script && google.script.run)) { say('Test copy: nothing was sent.'); btn.disabled = false; return; }
      var tries = 0;
      (function go() {
        if (o.busy && o.busy() && tries++ < 10) { setTimeout(go, 600); return; }   // the check is still saving: wait for its row
        google.script.run.withSuccessHandler(function (r) {
          if (r && r.ok) {
            box.classList.add('done');
            if (pend) el.querySelector('.lh').textContent = 'Thank you. We’ll WhatsApp you the free practice plan.';
            say(pend ? '' : 'Thank you. We’ll message you on WhatsApp.', 'var(--ok,#2E6B47)');
            try { gtag('event', 'parent_number_saved', { topic: o.topic || '' }); } catch (e) {}
          } else bad((r && r.msg) || 'That did not send. Please try again.');
        }).withFailureHandler(function () { bad('That did not send. Please check your internet and try again.'); })
          .saveBaselineContact(o.id ? o.id() : '', o.dev, wa, true, o.info || {});
      })();
    };
    if (pend) {
      inp.value = pend.wa; ok.checked = true;
      el.querySelector('.lr') ? el.querySelector('.lr').style.display = 'none' : (inp.style.display = 'none');
      el.querySelector('.lo').style.display = 'none';
      btn.onclick();
    }
  };
})();
