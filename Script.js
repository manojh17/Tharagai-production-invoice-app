/* ── State ── */
let svcs   = [];
let phases = [
  {label:'Phase 1',  date:'', mode:'', amount:'', status:'pending'},
  {label:'Phase 2',  date:'', mode:'', amount:'', status:'pending'},
  {label:'Final',    date:'', mode:'', amount:'', status:'pending'},
];
const isMob = ()=>window.innerWidth<=700;

/* ── Preview scale: applies transform to #inv and sets scroller height ──
 * Only runs on mobile (≤700px). On desktop the transform is cleared.
 * This is called after every sync() and on resize / tab switch.
 * PDF generation temporarily clears the inline transform so html2pdf
 * always captures the full 740px layout unchanged.
 */
function updatePreviewScale(){
  const inv     = el('inv');
  const scroller= document.querySelector('.preview-scroller');
  if(!inv || !scroller) return;

  if(!isMob()){
    /* Desktop: remove any inline transform so CSS / layout is untouched */
    inv.style.transform = '';
    inv.style.marginLeft= '';
    scroller.style.height = '';
    return;
  }

  const gap    = window.innerWidth >= 480 ? 32 : 24; /* breathing room */
  const scale  = (window.innerWidth - gap) / 740;
  const marginL= gap / 2;

  /* Apply transform via inline style (overrides any CSS) */
  inv.style.transform  = `scale(${scale})`;
  inv.style.transformOrigin = 'top left';
  inv.style.marginLeft = marginL + 'px';

  /*
   * After the browser has painted the transform, measure the real
   * visual height using getBoundingClientRect() — this returns the
   * SCALED dimensions, so the scroller is sized exactly right.
   */
  requestAnimationFrame(()=>{
    const rect = inv.getBoundingClientRect();
    scroller.style.height = (rect.height + 24) + 'px';
  });
}
/* ── Tabs ── */
function switchTab(t){
  const fp=el('panel-form'),pp=el('panel-preview'),tf=el('tab-form'),tp=el('tab-prev');
  if(t==='form'){
    fp.classList.remove('hidden');pp.classList.add('hidden');
    tf.classList.add('active');tp.classList.remove('active');
  } else {
    pp.classList.remove('hidden');fp.classList.add('hidden');
    tp.classList.add('active');tf.classList.remove('active');
    sync();
    updatePreviewScale(); /* measure height now that panel is visible */
  }
}
function onResize(){
  const fp=el('panel-form'),pp=el('panel-preview');
  if(!isMob()){fp.classList.remove('hidden');pp.classList.remove('hidden');}
  updatePreviewScale();
}
window.addEventListener('resize',onResize);

/* ── Services ── */
function addSvc(d={}){
  svcs.push({id:Date.now()+Math.random(),name:d.name||'',sac:d.sac||'',qty:d.qty||'',rate:d.rate||''});
  renderSvcs();sync();
}
function rmSvc(id){svcs=svcs.filter(s=>s.id!==id);renderSvcs();sync();}
function renderSvcs(){
  const D=el('svc-desktop'),M=el('svc-mobile');
  D.innerHTML='';M.innerHTML='';
  svcs.forEach((s,i)=>{
    const row=document.createElement('div');row.className='item-row-d';
    row.innerHTML=`<input type="text" placeholder="Service name" value="${e(s.name)}" oninput="svcs[${i}].name=this.value;sync()">
      <input type="number" placeholder="1" value="${e(s.qty)}" min="0" oninput="svcs[${i}].qty=this.value;sync()">
      <input type="number" placeholder="0.00" value="${e(s.rate)}" min="0" step="0.01" oninput="svcs[${i}].rate=this.value;sync()">
      <button class="btn-rm" onclick="rmSvc(${s.id})">×</button>`;
    D.appendChild(row);

    const card=document.createElement('div');card.className='item-card';
    card.innerHTML=`<div class="icard-hdr"><span class="icard-num">Service ${i+1}</span><button class="btn-rm" onclick="rmSvc(${s.id})">×</button></div>
      <div class="form-group"><label>Service Name</label><input type="text" placeholder="e.g. Brand Video Production" value="${e(s.name)}" oninput="svcs[${i}].name=this.value;sync()"></div>
      <div class="icard-grid">
        <div class="form-group"><label>Qty / Hrs</label><input type="number" placeholder="1" value="${e(s.qty)}" min="0" oninput="svcs[${i}].qty=this.value;sync()"></div>
        <div class="form-group"><label>Rate (₹)</label><input type="number" placeholder="0.00" value="${e(s.rate)}" min="0" step="0.01" oninput="svcs[${i}].rate=this.value;sync()"></div>
      </div>`;
    M.appendChild(card);
  });
}

/* ── Phases form ── */
function renderPhaseForm(){
  const c=el('phases-form');c.innerHTML='';
  const modes=['','UPI','Bank Transfer','Cash','Cheque','NEFT/RTGS'];
  const statuses=[['pending','Pending'],['partial','Partial'],['received','Received']];
  phases.forEach((ph,i)=>{
    const g=document.createElement('div');g.style.marginBottom='14px';
    g.innerHTML=`<div class="form-group" style="margin-bottom:6px;"><span style="font-size:.78rem;font-weight:700;color:var(--indigo);letter-spacing:.06em;text-transform:uppercase;">${ph.label}</span></div>
    <div class="form-row" style="gap:8px;">
      <div class="form-group"><label>Date</label><input type="date" value="${ph.date}" oninput="phases[${i}].date=this.value;sync()"></div>
      <div class="form-group"><label>Mode</label><select onchange="phases[${i}].mode=this.value;sync()">${modes.map(m=>`<option value="${m}" ${ph.mode===m?'selected':''}>${m||'—'}</option>`).join('')}</select></div>
    </div>
    <div class="form-row" style="gap:8px;">
      <div class="form-group"><label>Amount (₹)</label><input type="number" placeholder="0.00" value="${ph.amount}" min="0" step="0.01" oninput="phases[${i}].amount=this.value;sync()"></div>
      <div class="form-group"><label>Status</label><select onchange="phases[${i}].status=this.value;sync()">${statuses.map(([v,l])=>`<option value="${v}" ${ph.status===v?'selected':''}>${l}</option>`).join('')}</select></div>
    </div>`;
    c.appendChild(g);
  });
}

/* ── n2w ── */
function n2w(n){
  const o=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const t=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  if(n===0)return'Zero';let w='';
  if(n>=10000000){w+=n2w(Math.floor(n/10000000))+' Crore ';n%=10000000;}
  if(n>=100000){w+=n2w(Math.floor(n/100000))+' Lakh ';n%=100000;}
  if(n>=1000){w+=n2w(Math.floor(n/1000))+' Thousand ';n%=1000;}
  if(n>=100){w+=o[Math.floor(n/100)]+' Hundred ';n%=100;}
  if(n>=20){w+=t[Math.floor(n/10)]+' ';n%=10;}
  if(n>0){w+=o[n]+' ';}
  return w.trim();
}
function amt2w(a){const r=Math.floor(a),p=Math.round((a-r)*100);return n2w(r)+' Rupees'+(p>0?' and '+n2w(p)+' Paise':'')+' Only';}

/* ── Sync preview ── */
function sync(){
  const cname  =v('f-cname'),cmob=v('f-cmobile'),cemail=v('f-cemail'),caddr=v('f-caddr'),cgstin=v('f-cgstin');
  const invno  =v('f-invno'),invdate=v('f-invdate'),duedate=v('f-duedate'),proj=v('f-project');
  const cgstPct=parseFloat(v('f-cgst'))||0,sgstPct=parseFloat(v('f-sgst'))||0;
  const gstin  =v('f-gstin'),phone=v('f-phone'),addr=v('f-addr'),web=v('f-web');

  /* biz contact */
  let bizLines=[];
  if(addr)bizLines.push(addr);
  if(gstin)bizLines.push('GSTIN: '+gstin);
  if(phone)bizLines.push('Ph: '+phone);
  if(web)bizLines.push(web);
  set('p-biz-contact',bizLines.join('  |  ')||'\u00a0');

  /* invoice meta */
  set('p-invno',(invno?'#'+invno:'#TP-2026-001'));
  let datesHtml='';
  if(invdate)datesHtml+='Date: '+fmtDate(invdate)+'<br>';
  if(duedate)datesHtml+='Due: '+fmtDate(duedate);
  el('p-dates').innerHTML=datesHtml||'\u00a0';

  /* client */
  // set('p-cname',cname||'\u00a0');
  let cdet=[];  if (cname) cdet.push(`
<div class="inv-billto-detail">
    <span class="label">Name</span>
    <span class="value"><strong>${cname}</strong></span>
</div>`);

if (cmob) cdet.push(`
<div class="inv-billto-detail">
    <span class="label">Phone No</span>
    <span class="value">${cmob}</span>
</div>`);

if (cemail) cdet.push(`
<div class="inv-billto-detail">
    <span class="label">Email</span>
    <span class="value">${cemail}</span>
</div>`);

if (caddr) cdet.push(`
<div class="inv-billto-detail">
    <span class="label">Location</span>
    <span class="value">${caddr}</span>
</div>`);

if (cgstin) {
  // Detect whether it's GSTIN or PAN for the preview label
  const gstinRx = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const panRx   = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  const taxLabel = gstinRx.test(cgstin) ? 'GSTIN' : panRx.test(cgstin) ? 'PAN No' : 'GSTIN / PAN No';
  cdet.push(`
<div class="inv-billto-detail">
    <span class="label">${taxLabel}</span>
    <span class="value">${cgstin}</span>
</div>`);
}
  el('p-cdetail').innerHTML=cdet.join('<br>')||'\u00a0';
  set('p-project',proj||'—');

  /* services */
  const tbody=el('p-svc-body');
  if(svcs.length===0){tbody.innerHTML='<tr><td colspan="8" style="text-align:center;color:#aaa;padding:18px;">No services added yet</td></tr>';calcTotals(0,cgstPct,sgstPct);return;}
  let sub=0;
  tbody.innerHTML=svcs.map((s,i)=>{
    const q=parseFloat(s.qty)||0,r=parseFloat(s.rate)||0,tot=q*r;sub+=tot;
    return `<tr>
      <td class="c">${i+1}</td>
      <td><div class="inv-svc-name">${s.name||'—'}</div></td>
      <td class="r">${q}</td>
      <td class="r">₹${r.toFixed(2)}</td>
      <td class="r">${cgstPct}%</td>
      <td class="r">${sgstPct}%</td>
      <td class="r">₹${tot.toFixed(2)}</td>
    </tr>`;
  }).join('');
  calcTotals(sub,cgstPct,sgstPct);

  /* phases */
  const pb=el('p-phase-body');
  const hasPhase=phases.some(p=>p.date||p.amount);
  if(!hasPhase){pb.innerHTML='<tr><td colspan="5" style="text-align:center;color:#aaa;padding:12px;">No phases set</td></tr>';}
  else{
    pb.innerHTML=phases.map(p=>{
      const badge={'pending':'badge-pending','received':'badge-received','partial':'badge-partial'}[p.status]||'badge-pending';
      const label={'pending':'Pending','received':'Received','partial':'Partial'}[p.status]||'Pending';
      return `<tr>
        <td><strong>${p.label}</strong></td>
        <td>${p.date?fmtDate(p.date):'—'}</td>
        <td>${p.mode||'—'}</td>
        <td>₹${p.amount||'0.00'}</td>
        <td><span class="badge ${badge}">${label}</span></td>
      </tr>`;
    }).join('');
  }

  /* terms */
  const terms=v('f-terms').split('\n').filter(l=>l.trim());
  el('p-terms-list').innerHTML=terms.map(l=>`<li>${l}</li>`).join('')||'<li>—</li>';

  /* re-measure preview scale after every content change */
  updatePreviewScale();
}

function calcTotals(sub,cp,sp){
  const ca=sub*cp/100,sa=sub*sp/100;
  const gross=sub+ca+sa,net=Math.round(gross);
  const paise=(net-gross).toFixed(2);
  set('p-sub',sub.toFixed(2));set('p-cgst-amt',ca.toFixed(2));set('p-sgst-amt',sa.toFixed(2));
  set('p-paise',Math.abs(parseFloat(paise))<0.005?'0.00':paise);
  set('p-net',net.toFixed(2));
  set('p-words',net>0?amt2w(net):'—');
}

/* ── PDF ── */
function genPDF(){
  const btn=el('btn-pdf');btn.textContent='⏳ Generating…';btn.disabled=true;
  const inv=el('inv');
  const pp=el('panel-preview');const wasHidden=pp.classList.contains('hidden');
  if(wasHidden){pp.style.cssText='position:absolute;left:-9999px;visibility:hidden;display:flex!important';}
  sync();

  /* ── Strip the mobile transform so html2pdf captures the real 740px layout ── */
  const savedTransform = inv.style.transform;
  const savedMarginL   = inv.style.marginLeft;
  inv.style.transform  = 'none';
  inv.style.marginLeft = '0';

  html2pdf().set({margin:[8,8,8,8],filename:(window.pdfFilename || 'Tharagai_Invoice.pdf'),image:{type:'jpeg',quality:0.98},html2canvas:{scale:2,useCORS:true,letterRendering:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}})
  .from(inv).save().then(()=>{
    /* ── Restore the preview transform after PDF is done ── */
    inv.style.transform  = savedTransform;
    inv.style.marginLeft = savedMarginL;
    if(wasHidden){pp.style.cssText='';pp.classList.add('hidden');}
    btn.textContent='⬇ Download PDF';btn.disabled=false;
    updatePreviewScale();
  });
}

/* ── Helpers ── */
function el(id){return document.getElementById(id);}
function v(id){return el(id)?el(id).value.trim():'';}
function set(id,val){const e=el(id);if(e)e.textContent=val;}
function e(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');}
function fmtDate(d){if(!d)return '';const[y,m,day]=d.split('-');return`${day}/${m}/${y}`;}

/* ── GSTIN / PAN validation ── */
function validateGstinPan(){
  const input = el('f-cgstin');
  const hint  = el('f-cgstin-hint');
  if(!input || !hint) return;
  const val = input.value.trim();
  if(!val){ hint.textContent=''; hint.style.color=''; return; }

  const gstinRx = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const panRx   = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

  if(gstinRx.test(val)){
    hint.textContent = '✓ Valid GSTIN';
    hint.style.color = '#16a34a'; /* green */
  } else if(panRx.test(val)){
    hint.textContent = '✓ Valid PAN No';
    hint.style.color = '#16a34a';
  } else if(val.length < 10){
    hint.textContent = 'Enter GSTIN (15 chars) or PAN No (10 chars)';
    hint.style.color = '#6b7280'; /* muted */
  } else if(val.length === 10){
    hint.textContent = '✗ Invalid PAN format  (e.g. AAAAA1234A)';
    hint.style.color = '#dc2626'; /* red */
  } else if(val.length < 15){
    hint.textContent = 'Enter GSTIN (15 chars) or PAN No (10 chars)';
    hint.style.color = '#6b7280';
  } else {
    hint.textContent = '✗ Invalid GSTIN format  (e.g. 22AAAAA0000A1Z5)';
    hint.style.color = '#dc2626';
  }
}

/* ── Init ── */
window.onload=()=>{
  const today=new Date().toISOString().split('T')[0];
  el('f-invdate').value=today;
  el('f-invno').value='TP-'+new Date().getFullYear()+'-001';
  addSvc();
  renderPhaseForm();
  sync();
  onResize();
  updatePreviewScale();
};