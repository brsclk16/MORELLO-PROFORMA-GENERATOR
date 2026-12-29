// CORE CONSTANTS
const SOFA_SUFFIXES = ['3S','2S','BRG','SGL','CRN','SF-SET','SET-331','SET-221','SET-321','SET-311'];
const SOFA_UNIT_CBM = {'3S':1.585,'2S':1.585,'BRG':0.451,'SGL':0.451,'CRN':2.681,'SF-SET':3.619,'SET-331':2.970,'SET-221':2.970,'SET-321':2.970,'SET-311':2.970};
const VEHICLES = [{id:'20dc',label:'20DC',m3:30.0},{id:'40hc',label:'40HC',m3:70.0},{id:'stdtir',label:'Std TIR',m3:79.0},{id:'megatir',label:'Mega TIR',m3:100.0}];

// ============================================================
// GTİP CODES

// CORE CONSTANTS




function updateContainer(cbmOverride) {
  const mode = detectMode();
  const isSofa = mode === 'sofa';
  let totalCBM = 0;
  if(isSofa) {
    orderItems.forEach(function(i){ totalCBM += getSofaUnitCBM(i.id)*i.qty; });
  } else {
    totalCBM = cbmOverride !== undefined ? cbmOverride : orderItems.reduce(function(s,i){ return s+(i.cbm||0)*i.qty; },0);
  }
  const modeLabel = isSofa ? 'Sofa Mode' : 'Furniture Mode';
  const modeBg = isSofa ? '#EDE9FE' : '#F0FDF4';
  const modeColor = isSofa ? '#5B21B6' : '#065F46';
  const dispEl = document.getElementById('cont-cbm-display');
  if(dispEl) dispEl.innerHTML =
    '<span style="font-size:18px;font-weight:700;color:var(--gold);">'+totalCBM.toFixed(2)+' m\u00b3</span>'
    +' <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:'+modeBg+';color:'+modeColor+';margin-left:6px;">'+modeLabel+'</span>';
  const grid = document.getElementById('cont-vehicle-grid');
  if(!grid) return;
  grid.innerHTML = '';
  var bestV=null, bestF=0;
  VEHICLES.forEach(function(v){
    const cap=v.m3;
    const needed=totalCBM>0?Math.ceil(totalCBM/cap):0;
    const lastFill=totalCBM>0?(((totalCBM%cap)||cap)/cap*100):0;
    const fill=Math.min(lastFill,100);
    if(needed===1&&fill>bestF){bestF=fill;bestV=v;}
    const color=fill>=80?'#059669':fill>=50?'#F59E0B':'#EF4444';
    const bg=fill>=80?'#D1FAE5':fill>=50?'#FEF3C7':'#FEF2F2';
    const avgSetCbm = (isSofa && orderItems.length) ? (totalCBM / orderItems.reduce(function(s,i){return s+(i.qty||1);},0)) : 3.1;
    const setsLine=isSofa&&totalCBM>0&&avgSetCbm>0?('<div style="font-size:8.5px;color:'+color+';font-weight:700;">'+Math.floor(cap/avgSetCbm)+' sets/vehicle</div>'):'';
    const div=document.createElement('div');
    div.className='cont-box';
    div.style.cssText='border:1px solid '+color+';background:'+bg+';padding:10px;text-align:center;border-radius:4px;';
    div.innerHTML='<div class="cont-type">'+v.label+'</div>'
      +'<div class="cont-count" style="color:'+color+';">'+(totalCBM>0?needed:'—')+'</div>'
      +'<div style="font-size:8px;color:#888;">'+(totalCBM>0?(needed===1?'vehicle':'vehicles'):'—')+'</div>'
      +'<div style="font-size:9px;color:#666;margin-top:1px;">'+cap+' m\u00b3</div>'
      +'<div class="cont-bar-wrap"><div class="cont-bar" style="width:'+(totalCBM>0?fill.toFixed(0):0)+'%;background:'+color+';"></div></div>'
      +'<div class="cont-fill" style="color:'+color+';">'+(totalCBM>0?fill.toFixed(0)+'% fill':'—')+'</div>'
      +setsLine;
    grid.appendChild(div);
  });
  const rec=document.getElementById('cont-recommendation');
  if(!rec) return;
  if(totalCBM<=0){rec.innerHTML='';const cc=document.getElementById('cont-comp-card');if(cc)cc.style.display='none';return;}
  var bestStr='';
  var targetVehicle, targetCount;
  if(bestV){
    const rem=(bestV.m3-totalCBM).toFixed(2);
    bestStr='<span style="color:#059669;font-weight:700;">Best: 1x '+bestV.label+'</span> — '+bestF.toFixed(0)+'% full — '+rem+' m\u00b3 remaining';
    targetVehicle=bestV; targetCount=1;
  } else {
    const cheapest=VEHICLES.reduce(function(a,b){return Math.ceil(totalCBM/a.m3)<=Math.ceil(totalCBM/b.m3)?a:b;});
    const n=Math.ceil(totalCBM/cheapest.m3);
    const avgF=(totalCBM/(n*cheapest.m3)*100).toFixed(0);
    bestStr='<span style="color:var(--gold);font-weight:700;">'+n+'x '+cheapest.label+' needed</span> — avg '+avgF+'% fill';
    targetVehicle=cheapest; targetCount=n;
  }
  var sofaLine='';
  if(isSofa){sofaLine='<div style="margin-top:4px;font-size:10px;color:#666;">~'+(totalCBM/3.619).toFixed(1)+' sets (3+3+1 equivalent)</div>';}
  rec.innerHTML='<div style="padding:10px 14px;background:var(--surface2);border-radius:var(--r);font-size:11px;">'+bestStr+sofaLine+'</div>';
  renderContainerComposition(targetVehicle, isSofa);
}

function pickContColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) { hash = str.charCodeAt(i) + ((hash << 5) - hash); }
  const hue = Math.abs(hash) % 360;
  return 'hsl(' + hue + ',62%,52%)';
}

function renderContainerComposition(targetVehicle, isSofa) {
  const card = document.getElementById('cont-comp-card');
  const el = document.getElementById('cont-composition');
  if (!card || !el) return;
  if (!targetVehicle || !orderItems.length) { card.style.display = 'none'; return; }

  const items = orderItems.map(function(i) {
    const unitCbm = isSofa ? getSofaUnitCBM(i.id) : (i.cbm || 0);
    return { id: i.id, name: i.name, cbm: unitCbm * i.qty };
  }).filter(function(i) { return i.cbm > 0.0001; })
    .sort(function(a, b) { return b.cbm - a.cbm; });

  if (!items.length) { card.style.display = 'none'; return; }

  const cap = targetVehicle.m3;
  const MAX_BINS = 6;
  const bins = [{ used: 0, segs: [] }];
  items.forEach(function(item) {
    let remaining = item.cbm;
    let guard = 0;
    while (remaining > 0.0005 && guard < 50) {
      guard++;
      let current = bins[bins.length - 1];
      const space = cap - current.used;
      if (space <= 0.0005) {
        if (bins.length >= MAX_BINS) break;
        current = { used: 0, segs: [] };
        bins.push(current);
        continue;
      }
      const take = Math.min(space, remaining);
      current.segs.push({ id: item.id, name: item.name, cbm: take, color: pickContColor(item.id) });
      current.used += take;
      remaining -= take;
    }
  });

  let binsHtml = bins.map(function(bin, idx) {
    const fillPct = (bin.used / cap * 100).toFixed(0);
    const segs = bin.segs.map(function(s) {
      const w = (s.cbm / cap * 100).toFixed(2);
      return '<div class="cont-comp-seg" style="width:' + w + '%;background:' + s.color + ';" title="' + s.name + ' \u2014 ' + s.cbm.toFixed(2) + ' m\u00b3"></div>';
    }).join('');
    return '<div class="cont-comp-bin">'
      + '<div class="cont-comp-bin-label">' + targetVehicle.label + ' #' + (idx + 1) + ' \u2014 %' + fillPct + ' dolu</div>'
      + '<div class="cont-comp-bar">' + segs + '</div>'
      + '</div>';
  }).join('');

  const legendMap = {};
  bins.forEach(function(bin) {
    bin.segs.forEach(function(s) {
      if (!legendMap[s.id]) legendMap[s.id] = { name: s.name, cbm: 0, color: s.color };
      legendMap[s.id].cbm += s.cbm;
    });
  });
  const totalAll = Object.values(legendMap).reduce(function(a, b) { return a + b.cbm; }, 0);
  const legendHtml = Object.values(legendMap).sort(function(a, b) { return b.cbm - a.cbm; }).map(function(l) {
    const pct = (l.cbm / totalAll * 100).toFixed(1);
    return '<div class="cont-comp-legend-row"><span class="cont-comp-swatch" style="background:' + l.color + ';"></span>'
      + '<span class="cont-comp-legend-name">' + l.name + '</span>'
      + '<span class="cont-comp-legend-val">' + l.cbm.toFixed(2) + ' m\u00b3 \u00b7 %' + pct + '</span></div>';
  }).join('');

  el.innerHTML = '<div class="cont-comp-title">\ud83d\udce6 Container Composition \u2014 ' + targetVehicle.label + ' (' + cap + ' m\u00b3)</div>'
    + binsHtml + '<div class="cont-comp-legend">' + legendHtml + '</div>';
  card.style.display = 'block';
}




// ============================================================
// SUPABASE CONFIG
// ============================================================
const SUPA_URL = 'https://etwanruohujctvkjvxzw.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV0d2FucnVvaHVqY3R2a2p2eHp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTA0NzAsImV4cCI6MjA5Nzc4NjQ3MH0.aErGOAe7s7Ge5Nq5tRXi0EhOOU23EpCC4cCpth_oPsU';
let currentUser = null;
let currentUserId = null;

async function supaFetch(path, method='GET', body=null) {
  const token = (currentUser && currentUser.access_token) ? currentUser.access_token : SUPA_KEY;
  const opts = {
    method,
    headers: {
      'apikey': SUPA_KEY,
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json',
      'Prefer': method==='POST' ? 'return=representation' : '',
      'Accept': 'application/json'
    }
  };
  if(body) opts.body = JSON.stringify(body);
  try {
    const r = await fetch(SUPA_URL + path, opts);
    const text = await r.text();
    if(!r.ok) throw new Error('HTTP '+r.status+': '+text);
    if(!text || r.status===204) return [];
    return JSON.parse(text);
  } catch(e) {
    console.error('supaFetch error:', path, e.message);
    throw e;
  }
}

// ============================================================
// AUTH
// ============================================================
async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');
  errEl.style.display='none';
  if(!email||!pass) { errEl.textContent='E-posta ve şifre giriniz.'; errEl.style.display='block'; return; }
  try {
    const r = await fetch(SUPA_URL+'/auth/v1/token?grant_type=password', {
      method:'POST',
      headers:{'apikey':SUPA_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({email,password:pass})
    });
    const data = await r.json();
    if(data.error || !data.access_token) throw new Error(data.error_description||data.message||'Giriş başarısız');
    currentUser = data;
    currentUserId = data.user.id;
    localStorage.setItem('morello_session', JSON.stringify({access_token:data.access_token,user:data.user}) );
    onLoginSuccess(data.user.email);
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display='block';
  }
}

async function doRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass = document.getElementById('reg-pass').value;
  const errEl = document.getElementById('reg-error');
  const sucEl = document.getElementById('reg-success');
  errEl.style.display='none'; sucEl.style.display='none';
  if(!email||!pass) { errEl.textContent='E-posta ve şifre zorunludur.'; errEl.style.display='block'; return; }
  try {
    const r = await fetch(SUPA_URL+'/auth/v1/signup', {
      method:'POST',
      headers:{'apikey':SUPA_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({email,password:pass,data:{full_name:name}})
    });
    const data = await r.json();
    if(data.error) throw new Error(data.error_description||data.message||'Kayıt başarısız');
    sucEl.textContent='Kayıt başarılı! E-postanızı onaylayın veya doğrudan giriş yapın.';
    sucEl.style.display='block';
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display='block';
  }
}

function doLogout() {
  currentUser = null; currentUserId = null;
  localStorage.removeItem('morello_session');
  document.getElementById('login-overlay').style.display='flex';
  document.getElementById('user-info').textContent='';
  document.getElementById('btn-logout').style.display='none';
  showToast('Çıkış yapıldı');
}

function onLoginSuccess(email) {
  document.getElementById('login-overlay').style.display='none';
  document.getElementById('register-panel').style.display='none';
  const shortEmail = email.split('@')[0];
  document.getElementById('user-info').textContent='👤 '+shortEmail;
  document.getElementById('btn-logout').style.display='block';
  // Sync from cloud on login
  syncFromCloud();
  showToast('✓ Hoş geldiniz, '+shortEmail);
}

function showRegister() {
  document.getElementById('register-panel').style.display='flex';
  document.getElementById('login-overlay').style.display='none';
}
function hideRegister() {
  document.getElementById('register-panel').style.display='none';
  document.getElementById('login-overlay').style.display='flex';
}

function checkSession() {
  const saved = localStorage.getItem('morello_session');
  if(saved) {
    try {
      const s = JSON.parse(saved);
      const payload = JSON.parse(atob(s.access_token.split('.')[1]));
      if(payload.exp * 1000 > Date.now()) {
        currentUser = s;
        currentUserId = s.user.id;
        onLoginSuccess(s.user.email);
        return true;
      }
    } catch(e) {}
  }
  // No valid session — show login
  const overlay = document.getElementById('login-overlay');
  if(overlay) { overlay.style.display='flex'; }
  return false;
}

// ============================================================
// CLOUD SYNC
// ============================================================
function showSkeletonLoading() {
  const skelRow = '<div class="skel-row"><div class="skel skel-circle"></div><div class="skel-lines"><div class="skel skel-line" style="width:70%;"></div><div class="skel skel-line" style="width:45%;"></div></div></div>';
  const custList = document.getElementById('custList');
  if(custList) custList.innerHTML = skelRow.repeat(4);
  const histList = document.getElementById('histList');
  if(histList) histList.innerHTML = skelRow.repeat(4);
}

async function syncFromCloud() {
  if(!currentUserId) return;
  showSkeletonLoading();
  try {
    // Customers: local-only, do NOT overwrite from cloud
    // localStorage 'morello_customers' is the source of truth
    // Load history
    const hist = await supaFetch('/rest/v1/proforma_history?user_id=eq.'+currentUserId+'&order=created_at.desc&limit=100');
    if(hist.length) {
      const mapped = hist.map(h=>({pi:h.pi,buyer:h.buyer,total:h.total,currency:h.currency,status:h.status||'Draft',cbm:h.cbm,date:h.date,items:h.items||[],buyer_data:h.buyer_data||{},settings:h.settings||{},_supa_id:h.id}));
      localStorage.setItem('morello_history', JSON.stringify(mapped));
    }
    // Load custom products
    const prods = await supaFetch('/rest/v1/custom_products?user_id=eq.'+currentUserId+'&order=created_at.asc');
    if(prods.length) {
      localStorage.setItem('morello_custom_products', JSON.stringify(prods));
    }
    renderCustomers(); renderHistory(); buildCatalog();
    // Load invoice defaults from cloud (authoritative)
    await loadInvoiceDefaults();
    showToast('✓ Veriler buluttan yüklendi');
  } catch(e) {
    console.error('Sync error:', e);
    showToast('⚠ Bulut yüklenemedi, lokal veri kullanılıyor');
  }
}

async function saveCustomerToCloud(cust) {
  if(!currentUserId) throw new Error('Giriş yapılmadı');
  const payload = {user_id:currentUserId,company:cust.company,contact:cust.contact||'',country:cust.country||'',phone:cust.phone||'',email:cust.email||'',address:cust.address||'',discount:cust.discount||0,currency:cust.currency||'USD',lang:cust.lang||'en',flag:cust.flag||'🏳️'};
  if(cust._supa_id) {
    await supaFetch('/rest/v1/customers?id=eq.'+cust._supa_id, 'PATCH', payload);
  } else {
    const res = await supaFetch('/rest/v1/customers', 'POST', payload);
    if(res[0]) cust._supa_id = res[0].id;
  }
}

async function deleteCustomerFromCloud(supaId) {
  if(!currentUserId||!supaId) return;
  try { await supaFetch('/rest/v1/customers?id=eq.'+supaId, 'DELETE'); } catch(e) { console.error(e); }
}

async function saveHistoryToCloud(entry) {
  if(!currentUserId) return;
  try {
    const payload = {user_id:currentUserId,pi:entry.pi,buyer:entry.buyer,total:entry.total,currency:entry.currency,status:entry.status||'Draft',cbm:entry.cbm||'0.00',date:entry.date,items:entry.items,buyer_data:entry.buyer_data,settings:entry.settings};
    if(entry._supa_id) {
      await supaFetch('/rest/v1/proforma_history?id=eq.'+entry._supa_id, 'PATCH', payload);
    } else {
      const res = await supaFetch('/rest/v1/proforma_history', 'POST', payload);
      if(res[0]) entry._supa_id = res[0].id;
    }
  } catch(e) { console.error('Cloud save history error:', e); }
}

async function deleteHistoryFromCloud(supaId) {
  if(!currentUserId||!supaId) return;
  try { await supaFetch('/rest/v1/proforma_history?id=eq.'+supaId, 'DELETE'); } catch(e) { console.error(e); }
}

async function saveProductToCloud(prod) {
  if(!currentUserId) return;
  try {
    const payload = {...prod, user_id:currentUserId};
    await supaFetch('/rest/v1/custom_products?id=eq.'+prod.id, 'DELETE').catch(()=>{});
    await supaFetch('/rest/v1/custom_products', 'POST', payload);
  } catch(e) { console.error('Cloud save product error:', e); }
}

async function deleteProductFromCloud(id) {
  if(!currentUserId) return;
  try { await supaFetch('/rest/v1/custom_products?id=eq.'+id, 'DELETE'); } catch(e) { console.error(e); }
}

// ============================================================
// JSON EXPORT / IMPORT BACKUP
// ============================================================
function exportBackup() {
  const data = {
    version: '1.0',
    exported: new Date().toISOString(),
    customers: JSON.parse(localStorage.getItem('morello_customers')||'[]'),
    history: JSON.parse(localStorage.getItem('morello_history')||'[]'),
    custom_products: JSON.parse(localStorage.getItem('morello_custom_products')||'[]'),
    pi_counter: {}
  };
  // Include PI counters
  const year = new Date().getFullYear();
  data.pi_counter[year] = parseInt(localStorage.getItem('morello_pi_counter_'+year)||'0');

  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'morello-backup-'+new Date().toISOString().split('T')[0]+'.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('✓ Yedek indirildi');
}

function importBackup() {
  const inp = document.createElement('input');
  inp.type='file'; inp.accept='.json';
  inp.onchange = async e => {
    const file = e.target.files[0];
    if(!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if(!data.version) throw new Error('Geçersiz dosya');
      if(data.customers?.length) localStorage.setItem('morello_customers', JSON.stringify(data.customers));
      if(data.history?.length) localStorage.setItem('morello_history', JSON.stringify(data.history));
      if(data.custom_products?.length) localStorage.setItem('morello_custom_products', JSON.stringify(data.custom_products));
      if(data.pi_counter) {
        Object.entries(data.pi_counter).forEach(([yr,n])=>localStorage.setItem('morello_pi_counter_'+yr, n));
      }
      renderCustomers(); renderHistory(); buildCatalog();
      showToast('✓ Yedek yüklendi · '+( (data.history?.length||0)+' proforma, '+(data.customers?.length||0)+' müşteri'));
    } catch(err) {
      showToast('✗ Dosya okunamadı: '+err.message);
    }
  };
  inp.click();
}


// ============================================================
// UI LANGUAGE
// ============================================================
const UI_LANG = {
  en: {
    // Header
    clear: '🗑 Clear', save: '💾 Save', summary: '📋 Summary', generate: '📄 Generate Proforma',
    // Tabs
    tab_order: '📋 Order', tab_container: '🚢 Container', tab_customers: '👥 Customers',
    tab_history: '🕐 History', tab_catalog_editor: '➕ Add Product', tab_setup: '⚙️ Details',
    // Catalog
    catalogue: '🪑 Catalogue',
    search_placeholder: 'Search… (Roma, sofa, wardrobe)',
    // Discount panel
    global_discount: '💰 Global Discount',
    apply_to_all: 'Apply to all lines:',
    apply_btn: 'Apply to All',
    reset_btn: '↺ Reset',
    disc_note: '· Type custom price per line below, discount% auto-calculates',
    // Order
    order_items: '📦 Order Items',
    lines: 'Lines:', cbm_lbl: 'CBM:', total_lbl: 'Total:',
    empty_order: 'Add products from the left panel',
    qty_col: 'Qty', list_unit_col: 'List → Unit', disc_col: 'Disc.', cbm_col: 'CBM', total_col: 'Total',
    // Totals
    grand_total: 'Grand Total', deposit: 'Deposit 30%', balance: 'Balance 70%',
    total_cbm: 'Total CBM', you_save: 'You Save',
    advance: 'Advance', before_loading: 'Before loading', vs_list: 'vs list price',
    // FX
    fx_order_try: 'Order in TRY:', live_btn: '🔄 Live',
    // Customers
    companies: '👥 Companies', new_btn: '+ New',
    search_company: 'Search company…', all_sources: 'All Sources', pipeline: '📋 Pipeline', saved: '💾 Saved',
    load_btn: '⚡ Load',
    // Customers modal
    new_customer: '➕ New Customer',
    company_name: 'Company Name *', contact_person: 'Contact Person',
    country: 'Country', phone: 'Phone', email: 'Email', address: 'Address',
    default_disc: 'Default Discount %',
    cancel: 'Cancel', save_customer: 'Save Customer',
    save_as_cust: '💾 Save as Customer',
    // History
    proforma_history: '🕐 Proforma History', clear_all: '🗑 Clear All',
    all_status: 'All Status', search_history: 'Search by company or PI number…',
    load_hist: 'Load',
    // Container
    container_title: '🚢 Container & Vehicle Calculator',
    container_sub: 'Auto-detects sofa vs furniture mode',
    // Setup
    buyer_info: '👤 Buyer Information', load_from: '📋 Load',
    pf_lang: 'Proforma language:',
    invoice_details: '📄 Invoice Details',
    pi_number: 'PI Number', currency: 'Currency', price_term: 'Price / Delivery Term',
    payment_terms: 'Payment Terms', lead_time: 'Lead Time', date: 'Date', validity: 'Validity',
    bank_details: '🏦 Bank Details', account: 'Account',
    // Catalog editor
    add_product_title: '➕ Add New Product',
    add_product_sub: 'Add custom product to catalogue',
    series_name: 'Series Name (e.g. ZENA, ROMA)',
    category: 'Category', product_name: 'Product Name',
    eur_price: 'EUR Price (€)', usd_price: 'USD Price ($)', tl_price: 'TL Price (₺)',
    cbm_field: 'CBM (m³)', is_bundle: 'Bundle price?', no_single: 'No — Single product', yes_set: 'Yes — Set/Bundle price',
    add_to_cat: '➕ Add to Catalogue',
    added_products: '📋 Added Products', delete_all: '🗑 Delete All',
    no_products_yet: 'No products added yet.',
    // Notes
    note_placeholder: 'Note (colour, fabric…)', add_note: '+ Note',
    // Fabric
    fabric_placeholder: 'Fabric code (e.g. ANT-14)', add_fabric: '🧵 Fabric', fabric_not_found: 'No swatch image for this code yet',
    // Stock
    in_stock: 'In Stock',
    // Empty states
    no_customers: 'No customers saved yet. Add one to quickly fill proforma details.',
    no_history: 'No saved proformas yet. Click Save in the header to save the current order.',
    no_results: 'No results found.',
    // Confirm dialogs
    confirm_clear: 'Clear all order lines?',
    confirm_del_cust: 'Delete this customer?',
    confirm_del_hist: 'Delete this proforma?',
    confirm_clear_hist: 'Delete ALL history?',
    confirm_load_hist: 'Load proforma {pi}? Current order will be replaced.',
    // Toast messages
    toast_added: '✓ Added:',
    toast_cleared: 'Order cleared',
    toast_saved: '✓ Saved to history:',
    toast_loaded: '✓ Loaded:',
    toast_status: 'Status →',
    toast_discount_applied: '% applied to all lines',
    toast_prices_reset: 'Prices reset',
    toast_cust_saved: '✓ Customer saved:',
    toast_cust_updated: '✓ Customer updated:',
    toast_cust_deleted: 'Customer deleted',
    toast_hist_deleted: 'Deleted',
    toast_hist_cleared: 'History cleared',
    toast_product_added: '✓ Added:',
    toast_product_deleted: 'Deleted',
    toast_custom_cleared: 'Custom products cleared',
    toast_live_rates: '✓ Live rates loaded · EUR/TRY:',
    toast_rate_failed: '⚠ Rate fetch failed — check connection',
  },
  tr: {
    // Header
    clear: '🗑 Temizle', save: '💾 Kaydet', summary: '📋 Özet', generate: '📄 Proforma Oluştur',
    // Tabs
    tab_order: '📋 Sipariş', tab_container: '🚢 Konteyner', tab_customers: '👥 Müşteriler',
    tab_history: '🕐 Geçmiş', tab_catalog_editor: '➕ Ürün Ekle', tab_setup: '⚙️ Ayarlar',
    // Catalog
    catalogue: '🪑 Ürün Kataloğu',
    search_placeholder: 'Ara… (Roma, koltuk, gardırop)',
    // Discount panel
    global_discount: '💰 Genel İskonto',
    apply_to_all: 'Tüm kalemlere uygula:',
    apply_btn: 'Tümüne Uygula',
    reset_btn: '↺ Sıfırla',
    disc_note: '· Satır bazlı özel fiyat girebilirsiniz, iskonto % otomatik hesaplanır',
    // Order
    order_items: '📦 Sipariş Kalemleri',
    lines: 'Kalem:', cbm_lbl: 'CBM:', total_lbl: 'Toplam:',
    empty_order: 'Sol panelden ürün ekleyiniz',
    qty_col: 'Adet', list_unit_col: 'Liste → Birim', disc_col: 'İsk.', cbm_col: 'CBM', total_col: 'Toplam',
    // Totals
    grand_total: 'Genel Toplam', deposit: 'Peşinat %30', balance: 'Kalan %70',
    total_cbm: 'Toplam CBM', you_save: 'Kazanç',
    advance: 'Peşin', before_loading: 'Yükleme öncesi', vs_list: 'liste fiyatına göre',
    // FX
    fx_order_try: 'Sipariş TL:', live_btn: '🔄 Canlı',
    // Customers
    companies: '👥 Firmalar', new_btn: '+ Yeni',
    search_company: 'Firma ara…', all_sources: 'Tümü', pipeline: '📋 Pipeline', saved: '💾 Kayıtlı',
    load_btn: '⚡ Yükle',
    // Customers modal
    new_customer: '➕ Yeni Müşteri',
    company_name: 'Firma Adı *', contact_person: 'Yetkili Kişi',
    country: 'Ülke', phone: 'Telefon', email: 'E-posta', address: 'Adres',
    default_disc: 'Varsayılan İskonto %',
    cancel: 'İptal', save_customer: 'Müşteriyi Kaydet',
    save_as_cust: '💾 Müşteri Olarak Kaydet',
    // History
    proforma_history: '🕐 Proforma Geçmişi', clear_all: '🗑 Tümünü Sil',
    all_status: 'Tüm Durumlar', search_history: 'Firma veya PI numarası ile ara…',
    load_hist: 'Yükle',
    // Container
    container_title: '🚢 Konteyner & Araç Hesaplayıcı',
    container_sub: 'Koltuk / mobilya modunu otomatik algılar',
    // Setup
    buyer_info: '👤 Alıcı Bilgileri', load_from: '📋 Yükle',
    pf_lang: 'Proforma dili:',
    invoice_details: '📄 Fatura Detayları',
    pi_number: 'PI Numarası', currency: 'Para Birimi', price_term: 'Teslim Şekli',
    payment_terms: 'Ödeme Koşulları', lead_time: 'Teslimat Süresi', date: 'Tarih', validity: 'Geçerlilik',
    bank_details: '🏦 Banka Bilgileri', account: 'Hesap',
    // Catalog editor
    add_product_title: '➕ Yeni Ürün Ekle',
    add_product_sub: 'Kataloga özel ürün ekle',
    series_name: 'Seri Adı (örn: ZENA, ROMA)',
    category: 'Kategori', product_name: 'Ürün Adı',
    eur_price: 'EUR Fiyatı (€)', usd_price: 'USD Fiyatı ($)', tl_price: 'TL Fiyatı (₺)',
    cbm_field: 'CBM (m³)', is_bundle: 'Set fiyatı mı?', no_single: 'Hayır — Tekil ürün', yes_set: 'Evet — Set/Takım fiyatı',
    add_to_cat: '➕ Kataloga Ekle',
    added_products: '📋 Eklenen Ürünler', delete_all: '🗑 Tümünü Sil',
    no_products_yet: 'Henüz ürün eklenmedi.',
    // Notes
    note_placeholder: 'Not (renk, kumaş…)', add_note: '+ Not',
    // Fabric
    fabric_placeholder: 'Kumaş kodu (örn: ANT-14)', add_fabric: '🧵 Kumaş', fabric_not_found: 'Bu kod için henüz kartela görseli yok',
    // Stock
    in_stock: 'Stokta',
    // Empty states
    no_customers: 'Henüz müşteri kaydedilmedi. Proforma doldurmak için ekleyin.',
    no_history: 'Henüz proforma kaydedilmedi. Kaydet butonuna tıklayın.',
    no_results: 'Sonuç bulunamadı.',
    // Confirm dialogs
    confirm_clear: 'Tüm sipariş kalemleri silinsin mi?',
    confirm_del_cust: 'Bu müşteri silinsin mi?',
    confirm_del_hist: 'Bu proforma silinsin mi?',
    confirm_clear_hist: 'Tüm geçmiş silinsin mi?',
    confirm_load_hist: '{pi} proforması yüklensin mi? Mevcut sipariş silinecek.',
    // Toast messages
    toast_added: '✓ Eklendi:',
    toast_cleared: 'Sipariş temizlendi',
    toast_saved: '✓ Geçmişe kaydedildi:',
    toast_loaded: '✓ Yüklendi:',
    toast_status: 'Durum →',
    toast_discount_applied: '% tüm kalemlere uygulandı',
    toast_prices_reset: 'Fiyatlar sıfırlandı',
    toast_cust_saved: '✓ Müşteri kaydedildi:',
    toast_cust_updated: '✓ Müşteri güncellendi:',
    toast_cust_deleted: 'Müşteri silindi',
    toast_hist_deleted: 'Silindi',
    toast_hist_cleared: 'Geçmiş temizlendi',
    toast_product_added: '✓ Eklendi:',
    toast_product_deleted: 'Silindi',
    toast_custom_cleared: 'Özel ürünler temizlendi',
    toast_live_rates: '✓ Canlı kur yüklendi · EUR/TRY:',
    toast_rate_failed: '⚠ Kur alınamadı — bağlantıyı kontrol edin',
  }
};

let uiLang = localStorage.getItem('morello_ui_lang') || 'en';
function u(key) { return (UI_LANG[uiLang]||UI_LANG.en)[key] || key; }

function setUILang(lang) {
  uiLang = lang;
  localStorage.setItem('morello_ui_lang', lang);
  applyUILang();
  const lbl = document.getElementById('lang-menu-label');
  if(lbl) lbl.textContent = lang.toUpperCase();
}

function applyUILang() {
  // Header buttons
  const btnMap = {
    'btn-clear': u('clear'),
    'btn-save': u('save'),
    'btn-summary': u('summary'),
    'btn-generate': u('generate'),
  };
  Object.entries(btnMap).forEach(([id,txt])=>{ const el=document.getElementById(id); if(el) el.textContent=txt; });

  // Tab buttons
  const tabLabels=[u('tab_order'),u('tab_container'),u('tab_customers'),u('tab_history'),u('tab_catalog_editor'),u('tab_setup')];
  document.querySelectorAll('.tab-btn').forEach((b,i)=>{ if(tabLabels[i]) b.textContent=tabLabels[i]; });

  // Catalog header
  const catHdr=document.querySelector('.cat-hdr h2'); if(catHdr) catHdr.textContent=u('catalogue');
  const srch=document.getElementById('searchInput'); if(srch) srch.placeholder=u('search_placeholder');

  // Discount panel
  const discHdr=document.querySelector('#tab-order .card-hdr h3'); if(discHdr) discHdr.textContent=u('global_discount');
  const discLbl=document.querySelector('.disc-label'); if(discLbl) discLbl.textContent=u('apply_to_all');
  const applyBtn=document.getElementById('btn-apply-disc'); if(applyBtn) applyBtn.textContent=u('apply_btn');
  const resetBtn=document.getElementById('btn-reset-disc'); if(resetBtn) resetBtn.textContent=u('reset_btn');
  const discNote=document.querySelector('.disc-note'); if(discNote) discNote.textContent=u('disc_note');

  // FX widget
  const fxLbl=document.querySelector('.fx-widget .fx-label:last-of-type'); 
  const fxOrderLbl=document.getElementById('fx-order-lbl'); if(fxOrderLbl) fxOrderLbl.textContent=u('fx_order_try');
  const liveBtnEl=document.querySelector('.fx-live-badge'); if(liveBtnEl&&liveBtnEl.textContent!=='⏳ Loading…') liveBtnEl.textContent=u('live_btn');

  // Empty order message
  const emptyMsg=document.getElementById('emptyMsg'); if(emptyMsg) emptyMsg.querySelector('p').textContent=u('empty_order');

  // Totals bar
  const totLbls=document.querySelectorAll('.tot-lbl');
  const totKeys=['grand_total','deposit','balance','total_cbm','you_save'];
  totLbls.forEach((el,i)=>{ if(totKeys[i]) el.textContent=u(totKeys[i]); });
  const totSubs=document.querySelectorAll('.tot-sub');
  if(totSubs[0]) totSubs[0].textContent='';
  if(totSubs[1]) totSubs[1].textContent=u('advance');
  if(totSubs[2]) totSubs[2].textContent=u('before_loading');
  if(totSubs[3]) totSubs[3].textContent='m³';
  if(totSubs[4]) totSubs[4].textContent=u('vs_list');

  // Customer search placeholder
  const custSrch=document.getElementById('custSearch'); if(custSrch) custSrch.placeholder=u('search_company');

  // History search placeholder
  const histSrch=document.getElementById('histSearch'); if(histSrch) histSrch.placeholder=u('search_history');

  // Container tab
  const contHdr=document.querySelector('#tab-container .card-hdr h3'); if(contHdr) contHdr.textContent=u('container_title');
  const contSub=document.querySelector('#tab-container .card-hdr span'); if(contSub) contSub.textContent=u('container_sub');

  // Note placeholders (re-render handles these)
  // Lang toggle button active state
  document.querySelectorAll('.lang-ui-btn').forEach(b=>b.classList.toggle('active',b.dataset.lang===uiLang));

  // Table headers
  const thMap={'th-qty':u('qty_col'),'th-listunit':u('list_unit_col'),'th-disc':u('disc_col'),'th-cbm':u('cbm_col'),'th-total':u('total_col'),'th-desc':'Description'};
  Object.entries(thMap).forEach(([id,txt])=>{ const el=document.getElementById(id); if(el) el.textContent=txt; });

  // Order card header
  const orderHdr=document.querySelector('#tab-order .order-card .card-hdr h3'); if(orderHdr) orderHdr.textContent=u('order_items');
  const orderMeta=document.querySelector('#itemCount')?.closest('.order-meta');

  // Re-render dynamic content
  renderOrder();
  renderCustomers();
  renderHistory();
}

const I18N = {
  en: {
    title: 'PROFORMA INVOICE',
    buyer: 'Buyer Information',
    invoice: 'Invoice Details',
    company: 'Company:', contact: 'Contact:', address: 'Address:',
    country: 'Country:', phone: 'Phone:', email: 'Email:', taxId: 'Tax ID:', freight: 'Freight:', insurance: 'Insurance:', containerFee: 'Container Fee:',
    piNum: 'PI Number:', currency: 'Currency:', priceTerm: 'Price Term:',
    payment: 'Payment:', leadTime: 'Lead Time:',
    noCol: 'No', descCol: 'Description', fabricColPf: 'Fabric', fabricLegendTitle: 'Fabric Reference', qtyCol: 'Qty',
    listCol: 'List Price', unitCol: 'Unit Price', discCol: 'Discount', totalCol: 'Total',
    cbmCol: 'CBM', listTotal: 'List Total', saving: 'Total Saving',
    cbmTotal: 'Total CBM', deposit: 'Deposit (30%)', balance: 'Balance (70%)',
    grandTotal: 'TOTAL AMOUNT',
    bankTitle: 'Beneficiary Bank Details',
    bankBenef: 'Beneficiary Name:', bankName: 'Bank Name:',
    bankAddr: 'Bank Address:', bankBenefAddr: 'Beneficiary Address:',
    bankIban: 'IBAN / Account No:', bankSwift: 'SWIFT Code:',
    notes: 'NOTES',
    noteText: 'This proforma invoice is valid for {validity}. · Production commences upon receipt of initial payment. · All bank charges outside Turkey are for the buyer\'s account. · Please verify all quantities and specifications prior to confirmation. · Loading date is subject to production completion and port availability. · The seller bears no responsibility for delays caused by customs, shipping lines, or port authorities. · Warranty is limited to manufacturing defects only.',
    buyerSig: 'Buyer Signature & Stamp', sellerSig: 'Seller Authorized Signature',
    bundle: 'BUNDLE', validity: 'Validity:'
  },
  fr: {
    title: 'FACTURE PROFORMA',
    buyer: 'Informations Acheteur',
    invoice: 'Détails de la Facture',
    company: 'Société :', contact: 'Contact :', address: 'Adresse :',
    country: 'Pays :', phone: 'Téléphone :', email: 'E-mail :', taxId: 'N° TVA :', freight: 'Fret :', insurance: 'Assurance :', containerFee: 'Frais de conteneur :',
    piNum: 'N° Proforma :', currency: 'Devise :', priceTerm: 'Incoterm :',
    payment: 'Conditions de paiement :', leadTime: 'Délai de livraison :',
    noCol: 'N°', descCol: 'Désignation', fabricColPf: 'Tissu', fabricLegendTitle: 'Référence Tissus', qtyCol: 'Qté',
    listCol: 'Prix catalogue', unitCol: 'Prix unitaire', discCol: 'Remise', totalCol: 'Montant',
    cbmCol: 'Volume', listTotal: 'Total catalogue', saving: 'Économie totale',
    cbmTotal: 'Volume total', deposit: 'Acompte (30%)', balance: 'Solde (70%)',
    grandTotal: 'MONTANT TOTAL',
    bankTitle: 'Coordonnées bancaires du bénéficiaire',
    bankBenef: 'Nom du bénéficiaire :', bankName: 'Banque :',
    bankAddr: 'Adresse de la banque :', bankBenefAddr: 'Adresse du bénéficiaire :',
    bankIban: 'IBAN / N° de compte :', bankSwift: 'Code SWIFT :',
    notes: 'REMARQUES',
    noteText: 'Cette facture proforma est valable {validity}. · La production commence dès réception du paiement initial. · Tous les frais bancaires hors Turquie sont à la charge de l\'acheteur. · Veuillez vérifier les quantités et spécifications avant confirmation. · La date de chargement dépend de l\'achèvement de la production et des disponibilités portuaires. · Le vendeur n\'est pas responsable des retards dus aux douanes, compagnies maritimes ou autorités portuaires. · La garantie couvre uniquement les défauts de fabrication.',
    buyerSig: 'Signature et cachet acheteur', sellerSig: 'Signature autorisée du vendeur',
    bundle: 'ENSEMBLE', validity: 'Validité :'
  },
  ar: {
    title: 'فاتورة أولية',
    buyer: 'معلومات المشتري',
    invoice: 'تفاصيل الفاتورة',
    company: 'الشركة:', contact: 'جهة الاتصال:', address: 'العنوان:',
    country: 'البلد:', phone: 'الهاتف:', email: 'البريد الإلكتروني:', taxId: 'الرقم الضريبي:', freight: 'الشحن:', insurance: 'التأمين:', containerFee: 'رسوم الحاوية:',
    piNum: 'رقم الفاتورة:', currency: 'العملة:', priceTerm: 'شرط التسليم:',
    payment: 'شروط الدفع:', leadTime: 'مدة التسليم:',
    noCol: 'م', descCol: 'الوصف', fabricColPf: 'القماش', fabricLegendTitle: 'دليل الأقمشة', qtyCol: 'الكمية',
    listCol: 'سعر القائمة', unitCol: 'سعر الوحدة', discCol: 'الخصم', totalCol: 'الإجمالي',
    cbmCol: 'م³', listTotal: 'إجمالي القائمة', saving: 'إجمالي الوفر',
    cbmTotal: 'إجمالي الحجم', deposit: 'دفعة مقدمة (30%)', balance: 'الرصيد (70%)',
    grandTotal: 'إجمالي المبلغ',
    bankTitle: 'بيانات البنك المستفيد',
    bankBenef: 'اسم المستفيد:', bankName: 'اسم البنك:',
    bankAddr: 'عنوان البنك:', bankBenefAddr: 'عنوان المستفيد:',
    bankIban: 'رقم الحساب / IBAN:', bankSwift: 'رمز SWIFT:',
    notes: 'ملاحظات',
    noteText: 'هذه الفاتورة الأولية صالحة لمدة {validity}. · يبدأ الإنتاج عند استلام الدفعة المقدمة. · جميع الرسوم المصرفية خارج تركيا على عاتق المشتري. · يرجى التحقق من الكميات والمواصفات قبل التأكيد. · يعتمد موعد الشحن على اكتمال الإنتاج وتوافر الميناء. · لا يتحمل البائع المسؤولية عن أي تأخيرات تسببها الجمارك أو شركات الشحن. · يقتصر الضمان على عيوب التصنيع فقط.',
    buyerSig: 'توقيع وختم المشتري', sellerSig: 'توقيع مفوض البائع',
    bundle: 'طقم', validity: 'الصلاحية:'
  },
  de: {
    title: 'PROFORMA RECHNUNG',
    buyer: 'Käuferinformationen',
    invoice: 'Rechnungsdetails',
    company: 'Firma:', contact: 'Ansprechpartner:', address: 'Adresse:',
    country: 'Land:', phone: 'Telefon:', email: 'E-Mail:', taxId: 'USt-IdNr.:', freight: 'Fracht:', insurance: 'Versicherung:', containerFee: 'Containergebühr:',
    piNum: 'PI-Nummer:', currency: 'Währung:', priceTerm: 'Lieferbedingung:',
    payment: 'Zahlungsbedingungen:', leadTime: 'Lieferzeit:',
    noCol: 'Nr', descCol: 'Beschreibung', fabricColPf: 'Stoff', fabricLegendTitle: 'Stoffübersicht', qtyCol: 'Menge',
    listCol: 'Listenpreis', unitCol: 'Einzelpreis', discCol: 'Rabatt', totalCol: 'Gesamt',
    cbmCol: 'CBM', listTotal: 'Listengesamtbetrag', saving: 'Ersparnis gesamt',
    cbmTotal: 'Gesamtvolumen', deposit: 'Anzahlung (30%)', balance: 'Restbetrag (70%)',
    grandTotal: 'GESAMTBETRAG',
    bankTitle: 'Bankverbindung des Begünstigten',
    bankBenef: 'Name des Begünstigten:', bankName: 'Bank:',
    bankAddr: 'Bankadresse:', bankBenefAddr: 'Adresse des Begünstigten:',
    bankIban: 'IBAN / Kontonummer:', bankSwift: 'SWIFT-Code:',
    notes: 'HINWEISE',
    noteText: 'Diese Proforma-Rechnung ist {validity} gültig. · Die Produktion beginnt nach Eingang der Anzahlung. · Alle Bankgebühren außerhalb der Türkei gehen zu Lasten des Käufers. · Bitte überprüfen Sie alle Mengen und Spezifikationen vor der Bestätigung. · Das Ladedatum hängt vom Abschluss der Produktion und der Hafenverfügbarkeit ab. · Der Verkäufer übernimmt keine Haftung für Verzögerungen durch Zoll, Reedereien oder Hafenbehörden. · Die Garantie beschränkt sich auf Herstellungsfehler.',
    buyerSig: 'Unterschrift und Stempel Käufer', sellerSig: 'Autorisierte Unterschrift Verkäufer',
    bundle: 'SET', validity: 'Gültigkeit:'
  },

  tr: {
    title: 'PROFORMAINVOİCE',
    buyer: 'Alıcı Bilgileri',
    invoice: 'Fatura Detayları',
    company: 'Firma:', contact: 'Yetkili:', address: 'Adres:',
    country: 'Ülke:', phone: 'Telefon:', email: 'E-posta:', taxId: 'Vergi No:', freight: 'Navlun:', insurance: 'Sigorta:', containerFee: 'Konteyner Bedeli:',
    piNum: 'Proforma No:', currency: 'Döviz:', priceTerm: 'Teslim Şekli:',
    payment: 'Ödeme Koşulları:', leadTime: 'Teslimat Süresi:',
    noCol: 'S.No', descCol: 'Ürün Adı', fabricColPf: 'Kumaş', fabricLegendTitle: 'Kumaş Referans Listesi', qtyCol: 'Adet',
    listCol: 'Liste Fiyatı', unitCol: 'Birim Fiyat', discCol: 'İskonto', totalCol: 'Toplam',
    cbmCol: 'CBM', listTotal: 'Liste Toplamı', saving: 'Toplam İndirim',
    cbmTotal: 'Toplam CBM', deposit: 'Peşinat (%30)', balance: 'Kalan (%70)',
    grandTotal: 'GENEL TOPLAM',
    bankTitle: 'Banka Bilgileri',
    bankBenef: 'Hesap Sahibi:', bankName: 'Banka Adı:',
    bankAddr: 'Banka Adresi:', bankBenefAddr: 'Firma Adresi:',
    bankIban: 'IBAN / Hesap No:', bankSwift: 'SWIFT Kodu:',
    notes: 'NOTLAR',
    noteText: 'Bu proforma {validity} süreyle geçerlidir. · Üretim peşinat alındıktan sonra başlar. · Nakliye alıcı firmaya aittir. · Yükleme tarihi üretim tamamlanmasına ve liman müsaitliğine bağlıdır. · KDV dahil değildir. · Garanti yalnızca üretim hatalarını kapsar.',
    buyerSig: 'Alıcı İmza ve Kaşe', sellerSig: 'Yetkili İmza',
    bundle: 'TAKIM', validity: 'Geçerlilik:'
  },
};


/* TL_PRICES loaded from catalog.js */

const PACKAGE_DATA = {"TOKYO-SIDE": {"pkgs": 1, "kg": 0}, "ROMA-SIDE": {"pkgs": 1, "kg": 0}, "ROMA-SET-311": {"pkgs": 3, "kg": 205}, "IST-SET-311": {"pkgs": 3, "kg": 212}, "LION-SET-311": {"pkgs": 3, "kg": 212}, "VER-SET-311": {"pkgs": 3, "kg": 205}, "MIRAY-SET-311": {"pkgs": 3, "kg": 197}, "ZENA-SET-311": {"pkgs": 3, "kg": 192}, "BEYZA-SET-311": {"pkgs": 3, "kg": 224}, "DIVA-SET-311": {"pkgs": 3, "kg": 192}, "LUNA-SET-311": {"pkgs": 3, "kg": 192}, "SIDE-SET-311": {"pkgs": 3, "kg": 204}, "EFES-SET-311": {"pkgs": 3, "kg": 197}, "NAPOLI-SET-311": {"pkgs": 3, "kg": 212}, "TOKYO-SET-311": {"pkgs": 3, "kg": 205}, "OSAKA-SET-311": {"pkgs": 3, "kg": 205}, "ROMA-WARD": {"pkgs": 8, "kg": 252}, "ROMA-DRESS": {"pkgs": 3, "kg": 65}, "ROMA-NIGHT": {"pkgs": 3, "kg": 45}, "ROMA-BED": {"pkgs": 6, "kg": 149}, "ROMA-BED-SET": {"pkgs": 21, "kg": 526}, "ROMA-CONS": {"pkgs": 3, "kg": 73}, "ROMA-TV": {"pkgs": 3, "kg": 60}, "ROMA-TBL": {"pkgs": 2, "kg": 75}, "ROMA-CHR": {"pkgs": 0.5, "kg": 10}, "ROMA-COF": {"pkgs": 1, "kg": 28}, "ROMA-DIN-SET": {"pkgs": 13, "kg": 311}, "ROMA-3S": {"pkgs": 1, "kg": 85}, "ROMA-2S": {"pkgs": 1, "kg": 75}, "ROMA-BRG": {"pkgs": 1, "kg": 35}, "ROMA-SF-SET": {"pkgs": 4, "kg": 240}, "ROMA-SET-331": {"pkgs": 3, "kg": 205}, "ROMA-SET-221": {"pkgs": 3, "kg": 185}, "ROMA-SET-321": {"pkgs": 3, "kg": 205}, "IST-WARD": {"pkgs": 10, "kg": 278}, "IST-DRESS": {"pkgs": 3, "kg": 65}, "IST-NIGHT": {"pkgs": 3, "kg": 45}, "IST-BED": {"pkgs": 6, "kg": 149}, "IST-BED-SET": {"pkgs": 23, "kg": 553}, "IST-CONS": {"pkgs": 4, "kg": 89}, "IST-TV": {"pkgs": 4, "kg": 69}, "IST-TBL": {"pkgs": 2, "kg": 67}, "IST-CHR": {"pkgs": 0.5, "kg": 9}, "IST-COF": {"pkgs": 1, "kg": 29}, "IST-DIN-SET": {"pkgs": 15, "kg": 271}, "IST-3S": {"pkgs": 1, "kg": 88}, "IST-2S": {"pkgs": 1, "kg": 78}, "IST-BRG": {"pkgs": 1, "kg": 36}, "IST-CRN": {"pkgs": 2, "kg": 165}, "IST-SF-SET": {"pkgs": 4, "kg": 248}, "IST-SET-331": {"pkgs": 3, "kg": 212}, "IST-SET-221": {"pkgs": 3, "kg": 192}, "IST-SET-321": {"pkgs": 3, "kg": 212}, "LION-3S": {"pkgs": 1, "kg": 88}, "LION-2S": {"pkgs": 1, "kg": 78}, "LION-BRG": {"pkgs": 1, "kg": 36}, "LION-CRN": {"pkgs": 2, "kg": 165}, "LION-SF-SET": {"pkgs": 4, "kg": 248}, "LION-SET-331": {"pkgs": 3, "kg": 212}, "LION-SET-221": {"pkgs": 3, "kg": 192}, "LION-SET-321": {"pkgs": 3, "kg": 212}, "VER-3S": {"pkgs": 1, "kg": 85}, "VER-2S": {"pkgs": 1, "kg": 75}, "VER-BRG": {"pkgs": 1, "kg": 35}, "VER-SF-SET": {"pkgs": 4, "kg": 240}, "VER-SET-331": {"pkgs": 3, "kg": 205}, "VER-SET-221": {"pkgs": 3, "kg": 185}, "VER-SET-321": {"pkgs": 3, "kg": 205}, "MIRAY-DRESS": {"pkgs": 3, "kg": 54}, "MIRAY-NIGHT": {"pkgs": 2, "kg": 30}, "MIRAY-BED": {"pkgs": 6, "kg": 154}, "MIRAY-BED-SET": {"pkgs": 23, "kg": 250}, "MIRAY-CONS": {"pkgs": 3, "kg": 70}, "MIRAY-TV": {"pkgs": 3, "kg": 52}, "MIRAY-TBL": {"pkgs": 2, "kg": 50}, "MIRAY-CHR": {"pkgs": 0.5, "kg": 8}, "MIRAY-COF": {"pkgs": 2, "kg": 32}, "MIRAY-DIN-SET": {"pkgs": 13, "kg": 243}, "MIRAY-3S": {"pkgs": 1, "kg": 82}, "MIRAY-2S": {"pkgs": 1, "kg": 72}, "MIRAY-BRG": {"pkgs": 1, "kg": 33}, "MIRAY-CRN": {"pkgs": 2, "kg": 155}, "MIRAY-SF-SET": {"pkgs": 4, "kg": 230}, "MIRAY-SET-331": {"pkgs": 3, "kg": 197}, "MIRAY-SET-221": {"pkgs": 3, "kg": 177}, "MIRAY-SET-321": {"pkgs": 3, "kg": 197}, "ZENA-WARD": {"pkgs": 9, "kg": 344}, "ZENA-DRESS": {"pkgs": 2, "kg": 40}, "ZENA-NIGHT": {"pkgs": 2, "kg": 28}, "ZENA-BED": {"pkgs": 6, "kg": 126}, "ZENA-BED-SET": {"pkgs": 20, "kg": 549}, "ZENA-CONS": {"pkgs": 3, "kg": 69}, "ZENA-TV": {"pkgs": 3, "kg": 58}, "ZENA-TBL": {"pkgs": 2, "kg": 53}, "ZENA-CHR": {"pkgs": 0.5, "kg": 7}, "ZENA-DIN-SET": {"pkgs": 13, "kg": 249}, "ZENA-3S": {"pkgs": 1, "kg": 80}, "ZENA-2S": {"pkgs": 1, "kg": 70}, "ZENA-BRG": {"pkgs": 1, "kg": 32}, "ZENA-SF-SET": {"pkgs": 4, "kg": 224}, "ZENA-SET-331": {"pkgs": 3, "kg": 192}, "ZENA-SET-221": {"pkgs": 3, "kg": 172}, "ZENA-SET-321": {"pkgs": 3, "kg": 192}, "BEYZA-WARD": {"pkgs": 9, "kg": 258}, "BEYZA-DRESS": {"pkgs": 3, "kg": 43}, "BEYZA-NIGHT": {"pkgs": 2, "kg": 30}, "BEYZA-BED": {"pkgs": 6, "kg": 115}, "BEYZA-BED-SET": {"pkgs": 21, "kg": 458}, "BEYZA-CONS": {"pkgs": 3, "kg": 68}, "BEYZA-TV": {"pkgs": 3, "kg": 59}, "BEYZA-TBL": {"pkgs": 2, "kg": 71}, "BEYZA-CHR": {"pkgs": 0.5, "kg": 8}, "BEYZA-COF": {"pkgs": 2, "kg": 32}, "BEYZA-DIN-SET": {"pkgs": 11, "kg": 248}, "BEYZA-3S": {"pkgs": 1, "kg": 82}, "BEYZA-2S": {"pkgs": 1, "kg": 72}, "BEYZA-SGL": {"pkgs": 1, "kg": 33}, "BEYZA-SF-SET": {"pkgs": 4, "kg": 269}, "BEYZA-SET-331": {"pkgs": 3, "kg": 234}, "BEYZA-SET-221": {"pkgs": 3, "kg": 214}, "BEYZA-SET-321": {"pkgs": 3, "kg": 224}, "DIVA-3S": {"pkgs": 1, "kg": 80}, "DIVA-2S": {"pkgs": 1, "kg": 70}, "DIVA-BRG": {"pkgs": 1, "kg": 32}, "DIVA-SF-SET": {"pkgs": 4, "kg": 224}, "DIVA-SET-331": {"pkgs": 3, "kg": 192}, "DIVA-SET-221": {"pkgs": 3, "kg": 172}, "DIVA-SET-321": {"pkgs": 3, "kg": 192}, "LUNA-3S": {"pkgs": 1, "kg": 80}, "LUNA-2S": {"pkgs": 1, "kg": 70}, "LUNA-BRG": {"pkgs": 1, "kg": 32}, "LUNA-SF-SET": {"pkgs": 4, "kg": 224}, "LUNA-SET-331": {"pkgs": 3, "kg": 192}, "LUNA-SET-221": {"pkgs": 3, "kg": 172}, "LUNA-SET-321": {"pkgs": 3, "kg": 192}, "SIDE-3S": {"pkgs": 1, "kg": 85}, "SIDE-2S": {"pkgs": 1, "kg": 75}, "SIDE-BRG": {"pkgs": 1, "kg": 34}, "SIDE-SF-SET": {"pkgs": 4, "kg": 238}, "SIDE-SET-331": {"pkgs": 3, "kg": 204}, "SIDE-SET-221": {"pkgs": 3, "kg": 184}, "SIDE-SET-321": {"pkgs": 3, "kg": 204}, "EFES-3S": {"pkgs": 1, "kg": 82}, "EFES-2S": {"pkgs": 1, "kg": 72}, "EFES-BRG": {"pkgs": 1, "kg": 33}, "EFES-SF-SET": {"pkgs": 4, "kg": 230}, "EFES-SET-331": {"pkgs": 3, "kg": 197}, "EFES-SET-221": {"pkgs": 3, "kg": 177}, "EFES-SET-321": {"pkgs": 3, "kg": 197}, "NAPOLI-WARD": {"pkgs": 10, "kg": 278}, "NAPOLI-DRESS": {"pkgs": 3, "kg": 65}, "NAPOLI-NIGHT": {"pkgs": 3, "kg": 45}, "NAPOLI-BED": {"pkgs": 6, "kg": 149}, "NAPOLI-BED-SET": {"pkgs": 23, "kg": 553}, "NAPOLI-CONS": {"pkgs": 4, "kg": 89}, "NAPOLI-TV": {"pkgs": 4, "kg": 69}, "NAPOLI-TBL": {"pkgs": 2, "kg": 67}, "NAPOLI-CHR": {"pkgs": 0.5, "kg": 9}, "NAPOLI-COF": {"pkgs": 1, "kg": 29}, "NAPOLI-DIN-SET": {"pkgs": 15, "kg": 271}, "NAPOLI-3S": {"pkgs": 1, "kg": 88}, "NAPOLI-2S": {"pkgs": 1, "kg": 78}, "NAPOLI-BRG": {"pkgs": 1, "kg": 36}, "NAPOLI-SF-SET": {"pkgs": 4, "kg": 248}, "NAPOLI-SET-331": {"pkgs": 3, "kg": 212}, "NAPOLI-SET-221": {"pkgs": 3, "kg": 192}, "NAPOLI-SET-321": {"pkgs": 3, "kg": 212}, "ROMA-BED-160": {"pkgs": 6, "kg": 149}, "IST-BED-160": {"pkgs": 6, "kg": 149}, "ZENA-BED-160": {"pkgs": 6, "kg": 126}, "MIRAY-BED-160": {"pkgs": 6, "kg": 154}, "NAPOLI-BED-160": {"pkgs": 6, "kg": 149}, "BEYZA-BED-160": {"pkgs": 6, "kg": 115}, "TOKYO-WARD": {"pkgs": 8, "kg": 252}, "TOKYO-DRESS": {"pkgs": 3, "kg": 65}, "TOKYO-NIGHT": {"pkgs": 3, "kg": 45}, "TOKYO-BED": {"pkgs": 6, "kg": 149}, "TOKYO-BED-SET": {"pkgs": 21, "kg": 526}, "TOKYO-CONS": {"pkgs": 3, "kg": 73}, "TOKYO-TV": {"pkgs": 3, "kg": 60}, "TOKYO-TBL": {"pkgs": 2, "kg": 75}, "TOKYO-CHR": {"pkgs": 0.5, "kg": 10}, "TOKYO-COF": {"pkgs": 1, "kg": 28}, "TOKYO-DIN-SET": {"pkgs": 13, "kg": 311}, "TOKYO-3S": {"pkgs": 1, "kg": 85}, "TOKYO-2S": {"pkgs": 1, "kg": 75}, "TOKYO-BRG": {"pkgs": 1, "kg": 35}, "TOKYO-SF-SET": {"pkgs": 4, "kg": 240}, "TOKYO-SET-331": {"pkgs": 3, "kg": 205}, "TOKYO-SET-221": {"pkgs": 3, "kg": 185}, "TOKYO-SET-321": {"pkgs": 3, "kg": 205}, "TOKYO-BED-160": {"pkgs": 6, "kg": 149}, "OSAKA-3S": {"pkgs": 1, "kg": 85}, "OSAKA-2S": {"pkgs": 1, "kg": 75}, "OSAKA-BRG": {"pkgs": 1, "kg": 35}, "OSAKA-SF-SET": {"pkgs": 4, "kg": 240}, "OSAKA-SET-331": {"pkgs": 3, "kg": 205}, "OSAKA-SET-321": {"pkgs": 3, "kg": 205}, "OSAKA-SET-221": {"pkgs": 3, "kg": 185}};

const PIPELINE_COMPANIES=[{"name": "ELİT HOME / ALMANYA CASSEL", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "PANDA MÖBEL / WUBERDALY", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "AK ASLAN MÖBEL / KÖLN", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "ABRAG AL HAYAT IRAK BAĞDAT", "country": "Iraq", "flag": "🇮🇶", "currency": "USD", "lang": "ar", "balance": 0}, {"name": "AHMED SHARİF FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ALNAGMA NUMAN FERJANI", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ANKA HOME FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ARBEMET HALI MOBİLYA DAY.TÜK.MAL.NAK.TİC.VE SAN.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "AVENUE TURK KANADA", "country": "Canada", "flag": "🇨🇦", "currency": "USD", "lang": "en", "balance": 0}, {"name": "BERKOM MOBİLYA BULGARİSTAN", "country": "Bulgaria", "flag": "🇧🇬", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "BERRAK MOBİLYA ALMANYA", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "BİEN HOME MOBİLYA DEKORASYON DIŞ TİCARET LTD. ŞTİ.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "BUMESSA MOBİLYA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "CORALP TRADING LLC // ABD MİAMİ", "country": "USA", "flag": "🇺🇸", "currency": "USD", "lang": "en", "balance": 0}, {"name": "EDF GİNE", "country": "Guinea", "flag": "🇬🇳", "currency": "USD", "lang": "fr", "balance": 0}, {"name": "ERSİN MÖBEL", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ERVA HOME", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "EURO HOME DEK. MOBİLYA DIŞ TİC. LTD. ŞTİ.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "EX EN GLOBAL İÇ VE DIŞ TİCARET", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "FAOU GROUP", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "FAVORİ ON AVUSTURYA", "country": "Austria", "flag": "🇦🇹", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "FUATOĞLU MOBİLYA AZERBAYCAN", "country": "Azerbaijan", "flag": "🇦🇿", "currency": "USD", "lang": "en", "balance": 0}, {"name": "GLOBAL GROUP", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HAJAT MOBİLJE /GOSTIVAR MAKEDONYA", "country": "North Macedonia", "flag": "🇲🇰", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "HAJDINI COM NTP", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HALLMART RUSYA", "country": "Russia", "flag": "🇷🇺", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HELİN HOME", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HOME CENTRE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HOME CONCEPT İNTERİORS NİJERİA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HOME DESİGN MAKEDONYA", "country": "North Macedonia", "flag": "🇲🇰", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "İPEK MOBİLYA ALMANYA", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "KREABEL FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "LAMASAT ALJAMAL FURNİTURE - AKRAM SHİHAB", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "MİLANO MÖBEL BERLİN", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "MODERN FF TA FURNİTURE FACTORY", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "NABİ HOME DOOEL SARAJ SKOPYE", "country": "North Macedonia", "flag": "🇲🇰", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "BABA - NIGERIA", "country": "Nigeria", "flag": "🇳🇬", "currency": "USD", "lang": "en", "balance": 0}, {"name": "Inuwa Ben Kurahson - NIGERIA", "country": "Nigeria", "flag": "🇳🇬", "currency": "USD", "lang": "en", "balance": 0}, {"name": "NİSA MOB. İNŞ. İÇ VE DIŞ TİÇ.LTD. ŞTİ.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "PHENICIA FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ROSEGÜL MÖBEL", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "SDT MOBİLYA IC VE DIS TIC.SAN.LTD.ŞTİ.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ŞEVKİ GMBH İSVİÇRE", "country": "Switzerland", "flag": "🇨🇭", "currency": "EUR", "lang": "fr", "balance": 0}, {"name": "VENEZİA MAKEDONYA", "country": "North Macedonia", "flag": "🇲🇰", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "WOOD DOLE KANADA", "country": "Canada", "flag": "🇨🇦", "currency": "USD", "lang": "en", "balance": 0}, {"name": "YUVAM MOBİLYA ALMANYA KÖLN", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "LORENZO DANTE İNTERİOR/ NIGERİA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "LÜX DESING", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "YUSUF NIGERIA", "country": "Nigeria", "flag": "🇳🇬", "currency": "USD", "lang": "en", "balance": 0}, {"name": "İNMOBİ DIŞ TİCARET /İNEGÖL", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "AL MORSHEDY-MISIR", "country": "Egypt", "flag": "🇪🇬", "currency": "USD", "lang": "ar", "balance": 0}, {"name": "PRENSES MÖBEL -ESSEN", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "ALBİMO ALMANYA DUİSBURG", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "VİNHOTTİ / BÜKREŞ", "country": "Romania", "flag": "🇷🇴", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "BESER FURNİTURE CLUJ / ROMANYA", "country": "Romania", "flag": "🇷🇴", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "EVİM MOBİLYA ALMANYA", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "RALİCA -BULGARİSTAN", "country": "Bulgaria", "flag": "🇧🇬", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "SERDEM MOBİLYA ZURICH", "country": "Switzerland", "flag": "🇨🇭", "currency": "EUR", "lang": "fr", "balance": 0}, {"name": "ROTA MOBİLYA WİEN", "country": "Austria", "flag": "🇦🇹", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "AYDA MOBİLYA AVUSTURYA", "country": "Austria", "flag": "🇦🇹", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "STİLİX MOBİLYA AVUSTURYA", "country": "Austria", "flag": "🇦🇹", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "MODERN DESİGN FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ANSAR GROUP DIŞ TİC.LTD.ŞTİ.", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ROYAL COMFORT", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "AL ALAMİYA-ADNAN BAĞDATLI-IRAK", "country": "Iraq", "flag": "🇮🇶", "currency": "USD", "lang": "ar", "balance": 0}, {"name": "121-AL MAZAJ GENERAL TRADİNG CO-IRAK", "country": "Iraq", "flag": "🇮🇶", "currency": "USD", "lang": "ar", "balance": 0}, {"name": "ASHLEY HOME STORE GEORGİA TBİLİSİ", "country": "Georgia", "flag": "🇬🇪", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ATİYA HOME AVUSTURYA-VİYANA", "country": "Austria", "flag": "🇦🇹", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "BERKEL MOBİLYA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "CAPİTAL SOMALİ", "country": "Somalia", "flag": "🇸🇴", "currency": "USD", "lang": "en", "balance": 0}, {"name": "DEJİNİZ MOBILYA/ KOSAVA", "country": "Kosovo", "flag": "🇽🇰", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "EFE LİSAN-ALPEREN İHRACAT ALMANYA", "country": "Germany", "flag": "🇩🇪", "currency": "EUR", "lang": "de", "balance": 0}, {"name": "FATHALLAH FURNİTURE-WESAM ABU OSS-ZETA DIŞ TİCARET", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "HANE MOBEL", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ELİN COMPANY-AZ. GALLERY FURNİTURE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "İDEAL MÖBEL İSVİÇRE", "country": "Switzerland", "flag": "🇨🇭", "currency": "EUR", "lang": "fr", "balance": 0}, {"name": "KARSELEN MÖBEL", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "LAMASAT ALJAMAL FURNITURE CO.LTD", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "LTD GIO-21-GÜRCİSTAN", "country": "Georgia", "flag": "🇬🇪", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ERİNA MOBİLİE", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "MCGECİ ENTERPRİSES IRLANDA", "country": "Ireland", "flag": "🇮🇪", "currency": "EUR", "lang": "en", "balance": 0}, {"name": "MEUBLEYU", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "MOBİLİUM", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "MOS ALEKS FURNITURE STORE/ ERMENISTAN", "country": "Armenia", "flag": "🇦🇲", "currency": "USD", "lang": "en", "balance": 0}, {"name": "OTİS FURNITURE ABUJA -NIGERİA", "country": "Nigeria", "flag": "🇳🇬", "currency": "USD", "lang": "en", "balance": 0}, {"name": "POLO INTERİOR", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "SAHİN MEUBLES", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "TİBASİN MOBİLYA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "TOMA MOBİLYA GÜRCİSTAN BATUM", "country": "Georgia", "flag": "🇬🇪", "currency": "USD", "lang": "en", "balance": 0}, {"name": "4 SEASONS MOBİLYA", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}, {"name": "ZEYNEP İTHALAT- İHRACAT - SEMİR KERKÜKLÜ", "country": "Unknown", "flag": "🏳️", "currency": "USD", "lang": "en", "balance": 0}];

/* IMGS loaded from imgs.js */
const CBM_DATA={"TOKYO-SIDE": 0.017, "ROMA-SIDE": 0.017, "ATINA-SET-311": 1.85, "BEYZA-SET-311": 1.95, "DIVA-SET-311": 1.85, "EFES-SET-311": 1.85, "IST-SET-311": 1.85, "LION-SET-311": 1.95, "LUNA-SET-311": 1.85, "MIRAY-SET-311": 1.85, "NAPOLI-SET-311": 1.85, "OSAKA-SET-311": 1.85, "ROMA-SET-311": 1.85, "SIDE-SET-311": 1.85, "TOKYO-SET-311": 1.85, "VER-SET-311": 1.95, "ZENA-SET-311": 1.85, "ROMA-BED": 0.91, "ROMA-BED-160": 0.91, "ROMA-NIGHT": 0.045, "ROMA-DRESS": 0.13, "ROMA-WARD": 0.6, "ROMA-POUF": 0.05, "ROMA-BED-SET": 1.76, "ROMA-CONS": 0.15, "ROMA-TV": 0.12, "ROMA-TBL": 0.31, "ROMA-CHR": 0.41, "ROMA-COF": 0.08, "ROMA-DIN-SET": 1.92, "ROMA-3S": 1.15, "ROMA-2S": 1.15, "ROMA-BRG": 0.35, "ROMA-SF-SET": 3.0, "IST-BED": 0.91, "IST-BED-160": 0.91, "IST-NIGHT": 0.045, "IST-DRESS": 0.13, "IST-WARD": 0.7, "IST-POUF": 0.04, "IST-BED-SET": 1.86, "IST-CONS": 0.16, "IST-TV": 0.13, "IST-TBL": 0.29, "IST-CHR": 0.38, "IST-COF": 0.07, "IST-DIN-SET": 2.0, "IST-3S": 1.15, "IST-2S": 1.15, "IST-BRG": 0.35, "IST-CRN": 2.4, "IST-SF-SET": 3.0, "LION-3S": 1.25, "LION-2S": 1.25, "LION-BRG": 0.35, "LION-CRN": 2.65, "LION-SF-SET": 3.2, "VER-3S": 1.25, "VER-2S": 1.25, "VER-BRG": 0.35, "VER-SF-SET": 3.2, "MIRAY-BED": 0.76, "MIRAY-BED-160": 0.76, "MIRAY-NIGHT": 0.035, "MIRAY-DRESS": 0.13, "MIRAY-W4": 0.66, "MIRAY-W5": 0.66, "MIRAY-W6": 0.66, "MIRAY-CHEST": 0.1, "MIRAY-POUF": 0.04, "MIRAY-BED-SET": 1.67, "MIRAY-CONS": 0.16, "MIRAY-TV": 0.12, "MIRAY-TBL": 0.32, "MIRAY-CHR6": 0.4, "MIRAY-COF": 0.17, "MIRAY-DIN-SET": 0.86, "MIRAY-3S": 1.15, "MIRAY-2S": 1.15, "MIRAY-BRG": 0.35, "MIRAY-CRN": 2.4, "MIRAY-SF-SET": 3.0, "ZENA-BED": 0.95, "ZENA-BED-160": 0.95, "ZENA-NIGHT": 0.035, "ZENA-DRESS": 0.09, "ZENA-WARD": 0.83, "ZENA-POUF": 0.05, "ZENA-BED-SET": 1.97, "ZENA-CONS": 0.13, "ZENA-TV": 0.09, "ZENA-TBL": 0.22, "ZENA-CHR": 0.34, "ZENA-DIN-SET": 1.55, "ZENA-3S": 1.15, "ZENA-2S": 1.15, "ZENA-BRG": 0.35, "ZENA-SF-SET": 3.0, "BEYZA-BED": 0.7, "BEYZA-BED-160": 0.7, "BEYZA-NIGHT": 0.06, "BEYZA-DRESS": 0.1, "BEYZA-WARD": 0.53, "BEYZA-POUF": 0.04, "BEYZA-BED-SET": 1.42, "BEYZA-TBL": 0.25, "BEYZA-CHR": 0.35, "BEYZA-CONS": 0.13, "BEYZA-TV": 0.11, "BEYZA-COF": 0.17, "BEYZA-DIN-SET": 0.7, "BEYZA-3S": 1.15, "BEYZA-2S": 1.15, "BEYZA-SGL": 0.4, "BEYZA-SF-SET": 3.0, "DIVA-3S": 1.15, "DIVA-2S": 1.15, "DIVA-BRG": 0.35, "DIVA-SF-SET": 3.0, "LUNA-3S": 1.15, "LUNA-2S": 1.15, "LUNA-BRG": 0.35, "LUNA-SF-SET": 3.0, "SIDE-3S": 1.15, "SIDE-2S": 1.15, "SIDE-BRG": 0.35, "SIDE-SF-SET": 3.0, "EFES-3S": 1.15, "EFES-2S": 1.15, "EFES-BRG": 0.35, "EFES-SF-SET": 3.0, "NAPOLI-BED": 0.91, "NAPOLI-BED-160": 0.91, "NAPOLI-BED-SET": 1.76, "NAPOLI-NIGHT": 0.045, "NAPOLI-DRESS": 0.13, "NAPOLI-WARD": 0.6, "NAPOLI-CONS": 0.15, "NAPOLI-TV": 0.12, "NAPOLI-TBL": 0.31, "NAPOLI-CHR": 0.41, "NAPOLI-COF": 0.08, "NAPOLI-DIN-SET": 1.92, "NAPOLI-3S": 1.15, "NAPOLI-2S": 1.15, "NAPOLI-BRG": 0.35, "NAPOLI-SF-SET": 3.0, "NAPOLI-SET-221": 2.65, "NAPOLI-SET-321": 2.65, "NAPOLI-SET-331": 2.65, "ATINA-3S": 1.15, "ATINA-2S": 1.15, "ATINA-BRG": 0.35, "ATINA-SF-SET": 3.0, "ATINA-SET-331": 2.65, "ATINA-SET-321": 2.65, "ATINA-SET-221": 2.65, "ATINA-BED": 0.91, "ATINA-BED-160": 0.91, "ATINA-NIGHT": 0.045, "ATINA-DRESS": 0.13, "ATINA-WARD": 0.6, "ATINA-BED-SET": 1.76, "ATINA-CONS": 0.15, "ATINA-TV": 0.12, "ATINA-TBL": 0.31, "ATINA-CHR": 0.41, "ATINA-COF": 0.08, "ATINA-DIN-SET": 1.92, "ROMA-SET-331": 2.65, "ROMA-SET-321": 2.65, "ROMA-SET-221": 2.65, "IST-SET-331": 2.65, "IST-SET-321": 2.65, "IST-SET-221": 2.65, "LION-SET-331": 2.85, "LION-SET-321": 2.85, "LION-SET-221": 2.85, "MIRAY-SET-331": 2.65, "MIRAY-SET-321": 2.65, "MIRAY-SET-221": 2.65, "VER-SET-331": 2.85, "VER-SET-321": 2.85, "VER-SET-221": 2.85, "ZENA-SET-331": 2.65, "ZENA-SET-321": 2.65, "ZENA-SET-221": 2.65, "DIVA-SET-331": 2.65, "DIVA-SET-321": 2.65, "DIVA-SET-221": 2.65, "LUNA-SET-331": 2.65, "LUNA-SET-321": 2.65, "LUNA-SET-221": 2.65, "BEYZA-SET-331": 2.65, "BEYZA-SET-321": 2.65, "BEYZA-SET-221": 2.65, "SIDE-SET-331": 2.65, "SIDE-SET-321": 2.65, "SIDE-SET-221": 2.65, "EFES-SET-331": 2.65, "EFES-SET-321": 2.65, "EFES-SET-221": 2.65, "VER-SEHPA": 0.15, 'ROMA-CHEST':0.10,'ROMA-BENCH':0.08,'IST-CHEST':0.10,'IST-BENCH':0.08,'ZENA-CHEST':0.10,'ZENA-BENCH':0.08,'MIRAY-BENCH':0.08,'NAPOLI-CHEST':0.10,'NAPOLI-BENCH':0.08,'ATINA-CHEST':0.10,'ATINA-BENCH':0.08,'BEYZA-CHEST':0.10,'BEYZA-BENCH':0.08,'NAPOLI-POUF':0.045,'ATINA-POUF':0.045, "TOKYO-BED": 0.91, "TOKYO-BED-160": 0.91, "TOKYO-NIGHT": 0.045, "TOKYO-DRESS": 0.13, "TOKYO-WARD": 0.6, "TOKYO-POUF": 0.05, "TOKYO-BED-SET": 1.76, "TOKYO-CONS": 0.15, "TOKYO-TV": 0.12, "TOKYO-TBL": 0.31, "TOKYO-CHR": 0.41, "TOKYO-COF": 0.08, "TOKYO-DIN-SET": 1.92, "TOKYO-3S": 1.15, "TOKYO-2S": 1.15, "TOKYO-BRG": 0.35, "TOKYO-SF-SET": 3.0, "TOKYO-SET-331": 2.65, "TOKYO-SET-321": 2.65, "TOKYO-SET-221": 2.65, "TOKYO-CHEST": 0.10, "TOKYO-BENCH": 0.08, "OSAKA-3S": 1.15, "OSAKA-2S": 1.15, "OSAKA-BRG": 0.35, "OSAKA-SF-SET": 3.0, "OSAKA-SET-331": 2.65, "OSAKA-SET-321": 2.65, "OSAKA-SET-221": 2.65};

// ============================================================
// CATALOG DATA
// ============================================================
/* CATALOG loaded from catalog.js */

// ============================================================
// STATE
// ============================================================
let currency = 'EUR';
let orderItems = []; // {id,name,listPrice,unitPrice,qty,cbm,bundled}
let loadedFxLock = null; // {eurTry, usdTry, lockedAt} - set when a saved proforma's locked FX rate is loaded

function initTheme() {
  const saved = localStorage.getItem('morello_theme') || 'light';
  applyTheme(saved);
}
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle-btn');
  if(btn) btn.textContent = theme==='dark' ? '☀️' : '🌙';
  const menuIcon = document.getElementById('theme-menu-icon');
  if(menuIcon) menuIcon.textContent = theme==='dark' ? '☀️' : '🌙';
  localStorage.setItem('morello_theme', theme);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}


const NOTE_TEMPLATES = [
  'Antrasit kumaş', 'Ekru kumaş', 'Bej kumaş',
  'Feza kumaş', 'Bornova kumaş', 'Rüya kumaş',
  'Ahşap ayak', 'Plastik ayak', 'Kare puf',
  'Bazalı', '180x200', 'Özel renk'
];

// ============================================================
// PI NUMBER
// ============================================================
function getNextPI() {
  const year = new Date().getFullYear();
  const key = 'morello_pi_counter_' + year;
  const n = parseInt(localStorage.getItem(key)||'0') + 1;
  localStorage.setItem(key, n);
  return 'PI-' + year + '-' + String(n).padStart(3,'0');
}
function peekNextPI() {
  const year = new Date().getFullYear();
  const key = 'morello_pi_counter_' + year;
  return 'PI-' + year + '-' + String(parseInt(localStorage.getItem(key)||'0')+1).padStart(3,'0');
}

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('pfDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('piNumber').value = getNextPI();
  fillBank('eur');
  buildCatalog();
  renderCustomers();
  renderHistory();
  fetchLiveRates();
  // Apply saved UI language
  uiLang = localStorage.getItem('morello_ui_lang') || 'en';
  document.querySelectorAll('.lang-ui-btn').forEach(b=>b.classList.toggle('active',b.dataset.lang===uiLang));
  if(uiLang==='tr') applyUILang();
  // Load price edits
  loadPriceEdits();
  // Load saved invoice defaults (term, payment, lead time, validity, lang, currency)
  loadInvoiceDefaults();
  // Logo preview
  updateLogoPreview();
  loadShipDraft();
  initTheme();
  applyCurrencyAccent(currency);
  applyCatView();
  initResizer();
  setTimeout(renderActivityFeed, 800);
  // Auth check
  checkSession();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(function(){});
});



// ============================================================
// INVOICE DEFAULTS (persist term/payment/lead/validity/lang/currency)
// Cloud (Supabase user_settings) + localStorage fallback
// ============================================================
const INVOICE_DEFAULT_FIELDS = ['pfLang','pfPriceTerm','pfPayment','pfLeadTime','pfValidity'];

function collectInvoiceDefaults() {
  const d = {};
  INVOICE_DEFAULT_FIELDS.forEach(function(id){
    const el = document.getElementById(id);
    if(el) d[id] = el.value;
  });
  d.currency = currency;
  return d;
}

async function saveInvoiceDefaults() {
  const d = collectInvoiceDefaults();
  // Always cache locally for instant load / offline
  try { localStorage.setItem('morello_invoice_defaults', JSON.stringify(d)); } catch(e) {}
  // Persist to cloud when logged in
  if(currentUserId) {
    try {
      const payload = { user_id: currentUserId, key: 'invoice_defaults', value: d };
      // upsert: delete-then-insert keyed by user_id+key
      await supaFetch('/rest/v1/user_settings?user_id=eq.'+currentUserId+'&key=eq.invoice_defaults', 'DELETE').catch(function(){});
      await supaFetch('/rest/v1/user_settings', 'POST', payload);
    } catch(e) { console.warn('cloud save invoice defaults failed', e); }
  }
}

function applyInvoiceDefaults(d) {
  if(!d) return;
  INVOICE_DEFAULT_FIELDS.forEach(function(id){
    const el = document.getElementById(id);
    if(el && d[id] !== undefined && d[id] !== '') el.value = d[id];
  });
  if(d.currency && d.currency !== currency) {
    setCurrency(d.currency);
    const cs = document.getElementById('pfCurrency');
    if(cs) cs.value = d.currency;
  }
}

async function loadInvoiceDefaults() {
  // 1) instant from localStorage
  let local = {};
  try { local = JSON.parse(localStorage.getItem('morello_invoice_defaults') || '{}'); } catch(e) {}
  applyInvoiceDefaults(local);
  // 2) authoritative from cloud (overrides if present)
  if(currentUserId) {
    try {
      const rows = await supaFetch('/rest/v1/user_settings?user_id=eq.'+currentUserId+'&key=eq.invoice_defaults&select=value&limit=1');
      if(Array.isArray(rows) && rows.length && rows[0].value) {
        applyInvoiceDefaults(rows[0].value);
        try { localStorage.setItem('morello_invoice_defaults', JSON.stringify(rows[0].value)); } catch(e) {}
      }
    } catch(e) { console.warn('cloud load invoice defaults failed', e); }
  }
  // Bind change listeners once
  INVOICE_DEFAULT_FIELDS.forEach(function(id){
    const el = document.getElementById(id);
    if(el && !el._defBound) { el._defBound = true; el.addEventListener('change', saveInvoiceDefaults); }
  });
}

// ============================================================
// CUSTOMER DETAIL
// ============================================================
function showCustDetail(companyName) {
  const hist = getHistory();
  hist.forEach(function(h,i){ h._ri=i; });
  // Match history entries for this company
  const custHist = hist.filter(h => {
    if(h.trashed) return false;
    const buyer = (h.buyer||'').toLowerCase();
    const name = (companyName||'').toLowerCase();
    return buyer.includes(name.slice(0,10)) || name.includes(buyer.slice(0,10));
  });

  // Stats
  const totalVal = custHist.reduce(function(s,h){ return s + parseFloat((h.total||'0').replace(/[^0-9.]/g,'')||0); }, 0);
  const cur = custHist[0]?.currency || 'EUR';
  const sym = cur==='TRY'?'₺':cur==='EUR'?'€':'$';
  const avgVal = custHist.length ? totalVal/custHist.length : 0;
  const sent = custHist.filter(h=>['Sent','Confirmed','Production','Shipped'].includes(h.status)).length;
  const lastDate = custHist[0]?.date || '—';

  // Header
  document.getElementById('cdm-name').textContent = companyName;
  document.getElementById('cdm-meta').textContent = custHist.length + ' proforma · Son: ' + lastDate;

  // Stats boxes
  document.getElementById('cdm-stats').innerHTML =
    '<div class="cdm-stat"><div class="cdm-stat-lbl">Toplam Ciro</div><div class="cdm-stat-val">'+sym+totalVal.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div></div>' +
    '<div class="cdm-stat"><div class="cdm-stat-lbl">Proforma</div><div class="cdm-stat-val">'+custHist.length+'</div></div>' +
    '<div class="cdm-stat"><div class="cdm-stat-lbl">Ort. Sipariş</div><div class="cdm-stat-val">'+sym+avgVal.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div></div>' +
    '<div class="cdm-stat"><div class="cdm-stat-lbl">Gönderilen</div><div class="cdm-stat-val">'+sent+'</div></div>';

  // History list
  const stClass = {'Draft':'st-draft','Sent':'st-sent','Confirmed':'st-confirmed','Production':'st-production','Shipped':'st-shipped'};
  if(!custHist.length) {
    document.getElementById('cdm-history').innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);font-size:12px;">Bu firma için proforma kaydı yok</div>';
  } else {
    document.getElementById('cdm-history').innerHTML = custHist.map(function(h,i){
      const realIdx = h._ri;
      const sc = stClass[h.status||'Draft'] || 'st-draft';
      return '<div class="cdm-hist-row" onclick="loadHistory('+realIdx+');closeCustDetail();showTab(\'order\')">' +
        '<span class="cdm-pi" '+(h.fx&&h.currency!=='TRY'?'title="Kayıt anındaki kur: 1'+h.currency+'='+(h.currency==='USD'?h.fx.usdTry:h.fx.eurTry).toFixed(2)+'₺"':'')+'>'+h.pi+'</span>' +
        '<span class="cdm-date">'+h.date+'</span>' +
        '<button class="status-badge '+sc+'" onclick="event.stopPropagation();cycleStatus('+realIdx+',event)" style="font-size:9px;">'+( h.status||'Draft')+'</button>' +
        ((function(){var c=recalcHistCBM(h);return c&&c!='0.00'?'<span style="font-size:10px;color:var(--muted);">'+c+' m³</span>':'';})()) +
        '<span class="cdm-total">'+h.total+'</span>' +
        '<button class="status-badge" title="Tekrar Sipariş" style="font-size:9px;" onclick="event.stopPropagation();reorderFromHistory('+realIdx+');closeCustDetail();">🔁</button>' +
        '</div>';
    }).join('');
  }

  document.getElementById('cust-detail-overlay').classList.add('open');
}

function closeCustDetail() {
  document.getElementById('cust-detail-overlay').classList.remove('open');
}

// ============================================================
// TOAST
// ============================================================
// ============================================================
// AI SIPARIS IMPORT
// ============================================================
let importParsedItems = [];
let importImageB64 = null;

function showImport() {
  const ov = document.getElementById('import-overlay');
  ov.style.display = 'flex';
  document.getElementById('import-text').value = '';
  document.getElementById('import-preview').style.display = 'none';
  document.getElementById('import-loading').style.display = 'none';
  importImageB64 = null;
  importParsedItems = [];
  const drop = document.getElementById('import-drop');
  drop.querySelector('.drop-icon').textContent = '📋';
  drop.querySelector('p').textContent = 'Ekran görüntüsü bırak veya tıkla';
}

function closeImport() {
  document.getElementById('import-overlay').style.display = 'none';
  stopVoiceImport();
}

// ============================================================
// VOICE IMPORT (Web Speech API - Turkish, on-device transcription)
// ============================================================
let voiceRecognition = null;
let voiceListening = false;

function toggleVoiceImport() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('Tarayıcın sesli girişi desteklemiyor (Chrome kullan)');
    return;
  }
  if (voiceListening) { stopVoiceImport(); return; }

  voiceRecognition = new SR();
  voiceRecognition.lang = 'tr-TR';
  voiceRecognition.continuous = true;
  voiceRecognition.interimResults = true;

  const icon = document.getElementById('voice-import-icon');
  const label = document.getElementById('voice-import-label');
  const btn = document.getElementById('voice-import-btn');
  const ta = document.getElementById('import-text');
  const baseText = ta.value ? ta.value.replace(/\s*$/, '\n') : '';

  voiceRecognition.onstart = function () {
    voiceListening = true;
    if (icon) icon.textContent = '🔴';
    if (label) label.textContent = 'Dinliyorum... (durdurmak için tıkla)';
    if (btn) btn.style.borderColor = '#EF4444';
  };

  voiceRecognition.onresult = function (e) {
    let finalText = '';
    let interimText = '';
    for (let i = 0; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
      else interimText += e.results[i][0].transcript;
    }
    ta.value = baseText + finalText + interimText;
  };

  voiceRecognition.onerror = function (e) {
    if (e.error !== 'no-speech') showToast('Sesli giriş hatası: ' + e.error);
  };

  voiceRecognition.onend = function () {
    voiceListening = false;
    if (icon) icon.textContent = '🎤';
    if (label) label.textContent = 'Sesli Sipariş (TR)';
    if (btn) btn.style.borderColor = '';
  };

  voiceRecognition.start();
}

function stopVoiceImport() {
  if (voiceRecognition && voiceListening) {
    try { voiceRecognition.stop(); } catch (e) {}
  }
}

function handleImportDrop(e) {
  e.preventDefault();
  document.getElementById('import-drop').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if(file) processImportFile(file);
}

function handleImportFile(e) {
  const file = e.target.files[0];
  if(file) processImportFile(file);
}

function processImportFile(file) {
  const name = (file.name||'').toLowerCase();
  const isSheet = /\.(xlsx|xls|csv)$/.test(name);

  if(isSheet) {
    // Excel/CSV: parse client-side with SheetJS, dump as text into the text area,
    // then the existing AI parse flow handles product matching.
    if(typeof XLSX === 'undefined') { showToast('Excel kütüphanesi yüklenemedi — sayfayı yenile'); return; }
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        let text = '';
        wb.SheetNames.forEach(function(sn){
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, blankrows: false });
          if(!rows.length) return;
          if(wb.SheetNames.length > 1) text += '--- ' + sn + ' ---\n';
          rows.forEach(function(r){
            const line = (r||[]).map(function(cell){ return cell===undefined||cell===null?'':String(cell).trim(); }).join('\t').trim();
            if(line) text += line + '\n';
          });
        });
        if(!text.trim()) { showToast('Excel dosyası boş görünüyor'); return; }
        // Cap extremely large sheets to keep the AI prompt sane
        if(text.length > 12000) text = text.slice(0, 12000) + '\n… (kısaltıldı)';
        document.getElementById('import-text').value = text;
        importImageB64 = null;
        const drop = document.getElementById('import-drop');
        drop.querySelector('.drop-icon').textContent = '📊';
        drop.querySelector('p').innerHTML = '<strong>' + file.name + '</strong> okundu — içerik metin kutusuna aktarıldı';
        showToast('📊 Excel okundu — "AI ile Parse Et" butonuna bas');
      } catch(err) {
        console.error('xlsx parse fail', err);
        showToast('Excel okunamadı: ' + (err.message||'bilinmeyen hata').slice(0,60));
      }
    };
    reader.readAsArrayBuffer(file);
    return;
  }

  // Images / PDF: existing behavior (sent to AI as image)
  const reader = new FileReader();
  reader.onload = function(e) {
    importImageB64 = e.target.result.split(',')[1];
    const mimeType = file.type || 'image/png';
    importImageB64 = { data: importImageB64, type: mimeType };
    const drop = document.getElementById('import-drop');
    drop.querySelector('.drop-icon').textContent = '✅';
    drop.querySelector('p').innerHTML = '<strong>' + file.name + '</strong> yüklendi';
    showToast('Görsel yüklendi — "AI ile Parse Et" butonuna bas');
  };
  reader.readAsDataURL(file);
}

async function runImportParse() {
  const text = document.getElementById('import-text').value.trim();
  if(!text && !importImageB64) { showToast('Önce metin veya görsel ekle'); return; }

  document.getElementById('import-loading').style.display = 'block';
  document.getElementById('import-preview').style.display = 'none';

  const loadingMsgs = ['Görsel okunuyor...', 'Ürünler eşleştiriliyor...', 'Neredeyse bitti...'];
  let msgIdx = 0;
  const loadingEl = document.getElementById('import-loading');
  const loadingTxt = loadingEl ? loadingEl.querySelector('p') : null;
  const msgTimer = setInterval(function() {
    msgIdx = (msgIdx+1) % loadingMsgs.length;
    if(loadingTxt) loadingTxt.textContent = loadingMsgs[msgIdx];
  }, 5000);

  const catalogItems = [];
  Object.entries(CATALOG).forEach(function([cat, catData]) {
    Object.entries(catData.series).forEach(function([sName, sData]) {
      sData.items.forEach(function(item) { catalogItems.push({id:item.id, name:item.name}); });
    });
  });

  const catalogList = catalogItems.map(function(i){ return i.id+': '+i.name; }).join('\n');
  const systemPrompt = 'Sen Morello Mobilya siparis parse asistanisin. Listedeki her urunu katalogdaki urunle eslestir.\n\n' +
    'KATALOG:\n' + catalogList + '\n\n' +
    'KURALLAR:\n' +
    'GARDOLAP/DOLAP/GARDROBE -> WARD, SIFONYER -> DRESS, KOMODIN -> NIGHT\n' +
    'SEHPA -> COF, SANDALYE/CHAIR -> CHR, KONSOL -> CONS\n' +
    'IKILI/2LI/TWO SEATER -> 2S, TEKLI/BERGERE/BERJER -> BRG, UCLU/3LU/THREE SEATER -> 3S\n' +
    'KOLTUK/KOLTUK TAKIMI/SOFA SET -> sofa serisi\n\n' +
    'KARYOLA / BEDSTEAD KURALLARI (onemli, dikkatli uygula):\n' +
    '- "[SERI] karyola 160x200" veya "[SERI] bedstead 160x200" veya "[SERI] karyola 160" -> [SERI]-BED-160\n' +
    '- "[SERI] karyola 180x200" veya "[SERI] bedstead 180x200" veya "[SERI] karyola 180" -> [SERI]-BED\n' +
    '- "[SERI] karyola" / "[SERI] bedstead" (boyut SOYLENMEDEN) -> [SERI]-BED (180x200 varsayilan)\n' +
    '- "[SERI] yatak odasi" / "[SERI] yatak odasi seti" / "[SERI] yatak odasi takimi" / "[SERI] bedroom" / "[SERI] bedroom set" -> [SERI]-BED-SET (tam set: karyola+gardolap+2 komodin+sifonyer). "Yatak odasi" kelimesi gectiginde ve karyola/komodin/gardolap gibi TEK bir parca acikca belirtilmediyse, DAIMA SET olarak algila.\n' +
    '- Boyut yazimi farkli sekillerde gelebilir: "160x200", "160\u00d7200", "160 x 200", "160 carpi 200", "160cm" -> hepsi ayni, 160 olarak algila\n' +
    '- Ses tanimadan gelen metinde sayilar bazen yazi ile de gelebilir (orn: "yuz altmis carpi iki yuz" = 160x200) -> sayiya cevirip ayni mantikla esle\n\n' +
    'TESHIR = teşhir/showroom (Son Alici olarak yaz)\n\n' +
    'CIKTI: Sadece JSON array, baska hicbir sey yazma:\n' +
    '[{"product_id":"ROMA-COF","qty":1,"end_customer":"Valentin Todorov","note":""}]';

  const userContent = [];
  if(importImageB64) {
    const isPdf = importImageB64.type === 'application/pdf';
    if(isPdf) {
      userContent.push({type:'document', source:{type:'base64', media_type:'application/pdf', data:importImageB64.data}});
    } else {
      userContent.push({type:'image', source:{type:'base64', media_type:importImageB64.type, data:importImageB64.data}});
    }
    userContent.push({type:'text', text: text || 'Bu siparis listesini parse et. Her satirdaki urunu katalogtaki urunle eslestir.'});
  } else {
    userContent.push({type:'text', text:text});
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(function(){ controller.abort(); }, 90000);

    const response = await fetch('https://morello-ai-proxy.brsclk16.workers.dev', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      signal: controller.signal,
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1500,
        system: systemPrompt,
        messages: [{role:'user', content:userContent}]
      })
    });

    clearTimeout(timeoutId);
    const data = await response.json();

    if(data.error) {
      showToast('API hatasi: ' + (data.error.message || JSON.stringify(data.error)));
      console.error('API error:', data);
    } else {
      const raw = data.content && data.content[0] ? data.content[0].text : '[]';
      console.log('AI raw response:', raw);
      let parsed = [];
      try {
        const match = raw.match(/\[.*\]/s);
        if(match) parsed = JSON.parse(match[0]);
      } catch(e) { console.error('JSON parse error:', e, raw); }
      importParsedItems = parsed;
      showImportPreview(parsed);
    }

  } catch(err) {
    if(err.name === 'AbortError') {
      showToast('Zaman asimi (90sn) - tekrar dene');
    } else {
      showToast('Baglanti hatasi: ' + err.message);
      console.error(err);
    }
  }

  clearInterval(msgTimer);
  if(loadingTxt) loadingTxt.textContent = 'AI analiz ediyor...';
  document.getElementById('import-loading').style.display = 'none';
}

function showImportPreview(items) {
  const preview = document.getElementById('import-preview');
  const rows = document.getElementById('import-preview-rows');
  const count = document.getElementById('import-preview-count');
  
  if(!items || !items.length) {
    rows.innerHTML = '<div style="padding:12px;text-align:center;color:var(--muted);font-size:11px;">Hic urun bulunamadi.</div>';
    preview.style.display = 'block';
    count.textContent = '0 urun';
    return;
  }
  
  rows.innerHTML = items.map(function(item) {
    const catalogItem = findItem(item.product_id);
    const found = !!catalogItem;
    const name = catalogItem ? catalogItem.name : (item.product_id + ' - bulunamadi');
    const endCust = item.end_customer || '';
    return '<div class="import-preview-row">' +
      '<div><span style="font-size:10px;">' + (found?'✅':'⚠️') + '</span> ' + name +
      (item.note ? ' <span style="color:var(--muted);font-size:9px;">(' + item.note + ')</span>' : '') + '</div>' +
      '<div style="font-size:10px;color:#5B21B6;">' + (endCust||'—') + '</div>' +
      '<div style="font-weight:700;text-align:center;">' + (item.qty||1) + '</div>' +
      '</div>';
  }).join('');
  
  count.textContent = items.length + ' urun bulundu';
  preview.style.display = 'block';
}

function applyImport() {
  if(!importParsedItems || !importParsedItems.length) return;
  let added = 0, skipped = 0;
  // Consolidate duplicate AI-parsed lines: same product + same end customer + same note => sum qty into one line
  const merged = {};
  const mergedOrder = [];
  importParsedItems.forEach(function(item) {
    if(!item || !item.product_id) return;
    const key = item.product_id + '||' + (item.end_customer||'') + '||' + (item.note||'');
    if(merged[key]) {
      merged[key].qty += (parseInt(item.qty) || 1);
    } else {
      const copy = { product_id: item.product_id, qty: (parseInt(item.qty) || 1), end_customer: item.end_customer || '', note: item.note || '' };
      merged[key] = copy;
      mergedOrder.push(copy);
    }
  });
  mergedOrder.forEach(function(item) {
    const catalogItem = findItem(item.product_id);
    if(!catalogItem) { skipped++; return; }
    const lp = getP(catalogItem);
    if(!lp) { skipped++; return; }
    const cbm = CBM_DATA[item.product_id] || 0;
    const qty = parseInt(item.qty) || 1;
    orderItems.push({
      id: item.product_id, name: catalogItem.name,
      listPrice: lp, unitPrice: lp, qty: qty,
      cbm: cbm, bundled: catalogItem.bundled || false,
      note: item.note || '', endCustomer: item.end_customer || ''
    });
    added++;
  });
  renderOrder(); updateTotals(); closeImport(); showTab('order');
  showToast('✓ ' + added + ' urun eklendi' + (skipped ? ', ' + skipped + ' atlaindi' : ''));
}


function printBoth() { window.print(); setTimeout(()=>{ closePrint(); showIrsaliye(); setTimeout(()=>window.print(),800); },500); }




function renderArchive() {
  const search = (document.getElementById('arch-search')?.value||'').toLowerCase();
  const yearF  = document.getElementById('arch-year')?.value||'all';
  const curF   = document.getElementById('arch-cur')?.value||'all';

  let hist = getHistory();
  hist.forEach(function(h,i){ h._ri=i; });
  if(search) hist = hist.filter(h => (h.pi||'').toLowerCase().includes(search)||(h.buyer||'').toLowerCase().includes(search));
  if(yearF!=='all') hist = hist.filter(h => (h.pi||'').includes(yearF)||(h.date||'').includes(yearF));
  if(curF!=='all') hist = hist.filter(h => (h.currency||'')=== curF);

  // Sort by PI number descending
  hist = hist.sort(function(a,b){ return (b.pi||'').localeCompare(a.pi||''); });

  const allHist = getHistory();
  const tbody = document.getElementById('arch-tbody');
  const summary = document.getElementById('arch-summary');
  if(!tbody) return;

  // Summary
  const totalCiro = hist.reduce(function(s,h){ return s+parseFloat((h.total||'0').replace(/[^0-9.]/g,'')||0); },0);
  const mainCur = hist[0]?.currency||'EUR';
  const sym = mainCur==='TRY'?'₺':mainCur==='EUR'?'€':'$';
  summary.innerHTML =
    '<div class="arch-sum-item"><div class="arch-sum-lbl">Toplam Proforma</div><div class="arch-sum-val">'+hist.length+'</div></div>'+
    '<div class="arch-sum-item"><div class="arch-sum-lbl">Toplam Ciro</div><div class="arch-sum-val">'+sym+totalCiro.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div></div>'+
    '<div class="arch-sum-item"><div class="arch-sum-lbl">Benzersiz Müşteri</div><div class="arch-sum-val">'+new Set(hist.map(function(h){return h.buyer;})).size+'</div></div>'+
    '<div class="arch-sum-item"><div class="arch-sum-lbl">Ort. Sipariş</div><div class="arch-sum-val">'+(hist.length?sym+(totalCiro/hist.length).toLocaleString('tr-TR',{maximumFractionDigits:0}):'—')+'</div></div>';

  if(!hist.length) {
    tbody.innerHTML='<tr><td colspan="7" style="padding:20px;text-align:center;color:var(--muted);">Kayıt bulunamadı</td></tr>';
    return;
  }

  const stClass={'Draft':'st-draft','Sent':'st-sent','Confirmed':'st-confirmed','Production':'st-production','Shipped':'st-shipped'};
  tbody.innerHTML = hist.map(function(h){
    const realIdx = h._ri;
    const sc = stClass[h.status||'Draft']||'st-draft';
    return '<tr onclick="loadHistory('+realIdx+');showTab(\'order\')">' +
      '<td class="arch-pi">'+h.pi+'</td>'+
      '<td class="arch-firm">'+(h.buyer||'—')+'</td>'+
      '<td style="color:var(--muted);font-size:10px;">'+(h.date||'—')+'</td>'+
      '<td><button class="status-badge '+sc+'" onclick="event.stopPropagation();cycleStatus('+realIdx+',event)" style="font-size:9px;">'+(h.status||'Draft')+'</button></td>'+
      '<td style="text-align:right;color:var(--muted);font-size:10px;">'+((function(){var c=recalcHistCBM(h);return c&&c!='0.00'?c+' m³':'—';})())+'</td>'+
      '<td class="arch-total">'+(h.total||'—')+'</td>'+
      '<td style="text-align:center;"><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();loadHistory('+realIdx+');showPrint()" style="font-size:9px;padding:2px 6px;">PDF</button></td>'+
      '</tr>';
  }).join('');
}

async function autoUpdateFX() {
  const lastUpdate = localStorage.getItem('morello_fx_last_update');
  const now = Date.now();
  // Update if more than 6 hours old
  if(lastUpdate && (now - parseInt(lastUpdate)) < 6*60*60*1000) {
    const savedEur = localStorage.getItem('morello_fx_eur');
    const savedUsd = localStorage.getItem('morello_fx_usd');
    if(savedEur && savedUsd) {
      const eurEl = document.getElementById('fx-eur-try');
      const usdEl = document.getElementById('fx-usd-try');
      if(eurEl) eurEl.value = savedEur;
      if(usdEl) usdEl.value = savedUsd;
      calcFX();
      return;
    }
  }
  // Fetch fresh rates
  try {
    const r = await fetch('https://api.exchangerate-api.com/v4/latest/EUR');
    const data = await r.json();
    const tryRate = data.rates['TRY'];
    const usdRate = data.rates['USD'];
    if(tryRate) {
      const eurTry = tryRate.toFixed(2);
      const usdTry = (tryRate/usdRate).toFixed(2);
      const eurEl = document.getElementById('fx-eur-try');
      const usdEl = document.getElementById('fx-usd-try');
      if(eurEl) eurEl.value = eurTry;
      if(usdEl) usdEl.value = usdTry;
      localStorage.setItem('morello_fx_eur', eurTry);
      localStorage.setItem('morello_fx_usd', usdTry);
      localStorage.setItem('morello_fx_last_update', String(now));
      calcFX();
    }
  } catch(e) {
    // Silent fail - use stored values
    const savedEur = localStorage.getItem('morello_fx_eur');
    const savedUsd = localStorage.getItem('morello_fx_usd');
    if(savedEur) { const el=document.getElementById('fx-eur-try'); if(el) el.value=savedEur; }
    if(savedUsd) { const el=document.getElementById('fx-usd-try'); if(el) el.value=savedUsd; }
    calcFX();
  }
}

function autoFillGtip() {
  if(!orderItems.length) return;
  // Detect dominant category
  const sofaCount = orderItems.filter(function(i){ return isSofaItem(i.id); }).length;
  const bedroomCount = orderItems.filter(function(i){ return i.id.includes('-BED')||i.id.includes('-WARD')||i.id.includes('-NIGHT')||i.id.includes('-DRESS'); }).length;
  const diningCount = orderItems.filter(function(i){ return i.id.includes('-TBL')||i.id.includes('-CONS')||i.id.includes('-TV'); }).length;
  
  let gtip = '9403.60';
  if(sofaCount >= bedroomCount && sofaCount >= diningCount) gtip = '9401.61';
  else if(bedroomCount >= diningCount) gtip = '9403.50';
  
  const el = document.getElementById('ship-gtip');
  if(el && !el.value) { el.value = gtip; el.classList.add('filled'); }
}

function showToast(msg, dur) {
  dur = dur || 2800;
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._to);
  t._to = setTimeout(function(){ t.classList.remove('show'); }, dur);
}

// ============================================================
// CUSTOM PRODUCTS (localStorage)
// ============================================================
function getCustomProducts() {
  try { return JSON.parse(localStorage.getItem('morello_custom_products')||'[]'); } catch(e){ return []; }
}
function saveCustomProducts(arr) {
  localStorage.setItem('morello_custom_products', JSON.stringify(arr));
}
function addCustomProduct() {
  const series = document.getElementById('ce-series')?.value.trim().toUpperCase();
  const name = document.getElementById('ce-name')?.value.trim();
  const cat = document.getElementById('ce-category')?.value;
  const eur = parseFloat(document.getElementById('ce-eur')?.value)||null;
  const usd = parseFloat(document.getElementById('ce-usd')?.value)||null;
  const tl = parseFloat(document.getElementById('ce-tl')?.value)||null;
  const cbm = parseFloat(document.getElementById('ce-cbm')?.value)||0;
  const bundled = document.getElementById('ce-bundled')?.value==='true';
  if(!series||!name) { showToast('Seri adı ve ürün adı zorunludur'); return; }
  const id = 'CUSTOM-'+series+'-'+Date.now();
  const prod = {id, series, name, category:cat, eur, usd, tl, cbm, bundled};
  const all = getCustomProducts();
  all.push(prod);
  saveCustomProducts(all);
  ['ce-series','ce-name','ce-eur','ce-usd','ce-tl','ce-cbm'].forEach(function(cid){
    const el=document.getElementById(cid); if(el) el.value='';
  });
  saveProductToCloud(prod);
  renderCustomProducts();
  buildCatalog();
  showToast('✓ Eklendi: '+name);
}
function deleteCustomProduct(id) {
  if(!confirm('Bu ürünü sil?')) return;
  deleteProductFromCloud(id);
  const all=getCustomProducts().filter(function(p){return p.id!==id;});
  saveCustomProducts(all);
  renderCustomProducts();
  buildCatalog();
  showToast('Silindi');
}
function clearCustomProducts() {
  if(!confirm('Tüm özel ürünler silinsin mi?')) return;
  saveCustomProducts([]);
  renderCustomProducts();
  buildCatalog();
  showToast('Özel ürünler temizlendi');
}
function renderCustomProducts() {
  const list=document.getElementById('customProdList');
  if(!list) return;
  const all=getCustomProducts();
  if(!all.length){ list.innerHTML='<div class="empty-cust"><span class="ei">➕</span>Henüz özel ürün eklenmedi.</div>'; return; }
  list.innerHTML='';
  const wrap=document.createElement('div'); wrap.className='custom-product-list';
  all.forEach(function(p){
    const row=document.createElement('div'); row.className='custom-prod-row';
    const sym=currency==='EUR'?'€':currency==='USD'?'$':'₺';
    const price=currency==='EUR'?(p.eur||p.usd||p.tl):currency==='USD'?(p.usd||p.eur||p.tl):(p.tl||p.eur||p.usd);
    const icon = p.category==='Bedroom'?'🛏':p.category==='Sofa Set'?'🛋':'🍽';
    const iconDiv = document.createElement('div');
    iconDiv.style.cssText='width:28px;height:22px;background:var(--surface2);border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:12px;';
    iconDiv.textContent=icon;
    const infoDiv = document.createElement('div');
    infoDiv.className='cprod-info'; infoDiv.style.cssText='flex:1;min-width:0;';
    infoDiv.innerHTML='<div class="cprod-name">'+p.name+'</div><div style="font-size:9.5px;color:var(--muted);">'+p.series+' · '+p.category+'</div>';
    const priceSpan = document.createElement('span');
    priceSpan.className='cprod-price'; priceSpan.textContent=price?sym+price:'—';
    const delBtn = document.createElement('button');
    delBtn.className='cprod-del'; delBtn.textContent='×';
    delBtn.onclick=function(){deleteCustomProduct(p.id);};
    row.appendChild(iconDiv); row.appendChild(infoDiv); row.appendChild(priceSpan); row.appendChild(delBtn);
    wrap.appendChild(row);
  });
  list.appendChild(wrap);
}

// ============================================================
// STOCK STATUS
// ============================================================
const STOCK_OPTIONS = ['In Stock', '25d Production', 'On Order', '45d Production'];
const STOCK_CLASSES = ['st-instock', 'st-instock', 'st-order', 'st-production'];
function getStock() { try { return JSON.parse(localStorage.getItem('morello_stock')||'{}'); } catch(e){ return {}; } }
function saveStock(d) { localStorage.setItem('morello_stock', JSON.stringify(d)); }
function cycleStock(itemId) {
  const sd=getStock(); const cur=STOCK_OPTIONS.indexOf(sd[itemId]||'In Stock');
  sd[itemId]=STOCK_OPTIONS[(cur+1)%STOCK_OPTIONS.length]; saveStock(sd); renderOrder();
}

// ============================================================
// NOTE FUNCTIONS
// ============================================================
function liveNote(inp) {
  const idx=parseInt(inp.dataset.idx);
  orderItems[idx].note=inp.value;
  const toggleBtn=document.querySelector('[onclick="toggleNoteRow('+idx+')"]');
  if(toggleBtn) toggleBtn.textContent=inp.value?('✏ '+inp.value.slice(0,18)+(inp.value.length>18?'…':'')):'+ Not';
}
function liveEndCustomer(inp) {
  const idx=parseInt(inp.dataset.idx);
  orderItems[idx].endCustomer=inp.value;
}
function toggleNoteRow(idx) {
  const row=document.getElementById('note-row-'+idx);
  if(!row) return;
  const isOpen=row.style.display!=='none';
  row.style.display=isOpen?'none':'block';
  if(!isOpen) { const inp=row.querySelector('.note-inp'); if(inp) inp.focus(); }
}
function applyNoteTemplate(idx, text) {
  const cur=orderItems[idx].note||'';
  orderItems[idx].note=cur?cur+', '+text:text;
  const inp=document.querySelector('#note-row-'+idx+' .note-inp');
  if(inp) inp.value=orderItems[idx].note;
  const toggleBtn=document.querySelector('[onclick="toggleNoteRow('+idx+')"]');
  if(toggleBtn) toggleBtn.textContent='✏ '+orderItems[idx].note.slice(0,18)+(orderItems[idx].note.length>18?'…':'');
}
function getNoteTemplateHtml(idx) {
  const NOTE_TEMPLATES=['Antrasit kumaş','Ekru kumaş','Bej kumaş','Feza kumaş','Bornova kumaş','Ahşap ayak'];
  return NOTE_TEMPLATES.map(function(tmpl){
    return '<button class="note-tmpl-btn" data-tmpl="'+tmpl+'" data-idx="'+idx+'" onclick="applyNoteTmplBtn(this)">'+tmpl+'</button>';
  }).join('');
}
function applyNoteTmplBtn(btn) {
  const idx=parseInt(btn.dataset.idx); const text=btn.dataset.tmpl;
  const cur=orderItems[idx].note||'';
  orderItems[idx].note=cur?cur+', '+text:text;
  const inp=document.querySelector('#note-row-'+idx+' .note-inp');
  if(inp) inp.value=orderItems[idx].note;
  const toggleBtn=document.querySelector('[onclick="toggleNoteRow('+idx+')"]');
  if(toggleBtn) toggleBtn.textContent='✏ '+orderItems[idx].note.slice(0,18)+(orderItems[idx].note.length>18?'…':'');
}

// ============================================================
// FABRIC (KUMAŞ) — optional per-line swatch, off by default
// ============================================================
// FABRIC_MANIFEST (defined in index.html) maps fabric code -> file extension,
// same pattern as IMG_MANIFEST for products. Empty until the fabric catalog
// images are uploaded to imgs/fabrics/<CODE>.<ext>.
function fabricSwatchHtml(code, size) {
  size = size || 26;
  const url = (typeof fabricUrl === 'function') ? fabricUrl(code) : '';
  if (url) {
    return '<img src="'+url+'" loading="lazy" onclick="openLightbox(\''+url+'\',\''+String(code||'').replace(/'/g,'')+'\')" title="'+String(code||'').replace(/"/g,'')+'" style="width:'+size+'px;height:'+size+'px;object-fit:cover;border-radius:4px;border:1px solid var(--border);cursor:zoom-in;flex-shrink:0;">';
  }
  if (code) {
    return '<div title="'+u('fabric_not_found')+'" style="width:'+size+'px;height:'+size+'px;border-radius:4px;border:1px dashed var(--border);display:flex;align-items:center;justify-content:center;font-size:'+Math.round(size*0.55)+'px;flex-shrink:0;color:var(--muted);">🧵</div>';
  }
  return '<div style="width:'+size+'px;height:'+size+'px;border-radius:4px;border:1px dashed var(--border);display:flex;align-items:center;justify-content:center;font-size:'+Math.round(size*0.55)+'px;flex-shrink:0;color:var(--muted);opacity:.4;">🧵</div>';
}
function fabricToggleLabel(code) {
  if (!code) return u('add_fabric');
  return '🧵 '+String(code).slice(0,14)+(String(code).length>14?'…':'');
}
// Summarizes a multi-fabric array ['LOFT-01','BORNOVA-215'] -> label for the toggle button
function fabricsToggleLabel(fabrics) {
  const codes=(fabrics||[]).filter(Boolean);
  if(!codes.length) return u('add_fabric');
  return '🧵 '+codes.join(' / ').slice(0,20)+(codes.join(' / ').length>20?'…':'');
}
function toggleFabricRow(idx) {
  const row=document.getElementById('fabric-row-'+idx);
  if(!row) return;
  const isOpen=row.style.display!=='none';
  row.style.display=isOpen?'none':'block';
  if(orderItems[idx]) orderItems[idx].fabricOpen=!isOpen;
  if(!isOpen) { const sel=row.querySelector('select,input'); if(sel) sel.focus(); }
}
// Renders one row per fabric slot for bundled sets, plus an "add fabric" button —
// pieces in a set (3+3+1, 3+2+1, etc.) don't have to share the same fabric.
// Each slot shows its piece label (Three Seater / Bergere...) when known, and
// opens the searchable grid picker instead of a plain <select>.
function fabricMultiRowsHtml(idx, fabrics, id) {
  const labels = getSetPieceLabels(id);
  const rows = fabrics.map(function(code,subidx){
    const label = labels[subidx] || ('Kumaş '+(subidx+1));
    return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">'
      +'<div id="fabric-swatch-'+idx+'-'+subidx+'">'+fabricSwatchHtml(code,30)+'</div>'
      +'<div style="flex:1;min-width:0;">'
        +'<div style="font-size:8px;color:var(--muted);font-weight:600;margin-bottom:1px;">'+label+'</div>'
        +'<button type="button" class="note-tmpl-btn" style="width:100%;text-align:left;display:block;" onclick="openFabricPicker('+idx+','+subidx+')">'+(code?code:u('fabric_placeholder'))+'</button>'
      +'</div>'
      +(fabrics.length>1?'<button type="button" class="rm-btn" onclick="removeFabricSlot('+idx+','+subidx+')" title="Kaldır">×</button>':'')
      +'</div>';
  }).join('');
  return rows+'<button type="button" class="note-tmpl-btn" onclick="addFabricSlot('+idx+')" style="font-size:8.5px;color:var(--gold);border-color:var(--gold);">+ '+u('add_fabric')+'</button>';
}
function addFabricSlot(idx) {
  if(!orderItems[idx].fabrics) orderItems[idx].fabrics=[''];
  orderItems[idx].fabrics.push('');
  orderItems[idx].fabricOpen=true;
  renderOrder();
}
function removeFabricSlot(idx, subidx) {
  if(!orderItems[idx].fabrics) return;
  orderItems[idx].fabrics.splice(subidx,1);
  if(!orderItems[idx].fabrics.length) orderItems[idx].fabrics=[''];
  orderItems[idx].fabricOpen=true;
  renderOrder();
}
// ============================================================
// FABRIC PICKER — searchable thumbnail grid (replaces the plain <select>)
// ============================================================
let fabricPickerTarget = null; // {idx, subidx} — subidx===-1 means single-fabric item
function openFabricPicker(idx, subidx) {
  fabricPickerTarget = {idx: idx, subidx: subidx};
  const overlay = document.getElementById('fabric-picker-overlay');
  if(!overlay) return;
  overlay.style.display='flex';
  const search = document.getElementById('fabric-picker-search');
  if(search) { search.value=''; setTimeout(function(){search.focus();},50); }
  renderFabricPickerGrid('');
}
function closeFabricPicker() {
  const overlay = document.getElementById('fabric-picker-overlay');
  if(overlay) overlay.style.display='none';
  fabricPickerTarget = null;
}
function renderFabricPickerGrid(filter) {
  const grid = document.getElementById('fabric-picker-grid');
  if(!grid) return;
  const q = (filter||'').trim().toUpperCase();
  const codes = (typeof FABRIC_MANIFEST==='object'&&FABRIC_MANIFEST)?Object.keys(FABRIC_MANIFEST).sort(function(a,b){return a.localeCompare(b,'tr',{numeric:true,sensitivity:'base'});}):[];
  const filtered = q ? codes.filter(function(c){return c.toUpperCase().indexOf(q)>-1;}) : codes;
  if(!filtered.length) { grid.innerHTML='<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--muted);font-size:12px;">Sonuç bulunamadı</div>'; return; }
  grid.innerHTML = filtered.map(function(code){
    const url=(typeof fabricUrl==='function')?fabricUrl(code):'';
    return '<div class="fabric-pick-cell" onclick="pickFabricPickerCode(\''+code.replace(/'/g,"\\'")+'\')">'
      +(url?'<img src="'+url+'" loading="lazy" alt="'+code+'">':'<div class="fabric-pick-noimg">🧵</div>')
      +'<span>'+code+'</span></div>';
  }).join('');
}
function filterFabricPicker(v) { renderFabricPickerGrid(v); }
function pickFabricPickerCode(code) {
  if(!fabricPickerTarget) return;
  const it = orderItems[fabricPickerTarget.idx];
  if(it) {
    if(fabricPickerTarget.subidx===-1) { it.fabric = code; }
    else { if(!Array.isArray(it.fabrics)) it.fabrics=[]; it.fabrics[fabricPickerTarget.subidx] = code; }
  }
  fabricPickerTarget = null;
  const overlay = document.getElementById('fabric-picker-overlay');
  if(overlay) overlay.style.display='none';
  renderOrder();
}

// ============================================================
// RENDER MARGIN (placeholder if missing)
// ============================================================
function renderMargin() {}


// ============================================================
// CATALOG
// ============================================================
function getBestSellerIds(limit) {
  const hist = getHistory().filter(h=>!h.trashed);
  const counts = {};
  hist.forEach(h => (h.items||[]).forEach(it => { counts[it.id] = (counts[it.id]||0) + (it.qty||1); }));
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,limit||8).map(e=>e[0]);
}

function buildCatalog() {
  const tree = document.getElementById('catTree');
  tree.innerHTML = '';
  const bestSellers = new Set(getBestSellerIds(8));
  // Merge custom products into catalog
  const customProds = getCustomProducts();
  const mergedCatalog = JSON.parse(JSON.stringify(CATALOG)); // deep clone
  customProds.forEach(p => {
    if(!mergedCatalog[p.category]) return;
    if(!mergedCatalog[p.category].series['⭐ Özel']) {
      mergedCatalog[p.category].series['⭐ Özel'] = {badge:'CUSTOM', items:[]};
    }
    mergedCatalog[p.category].series['⭐ Özel'].items.push({
      id:p.id, name:p.name, eur:p.eur, usd:p.usd, bundled:p.bundled
    });
    // Add to TL_PRICES if tl price set
    if(p.tl) TL_PRICES[p.id]=p.tl;
    if(p.cbm) CBM_DATA[p.id]=p.cbm;
  });

  Object.entries(mergedCatalog).forEach(([cat, catData]) => {
    const cid = cat.replace(/\s+/g,'_');
    let total = 0;
    Object.values(catData.series).forEach(s => total += s.items.length);
    const block = document.createElement('div');
    block.dataset.cat = cid;
    const hdr = document.createElement('div');
    hdr.className = 'cat-hdr-row';
    hdr.innerHTML = `<span>${catData.icon}</span><span class="cat-name">${cat}</span><span class="cat-count">${total}</span><span class="caret" id="cc-${cid}">▶</span>`;
    hdr.onclick = () => tog(`cat-${cid}`,`cc-${cid}`);
    block.appendChild(hdr);
    const wrap = document.createElement('div');
    wrap.id = `cat-${cid}`; wrap.className = 'collapsed';
    Object.entries(catData.series).forEach(([sn, sd]) => {
      const sid = cid+'_'+sn.replace(/[\s()]+/g,'_');
      const sb = document.createElement('div');
      const sh = document.createElement('div');
      sh.className = 'ser-hdr';
      sh.innerHTML = `<span class="caret" id="sc-${sid}">▶</span><span class="ser-name">${sn}</span><span class="ser-badge">${sd.badge}</span>`;
      sh.onclick = () => tog(`ser-${sid}`,`sc-${sid}`);
      sb.appendChild(sh);
      const pl = document.createElement('div');
      pl.id = `ser-${sid}`; pl.className = 'collapsed';
      const sortedItems = sd.items.slice().sort((a,b)=>(bestSellers.has(b.id)?1:0)-(bestSellers.has(a.id)?1:0));
      sortedItems.forEach(item => {
        const p = getP(item);
        const pi = document.createElement('div');
        pi.className = 'prod-item';
        pi.dataset.search = (item.name+' '+sn+' '+cat).toLowerCase();
        const imgSrc = IMGS[item.id];
        const thumbHtml = imgSrc
          ? `<img src="${imgSrc}" loading="lazy" onclick="openLightbox(IMGS['${item.id}'],'${item.name.replace(/'/g,'')}')" title="${item.name}" style="width:36px;height:30px;object-fit:contain;border-radius:3px;border:1px solid var(--border);background:#fff;cursor:zoom-in;">`
          : `<div class="prod-thumb">${catData.icon}</div>`;
        const bestBadge = bestSellers.has(item.id) ? ' <span class="best-seller-badge" title="En çok satan">🔥</span>' : '';
        const priceHtml = p!==null ? fmt(p) : (currency==='TRY' ? '<span style="color:var(--muted);font-size:9px;">TL fiyatı yok</span>' : '—');
        pi.innerHTML = `${thumbHtml}<div class="prod-info"><div class="prod-name">${item.name}${item.bundled?' 📦':''}${bestBadge}</div><div class="prod-price">${priceHtml}</div></div><button class="add-btn" onclick="addItem('${item.id}')">+</button>`;
        pl.appendChild(pi);
      });
      sb.appendChild(pl); wrap.appendChild(sb);
    });
    applyCatView();
    block.appendChild(wrap); tree.appendChild(block);
  });
}

function tog(cid, caretId) {
  const el = document.getElementById(cid), c = document.getElementById(caretId);
  const open = !el.classList.contains('collapsed');
  el.classList.toggle('collapsed', open); c.classList.toggle('open', !open);
}

function filterProducts(q) {
  q = q.toLowerCase().trim();
  document.querySelectorAll('.prod-item').forEach(item => {
    const match = !q || item.dataset.search.includes(q);
    item.classList.toggle('hidden', !match);
    if (match && q) {
      const pl = item.closest('[id^="ser-"]');
      if (pl?.classList.contains('collapsed')) { pl.classList.remove('collapsed'); document.getElementById('sc-'+pl.id.slice(4))?.classList.add('open'); }
      const bl = item.closest('[data-cat]');
      if (bl) { const cw = document.getElementById('cat-'+bl.dataset.cat); if(cw?.classList.contains('collapsed')){cw.classList.remove('collapsed'); document.getElementById('cc-'+bl.dataset.cat)?.classList.add('open');}}
    }
  });
}

// ============================================================
// HELPERS
// ============================================================
function getP(item) {
  if(currency==='TRY') return TL_PRICES[item.id] ?? null;
  return currency==='EUR' ? (item.eur??null) : (item.usd??null);
}
function fmt(n) {
  if(currency==='TRY') return '₺'+parseFloat(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const s=currency==='EUR'?'€':'$';
  return s+parseFloat(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function findItem(id) { for(const c of Object.values(CATALOG)) for(const s of Object.values(c.series)) { const f=s.items.find(i=>i.id===id); if(f)return f; } return null; }
// Sofa/koltuk takımı items auto-open the fabric (kartela) picker when added to an order
function isFabricCategoryItem(id) {
  const cat = CATALOG['Sofa Set'];
  if(!cat) return false;
  return Object.values(cat.series).some(s => s.items.some(i => i.id===id));
}
// Bundled sofa sets (3+3+1, 3+2+1, 2×3+2×1, etc.) can mix fabrics across
// their pieces, so these items get a multi-fabric picker instead of one code.
function isMultiFabricSetItem(id) {
  const cat = CATALOG['Sofa Set'];
  if(!cat) return false;
  for(const s of Object.values(cat.series)) {
    const it = s.items.find(i=>i.id===id);
    if(it) return !!it.bundled;
  }
  return false;
}
// Parses a bundled set's name, e.g. "Roma Sofa Set (2×Three Seater+2×Bergere)"
// or "... (Three Seater+Two Seater+1×Bergere)", into a flat per-piece label
// list: ['Three Seater','Three Seater','Bergere','Bergere']. Used to label
// each fabric slot instead of a generic "Fabric 1/2/3" — a real export set
// listing shows exactly which piece gets which cloth.
function getSetPieceLabels(id) {
  const item = findItem(id);
  if(!item || !item.bundled) return [];
  const m = item.name.match(/\(([^)]+)\)/);
  if(!m) return [];
  const labels = [];
  m[1].split('+').forEach(function(part){
    const p = part.trim();
    const mm = p.match(/^(\d+)\s*[×xX]\s*(.+)$/);
    if(mm) { const n=parseInt(mm[1],10); for(let k=0;k<n;k++) labels.push(mm[2].trim()); }
    else if(p) labels.push(p);
  });
  return labels;
}
// History'den (veya eski taslaklardan) yüklenen kalemler eski tekli 'fabric'
// alanıyla kaydedilmiş olabilir; set kalemlerini çoklu kumaş dizisine taşır
// ki "+ Kumaş" butonu ve kartela satırı her zaman görünsün.
function migrateFabricsField(items) {
  (items||[]).forEach(function(it){
    if(isMultiFabricSetItem(it.id) && !Array.isArray(it.fabrics)) {
      it.fabrics = it.fabric ? [it.fabric] : [''];
    }
    if(it.fabricOpen===undefined) it.fabricOpen = isFabricCategoryItem(it.id);
    if(!(it.cbm>0) && typeof CBM_DATA!=='undefined' && CBM_DATA[it.id]!=null) it.cbm = CBM_DATA[it.id];
  });
  return items;
}

// ============================================================
// ORDER
// ============================================================
function addItem(id) {
  const item = findItem(id); if(!item) return;

  let lp = getP(item) ?? (currency==='EUR'?item.usd:item.eur);
  if(lp===null||lp===undefined) { showToast('No price in this currency'); return; }
  let freightMoved = 0;
  if(id==='CONT-FREIGHT') {
    // Container sekmesinde / Details'te girilmiş navlun + konteyner bedeli varsa kalem fiyatı olarak al
    // (çift saymamak için o alanları sıfırla)
    const fEl=document.getElementById('pfFreight'), cEl=document.getElementById('pfContainerFee');
    freightMoved = (parseFloat(fEl?.value)||0) + (parseFloat(cEl?.value)||0);
    if(freightMoved>0) {
      lp = Math.round(freightMoved*100)/100;
      if(fEl) fEl.value=''; if(cEl) cEl.value='';
      if(typeof cxLoad==='function') cxLoad();
      if(typeof refreshDepositMini==='function') refreshDepositMini();
    }
  }
  const autoCbm = CBM_DATA[id] || 0;
  // Inherit current global discount unless this item is discount-exempt
  const gd = parseFloat(document.getElementById('discVal')?.value) || 0;
  const up = (gd>0 && !isNoDiscountItem(id)) ? parseFloat((lp*(1-gd/100)).toFixed(2)) : lp;
  const isMultiFab = isMultiFabricSetItem(id);
  const pieceLabels = isMultiFab ? getSetPieceLabels(id) : [];
  const initFabrics = isMultiFab ? (pieceLabels.length ? pieceLabels.map(()=>'') : ['']) : null;
  orderItems.push({id, name:item.name, listPrice:lp, unitPrice:up, qty:1, cbm:autoCbm, bundled:item.bundled||false, fabric:'', fabrics: initFabrics, fabricOpen:isFabricCategoryItem(id)});
  renderOrder();
  showToast(freightMoved>0 ? ('✓ Container Freight eklendi: '+lp.toFixed(2)+' (Container sekmesindeki navlun/konteyner bedeli kaleme taşındı)') : ('✓ Added: '+item.name.split(' ').slice(0,4).join(' ')+(isNoDiscountItem(id)&&gd>0?' (iskontosuz)':'')+(id==='CONT-FREIGHT'?' — fiyatı satırdan gir':'')));
}

function getNoteTemplateHtml(idx) {
  return NOTE_TEMPLATES.slice(0,6).map(function(tmpl){
    return '<button class="note-tmpl-btn" data-tmpl="'+tmpl+'" data-idx="'+idx+'" onclick="applyNoteTmplBtn(this)">'+tmpl+'</button>';
  }).join('');
}

function applyNoteTmplBtn(btn) {
  const idx=parseInt(btn.dataset.idx);
  const text=btn.dataset.tmpl;
  const cur=orderItems[idx].note||'';
  orderItems[idx].note=cur?cur+', '+text:text;
  const inp=document.querySelector('#note-row-'+idx+' .note-inp');
  if(inp) inp.value=orderItems[idx].note;
  // Update toggle button
  const toggleBtn=document.querySelector('[onclick="toggleNoteRow('+idx+')"]');
  if(toggleBtn) toggleBtn.textContent='✏ '+orderItems[idx].note.slice(0,18)+(orderItems[idx].note.length>18?'…':'');
}

function getStockBadgeHtml(itemId) {
  const sd=getStock();
  const sv=sd[itemId]||'In Stock';
  const si=STOCK_OPTIONS.indexOf(sv);
  const sc=STOCK_CLASSES[si>=0?si:0];
  return '<button class="stock-badge '+sc+'" data-stockid="'+itemId+'" onclick="cycleStockInline(this)" style="cursor:pointer;border:none;font-size:8.5px;padding:1px 4px;">'+sv+'</button>';
}

function cycleStockInline(btn) {
  const itemId=btn.dataset.stockid;
  const sd=getStock();
  const cur=STOCK_OPTIONS.indexOf(sd[itemId]||'In Stock');
  sd[itemId]=STOCK_OPTIONS[(cur+1)%STOCK_OPTIONS.length];
  saveStock(sd);
  const newSv=sd[itemId];
  const si=STOCK_OPTIONS.indexOf(newSv);
  const sc=STOCK_CLASSES[si>=0?si:0];
  // Update button in place — no re-render
  btn.textContent=newSv;
  btn.className='stock-badge '+sc;
  btn.style.cssText='cursor:pointer;border:none;font-size:8.5px;padding:1px 4px;';
}

function renderOrder() {
  const tbody = document.getElementById('orderBody');
  const table = document.getElementById('orderTable');
  const empty = document.getElementById('emptyMsg');
  const sym = currency==='EUR'?'€':'$';
  if(!orderItems.length) { table.style.display='none'; empty.style.display=''; updateTotals(); return; }
  table.style.display=''; empty.style.display='none';
  tbody.innerHTML='';
  orderItems.forEach((item,idx) => {
    const disc = item.listPrice>0 ? (1-item.unitPrice/item.listPrice)*100 : 0;
    const lt = item.unitPrice*item.qty;
    const tr = document.createElement('tr');
    const rowImg = IMGS[item.id] ? `<img src="${IMGS[item.id]}" loading="lazy" onclick="openLightbox(IMGS['${item.id}'],'${item.name.replace(/'/g,'&#39;')}')" title="Büyüt" style="width:38px;height:30px;object-fit:contain;vertical-align:middle;margin-right:6px;border-radius:3px;border:1px solid var(--border);cursor:zoom-in;">` : '';
    tr.innerHTML = `
      <td style="color:var(--muted);font-size:10px;">${idx+1}</td>
      <td style="max-width:160px;">
        <div style="display:flex;align-items:flex-start;gap:5px;">
          ${rowImg}
          <div style="flex:1;min-width:0;">
            <div style="font-weight:600;font-size:11px;line-height:1.3;word-break:break-word;">${item.name}</div>
            ${item.bundled?'<div style="font-size:9px;color:var(--gold);">📦 Bundle</div>':''}
            ${isNoDiscountItem(item.id)?'<div style="font-size:9px;color:var(--danger);">🚫 İskontosuz</div>':''}
            <div style="display:flex;align-items:center;gap:4px;margin-top:2px;flex-wrap:wrap;">
              ${getStockBadgeHtml(item.id)}
              <button class="note-tmpl-btn" onclick="toggleNoteRow(${idx})" style="font-size:8.5px;color:var(--gold);border-color:var(--gold);">${item.note?'✏ '+item.note.slice(0,18)+(item.note.length>18?'…':''):u('add_note')}</button>
              <button class="note-tmpl-btn" onclick="toggleFabricRow(${idx})" style="font-size:8.5px;color:var(--gold);border-color:var(--gold);">${Array.isArray(item.fabrics)?fabricsToggleLabel(item.fabrics):fabricToggleLabel(item.fabric)}</button>
              ${item.endCustomer?'<span style="font-size:8.5px;background:#EDE9FE;color:#5B21B6;padding:1px 5px;border-radius:8px;font-weight:600;">👤 '+item.endCustomer+'</span>':''}
            </div>
            <div id="note-row-${idx}" style="display:none;margin-top:4px;">
              <input class="note-inp" type="text" value="${item.note||''}" placeholder="${u('note_placeholder')}" data-idx="${idx}" oninput="liveNote(this)" style="margin-bottom:3px;">
              <div class="note-templates">${getNoteTemplateHtml(idx)}</div>
              <div style="display:flex;align-items:center;gap:4px;margin-top:4px;">
                <span style="font-size:9px;color:var(--muted);font-weight:600;white-space:nowrap;">👤 Son Alıcı:</span>
                <input class="note-inp" type="text" value="${item.endCustomer||''}" placeholder="Müşteri adı (opsiyonel)" data-idx="${idx}" oninput="liveEndCustomer(this)" style="margin-bottom:0;">
              </div>
            </div>
            <div id="fabric-row-${idx}" style="display:${item.fabricOpen?'block':'none'};margin-top:4px;">
              ${Array.isArray(item.fabrics) ? fabricMultiRowsHtml(idx, item.fabrics, item.id) : (
                '<div style="display:flex;align-items:center;gap:6px;">'
                +'<div id="fabric-swatch-'+idx+'">'+fabricSwatchHtml(item.fabric, 26)+'</div>'
                +'<button type="button" class="note-tmpl-btn" style="flex:1;text-align:left;display:block;" onclick="openFabricPicker('+idx+',-1)">'+(item.fabric?item.fabric:u('fabric_placeholder'))+'</button>'
                +'</div>'
              )}
            </div>
          </div>
        </div>
      </td>
      <td><div class="qty-ctrl"><button class="qty-btn" onclick="chgQty(${idx},-1)">−</button><input class="qty-inp" type="number" value="${item.qty}" min="1" onchange="setQty(${idx},this.value)"><button class="qty-btn" onclick="chgQty(${idx},1)">+</button></div></td>
      <td style="white-space:nowrap;"><span style="font-size:9.5px;color:var(--muted);text-decoration:line-through;margin-right:3px;">${sym}${item.listPrice.toFixed(2)}</span>→<input class="up-inp" type="number" value="${item.unitPrice.toFixed(2)}" step="0.01" min="0" data-idx="${idx}" oninput="livePrice(this)" style="margin-left:3px;"></td>
      <td class="disc-c-${idx}">${disc>0.05?`<span class="disc-badge">-${disc.toFixed(1)}%</span>`:'<span class="no-disc">—</span>'}</td>
      <td><input class="cbm-inp" type="number" value="${item.cbm||''}" placeholder="0.00" step="0.01" min="0" data-idx="${idx}" oninput="liveCBM(this)"></td>
      <td class="tot-c-${idx} tot-cell">${sym}${lt.toFixed(2)}</td>
      <td><button class="rm-btn" onclick="rmItem(${idx})">×</button></td>`;
    tbody.appendChild(tr);
    addDragHandlers(tr, idx);
  });
  updateTotals();
}

function livePrice(inp) {
  const idx=parseInt(inp.dataset.idx), val=Math.max(0,parseFloat(inp.value)||0);
  orderItems[idx].unitPrice=val;
  const item=orderItems[idx], sym=currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  const disc=item.listPrice>0?(1-val/item.listPrice)*100:0;
  const dc=document.querySelector('.disc-c-'+idx), tc=document.querySelector('.tot-c-'+idx);
  if(dc) dc.innerHTML=disc>0.05?`<span class="disc-badge">-${disc.toFixed(1)}%</span>`:'<span class="no-disc">—</span>';
  if(tc) tc.textContent=sym+(val*item.qty).toFixed(2);
  updateTotals();
}

function liveCBM(inp) {
  const idx=parseInt(inp.dataset.idx);
  orderItems[idx].cbm=Math.max(0,parseFloat(inp.value)||0);
  updateTotals();
}

function chgQty(idx,d) { orderItems[idx].qty=Math.max(1,(orderItems[idx].qty||1)+d); renderOrder(); }
function setQty(idx,v) { orderItems[idx].qty=Math.max(1,parseInt(v)||1); renderOrder(); }
function rmItem(idx) { orderItems.splice(idx,1); renderOrder(); }

function updateTotals() {
  const goodsSum=orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const total=goodsSum-getSpecialDiscount(goodsSum).amount;
  const listTotal=orderItems.reduce((s,i)=>s+i.listPrice*i.qty,0);
  const saving=listTotal-goodsSum;
  const cbm=orderItems.reduce((s,i)=>s+(i.cbm||0)*i.qty,0);
  const sym=currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  document.getElementById('grandTotal').textContent=sym+total.toFixed(2);
  document.getElementById('depAmt').textContent=sym+(total*.3).toFixed(2);
  document.getElementById('balAmt').textContent=sym+(total*.7).toFixed(2);
  document.getElementById('headerTotal').textContent=sym+total.toFixed(2);
  document.getElementById('totalCBM').textContent=cbm.toFixed(2);
  document.getElementById('totalCBMbar').textContent=cbm.toFixed(2);
  document.getElementById('itemCount').textContent=orderItems.length;
  document.getElementById('curLabel').textContent=currency;
  const savEl=document.getElementById('savingAmt');
  if(savEl){
    if(saving>0){
      const pct=(saving/listTotal*100).toFixed(1);
      savEl.textContent=sym+saving.toFixed(2);
      savEl.title='%'+pct+' indirim';
      savEl.nextElementSibling.textContent='%'+pct+' indirim';
    } else {
      savEl.textContent='—';
      savEl.nextElementSibling.textContent='liste fiyatına göre';
    }
  }
  updateContainer(cbm);
  updateStickyBar();
}

function clearOrder() { if(!confirm('Clear all order lines?')) return; orderItems=[]; loadedFxLock=null; { const d=document.getElementById('pfSpecDisc'); if(d) d.value=''; } renderOrder(); onSpecDiscChange(); showToast('Order cleared'); }

// ============================================================
// DISCOUNT
// ============================================================
// Kalemler ki listede iskonto UYGULANMAZ (PDF notları): sandalye, baza farkı, Verona ilave sehpa
function isNoDiscountItem(id) {
  if(!id) return false;
  return /-CHR$/.test(id)          // sandalye (SANDALYE — iskonto uygulanmaz)
      || /-BAZA/.test(id)           // baza farkı kalemleri
      || id === 'VER-SEHPA'
      || id === 'CONT-FREIGHT';        // Verona ilave kollu sehpa
}

function applyDiscount() {
  const v=parseFloat(document.getElementById('discVal').value);
  if(isNaN(v)||v<0||v>100) { showToast('Enter % between 0–100'); return; }
  let skipped=0;
  orderItems.forEach(i=>{
    if(isNoDiscountItem(i.id)) { i.unitPrice=i.listPrice; skipped++; }
    else i.unitPrice=parseFloat((i.listPrice*(1-v/100)).toFixed(2));
  });
  renderOrder();
  showToast(`✓ %${v} uygulandı`+(skipped?` · ${skipped} kalem iskontosuz (sandalye/baza/sehpa)`:''));
}
function resetPrices() { orderItems.forEach(i=>i.unitPrice=i.listPrice); renderOrder(); showToast('Prices reset'); }

// ============================================================
// CURRENCY
// ============================================================
function setCurrency(c) {
  currency=c;
  document.querySelectorAll('.cur-btn').forEach(b=>b.classList.toggle('active',b.textContent===(c==='TRY'?'₺ TL':c)));
  document.getElementById('pfCurrency').value=c;
  // Auto language for TRY
  if(c==='TRY') { const el=document.getElementById('pfLang'); if(el) el.value='tr'; }
  let missingTL = 0;
  orderItems.forEach(i=>{
    const f=findItem(i.id);
    if(f){
      let nl;
      if(c==='TRY') { nl=TL_PRICES[i.id]??null; if(nl===null) missingTL++; }
      else nl=c==='EUR'?(f.eur??f.usd):(f.usd??f.eur);
      if(nl){const r=i.listPrice>0?i.unitPrice/i.listPrice:1; i.listPrice=nl; i.unitPrice=parseFloat((nl*r).toFixed(2));}
    }
  });
  buildCatalog(); renderOrder();
  const bankKey=c==='EUR'?'eur':c==='TRY'?'try':'usd';
  fillBank(bankKey);
  document.getElementById('bankSelect').value=bankKey;
  applyCurrencyAccent(c);
  if(c==='TRY' && missingTL>0) showToast('⚠ Siparişteki '+missingTL+' ürünün TL fiyatı yok (ihracat serisi) — elle fiyat girin');
  if(typeof saveInvoiceDefaults === 'function') saveInvoiceDefaults();
}
function applyCurrencyAccent(c) {
  const hdr = document.querySelector('.hdr');
  if(!hdr) return;
  hdr.classList.remove('cur-accent-eur','cur-accent-usd','cur-accent-try');
  hdr.classList.add('cur-accent-'+c.toLowerCase());
}

// ============================================================
// BANK
// ============================================================
function fillBank(b) {
  const banks={
    eur:{name:'İŞ BANKASI',addr:'Sinanbey Mah. Alanyurt Cad. No:9A İNEGÖL',iban:'TR52 0006 4000 0022 2480 0012 20',swift:'ISBKTRIS'},
    usd:{name:'ZİRAAT BANKASI',addr:'Yeniceköy Mah. Mobilya Cad. No:30 INEGOL-BURSA',iban:'TR67 0001 0026 6062 8995 3850 08',swift:'TCZBTR2A'},
    try:{name:'ZİRAAT BANKASI — TL',addr:'Yeniceköy Mah. Mobilya Cad. No:30 INEGOL-BURSA',iban:'TR67 0001 0026 6062 8995 3850 01',swift:'TCZBTR2A'}
  };
  const d=banks[b]||banks.eur;
  document.getElementById('bankName').value=d.name;
  document.getElementById('bankAddr').value=d.addr;
  document.getElementById('bankIban').value=d.iban;
  document.getElementById('bankSwift').value=d.swift;
}

// ============================================================
// CUSTOMER BOOK (localStorage)
// ============================================================
function getCustomers() { try { return JSON.parse(localStorage.getItem('morello_customers')||'[]'); } catch{return[];} }
function saveCustomers(arr) {
  localStorage.setItem('morello_customers', JSON.stringify(arr));
  // Cloud sync handled per-operation
}

// Müşteri kartına tıklanınca doğrudan düzenleme modalını açar — ayrı bir "Details"
// sekmesine gitmeye gerek kalmadan. Pipeline listesinden gelen (henüz kaydedilmemiş)
// firmalar ilk tıklamada otomatik olarak düzenlenebilir bir kayda dönüştürülür.
function quickEditFromCard(source, idx) {
  if (source === 'saved') { openEditCustomer(idx); return; }
  const pc = PIPELINE_COMPANIES[idx];
  if (!pc) return;
  const saved = getCustomers();
  const shortName = pc.name.split('/')[0].trim().toUpperCase().slice(0,10);
  let existingIdx = saved.findIndex(s => s.company.toUpperCase().includes(shortName));
  if (existingIdx < 0) {
    saved.push({
      company: pc.name, contact:'', country: ENGLISH_TO_TR_COUNTRY[pc.country]||'',
      phone:'', email:'', address:'', shipAddress:'', taxId:'', segment:'',
      discount:0, note:'', defaults:{ currency: pc.currency||'USD', lang: pc.lang||'en' }
    });
    saveCustomers(saved);
    existingIdx = saved.length - 1;
    showToast('✓ Düzenlenebilir hale getirildi: '+pc.name);
  }
  renderCustomers();
  openEditCustomer(existingIdx);
}

function renderCustomers() {
  const list = document.getElementById('custList');
  const search = (document.getElementById('custSearch')?.value||'').toLowerCase();
  const filter = document.getElementById('custFilter')?.value||'all';
  const saved = getCustomers();

  // Merge pipeline + saved, pipeline first
  let all = [];
  if(filter!=='saved') {
    PIPELINE_COMPANIES.forEach((c,i) => {
      const savedMatch = saved.find(s=>s.company.toUpperCase().includes(c.name.split('/')[0].trim().toUpperCase().slice(0,10)));
      const isSaved = !!savedMatch;
      all.push({...c, source:'pipeline', pipelineIdx:i, isSaved, savedMatch});
    });
  }
  if(filter!=='pipeline') {
    saved.forEach((c,i) => {
      const alreadyIn = all.some(a=>a.name.toUpperCase().slice(0,15)===c.company.toUpperCase().slice(0,15));
      if(!alreadyIn) all.push({name:c.company, country:c.country||'', flag:c.flag||'🏳️', currency:c.currency||'USD', lang:c.lang||'en', source:'saved', savedIdx:i, contact:c.contact, email:c.email, phone:c.phone, address:c.address});
    });
  }

  // Filter by search
  if(search) all = all.filter(c=>(c.name||'').toLowerCase().includes(search)||(c.country||'').toLowerCase().includes(search));

  if(!all.length){list.innerHTML='<div class="empty-cust"><span class="ei">👥</span>Hiç firma bulunamadı.</div>';return;}

  const langNames={en:['🇬🇧','English'],fr:['🇫🇷','Français'],ar:['🇸🇦','العربية'],de:['🇩🇪','Deutsch'],tr:['🇹🇷','Türkçe']};
  const grid = document.createElement('div'); grid.className='cust-grid';

  all.forEach((c,i)=>{
    const card=document.createElement('div'); card.className='cust-card';
    const srcBadge=c.source==='pipeline'
      ?'<span class="pipeline-badge pb-pipeline">Pipeline</span>'
      :'<span class="pipeline-badge pb-saved">Saved</span>';
    const loadFn=c.source==='pipeline'?`loadPipelineCompany(${c.pipelineIdx})`:`loadCustomer(${c.savedIdx})`;
    const delBtn=c.source==='saved'?`<button class="cust-del-btn" onclick="deleteCustomer(${c.savedIdx})">×</button>`:'';
    // Last activity from history
    const hist=getHistory();
    const custHist=hist.filter(h=>(h.buyer||'').toLowerCase().includes((c.name||'').toLowerCase().slice(0,8)));
    const lastDate=custHist.length?custHist[0].date:'';
    let laClass='la-never', laTxt='No proforma';
    if(lastDate) {
      const parts=lastDate.split('/'); // DD/MM/YYYY
      const d=parts.length===3?new Date(parts[2],parts[1]-1,parts[0]):new Date(lastDate);
      const days=Math.floor((Date.now()-d.getTime())/86400000);
      if(days<=30){laClass='la-recent';laTxt=days===0?'Today':days+'d ago';}
      else if(days<=90){laClass='la-medium';laTxt=days+'d ago';}
      else{laClass='la-old';laTxt=days+'d ago';}
    }
    const langRec = c.source==='saved' ? getCustomers()[c.savedIdx] : c.savedMatch;
    const effLang = langRec?.defaults?.lang || langRec?.lang || c.lang || countryToLang(c.country) || 'en';
    const effCur = langRec?.defaults?.currency || langRec?.currency || c.currency || 'USD';
    const ln = langNames[effLang] || ['🌐', String(effLang).toUpperCase()];
    const noteVal=c.note||'';
    const noteDisplay=noteVal?`<div class="cust-note-row">📝 ${noteVal.slice(0,40)}${noteVal.length>40?'…':''}</div>`:'';
    const defaultsBadge = c.source==='saved' && (getCustomers()[c.savedIdx]?.defaults) 
      ? Object.keys(getCustomers()[c.savedIdx].defaults||{}).length > 0 
        ? '<span class="disc-profile-badge" title="Varsayılan ayarlar mevcut" style="background:#5B21B6;color:#fff;">⚡</span>' : '' : '';
    const savedCustRec = c.source==='saved' ? getCustomers()[c.savedIdx] : null;
    const segMap = { new:{l:'Yeni',bg:'#E5E7EB',fg:'#374151'}, standard:{l:'Standart',bg:'#DBEAFE',fg:'#1D4ED8'}, gold:{l:'Gold',bg:'#FEF3C7',fg:'#B45309'}, platinum:{l:'Platinum',bg:'#EDE9FE',fg:'#6D28D9'} };
    const seg = savedCustRec?.segment;
    const segBadge = seg && segMap[seg] ? '<span class="disc-profile-badge" style="background:'+segMap[seg].bg+';color:'+segMap[seg].fg+';">'+segMap[seg].l+'</span>' : '';
    const templBadge = savedCustRec?.template?.length ? '<span class="disc-profile-badge" title="Kayıtlı sipariş şablonu var ('+savedCustRec.template.length+' kalem)" style="background:#065F46;color:#fff;">📦</span>' : '';
    card.innerHTML=`
      <div class="cust-card-top">
        <div class="cust-flag">${c.flag||'🏳️'}</div>
        <div style="flex:1;min-width:0;">
          <div class="cust-cname">${c.name}${srcBadge}</div>
          <div class="cust-country">${c.country||''} ${c.email?'· '+c.email:''}</div>
          ${noteDisplay}
        </div>
        <div class="cust-lang-col" title="Proforma dili">
          <div class="cust-lang-lbl">DİL</div>
          <div class="cust-lang-val"><span>${ln[0]}</span> ${ln[1]}</div>
        </div>
      </div>
      <div class="cust-card-actions">
        <button class="cust-load-btn" onclick="event.stopPropagation();${loadFn}">⚡ Load</button>
        <button class="cust-load-btn" style="background:var(--surface2);color:var(--accent);border:1px solid var(--border);" onclick="event.stopPropagation();showCustDetail('${c.name}')">📊</button>
        <span class="last-activity ${laClass}">${laTxt}</span>
        <span class="cust-lang-badge">${effCur}</span>
        ${c.discount>0?`<span class="disc-profile-badge">%${c.discount}</span>`:''}
        ${defaultsBadge}
        ${segBadge}
        ${templBadge}
        ${c.source==='saved'?`<button class="cust-del-btn" title="Düzenle" onclick="event.stopPropagation();openEditCustomer(${c.savedIdx})">✏</button>`:''}
        ${delBtn.replace('onclick="','onclick="event.stopPropagation();')}
      </div>`;
    card.style.cursor='pointer';
    card.title='Düzenlemek için tıkla';
    card.onclick=function(){ quickEditFromCard(c.source, c.source==='pipeline'?c.pipelineIdx:c.savedIdx); };
    grid.appendChild(card);
  });

  list.innerHTML='';
  const countEl=document.createElement('div');
  countEl.style.cssText='padding:6px 12px;font-size:10px;color:var(--muted);border-bottom:1px solid var(--border);background:var(--surface2);';
  countEl.textContent=`${all.length} companies`;
  list.appendChild(countEl);
  list.appendChild(grid);
}

// ── Ülke listesi (pipeline.html ile aynı 86 ülke — iki sistem arasında tutarlılık için) ──
const COUNTRY_LIST = ['Türkiye','Nijerya','Irak','Libya','Suudi Arabistan','Rusya','Kazakistan','Ürdün','Romanya','Lübnan','Fas','Kenya','BAE','Kosova','Gürcistan','Bulgaristan','Almanya','Senegal','Bahreyn','Mısır','Pakistan','Kuzey Makedonya','Katar','ABD','Sırbistan','Azerbaycan','Hindistan','Yunanistan','Somali','Sudan','Gana','Gine','Kongo (DRC)','Kongo','Fildişi Sahili','Fransa','İtalya','İngiltere','Belçika','İsviçre','Avusturya','Ukrayna','Özbekistan','Tacikistan','Kuveyt','Umman','Uganda','Tanzanya','Etiyopya','Kamerun','Moritanya','Mali','Gabon','Angola','Bosna-Hersek','Moğolistan','İsveç','Danimarka','Ermenistan','Karadağ','Arnavutluk','Hollanda','İran','Yemen','Suriye','Filistin','İspanya','Polonya','Sierra Leone','Ruanda','Zimbabve','KKTC','Kıbrıs','Çin','Cezayir','Tunus','Güney Afrika','Benin','Togo','Liberya','Gambiya','Burkina Faso','Bangladeş','Zambiya','Hırvatistan','Kanada','İrlanda'];

// Bu sistemin eski (pipeline stub) firma listesi ülkeleri İngilizce tutuyordu — Türkçe listeyle eşleştirme
const ENGLISH_TO_TR_COUNTRY = {'Germany':'Almanya','Iraq':'Irak','Canada':'Kanada','Bulgaria':'Bulgaristan','USA':'ABD','Guinea':'Gine','Austria':'Avusturya','Azerbaijan':'Azerbaycan','North Macedonia':'Kuzey Makedonya','Russia':'Rusya','Switzerland':'İsviçre','Romania':'Romanya','Nigeria':'Nijerya','Egypt':'Mısır','Georgia':'Gürcistan','Somalia':'Somali','Kosovo':'Kosova','Ireland':'İrlanda','Armenia':'Ermenistan','Unknown':''};

// ── Avrupa (Euro) ülkeleri: Eurozone + Euro bölgesi dışı kalan diğer Avrupa ülkeleri de dahil ──
// Bunların dışındaki her ülke USD'ye düşer. Almanya'da yalnızca "Erva" firması TL'ye özel istisna.
const EUROPE_EUR_COUNTRIES = new Set(['Almanya','Avusturya','Fransa','İtalya','İspanya','Hollanda','Belçika','İsveç','Danimarka','Polonya','Romanya','Bulgaristan','Yunanistan','Kuzey Makedonya','Kosova','Sırbistan','Bosna-Hersek','Arnavutluk','Hırvatistan','İsviçre','İngiltere','Karadağ','Ukrayna','Kıbrıs','İrlanda']);

function countryToCurrency(country, companyName) {
  if (country === 'Türkiye') return 'TRY';
  if (country === 'Almanya' && /erva/i.test(companyName||'')) return 'TRY'; // özel istisna: Erva Home
  if (EUROPE_EUR_COUNTRIES.has(country)) return 'EUR';
  return 'USD';
}

// Ülke -> varsayılan proforma dili (listede olmayan her ülke İngilizce)
const COUNTRY_LANG = {};
['Fildişi Sahili','Fransa','Senegal','Mali','Gabon','Kamerun','Kongo (DRC)','Kongo','Gine','Benin','Togo','Burkina Faso','Moritanya','Cezayir','Tunus','Fas','Belçika'].forEach(function(c){ COUNTRY_LANG[c]='fr'; });
['Irak','Libya','Suudi Arabistan','Ürdün','Lübnan','BAE','Bahreyn','Mısır','Katar','Sudan','Kuveyt','Umman','Yemen','Suriye','Filistin'].forEach(function(c){ COUNTRY_LANG[c]='ar'; });
['Almanya','Avusturya','İsviçre'].forEach(function(c){ COUNTRY_LANG[c]='de'; });
['Türkiye','KKTC'].forEach(function(c){ COUNTRY_LANG[c]='tr'; });
function countryToLang(country) { return country ? (COUNTRY_LANG[country] || 'en') : ''; }

function populateCountrySelects() {
  const sorted = COUNTRY_LIST.slice().sort(function(a,b){ return a.localeCompare(b,'tr'); });
  const opts = '<option value="">— seç —</option>' + sorted.map(function(c){ return '<option value="'+c+'">'+c+'</option>'; }).join('');
  ['mc-country','buyerCountry'].forEach(function(id){ const el=document.getElementById(id); if(el && !el.dataset.filled){ el.innerHTML = opts; el.dataset.filled='1'; } });
}
populateCountrySelects();

function onMcCountryChange() {
  const country = document.getElementById('mc-country').value;
  const company = document.getElementById('mc-company').value;
  const cur = countryToCurrency(country, company);
  const el = document.getElementById('mc-currency');
  if (el) el.value = cur;
  const lg = document.getElementById('mc-lang');
  if (lg && country) lg.value = (cur==='TRY') ? 'tr' : countryToLang(country);
}

function onBuyerCountryChange() {
  const country = document.getElementById('buyerCountry').value;
  const company = document.getElementById('buyerCompany').value;
  const cur = countryToCurrency(country, company);
  setCurrency(cur);
  const el = document.getElementById('pfCurrency'); if (el) el.value = cur;
  const lg = document.getElementById('pfLang'); if (lg && country) lg.value = (cur==='TRY') ? 'tr' : countryToLang(country);
}

const CUST_MODAL_IDS = ['mc-company','mc-contact','mc-country','mc-phone','mc-email','mc-address','mc-shipaddress','mc-taxid','mc-segment','mc-discount','mc-note','mc-currency','mc-lang','mc-incoterm','mc-payment','mc-leadtime','mc-creditlimit'];
let editingCustomerIdx = null;

function openNewCustomer() {
  editingCustomerIdx = null;
  document.getElementById('custModalTitle').textContent = '➕ New Customer';
  document.getElementById('custModalSaveBtn').textContent = 'Save Customer';
  CUST_MODAL_IDS.forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
  document.getElementById('custModal').classList.add('open');
}
function openEditCustomer(i) {
  const c = getCustomers()[i]; if(!c) return;
  editingCustomerIdx = i;
  document.getElementById('custModalTitle').textContent = '✏️ Müşteri Düzenle';
  document.getElementById('custModalSaveBtn').textContent = 'Güncelle';
  document.getElementById('mc-company').value   = c.company   || '';
  document.getElementById('mc-contact').value   = c.contact   || '';
  document.getElementById('mc-country').value   = c.country   || '';
  document.getElementById('mc-phone').value     = c.phone     || '';
  document.getElementById('mc-email').value     = c.email     || '';
  document.getElementById('mc-address').value   = c.address   || '';
  document.getElementById('mc-shipaddress').value = c.shipAddress || '';
  document.getElementById('mc-taxid').value     = c.taxId     || '';
  document.getElementById('mc-segment').value   = c.segment   || '';
  document.getElementById('mc-discount').value  = c.discount  || '';
  document.getElementById('mc-note').value      = c.note      || '';
  document.getElementById('mc-currency').value  = c.defaults?.currency  || '';
  document.getElementById('mc-lang').value      = c.defaults?.lang      || '';
  document.getElementById('mc-incoterm').value  = c.defaults?.incoterm  || '';
  document.getElementById('mc-payment').value   = c.defaults?.payment   || '';
  document.getElementById('mc-leadtime').value  = c.defaults?.leadTime  || '';
  document.getElementById('mc-creditlimit').value = c.creditLimit || '';
  document.getElementById('custModal').classList.add('open');
}
function closeCustModal() { document.getElementById('custModal').classList.remove('open'); editingCustomerIdx=null; }

function normalizeCompanyName(s) {
  return (s||'').toLowerCase()
    .replace(/[.,'"]/g,'')
    .replace(/\b(ltd|sti|şti|a\.?ş|inc|gmbh|llc|co|company|şirketi|limited)\b/g,'')
    .replace(/\s+/g,' ')
    .trim();
}
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if(!m) return n; if(!n) return m;
  const d = Array.from({length:m+1}, (_,i)=>[i].concat(Array(n).fill(0)));
  for(let j=0;j<=n;j++) d[0][j]=j;
  for(let i=1;i<=m;i++){
    for(let j=1;j<=n;j++){
      d[i][j] = a[i-1]===b[j-1] ? d[i-1][j-1] : 1+Math.min(d[i-1][j], d[i][j-1], d[i-1][j-1]);
    }
  }
  return d[m][n];
}
function findSimilarCustomer(company, custs) {
  const norm = normalizeCompanyName(company);
  if(!norm) return null;
  let best = null, bestScore = 0;
  custs.forEach(function(c){
    const cn = normalizeCompanyName(c.company);
    if(!cn) return;
    if(cn === norm) { best = c; bestScore = 1; return; }
    const dist = levenshtein(norm, cn);
    const maxLen = Math.max(norm.length, cn.length);
    const score = 1 - (dist / maxLen);
    const substrMatch = norm.length>3 && cn.length>3 && (cn.includes(norm) || norm.includes(cn));
    const finalScore = substrMatch ? Math.max(score, 0.88) : score;
    if(finalScore > bestScore) { bestScore = finalScore; best = c; }
  });
  return bestScore >= 0.82 ? best : null;
}

// Segment seçilince, indirim alanı boşsa o segmente uygun tipik indirimi öner
// (kullanıcı sonradan değiştirebilir, sadece hızlandırma amaçlı)
// Incoterm'e göre Navlun/Sigorta alanlarını göster/gizle.
// CFR/CIF/CPT/CIP/DAP/DDP navlunu satıcı üstlenir -> alan görünür.
// Sadece CIF/CIP'de sigorta satıcı tarafından ayrıca belgelenir.
const FREIGHT_TERMS = new Set(['CFR','CIF','CPT','CIP','DAP','DDP']);
const INSURANCE_TERMS = new Set(['CIF','CIP']);
function updateIncotermFields() {
  const term = document.getElementById('pfPriceTerm')?.value || 'EXW';
  const fRow = document.getElementById('pf-freight-row');
  const iRow = document.getElementById('pf-insurance-row');
  if (fRow) fRow.style.display = FREIGHT_TERMS.has(term) ? 'block' : 'none';
  if (iRow) iRow.style.display = INSURANCE_TERMS.has(term) ? 'block' : 'none';
  if (!FREIGHT_TERMS.has(term)) { const el=document.getElementById('pfFreight'); if(el) el.value=''; }
  if (!INSURANCE_TERMS.has(term)) { const el=document.getElementById('pfInsurance'); if(el) el.value=''; }
}
function getFreightInsurance() {
  const term = document.getElementById('pfPriceTerm')?.value || 'EXW';
  const freight = FREIGHT_TERMS.has(term) ? (parseFloat(document.getElementById('pfFreight')?.value)||0) : 0;
  const insurance = INSURANCE_TERMS.has(term) ? (parseFloat(document.getElementById('pfInsurance')?.value)||0) : 0;
  const containerFee = parseFloat(document.getElementById('pfContainerFee')?.value)||0;
  return { freight, insurance, containerFee };
}

// Toplam mal bedelinden yapılan özel indirim (yüzde veya sabit tutar).
function getSpecialDiscount(goods) {
  const v = parseFloat(document.getElementById('pfSpecDisc')?.value)||0;
  const type = document.getElementById('pfSpecDiscType')?.value || 'pct';
  let amount = type==='pct' ? goods*Math.min(v,100)/100 : v;
  amount = Math.max(0, Math.min(amount, goods));
  amount = Math.round(amount*100)/100;
  return { amount, value:v, type };
}
function onSpecDiscChange() {
  const goods = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const sd = getSpecialDiscount(goods);
  const sym = currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  const info = document.getElementById('pfSpecDiscInfo');
  if(info) info.textContent = sd.amount>0 ? ('İndirim: − '+sym+sd.amount.toFixed(2)+' → Net toplam: '+sym+(goods-sd.amount).toFixed(2)) : '';
  updateTotals();
}
const SPEC_DISC_LABEL = { en:'Special Discount', tr:'Özel İndirim', fr:'Remise spéciale', de:'Sonderrabatt', ar:'خصم خاص' };
const NET_TOTAL_LABEL = { en:'NET TOTAL', tr:'NET TOPLAM', fr:'TOTAL NET', de:'NETTOBETRAG', ar:'الصافي' };

function segmentDefaultDiscount(sel) {
  const map = { new: 0, standard: 3, gold: 5, platinum: 8 };
  const discEl = document.getElementById('mc-discount');
  if (discEl && !discEl.value && sel.value in map) {
    discEl.value = map[sel.value];
  }
}

function saveCustomer() {
  const company = document.getElementById('mc-company').value.trim();
  if(!company) { showToast('Company name required'); return; }
  const custs = getCustomers();

  // Duplicate check — only on new entry
  if(editingCustomerIdx === null) {
    const similar = findSimilarCustomer(company, custs);
    if(similar) {
      const proceed = confirm('"'+company+'" firması "'+similar.company+'" ile çok benzer görünüyor — zaten kayıtlı olabilir.\n\nYine de YENİ ayrı kayıt olarak eklemek istiyor musun?\n(İptal = eklemekten vazgeç, mevcut kaydı kullan)');
      if(!proceed) { showToast('Eklenmedi — mevcut kayıt: '+similar.company); return; }
    }
  }

  const disc = parseFloat(document.getElementById('mc-discount').value)||0;
  const obj = {
    company,
    contact:  document.getElementById('mc-contact').value.trim(),
    country:  document.getElementById('mc-country').value.trim(),
    phone:    document.getElementById('mc-phone').value.trim(),
    email:    document.getElementById('mc-email').value.trim(),
    address:  document.getElementById('mc-address').value.trim(),
    shipAddress: document.getElementById('mc-shipaddress').value.trim(),
    taxId:    document.getElementById('mc-taxid').value.trim(),
    segment:  document.getElementById('mc-segment').value || '',
    discount: disc,
    creditLimit: parseFloat(document.getElementById('mc-creditlimit').value) || 0,
    note:     document.getElementById('mc-note').value.trim(),
    defaults: {
      currency: document.getElementById('mc-currency').value  || null,
      lang:     document.getElementById('mc-lang').value      || null,
      incoterm: document.getElementById('mc-incoterm').value.trim() || null,
      payment:  document.getElementById('mc-payment').value.trim()  || null,
      leadTime: document.getElementById('mc-leadtime').value.trim() || null,
    }
  };
  // Remove null defaults to keep object clean
  Object.keys(obj.defaults).forEach(k=>{ if(!obj.defaults[k]) delete obj.defaults[k]; });

  if(editingCustomerIdx !== null) {
    custs[editingCustomerIdx] = { ...custs[editingCustomerIdx], ...obj };
    saveCustomers(custs);
    closeCustModal(); renderCustomers(); showToast('✓ Güncellendi: '+company);
  } else {
    custs.push(obj);
    saveCustomers(custs);
    closeCustModal(); renderCustomers(); showToast(u('toast_cust_saved')+' '+company);
  }
}

function loadCustomer(i) {
  const c = getCustomers()[i]; if(!c) return;
  document.getElementById('buyerCompany').value  = c.company  || '';
  document.getElementById('buyerContact').value  = c.contact  || '';
  document.getElementById('buyerCountry').value  = c.country  || '';
  document.getElementById('buyerPhone').value    = c.phone    || '';
  document.getElementById('buyerEmail').value    = c.email    || '';
  document.getElementById('buyerAddress').value  = c.address  || '';
  document.getElementById('buyerShipAddress').value = c.shipAddress || '';
  document.getElementById('buyerTaxId').value    = c.taxId    || '';

  const d = c.defaults || {};
  const applied = [];

  // Currency
  if(d.currency) { setCurrency(d.currency); applied.push(d.currency); }
  // Language
  { const lg = d.lang || countryToLang(c.country); if(lg) { const el=document.getElementById('pfLang'); if(el) { el.value=lg; applied.push(lg.toUpperCase()); } } }
  // Incoterm / price term
  if(d.incoterm) { const el=document.getElementById('pfPriceTerm'); if(el) { el.value=d.incoterm; applied.push(d.incoterm); } }
  updateIncotermFields();
  // Payment terms
  if(d.payment) { const el=document.getElementById('pfPayment'); if(el) el.value=d.payment; }
  // Lead time
  if(d.leadTime) { const el=document.getElementById('pfLeadTime'); if(el) el.value=d.leadTime; }
  // Discount
  if(c.discount > 0) {
    document.getElementById('discVal').value = c.discount;
    orderItems.forEach(it=>{
      if(isNoDiscountItem(it.id)) it.unitPrice=it.listPrice;
      else it.unitPrice=parseFloat((it.listPrice*(1-c.discount/100)).toFixed(2));
    });
    renderOrder();
    applied.push('%'+c.discount+' indirim');
  }

  const summary = applied.length ? ' · ⚡ '+applied.join(' · ') : '';
  showToast('✓ Yüklendi: '+c.company+summary);
  showTab('order');
  setTimeout(function(){ checkCreditLimit(c.company); }, 900);

  // Kayıtlı sipariş şablonu varsa, mevcut satırların üzerine yüklemeyi teklif et
  if (c.template && c.template.length) {
    setTimeout(function(){
      const ok = confirm('"'+c.company+'" için kayıtlı bir sipariş şablonu var ('+c.template.length+' kalem).\n\nŞimdi yüklensin mi? Mevcut sipariş satırları değişecek.');
      if (ok) {
        orderItems = JSON.parse(JSON.stringify(c.template));
        migrateFabricsField(orderItems);
        renderOrder();
        showToast('📦 Şablon yüklendi: '+c.template.length+' kalem');
      }
    }, 1100);
  }
}

function deleteCustomer(i) {
  if(!confirm('Delete this customer?')) return;
  const custs=getCustomers();
  const deleted=custs[i];
  custs.splice(i,1); saveCustomers(custs);
  // cloud delete disabled - local only
  renderCustomers(); showToast(u('toast_cust_deleted'));
}

function loadPipelineCompany(i) {
  const c=PIPELINE_COMPANIES[i]; if(!c) return;
  document.getElementById('buyerCompany').value=c.name||'';
  document.getElementById('buyerContact').value=c.contact||'';
  document.getElementById('buyerCountry').value=c.country||'';
  document.getElementById('buyerPhone').value=c.phone||'';
  document.getElementById('buyerEmail').value=c.email||'';
  document.getElementById('buyerAddress').value=c.address||'';
  // Auto-set currency and language
  if(c.currency) { setCurrency(c.currency); }
  if(c.lang) { const el=document.getElementById('pfLang'); if(el) el.value=c.lang; }
  showTab('order'); showToast('⚡ Loaded: '+c.name+' · '+c.currency+' · '+c.lang.toUpperCase());
}

function saveCurrentAsCust() {
  const company = document.getElementById('buyerCompany').value.trim();
  if(!company) { showToast('Fill company name first'); return; }
  const custs=getCustomers();
  const existing=custs.findIndex(c=>c.company.toLowerCase()===company.toLowerCase());
  const disc=parseFloat(document.getElementById('discVal').value)||0;
  const currentDefaults = {
    currency: currency||null,
    lang:     document.getElementById('pfLang')?.value||null,
    incoterm: document.getElementById('pfPriceTerm')?.value||null,
    payment:  document.getElementById('pfPayment')?.value||null,
    leadTime: document.getElementById('pfLeadTime')?.value||null,
  };
  Object.keys(currentDefaults).forEach(k=>{ if(!currentDefaults[k]) delete currentDefaults[k]; });
  const obj={company, contact:document.getElementById('buyerContact').value, country:document.getElementById('buyerCountry').value, phone:document.getElementById('buyerPhone').value, email:document.getElementById('buyerEmail').value, address:document.getElementById('buyerAddress').value, shipAddress:document.getElementById('buyerShipAddress')?.value||'', taxId:document.getElementById('buyerTaxId')?.value||'', discount:disc, defaults:currentDefaults};
  if(existing>=0) {
    custs[existing]={...custs[existing], ...obj};
    saveCustomers(custs); showToast(u('toast_cust_updated')+' '+company+' (varsayılanlar güncellendi)');
  } else {
    custs.push(obj); saveCustomers(custs); showToast(u('toast_cust_saved')+' '+company);
  }
  renderCustomers();
}

// Mevcut sipariş satırlarını, kayıtlı müşteri kaydına "tipik sipariş şablonu" olarak kaydeder.
// Sonraki seferde bu müşteri yüklendiğinde tek onayla aynı kalemler tekrar eklenebilir.
function saveOrderTemplate() {
  if (!orderItems.length) { showToast('Şablon olarak kaydedilecek ürün yok'); return; }
  const company = document.getElementById('buyerCompany').value.trim();
  if (!company) { showToast('Önce firma adını gir'); return; }
  const custs = getCustomers();
  const idx = custs.findIndex(c=>c.company.toLowerCase()===company.toLowerCase());
  if (idx < 0) {
    if (!confirm('"'+company+'" kayıtlı müşteri değil. Önce müşteri olarak kaydedilsin mi?')) return;
    saveCurrentAsCust();
  }
  const custs2 = getCustomers();
  const idx2 = custs2.findIndex(c=>c.company.toLowerCase()===company.toLowerCase());
  if (idx2 < 0) { showToast('Müşteri kaydı bulunamadı'); return; }
  custs2[idx2].template = JSON.parse(JSON.stringify(orderItems));
  custs2[idx2].templateSavedAt = new Date().toISOString();
  saveCustomers(custs2);
  showToast('📦 Sipariş şablonu kaydedildi: '+orderItems.length+' kalem');
  renderCustomers();
}

// ============================================================
// PROFORMA HISTORY (localStorage)
// ============================================================
function getHistory() { try { return JSON.parse(localStorage.getItem('morello_history')||'[]'); } catch{return[];} }
// Recompute a record's total CBM from current CBM_DATA (so recalibrated volumes reflect in old records).
// Falls back to the stored per-item cbm, then the stored total.
function recalcHistCBM(h) {
  if(!h || !Array.isArray(h.items) || !h.items.length) return h && h.cbm ? h.cbm : '0.00';
  let total = 0, ok = false;
  h.items.forEach(function(it){
    const cur = (typeof CBM_DATA!=='undefined' && CBM_DATA[it.id]!=null) ? CBM_DATA[it.id] : (it.cbm||0);
    if(cur) ok = true;
    total += cur * (it.qty||1);
  });
  return ok ? total.toFixed(2) : (h.cbm||'0.00');
}
function saveHistory(arr) { localStorage.setItem('morello_history', JSON.stringify(arr, function(k,v){ return k==='_ri'?undefined:v; })); }

function saveToHistory() {
  if(!orderItems.length) { showToast('Add products first'); return; }
  const pi = document.getElementById('piNumber').value;
  const buyer = document.getElementById('buyerCompany').value||'Unknown Buyer';
  const goodsSum0 = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const total = goodsSum0 - getSpecialDiscount(goodsSum0).amount;
  const sym = currency==='EUR'?'€':'$';
  const hist = getHistory();
  const cbmTotal=orderItems.reduce((s,i)=>s+(i.cbm||0)*i.qty,0);
  hist.unshift({ pi, buyer, total:sym+total.toFixed(2), currency, date:new Date().toLocaleDateString('en-GB'), cbm:cbmTotal.toFixed(2), status:'Draft', items:JSON.parse(JSON.stringify(orderItems)), buyer_data:{ company:document.getElementById('buyerCompany').value, contact:document.getElementById('buyerContact').value, country:document.getElementById('buyerCountry').value, phone:document.getElementById('buyerPhone').value, email:document.getElementById('buyerEmail').value, address:document.getElementById('buyerAddress').value, shipAddress:document.getElementById('buyerShipAddress')?.value||'', taxId:document.getElementById('buyerTaxId')?.value||'' }, settings:{ piNumber:pi, priceTerm:document.getElementById('pfPriceTerm').value, payment:document.getElementById('pfPayment').value, leadTime:document.getElementById('pfLeadTime').value, validity:document.getElementById('pfValidity').value, date:document.getElementById('pfDate').value, freight:parseFloat(document.getElementById('pfFreight')?.value)||0, insurance:parseFloat(document.getElementById('pfInsurance')?.value)||0, containerFee:parseFloat(document.getElementById('pfContainerFee')?.value)||0, specDisc:parseFloat(document.getElementById('pfSpecDisc')?.value)||0, specDiscType:document.getElementById('pfSpecDiscType')?.value||'pct' }, shipment:getShipBlock(), fx: (loadedFxLock || { eurTry: parseFloat(document.getElementById('fx-eur-try')?.value)||53, usdTry: parseFloat(document.getElementById('fx-usd-try')?.value)||46, lockedAt: new Date().toISOString() }) });
  if(hist.length>50) hist.splice(50);
  loadedFxLock = hist[0].fx;
  saveHistory(hist);
  saveHistoryToCloud(hist[0]);
  const lockedRateShown = currency==='USD' ? hist[0].fx.usdTry : hist[0].fx.eurTry;
  renderHistory(); showToast(u('toast_saved')+' '+pi+(currency!=='TRY'?' · Kur kilitlendi: 1'+currency+'='+lockedRateShown.toFixed(2)+'₺':''));
}


// ============================================================
// FX CALCULATOR
// ============================================================
function calcFX() {
  const eurTry = parseFloat(document.getElementById('fx-eur-try')?.value)||53;
  const usdTry = parseFloat(document.getElementById('fx-usd-try')?.value)||46;
  const total = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty, 0);
  if(!total || !orderItems.length) { const el=document.getElementById('fx-order-try'); if(el) el.textContent='—'; return; }
  const cur = currency;
  const rate = cur==='EUR' ? eurTry : cur==='USD' ? usdTry : 1;
  const tryTotal = cur==='TRY' ? total : total * rate;
  const el = document.getElementById('fx-order-try');
  if(el) el.textContent = '₺'+tryTotal.toLocaleString('tr-TR',{minimumFractionDigits:0,maximumFractionDigits:0});
}

async function fetchLiveRates() {
  const btn = document.querySelector('.fx-live-badge');
  if(btn) { btn.textContent='⏳ Loading…'; }
  try {
    const r = await fetch('https://api.exchangerate-api.com/v4/latest/EUR');
    const data = await r.json();
    const tryRate = data.rates['TRY'];
    const usdRate = data.rates['USD'];
    if(tryRate) {
      document.getElementById('fx-eur-try').value = (tryRate).toFixed(2);
      document.getElementById('fx-usd-try').value = (tryRate/usdRate).toFixed(2);
      calcFX();
      showToast('✓ Live rates loaded · EUR/TRY: '+tryRate.toFixed(2));
    }
  } catch(e) {
    showToast('⚠ Rate fetch failed — check connection');
  }
  if(btn) btn.textContent='🔄 Live';
}

// ============================================================
// ORDER SUMMARY (Internal Doc)
// ============================================================
function showSummary() {
  if(!orderItems.length) { showToast('Add products first'); return; }
  const cur = currency;
  const sym = cur==='TRY'?'₺':cur==='EUR'?'€':'$';
  const total = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const listTotal = orderItems.reduce((s,i)=>s+i.listPrice*i.qty,0);
  const saving = listTotal - total;
  const cbm = orderItems.reduce((s,i)=>s+(i.cbm||0)*i.qty,0);
  const now = new Date().toLocaleDateString('tr-TR',{year:'numeric',month:'long',day:'numeric'});
  const piNo = document.getElementById('piNumber')?.value||'—';
  const buyer = document.getElementById('buyerCompany')?.value||'—';
  const isSofa = nonServiceItems(orderItems).every(i=>SOFA_SUFFIXES.some(s=>i.id.endsWith('-'+s)));
  const mode = isSofa?'🛋 Sofa':'📦 Mobilya';

  // Rows
  let rows='';
  orderItems.forEach((item,i)=>{
    const disc=item.listPrice>0?((1-item.unitPrice/item.listPrice)*100):0;
    const sd=getStock(); const sv=sd[item.id]||'In Stock';
    const stColor=sv==='In Stock'?'#065F46':sv.includes('25d')||sv.includes('45d')?'#1D4ED8':'#92400E';
    const sumImg = IMGS[item.id]
      ? '<img src="'+IMGS[item.id]+'" loading="lazy" style="width:44px;height:36px;object-fit:contain;display:block;border-radius:3px;border:1px solid #E5E7EB;">'
      : '<div style="width:44px;height:36px;background:#F3F4F6;border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:14px;">📦</div>';
    rows+=`<tr>
      <td>${i+1}</td>
      <td style="width:52px;text-align:center;padding:3px;">${sumImg}</td>
      <td><strong>${item.name}</strong>${item.note?'<br><span style="font-size:9px;color:#888;font-style:italic;">'+item.note+'</span>':''}${item.endCustomer?'<br><span style="font-size:9px;font-weight:700;color:#5B21B6;">👤 '+item.endCustomer+'</span>':''}</td>
      <td class="r">${item.qty}</td>
      <td class="r">${sym}${item.listPrice.toFixed(2)}</td>
      <td class="r">${disc>0.05?'-'+disc.toFixed(1)+'%':'—'}</td>
      <td class="r" style="font-weight:700;">${sym}${item.unitPrice.toFixed(2)}</td>
      <td class="r" style="font-weight:700;">${sym}${(item.unitPrice*item.qty).toFixed(2)}</td>
      <td class="r" style="color:#888;">${item.cbm?item.cbm.toFixed(2):'—'}</td>
      <td style="color:${stColor};font-size:9px;font-weight:700;">${sv}</td>
    </tr>`;
  });

  // Container summary
  const contHtml = buildContainerHTML(cbm);

  // FX conversion
  const eurTry = parseFloat(document.getElementById('fx-eur-try')?.value)||53;
  const usdTry = parseFloat(document.getElementById('fx-usd-try')?.value)||46;
  const rate = cur==='EUR'?eurTry:cur==='USD'?usdTry:1;
  const tryAmt = cur==='TRY'?total:total*rate;
  const fxLine = cur!=='TRY' ? `<span style="font-size:11px;color:#888;">= ₺${tryAmt.toLocaleString('tr-TR',{minimumFractionDigits:0,maximumFractionDigits:0})} @ ${rate.toFixed(2)}</span>` : '';

  document.getElementById('summary-print').innerHTML = `
    <div class="sum-title">
      <div>
        <div style="font-size:10px;color:#888;letter-spacing:2px;text-transform:uppercase;margin-bottom:4px;">SİPARİŞ ÖZETİ — İÇ BELGE</div>
        <img src="data:image/webp;base64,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" style="height:32px;object-fit:contain;display:block;margin-bottom:4px;" alt="Morello">
      </div>
      <div style="text-align:right;font-size:11px;color:#888;">
        <div>${piNo}</div>
        <div>${now}</div>
        <div style="margin-top:4px;">${buyer}</div>
      </div>
    </div>

    <table class="sum-table">
      <thead><tr>
        <th style="width:20px;">#</th>
        <th style="width:52px;text-align:center;">Görsel</th>
        <th>Ürün</th>
        <th class="r" style="width:32px;">Adet</th>
        <th class="r" style="width:72px;">Liste</th>
        <th class="r" style="width:48px;">İsk.</th>
        <th class="r" style="width:72px;">Birim</th>
        <th class="r" style="width:80px;">Toplam</th>
        <th class="r" style="width:40px;">CBM</th>
        <th style="width:72px;">Stok</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="sum-totals">
      <div class="sum-total-box">
        <div class="stb-lbl">Toplam Tutar</div>
        <div class="stb-val">${sym}${total.toFixed(2)}</div>
        <div style="font-size:10px;color:#888;margin-top:2px;">${fxLine}</div>
      </div>
      ${saving>0?`<div class="sum-total-box">
        <div class="stb-lbl">İndirim</div>
        <div class="stb-val" style="color:#059669;">-${sym}${saving.toFixed(2)}</div>
      </div>`:''}
      <div class="sum-total-box">
        <div class="stb-lbl">Toplam CBM</div>
        <div class="stb-val">${cbm.toFixed(2)} m³</div>
        <div style="font-size:10px;color:#888;margin-top:2px;">${mode}</div>
      </div>
      <div class="sum-total-box">
        <div class="stb-lbl">Kalemler</div>
        <div class="stb-val">${orderItems.length}</div>
        <div style="font-size:10px;color:#888;margin-top:2px;">${cur}</div>
      </div>
    </div>

    ${contHtml}

    <div class="sum-note">Bu belge iç kullanım içindir — müşteriye gönderilmez. Tarih: ${now}</div>
  `;
  document.getElementById('summary-overlay').style.display='block';
  window.scrollTo(0,0);
}
function closeSummary() { document.getElementById('summary-overlay').style.display='none'; }

// ============================================================
// HISTORY — filter by company / PI / status
// ============================================================
function renderHistory() {
  const list=document.getElementById('histList');
  const search=(document.getElementById('histSearch')?.value||'').toLowerCase();
  const statusFilter=document.getElementById('histStatusFilter')?.value||'all';
  let hist=getHistory();
  hist.forEach(function(h,i){ h._ri=i; }); // stamp real index BEFORE filtering (PI+date can be duplicated)
  const isTrashView = statusFilter==='trash';
  // Filter
  hist = isTrashView ? hist.filter(h=>h.trashed) : hist.filter(h=>!h.trashed);
  if(search) hist=hist.filter(h=>(h.buyer||'').toLowerCase().includes(search)||(h.pi||'').toLowerCase().includes(search));
  if(!isTrashView && statusFilter!=='all') hist=hist.filter(h=>(h.status||'Draft')===statusFilter);
  if(!hist.length) { list.innerHTML='<div class="empty-hist"><span class="ei">'+(isTrashView?'🗑️':'🔍')+'</span>'+(isTrashView?'Çöp kutusu boş.':'Sonuç bulunamadı.')+'</div>'; return; }
  // Count label
  const allHist=getHistory();
  list.innerHTML='<div style="padding:5px 12px;font-size:10px;color:var(--muted);background:var(--surface2);border-bottom:1px solid var(--border);">'+hist.length+' proforma'+(isTrashView?' (çöp kutusu)':(search||statusFilter!=='all'?' (filtered)':''))+'</div>';
  const ul=document.createElement('div'); ul.className='hist-list';
  hist.forEach((h,i) => {
    // Real index in full history (stamped before filtering — safe with duplicate PI+date)
    const realIdx=h._ri;
    const row=document.createElement('div'); row.className='hist-item';
    const stClass=['st-draft','st-sent','st-confirmed','st-production','st-shipped','st-draft'];
    const stLabels=['Draft','Sent','Confirmed','Production','Shipped','Lost'];
    const stIdx=stLabels.indexOf(h.status||'Draft');
    const stCls=stClass[stIdx>=0?stIdx:0];
    const canDeposit = !isTrashView && (h.approval || ['Confirmed','Production','Shipped'].includes(h.status));
    const actionsHtml = isTrashView
      ? '<button class="hist-load-btn" onclick="restoreHistory('+realIdx+')">♻ Geri Al</button><button class="hist-del-btn" onclick="permanentlyDeleteHistory('+realIdx+')">Kalıcı Sil</button>'
      : '<button class="hist-load-btn" onclick="loadHistory('+realIdx+')">Load</button><button class="hist-load-btn" title="Tekrar Sipariş — yeni taslak olarak kopyala" onclick="reorderFromHistory('+realIdx+')">🔁</button><button class="hist-load-btn" title="Tahsilat / Ödemeler" onclick="showPayments('+realIdx+')">💳</button>'+((h.status!=='Lost'&&h.status!=='Shipped')?'<button class="hist-del-btn" title="Kayıp olarak işaretle" onclick="markAsLost('+realIdx+')">📉</button>':'')+'<button class="hist-load-btn" title="Ekler (B/L, swift, gümrük evrakı)" onclick="showAttachments('+realIdx+')">📎</button>'+(canDeposit?'<button class="hist-load-btn" title="Kapora Faturası (30%)" style="background:var(--success-bg);color:var(--success);" onclick="showDepositInvoice('+realIdx+')">💰</button>':'')+'<button class="hist-del-btn" onclick="deleteHistory('+realIdx+')">×</button>';
    row.innerHTML=`
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="hist-pi">${h.pi}</span>
          ${isTrashView ? '' : '<button class="status-badge '+stCls+'" onclick="cycleStatus('+realIdx+',event)">'+(h.status||'Draft')+'</button>'}
        </div>
        <div class="hist-buyer">${h.buyer} · ${h.date}${(function(){var c=recalcHistCBM(h);return c&&c!='0.00'?' · <span class="hist-cbm">'+c+' m³</span>':'';})()}${h.fx&&h.currency!=='TRY'?' · <span class="hist-cbm" title="Kayıt anındaki kur">₺'+(h.currency==='USD'?h.fx.usdTry:h.fx.eurTry).toFixed(2)+'</span>':''} <span class="hist-cbm" data-view-pi="${h.pi}" style="color:#60A5FA;"></span>${h.approval?' <span class="hist-cbm" style="color:var(--success);" title="'+h.approval.name+' tarafından onaylandı — '+new Date(h.approval.at).toLocaleString('tr-TR')+'">✅ '+h.approval.name+'</span>':''}${(function(){const tot=piTotalNum(h),paid=piPaidNum(h);if(paid<=0)return '';const rem=tot-paid;return rem>0.01?' <span class="hist-cbm" style="color:var(--warning);" title="Alınan: '+paid.toFixed(0)+' / Kalan: '+rem.toFixed(0)+'">💰 %'+Math.round(paid/tot*100)+'</span>':' <span class="hist-cbm" style="color:var(--success);" title="Tamamı tahsil edildi">💰 ödendi</span>';})()}${/\-R\d+$/.test(h.pi)?' <span class="hist-cbm" style="color:#A78BFA;cursor:pointer;" title="Önceki revizyonla karşılaştır" onclick="event.stopPropagation();showRevisionDiff('+realIdx+')">🔄 diff</span>':''}${h.status==='Lost'&&h.lostReason?' <span class="hist-cbm" style="color:var(--danger);">📉 '+h.lostReason+'</span>':''}</div>
      </div>
      <div class="hist-total">${h.total}</div>
      <div class="hist-actions">${actionsHtml}</div>`;
    ul.appendChild(row);
  });
  list.appendChild(ul);
  refreshViewBadges();
}

function loadHistory(i) {
  const h=getHistory()[i]; if(!h) return;
  if(!confirm(`Load proforma ${h.pi}? Current order will be replaced.`)) return;
  orderItems=JSON.parse(JSON.stringify(h.items));
  migrateFabricsField(orderItems);
  // Refresh CBM from current CBM_DATA so old records pick up recalibrated volumes
  orderItems.forEach(function(it){ if(CBM_DATA[it.id]!=null) it.cbm = CBM_DATA[it.id]; });
  currency=h.currency; { const _pc=document.getElementById('pfCurrency'); if(_pc) _pc.value=currency; }
  document.querySelectorAll('.cur-btn').forEach(b=>b.classList.toggle('active',b.textContent===currency));
  document.getElementById('buyerCompany').value=h.buyer_data?.company||'';
  document.getElementById('buyerContact').value=h.buyer_data?.contact||'';
  document.getElementById('buyerCountry').value=h.buyer_data?.country||'';
  document.getElementById('buyerPhone').value=h.buyer_data?.phone||'';
  document.getElementById('buyerEmail').value=h.buyer_data?.email||'';
  document.getElementById('buyerAddress').value=h.buyer_data?.address||'';
  document.getElementById('buyerShipAddress').value=h.buyer_data?.shipAddress||'';
  document.getElementById('buyerTaxId').value=h.buyer_data?.taxId||'';
  if(h.settings) { document.getElementById('piNumber').value=h.settings.piNumber||''; document.getElementById('pfPriceTerm').value=h.settings.priceTerm||'EXW'; document.getElementById('pfPayment').value=h.settings.payment||''; document.getElementById('pfLeadTime').value=h.settings.leadTime||''; document.getElementById('pfValidity').value=h.settings.validity||''; document.getElementById('pfDate').value=h.settings.date||''; document.getElementById('pfFreight').value=h.settings.freight||''; document.getElementById('pfInsurance').value=h.settings.insurance||''; document.getElementById('pfContainerFee').value=h.settings.containerFee||''; document.getElementById('pfSpecDisc').value=h.settings.specDisc||''; document.getElementById('pfSpecDiscType').value=h.settings.specDiscType||'pct'; }
  updateIncotermFields();
  refreshDepositMini();
  loadShipDraft(h.shipment || {});
  loadedFxLock = h.fx || null;
  renderOrder(); buildCatalog(); showTab('order'); showToast('✓ Loaded: '+h.pi+(h.fx?' · Kilitli kur: 1'+h.currency+'='+(h.currency==='USD'?h.fx.usdTry:h.fx.eurTry).toFixed(2)+'₺':''));
}

function reorderFromHistory(i) {
  const h=getHistory()[i]; if(!h) return;
  if(!confirm(`"${h.pi}" siparişini temel alarak yeni bir taslak oluşturulsun mu? Yeni bir PI numarası atanacak, eski kayıt değişmeyecek.`)) return;
  orderItems=JSON.parse(JSON.stringify(h.items));
  migrateFabricsField(orderItems);
  loadedFxLock = null; // fresh draft locks its own rate on next save
  // Reset prices to current list price / re-link package & cbm data in case catalog changed since
  orderItems.forEach(function(it){
    const cat = findItem(it.id);
    if(cat) {
      const lp = getP(cat) ?? (currency==='EUR'?cat.usd:cat.eur);
      if(lp!=null) { it.listPrice = lp; it.unitPrice = lp; }
    }
    it.cbm = CBM_DATA[it.id] || it.cbm || 0;
  });
  currency=h.currency; { const _pc=document.getElementById('pfCurrency'); if(_pc) _pc.value=currency; }
  document.querySelectorAll('.cur-btn').forEach(b=>b.classList.toggle('active',b.textContent===currency));
  document.getElementById('buyerCompany').value=h.buyer_data?.company||'';
  document.getElementById('buyerContact').value=h.buyer_data?.contact||'';
  document.getElementById('buyerCountry').value=h.buyer_data?.country||'';
  document.getElementById('buyerPhone').value=h.buyer_data?.phone||'';
  document.getElementById('buyerEmail').value=h.buyer_data?.email||'';
  document.getElementById('buyerAddress').value=h.buyer_data?.address||'';
  document.getElementById('buyerShipAddress').value=h.buyer_data?.shipAddress||'';
  document.getElementById('buyerTaxId').value=h.buyer_data?.taxId||'';
  if(h.settings) { document.getElementById('pfPriceTerm').value=h.settings.priceTerm||'EXW'; document.getElementById('pfPayment').value=h.settings.payment||''; document.getElementById('pfLeadTime').value=h.settings.leadTime||''; document.getElementById('pfValidity').value=h.settings.validity||''; document.getElementById('pfFreight').value=h.settings.freight||''; document.getElementById('pfInsurance').value=h.settings.insurance||''; document.getElementById('pfContainerFee').value=h.settings.containerFee||''; document.getElementById('pfSpecDisc').value=h.settings.specDisc||''; document.getElementById('pfSpecDiscType').value=h.settings.specDiscType||'pct'; }
  updateIncotermFields();
  document.getElementById('piNumber').value = getNextPI();
  document.getElementById('pfDate').value = new Date().toISOString().split('T')[0];
  clearShipDraft();
  renderOrder(); buildCatalog(); showTab('order'); showToast('✓ Yeni taslak oluşturuldu: '+document.getElementById('piNumber').value);
}

function deleteHistory(i) {
  if(!confirm('Bu proformayı çöp kutusuna taşı?')) return;
  const hist=getHistory();
  hist[i].trashed = true;
  hist[i].trashedAt = new Date().toISOString();
  saveHistory(hist);
  if(hist[i]._supa_id) saveHistoryToCloud(hist[i]);
  renderHistory(); showToast('🗑 Çöp kutusuna taşındı');
}

function restoreHistory(i) {
  const hist=getHistory();
  if(!hist[i]) return;
  hist[i].trashed = false;
  delete hist[i].trashedAt;
  saveHistory(hist);
  if(hist[i]._supa_id) saveHistoryToCloud(hist[i]);
  renderHistory(); showToast('♻ Geri alındı: '+hist[i].pi);
}

function permanentlyDeleteHistory(i) {
  if(!confirm('Bu proforma kalıcı olarak silinecek, geri alınamaz. Emin misin?')) return;
  const hist=getHistory();
  const deleted=hist[i];
  hist.splice(i,1); saveHistory(hist);
  if(deleted?._supa_id) deleteHistoryFromCloud(deleted._supa_id);
  renderHistory(); showToast(u('toast_hist_deleted'));
}

function clearHistory() {
  if(!confirm('Delete ALL history?')) return;
  saveHistory([]); renderHistory(); showToast('History cleared');
}

function cycleStatus(i, e) {
  e.stopPropagation();
  const statuses=['Draft','Sent','Confirmed','Production','Shipped'];
  const hist=getHistory();
  const cur=statuses.indexOf(hist[i].status||'Draft');
  hist[i].status=statuses[(cur+1)%statuses.length];
  saveHistory(hist);
  if(hist[i]._supa_id) saveHistoryToCloud(hist[i]);
  renderHistory();
  showToast(u('toast_status')+' '+hist[i].status);
}

// ============================================================
// TABS
// ============================================================
function showTab(tab) {
  const tabs=['order','container','customers','history','reports','price-editor','catalog-editor','setup'];
  document.querySelectorAll('.tab-btn').forEach((b,i)=>b.classList.toggle('active',tabs[i]===tab));
  document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
  document.getElementById('tab-'+tab).classList.add('active');
  if(tab==='container') { updateContainer(); renderFreightQuotes(); cxLoad(); }
  if(tab==='catalog-editor') renderCustomProducts();
  if(tab==='history') renderHistory();
  if(tab==='reports') renderReport('all');
  if(tab==='price-editor') renderPriceEditor();
}

// ============================================================
// PROFORMA PRINT
// ============================================================
function uploadLogo() {
  const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
  inp.onchange=e=>{ const file=e.target.files[0]; if(!file) return; const reader=new FileReader(); reader.onload=ev=>{ localStorage.setItem('morello_logo',ev.target.result); updateLogoPreview(); showToast('✓ Logo yüklendi'); }; reader.readAsDataURL(file); }; inp.click();
}
function removeLogo() { localStorage.removeItem('morello_logo'); updateLogoPreview(); showToast('Logo kaldırıldı'); }
function updateLogoPreview() {
  const logo=localStorage.getItem('morello_logo'); const el=document.getElementById('logo-preview-el'); if(!el) return;
  if(logo) { el.outerHTML='<img id="logo-preview-el" class="logo-preview" src="'+logo+'" style="width:120px;height:50px;object-fit:contain;border:1px solid var(--border);border-radius:4px;">'; }
  else { el.outerHTML='<div id="logo-preview-el" class="logo-preview">Logo yok</div>'; }
}



// ============================================================
// SOFA / CONTAINER HELPERS
// ============================================================


function isServiceItem(id) { return id==='CONT-FREIGHT'; }
function nonServiceItems(arr) { return (arr||[]).filter(function(i){ return !isServiceItem(i.id); }); }
function isSofaItem(itemId) {
  return SOFA_SUFFIXES.some(function(s){ return itemId.endsWith('-'+s); });
}
function getSofaUnitCBM(itemId) {
  // Use the calibrated CBM_DATA as the single source of truth.
  if(typeof CBM_DATA!=='undefined' && CBM_DATA[itemId]!=null) return CBM_DATA[itemId];
  // Fallback to suffix table only if an item is missing from CBM_DATA
  for(var i=0;i<SOFA_SUFFIXES.length;i++){
    if(itemId.endsWith('-'+SOFA_SUFFIXES[i])) return SOFA_UNIT_CBM[SOFA_SUFFIXES[i]]||0;
  }
  return 0;
}
function detectMode() {
  if(!orderItems.length) return 'furniture';
  const _ns = nonServiceItems(orderItems);
  return (_ns.length && _ns.every(function(i){ return isSofaItem(i.id); })) ? 'sofa' : 'furniture';
}



// ============================================================
// LOGO HELPER
// ============================================================
const MORELLO_LOGO_LIGHT = 'data:image/webp;base64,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';
function getPfLogoHtml() {
  const logo = localStorage.getItem('morello_logo');
  const src = logo || MORELLO_LOGO_LIGHT;
  return '<img src="' + src + '" style="height:42px;object-fit:contain;display:block;margin-bottom:4px;" alt="Morello">';
}

// ============================================================
// CONTAINER HELPER
// ============================================================
function buildContainerHTML(furnitureCBM) {
  const pfIsSofa = nonServiceItems(orderItems).every(function(i){ return SOFA_SUFFIXES.some(function(s){ return i.id.endsWith('-'+s); }); });
  let pfCBM = 0;
  if(pfIsSofa) { orderItems.forEach(function(i){ pfCBM += getSofaUnitCBM(i.id)*i.qty; }); }
  else { pfCBM = furnitureCBM; }
  if(pfCBM<=0) return '';
  const pfV=[{label:'20DC',m3:30.0},{label:'40HC',m3:70.0},{label:'Std TIR',m3:79.0},{label:'Mega TIR',m3:100.0}];
  let boxes='';
  pfV.forEach(function(v){
    var n=Math.ceil(pfCBM/v.m3);
    var fill=((pfCBM%v.m3)||v.m3)/v.m3*100;
    var borderColor=fill>=80?'#059669':fill>=50?'#F59E0B':'#EF4444';
    var bgColor=fill>=80?'#F0FDF4':fill>=50?'#FFFBEB':'#FFF5F5';
    var fillColor=fill>=80?'#059669':fill>=50?'#D97706':'#DC2626';
    boxes+='<div class="pf-cont-box" style="border-color:'+borderColor+';background:'+bgColor+';">'
      +'<div class="pf-cont-type">'+v.label+'</div>'
      +'<div class="pf-cont-count" style="color:'+fillColor+';">'+n+'</div>'
      +'<div class="pf-cont-m3">'+v.m3+' m\u00b3</div>'
      +'<div class="pf-cont-bar-wrap"><div class="pf-cont-bar" style="width:'+fill.toFixed(0)+'%;background:'+fillColor+';"></div></div>'
      +'<div class="pf-cont-fill" style="color:'+fillColor+';">'+fill.toFixed(0)+'% full</div>'
      +'</div>';
  });
  var singles=pfV.filter(function(v){return Math.ceil(pfCBM/v.m3)===1;});
  var best=singles.length>0?singles[singles.length-1]:pfV.reduce(function(a,b){return Math.ceil(pfCBM/a.m3)<=Math.ceil(pfCBM/b.m3)?a:b;});
  var bn=Math.ceil(pfCBM/best.m3);
  var bfill=(((pfCBM%best.m3)||best.m3)/best.m3*100).toFixed(0);
  var brem=(best.m3*bn-pfCBM).toFixed(2);
  var bestBg=bfill>=80?'#F0FDF4':'#FFFBEB';
  var bestColor=bfill>=80?'#065F46':'#92400E';
  return '<div class="pf-cont-section">'
    +'<div class="pf-cont-title">Container &amp; Vehicle Requirements</div>'
    +'<div class="pf-cont-grid">'+boxes+'</div>'
    +'<div class="pf-cont-best" style="background:'+bestBg+';color:'+bestColor+';">'
    +'\u2713 Recommended: '+bn+'\u00d7 '+best.label+' \u2014 '+bfill+'% full \u2014 '+brem+' m\u00b3 free'
    +'</div></div>'
    + buildTruckHTML(pfCBM, best)
    + buildTechTableHTML();
}

function buildTruckHTML(cbm, bestVehicle) {
  if(!cbm || !bestVehicle) return '';
  const cap = bestVehicle.m3;
  const fillPct = Math.min(100, cbm / cap * 100);
  const fp = fillPct.toFixed(0);
  const totalKg = orderItems.reduce(function(s,i){ const pd = PACKAGE_DATA[i.id]; return s + (pd ? pd.kg*i.qty : 0); }, 0);
  const MAX_KG = bestVehicle.label.includes('TIR') ? 24000 : 28600;
  const kgPct = Math.min(100, totalKg / MAX_KG * 100).toFixed(0);
  const fillColor = fillPct >= 80 ? '#059669' : fillPct >= 50 ? '#E8931A' : '#DC2626';
  const bodyX = 36, bodyY = 10, bodyW = 138, bodyH = 54;
  const fillW = Math.round(bodyW * fillPct / 100);
  const svg = '<svg width="180" height="80" viewBox="0 0 180 80" xmlns="http://www.w3.org/2000/svg">'
    +'<ellipse cx="90" cy="74" rx="80" ry="5" fill="rgba(0,0,0,.08)"/>'
    +'<rect x="4" y="24" width="30" height="40" rx="4" fill="#2D3748"/>'
    +'<rect x="6" y="26" width="18" height="12" rx="2" fill="#90CDF4" opacity=".8"/>'
    +'<rect x="4" y="54" width="30" height="8" fill="#1A202C" rx="1"/>'
    +'<circle cx="16" cy="66" r="7" fill="#1A202C"/><circle cx="16" cy="66" r="4" fill="#4A5568"/>'
    +'<rect x="'+bodyX+'" y="'+bodyY+'" width="'+bodyW+'" height="'+bodyH+'" rx="3" fill="#E2E8F0" stroke="#CBD5E0" stroke-width="1"/>'
    +'<rect x="'+bodyX+'" y="'+bodyY+'" width="'+fillW+'" height="'+bodyH+'" rx="3" fill="'+fillColor+'" opacity=".85"/>'
    +'<text x="'+(bodyX+bodyW/2)+'" y="'+(bodyY+bodyH/2+5)+'" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="Arial,sans-serif">'+fp+'%</text>'
    +'<line x1="'+(bodyX+Math.round(bodyW*.25))+'" y1="'+bodyY+'" x2="'+(bodyX+Math.round(bodyW*.25))+'" y2="'+(bodyY+bodyH)+'" stroke="#CBD5E0" stroke-width=".5" opacity=".5"/>'
    +'<line x1="'+(bodyX+Math.round(bodyW*.5))+'" y1="'+bodyY+'" x2="'+(bodyX+Math.round(bodyW*.5))+'" y2="'+(bodyY+bodyH)+'" stroke="#CBD5E0" stroke-width=".5" opacity=".5"/>'
    +'<line x1="'+(bodyX+Math.round(bodyW*.75))+'" y1="'+bodyY+'" x2="'+(bodyX+Math.round(bodyW*.75))+'" y2="'+(bodyY+bodyH)+'" stroke="#CBD5E0" stroke-width=".5" opacity=".5"/>'
    +'<circle cx="110" cy="66" r="7" fill="#1A202C"/><circle cx="110" cy="66" r="4" fill="#4A5568"/>'
    +'<circle cx="160" cy="66" r="7" fill="#1A202C"/><circle cx="160" cy="66" r="4" fill="#4A5568"/>'
    +'</svg>';
  return '<div class="pf-truck-section">'
    +'<div class="pf-truck-title">Container Progress</div>'
    +'<div class="pf-truck-wrap">'
      +'<div class="pf-truck-vis">'+svg+'</div>'
      +'<div class="pf-truck-info">'
        +'<div class="pf-truck-info-row"><span>Vehicle</span><span>'+bestVehicle.label+'</span></div>'
        +'<div class="pf-truck-info-row"><span>Volume</span><span>'+cbm.toFixed(2)+' / '+cap+' m\u00b3 ('+fp+'%)</span></div>'
        +(totalKg>0?'<div class="pf-truck-info-row"><span>Weight</span><span>'+totalKg.toLocaleString()+' / '+MAX_KG.toLocaleString()+' kg ('+kgPct+'%)</span></div>':'')
        +'<div class="pf-truck-info-row"><span>Free space</span><span>'+(cap-cbm).toFixed(2)+' m\u00b3 remaining</span></div>'
      +'</div>'
    +'</div></div>';
}

function buildTechTableHTML() {
  const items = nonServiceItems(orderItems);
  if(!items.length) return '';
  const totalQty  = items.reduce(function(s,i){ return s+i.qty; }, 0);
  const cbmOf = function(i){ return ((typeof CBM_DATA!=='undefined' && CBM_DATA[i.id]!=null) ? CBM_DATA[i.id] : (i.cbm||0)) || 0; };
  const totalCBM  = items.reduce(function(s,i){ return s+cbmOf(i)*i.qty; }, 0);
  const totalKg   = items.reduce(function(s,i){ const pd=PACKAGE_DATA[i.id]; return s+(pd?pd.kg*i.qty:0); }, 0);
  const totalPkgs = items.reduce(function(s,i){ const pd=PACKAGE_DATA[i.id]; return s+(pd?pd.pkgs*i.qty:0); }, 0);
  let rows = '';
  items.forEach(function(item, idx) {
    const pd  = PACKAGE_DATA[item.id] || {};
    const cbmU = cbmOf(item);
    rows += '<tr>'
      +'<td>'+(idx+1)+'</td>'
      +'<td class="l">'+item.name+'</td>'
      +'<td>'+item.qty+'</td>'
      +'<td>'+(cbmU>0?cbmU.toFixed(3):'-')+'</td>'
      +'<td>'+(cbmU>0?(cbmU*item.qty).toFixed(3):'-')+'</td>'
      +'<td>'+(pd.kg||'-')+'</td>'
      +'<td>'+(pd.kg?(pd.kg*item.qty):'-')+'</td>'
      +'<td>'+(pd.pkgs||'-')+'</td>'
      +'<td>'+(pd.pkgs?(pd.pkgs*item.qty):'-')+'</td>'
      +'</tr>';
  });
  return '<div class="pf-tech-section">'
    +'<div class="pf-tech-title">Technical Information</div>'
    +'<table class="pf-tech-table"><thead><tr>'
      +'<th style="width:20px;">#</th>'
      +'<th class="l">Product</th>'
      +'<th>Qty<br><small>pcs</small></th>'
      +'<th>Unit Vol.<br><small>m\u00b3</small></th>'
      +'<th>Total Vol.<br><small>m\u00b3</small></th>'
      +'<th>Unit Wt.<br><small>kg</small></th>'
      +'<th>Total Wt.<br><small>kg</small></th>'
      +'<th>Unit Pkg<br><small>pcs</small></th>'
      +'<th>Total Pkg<br><small>pcs</small></th>'
    +'</tr></thead><tbody>'+rows+'</tbody>'
    +'<tfoot><tr>'
      +'<td></td><td class="l">Total</td>'
      +'<td>'+totalQty+'</td>'
      +'<td>-</td>'
      +'<td>'+totalCBM.toFixed(3)+'</td>'
      +'<td>-</td>'
      +'<td>'+(totalKg>0?totalKg:'-')+'</td>'
      +'<td>-</td>'
      +'<td>'+(totalPkgs>0?totalPkgs:'-')+'</td>'
      +'</tr></tfoot>'
    +'</table></div>';
}

// ============================================================
// PROFORMA PRINT
// ============================================================
function getLockedFX() {
  if(loadedFxLock) return loadedFxLock;
  return {
    eurTry: parseFloat(document.getElementById('fx-eur-try')?.value)||53,
    usdTry: parseFloat(document.getElementById('fx-usd-try')?.value)||46,
    lockedAt: null
  };
}

function showPrint() {
  if(!orderItems.length) { showToast('Add products first'); return; }
  const pfLang = document.getElementById('pfLang')?.value||'en';
  const t = I18N[pfLang] || I18N.en;
  const cur = currency;
  const sym = cur==='TRY'?'\u20ba':cur==='EUR'?'\u20ac':'$';
  const isRTL = pfLang==='ar';
  const pi = document.getElementById('piNumber')?.value||'—';
  const pfDate = document.getElementById('pfDate')?.value||new Date().toISOString().split('T')[0];
  const priceTerm = document.getElementById('pfPriceTerm')?.value||'EXW';
  const payment = document.getElementById('pfPayment')?.value||'30% Deposit, 70% Before Loading';
  const leadTime = document.getElementById('pfLeadTime')?.value||'45 Days';
  const validity = document.getElementById('pfValidity')?.value||'30 Days';
  const buyerCo = document.getElementById('buyerCompany')?.value||'';
  const buyerCt = document.getElementById('buyerContact')?.value||'';
  const buyerAd = document.getElementById('buyerAddress')?.value||'';
  const buyerCn = document.getElementById('buyerCountry')?.value||'';
  const buyerPh = document.getElementById('buyerPhone')?.value||'';
  const buyerEm = document.getElementById('buyerEmail')?.value||'';
  const buyerTax = document.getElementById('buyerTaxId')?.value||'';
  const fxLock = getLockedFX();

  let listTotal=0, grandTotal=0, cbm=0;
  let rows='';
  const fabricLegendMap = new Map(); // code -> {code, uses:[itemName + piece label]}
  orderItems.forEach(function(item,i){
    const lp=item.listPrice, up=item.unitPrice, qty=item.qty;
    const disc=lp>0?((1-up/lp)*100):0;
    const lineTotal=up*qty;
    listTotal+=lp*qty; grandTotal+=lineTotal; cbm+=(item.cbm||0)*qty;
    const pfImgSrc=IMGS[item.id]||'';
    const pfImg=pfImgSrc
      ?('<img src="'+pfImgSrc+'" style="width:92px;height:74px;object-fit:contain;display:block;margin:0 auto;border-radius:4px;border:1px solid #E5E7EB;">')
      :'<div style="width:92px;height:74px;background:#F3F4F6;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:26px;">&#128230;</div>';
    const noteLine=item.note?('<div style="font-size:8px;color:#888;margin-top:2px;font-style:italic;">'+item.note+'</div>'):'';
    const endCL=item.endCustomer?('<div style="font-size:8px;font-weight:700;color:#5B21B6;margin-top:2px;">&#128100; '+item.endCustomer+'</div>'):'';
    // Big, clean swatch chips in their own column — large enough to actually judge the
    // texture/weave by eye, not just a colour hint. Set items show each piece's own
    // label (Three Seater / Bergere...) above its code; single items just show the code.
    const pieceLabelsPf = Array.isArray(item.fabrics) ? getSetPieceLabels(item.id) : [];
    const fabricEntriesPf = Array.isArray(item.fabrics)
      ? item.fabrics.map(function(code,si){ return {code:code, label: pieceLabelsPf[si]||('Kumaş '+(si+1))}; }).filter(function(e){return e.code;})
      : (item.fabric ? [{code:item.fabric, label:null}] : []);
    const fabricCodesPf = fabricEntriesPf.map(function(e){return e.code;});
    const fabricCell = fabricEntriesPf.length ? '<div style="display:flex;flex-direction:column;gap:6px;align-items:center;">'
      +fabricEntriesPf.map(function(e){
        const furl=(typeof fabricUrl==='function')?fabricUrl(e.code):'';
        return '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">'
          +(furl
            ?('<img src="'+furl+'" style="width:60px;height:60px;object-fit:cover;border-radius:6px;border:1px solid #D9D2C5;box-shadow:0 1px 2px rgba(0,0,0,.08);">')
            :('<div style="width:60px;height:60px;border-radius:6px;border:1px dashed #D9D2C5;display:flex;align-items:center;justify-content:center;font-size:20px;color:#B0A99A;">&#129525;</div>'))
          +(e.label?('<span style="font-size:6.5px;color:#999;">'+e.label+'</span>'):'')
          +'<span style="font-size:8px;color:#666;font-weight:600;letter-spacing:.2px;">'+e.code+'</span></div>';
      }).join('')
      +'</div>' : '<span style="color:#ccc;font-size:9px;">&#8212;</span>';
    fabricEntriesPf.forEach(function(e){
      if(!fabricLegendMap.has(e.code)) fabricLegendMap.set(e.code, {code:e.code, uses:[]});
      fabricLegendMap.get(e.code).uses.push(item.name.split(' ').slice(0,3).join(' ')+(e.label?(' — '+e.label):''));
    });
    const sd=getStock(); const sv=sd[item.id]||'In Stock';
    const stL=sv!=='In Stock'?('<div style="font-size:7.5px;font-weight:700;color:#B45309;margin-top:1px;">&#9201; '+sv+'</div>'):'';
    const bundleL=item.bundled?'<span style="font-size:7px;background:#FEF3C7;color:#92400E;padding:1px 4px;border-radius:2px;font-weight:700;">SET</span>':'';
    rows+='<tr>'
      +'<td class="pf-c" style="color:#999;width:22px;">'+(i+1)+'</td>'
      +'<td style="width:104px;text-align:center;padding:5px;">'+pfImg+'</td>'
      +'<td><div style="font-weight:600;font-size:10px;">'+item.name+' '+bundleL+'</div>'+noteLine+endCL+stL+'</td>'
      +'<td class="pf-c" style="width:80px;padding:6px 4px;">'+fabricCell+'</td>'
      +'<td class="pf-c">'+qty+'</td>'
      +'<td class="pf-r" style="font-size:9px;color:#999;text-decoration:line-through;">'+sym+lp.toFixed(2)+'</td>'
      +'<td class="pf-r">'+sym+up.toFixed(2)+'</td>'
      +'<td class="pf-c">'+(disc>0.05?'-'+disc.toFixed(1)+'%':'—')+'</td>'
      +'<td class="pf-r">'+sym+lineTotal.toFixed(2)+'</td>'
      +'<td class="pf-c">'+(item.cbm?item.cbm.toFixed(2):'—')+'</td>'
      +'</tr>';
  });
  const saving=listTotal-grandTotal;
  const specD = getSpecialDiscount(grandTotal);
  const goodsNet = grandTotal - specD.amount;
  const deposit=goodsNet*0.3;
  const balance=goodsNet*0.7;
  const { freight, insurance, containerFee } = getFreightInsurance();
  const grandTotalWithShip = goodsNet + freight + insurance + containerFee;
  const depositWS = grandTotalWithShip*0.3;
  const balanceWS = grandTotalWithShip*0.7;
  // Gerçek ödeme durumu: bu PI numarasıyla kayıtlı geçmiş varsa ve ödeme girilmişse,
  // teorik %30/%70 yerine (veya yanında) fiilen alınan/kalan tutarı göster.
  const matchingHist = getHistory().find(h => h.pi === pi);
  const realPaid = matchingHist ? piPaidNum(matchingHist) : 0;
  const realRemaining = grandTotalWithShip - realPaid;
  const hasRealPayment = realPaid > 0.005;
  const noteText=(t.noteText||'').replace('{validity}',validity);
  const bankCur=cur==='EUR'?'eur':cur==='USD'?'usd':'try';
  const banks={
    eur:{name:'IS BANKASI',iban:'TR52 0006 4000 0022 2480 0012 20',swift:'ISBKTRIS'},
    usd:{name:'ZIRAAT BANKASI',iban:'TR67 0001 0026 6062 8995 3850 08',swift:'TCZBTR2A'},
    try:{name:'ZIRAAT BANKASI TL',iban:'TR67 0001 0026 6062 8995 3850 01',swift:'TCZBTR2A'}
  };
  const bank=banks[bankCur]||banks.eur;
  const pfEl=document.getElementById('proforma-print');
  pfEl.setAttribute('dir',isRTL?'rtl':'ltr');
  pfEl.style.fontFamily=isRTL?'Arial, sans-serif':'inherit';
  pfEl.innerHTML=
    '<div class="pf-hdr-row">'
      +'<div>'+getPfLogoHtml()
        +'<div class="pf-co-name" style="margin-top:6px;">SELINA MOBILYA ORMAN URN.SAN.TIC.LTD.STI.</div>'
        +'<div class="pf-co-addr">Inegol-Bursa karayolu, 7.km, Turgut Ozal Mah., INEGOL / BURSA / TURKIYE</div>'
        +'<div class="pf-co-addr">export@morellomobilya.com | +90 224 714 13 03</div>'
      +'</div>'
      +'<div><div class="pf-title"'+(isRTL?' dir="rtl"':'')+'>'+t.title+'</div>'
        +'<div class="pf-title-meta">PI NO: <strong>'+pi+'</strong></div>'
        +'<div class="pf-title-meta">'+pfDate+'</div>'
        +buildQRHtml()
      +'</div>'
    +'</div>'
    +'<div class="pf-parties">'
      +'<div class="pf-party"><div class="pf-party-lbl">'+t.buyer+'</div>'
        +(buyerCo?'<div class="pf-party-row"><span class="pf-pk">'+t.company+'</span><span>'+buyerCo+'</span></div>':'')
        +(buyerCt?'<div class="pf-party-row"><span class="pf-pk">'+t.contact+'</span><span>'+buyerCt+'</span></div>':'')
        +(buyerAd?'<div class="pf-party-row"><span class="pf-pk">'+t.address+'</span><span>'+buyerAd+'</span></div>':'')
        +(buyerCn?'<div class="pf-party-row"><span class="pf-pk">'+t.country+'</span><span>'+buyerCn+'</span></div>':'')
        +(buyerPh?'<div class="pf-party-row"><span class="pf-pk">'+t.phone+'</span><span>'+buyerPh+'</span></div>':'')
        +(buyerEm?'<div class="pf-party-row"><span class="pf-pk">'+t.email+'</span><span>'+buyerEm+'</span></div>':'')
        +(buyerTax?'<div class="pf-party-row"><span class="pf-pk">'+(t.taxId||'Tax ID:')+'</span><span>'+buyerTax+'</span></div>':'')
      +'</div>'
      +'<div class="pf-party"><div class="pf-party-lbl">'+t.invoice+'</div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.piNum+'</span><span>'+pi+'</span></div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.currency+'</span><span>'+cur+'</span></div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.priceTerm+'</span><span>'+priceTerm+'</span></div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.payment+'</span><span>'+payment+'</span></div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.leadTime+'</span><span>'+leadTime+'</span></div>'
        +'<div class="pf-party-row"><span class="pf-pk">'+t.validity+'</span><span>'+validity+'</span></div>'
      +'</div>'
    +'</div>'
    +'<table class="pf-table"><thead><tr>'
      +'<th class="pf-c" style="width:22px;">'+t.noCol+'</th>'
      +'<th style="width:104px;text-align:center;">Img</th>'
      +'<th>'+t.descCol+'</th>'
      +'<th class="pf-c" style="width:80px;">'+(t.fabricColPf||'Fabric')+'</th>'
      +'<th class="pf-c" style="width:36px;">'+t.qtyCol+'</th>'
      +'<th class="pf-r" style="width:65px;">'+t.listCol+'</th>'
      +'<th class="pf-r" style="width:65px;">'+t.unitCol+'</th>'
      +'<th class="pf-c" style="width:46px;">'+t.discCol+'</th>'
      +'<th class="pf-r" style="width:72px;">'+t.totalCol+'</th>'
      +'<th class="pf-c" style="width:38px;">'+t.cbmCol+'</th>'
      +'</tr></thead><tbody>'+rows+'</tbody></table>'
    +'<div class="pf-tots"><div class="pf-tots-inner">'
      +'<div class="pf-tot-row"><span>'+t.listTotal+'</span><span>'+sym+listTotal.toFixed(2)+'</span></div>'
      +(saving>0?'<div class="pf-tot-row pf-saving"><span>'+t.saving+'</span><span>− '+sym+saving.toFixed(2)+'</span></div>':'')
      +'<div class="pf-tot-row pf-grand"><span>'+t.grandTotal+'</span><span>'+sym+grandTotal.toFixed(2)+'</span></div>'
      +(specD.amount>0?'<div class="pf-tot-row pf-saving"><span>'+(SPEC_DISC_LABEL[pfLang]||SPEC_DISC_LABEL.en)+(specD.type==='pct'?' ('+specD.value+'%)':'')+'</span><span>− '+sym+specD.amount.toFixed(2)+'</span></div>'
        +'<div class="pf-tot-row pf-grand"><span>'+(NET_TOTAL_LABEL[pfLang]||NET_TOTAL_LABEL.en)+'</span><span>'+sym+goodsNet.toFixed(2)+'</span></div>':'')
      +(freight>0?'<div class="pf-tot-row"><span>'+(t.freight||'Freight:')+'</span><span>'+sym+freight.toFixed(2)+'</span></div>':'')
      +(insurance>0?'<div class="pf-tot-row"><span>'+(t.insurance||'Insurance:')+'</span><span>'+sym+insurance.toFixed(2)+'</span></div>':'')
      +(containerFee>0?'<div class="pf-tot-row"><span>'+(t.containerFee||'Container Fee:')+'</span><span>'+sym+containerFee.toFixed(2)+'</span></div>':'')
      +((freight>0||insurance>0||containerFee>0)?'<div class="pf-tot-row pf-grand" style="border-top:1px solid #ddd;"><span>'+priceTerm+' '+t.grandTotal+'</span><span>'+sym+grandTotalWithShip.toFixed(2)+'</span></div>':'')
      +(hasRealPayment
        ? '<div class="pf-tot-row" style="color:#15803D;font-weight:700;"><span>Alınan Ödeme / Received</span><span>'+sym+realPaid.toFixed(2)+'</span></div>'
          +'<div class="pf-tot-row" style="font-weight:700;'+(realRemaining>0.01?'color:#B91C1C;':'color:#15803D;')+'"><span>'+(realRemaining>0.01?'Kalan Bakiye / Balance Due':'✓ Tamamı Ödendi / Fully Paid')+'</span><span>'+sym+Math.max(0,realRemaining).toFixed(2)+'</span></div>'
        : '<div class="pf-tot-row"><span>'+t.deposit+'</span><span>'+sym+depositWS.toFixed(2)+'</span></div>'
          +'<div class="pf-tot-row"><span>'+t.balance+'</span><span>'+sym+balanceWS.toFixed(2)+'</span></div>')
      +'<div class="pf-tot-row"><span>'+t.cbmTotal+'</span><span>'+cbm.toFixed(2)+' m\u00b3</span></div>'
      +(cur!=='TRY'?'<div class="pf-tot-row" style="font-size:8.5px;color:#888;"><span>Kur ('+(fxLock.lockedAt?'kayıt anı':'şu an')+')</span><span>1 '+cur+' = '+(cur==='EUR'?fxLock.eurTry:fxLock.usdTry).toFixed(2)+' ₺</span></div>'
        +'<div class="pf-tot-row" style="font-size:8.5px;color:#888;"><span>₺ Karşılığı</span><span>₺'+(grandTotalWithShip*(cur==='EUR'?fxLock.eurTry:fxLock.usdTry)).toLocaleString('tr-TR',{maximumFractionDigits:0})+'</span></div>':'')
    +'</div></div>'
    +'<div class="pf-bank"><div class="pf-bank-title">'+t.bankTitle+'</div>'
      +'<div class="pf-bank-row"><span class="pf-bk">Beneficiary:</span><span style="font-weight:700;color:#111;">SELINA MOBILYA ORMAN URN. SAN. TIC. LTD. STI.</span></div>'
      +'<div class="pf-bank-row"><span class="pf-bk">'+t.bankName+'</span><span>'+bank.name+'</span></div>'
      +'<div class="pf-bank-row"><span class="pf-bk">'+t.bankIban+'</span><span>'+bank.iban+'</span></div>'
      +'<div class="pf-bank-row"><span class="pf-bk">'+t.bankSwift+'</span><span>'+bank.swift+'</span></div>'
    +'</div>'
    +'<div class="pf-notes"><strong>'+t.notes+':</strong> '+noteText+'</div>'
    +buildFabricLegendHtml(fabricLegendMap, t)
    +'<div class="pf-sigs">'
      +'<div class="pf-sig">'+t.buyerSig+'</div>'
      +'<div class="pf-sig">'+t.sellerSig+getSignatureHtml('Morello Mobilya')+'</div>'
    +'</div>'
    +'<div class="pf-container-page">'+buildContainerHTML(cbm)+'</div>';
  setOv('print-overlay', true);
  window.scrollTo(0,0);
  fillQRSlot();
}

// Siparişte kullanılan tüm kumaşları büyük görselle listeleyen referans/legend
// sayfası — kartela elde olmasa bile müşteri rengi/dokuyu proformadan teyit edebilsin.
function buildFabricLegendHtml(fabricLegendMap, t) {
  if(!fabricLegendMap || !fabricLegendMap.size) return '';
  const cards = Array.from(fabricLegendMap.values()).map(function(f){
    const url=(typeof fabricUrl==='function')?fabricUrl(f.code):'';
    const uses = f.uses.slice(0,4).join(', ')+(f.uses.length>4?'…':'');
    return '<div style="display:flex;flex-direction:column;align-items:center;gap:5px;width:104px;">'
      +(url
        ?('<img src="'+url+'" style="width:100px;height:100px;object-fit:cover;border-radius:8px;border:1px solid #D9D2C5;box-shadow:0 1px 3px rgba(0,0,0,.1);">')
        :('<div style="width:100px;height:100px;border-radius:8px;border:1px dashed #D9D2C5;display:flex;align-items:center;justify-content:center;font-size:28px;color:#B0A99A;">&#129525;</div>'))
      +'<div style="font-size:10px;font-weight:700;color:#111;">'+f.code+'</div>'
      +'<div style="font-size:7.5px;color:#888;text-align:center;line-height:1.3;">'+uses+'</div>'
      +'</div>';
  }).join('');
  return '<div class="pf-fabric-legend" style="margin-top:14px;padding-top:12px;border-top:1px solid #E5E5E5;">'
    +'<div style="font-size:10.5px;font-weight:700;color:#92400E;text-transform:uppercase;letter-spacing:.4px;margin-bottom:10px;">&#129525; '+(t.fabricLegendTitle||'Fabric Reference')+'</div>'
    +'<div style="display:flex;flex-wrap:wrap;gap:14px;">'+cards+'</div>'
    +'</div>';
}

// Belge overlay'lerini açıp kapatan tek nokta — yazdırma sırasında sadece
// gerçekten açık olan belge basılsın diye data-open attribute'unu da senkron tutar.
function setOv(id, on) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = on ? 'block' : 'none';
  el.setAttribute('data-open', on ? 'true' : 'false');
}

function doProformaPrint() {
  const overlay = document.getElementById('print-overlay');
  if(overlay) overlay.scrollTop = 0;
  window.scrollTo(0,0);
  window.print();
}

function closePrint() {
  setOv('print-overlay', false);
}


// ============================================================
// SHIPMENT INFO
// ============================================================
function markShipFilled(inp) { inp.classList.toggle('filled', inp.value.trim().length > 0); }
function getShip(id) { return document.getElementById(id)?.value?.trim()||''; }
function getShipBlock() {
  return { container:getShip('ship-container'), seal:getShip('ship-seal'), vessel:getShip('ship-vessel'), bl:getShip('ship-bl'), pol:getShip('ship-pol'), pod:getShip('ship-pod'), agent:getShip('ship-agent'), note:getShip('ship-note'), terms:getShip('ship-terms'), partial:getShip('ship-partial'), gtip:getShip('ship-gtip') };
}
const SHIP_FIELD_IDS = ['ship-container','ship-seal','ship-vessel','ship-bl','ship-pol','ship-pod','ship-agent','ship-gtip','ship-partial','ship-terms','ship-note'];
function saveShipDraft() {
  const data = {};
  SHIP_FIELD_IDS.forEach(function(id){ const el=document.getElementById(id); if(el) data[id]=el.value; });
  try { localStorage.setItem('morello_ship_draft', JSON.stringify(data)); } catch(e){}
}
function loadShipDraft(data) {
  const src = data || (function(){ try { return JSON.parse(localStorage.getItem('morello_ship_draft')||'{}'); } catch(e){ return {}; } })();
  SHIP_FIELD_IDS.forEach(function(id){ const el=document.getElementById(id); if(el) el.value = src[id] || (id==='ship-partial' ? 'Not Allowed' : ''); });
}

// ============================================================
// STICKY BOTTOM BAR
// ============================================================
function updateStickyBar() {
  const bar = document.getElementById('sticky-bar');
  if(!bar) return;
  const total = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const cbm   = orderItems.reduce((s,i)=>s+(i.cbm||0)*i.qty,0);
  const qty   = orderItems.reduce((s,i)=>s+i.qty,0);
  const sym   = currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  if(!orderItems.length) { bar.style.display='none'; return; }
  bar.style.display='flex';;
  document.getElementById('sb-items').textContent   = qty+' kalem';
  document.getElementById('sb-total').textContent   = sym+total.toFixed(2);
  document.getElementById('sb-cbm').textContent     = cbm.toFixed(2)+' m³';
  // Best container
  const VEHS = [{l:'20DC',m:30},{l:'40HC',m:70},{l:'TIR',m:79},{l:'Mega TIR',m:100}];
  const bestV = VEHS.find(v=>v.m>=cbm);
  const contTxt = bestV ? '~1× '+bestV.l+' ('+Math.round(cbm/bestV.m*100)+'% dolu)' : '~'+Math.ceil(cbm/70)+'× 40HC';
  document.getElementById('sb-container').textContent = contTxt;
}

// ============================================================
// PANEL RESIZER
// ============================================================
function initResizer() {
  const resizer   = document.getElementById('panel-resizer');
  const catPanel  = document.querySelector('.cat-panel');
  const layout    = document.querySelector('.layout');
  if(!resizer || !catPanel || !layout) return;

  // Restore saved width
  const saved = parseInt(localStorage.getItem('morello_cat_width'));
  if(saved && saved >= 180 && saved <= 520) catPanel.style.width = saved+'px';

  let startX, startW;
  resizer.addEventListener('mousedown', function(e) {
    startX = e.clientX;
    startW = catPanel.getBoundingClientRect().width;
    resizer.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    function onMove(e) {
      const dx = e.clientX - startX;
      const newW = Math.min(520, Math.max(180, startW + dx));
      catPanel.style.width = newW+'px';
    }
    function onUp() {
      resizer.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      localStorage.setItem('morello_cat_width', catPanel.getBoundingClientRect().width);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  // Double-click resets to default
  resizer.addEventListener('dblclick', function() {
    catPanel.style.width = '300px';
    localStorage.removeItem('morello_cat_width');
  });
}

// ============================================================
// WHATSAPP SHARE
// ============================================================
function openWAShare() {
  const pi     = document.getElementById('piNumber')?.value || '—';
  const phone  = document.getElementById('buyerPhone')?.value?.replace(/\s/g,'') || '';
  const comp   = document.getElementById('buyerCompany')?.value || '';
  const total  = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const sym    = currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  const items  = orderItems.slice(0,5).map(i=>`• ${i.name} ×${i.qty}`).join('\n');
  const more   = orderItems.length>5 ? `\n+ ${orderItems.length-5} ürün daha` : '';
  const msg = `Merhaba${comp?' '+comp:''},\n\n`
    +`*${pi}* numaralı proformamızı hazırladık.\n\n`
    +`${items}${more}\n\n`
    +`*Toplam: ${sym}${total.toFixed(2)}*\n\n`
    +`Detaylar için lütfen bizimle iletişime geçin.`;

  document.getElementById('wa-phone').value   = phone;
  document.getElementById('wa-message').value = msg;
  document.getElementById('wa-modal').style.display = 'flex';
}
function closeWAShare() { document.getElementById('wa-modal').style.display = 'none'; }
function sendWAShare() {
  const phone = document.getElementById('wa-phone').value.replace(/[\s\-\(\)]/g,'');
  const msg   = document.getElementById('wa-message').value;
  if(!phone) { showToast('Telefon numarası giriniz'); return; }
  const url = 'https://wa.me/'+phone+'?text='+encodeURIComponent(msg);
  window.open(url, '_blank');
  closeWAShare();
}

// ============================================================
// HEADER DROPDOWNS
// ============================================================
document.addEventListener('click', function(e) {
  const toggle = e.target.closest('.hdr-dd-toggle');
  const insideMenu = e.target.closest('.hdr-dd-menu');
  document.querySelectorAll('.hdr-dd.open').forEach(function(dd){
    if(toggle && dd.contains(toggle)) return; // handled below
    dd.classList.remove('open');
  });
  if(toggle) {
    const dd = toggle.closest('.hdr-dd');
    dd.classList.toggle('open');
    e.stopPropagation();
  } else if(insideMenu) {
    // Menu item clicked -> close after action fires
    setTimeout(function(){ document.querySelectorAll('.hdr-dd.open').forEach(function(d){ d.classList.remove('open'); }); }, 50);
  }
});

// ============================================================
// CATALOG VIEW TOGGLE (list ↔ card)
// ============================================================
let catViewMode = localStorage.getItem('morello_cat_view') || 'list';
function toggleCatView() {
  catViewMode = catViewMode === 'list' ? 'grid' : 'list';
  localStorage.setItem('morello_cat_view', catViewMode);
  applyCatView();
}
function applyCatView() {
  const tree = document.getElementById('catTree');
  const btn = document.getElementById('cat-view-toggle');
  if(!tree) return;
  if(catViewMode === 'grid') {
    tree.classList.add('cat-grid-view');
    if(btn) btn.textContent = '☰';
    if(btn) btn.title = 'Liste görünümüne geç';
  } else {
    tree.classList.remove('cat-grid-view');
    if(btn) btn.textContent = '⊞';
    if(btn) btn.title = 'Kart görünümüne geç';
  }
}

// ============================================================
// LIGHTBOX
// ============================================================
function openLightbox(src, name) {
  const lb = document.getElementById('img-lightbox');
  if(!lb || !src) return;
  document.getElementById('img-lightbox-img').src = src;
  document.getElementById('img-lightbox-label').textContent = name || '';
  lb.classList.add('open');
}
function closeLightbox() {
  const lb = document.getElementById('img-lightbox');
  if(lb) lb.classList.remove('open');
}

// ============================================================
// DRAG-DROP ROW REORDER
// ============================================================
let dragSrcIdx = null;
function addDragHandlers(tr, idx) {
  tr.draggable = true;
  tr.addEventListener('dragstart', function(e) {
    dragSrcIdx = idx;
    tr.classList.add('order-row-dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  tr.addEventListener('dragend', function() {
    tr.classList.remove('order-row-dragging');
    document.querySelectorAll('.order-row-dragover').forEach(el=>el.classList.remove('order-row-dragover'));
  });
  tr.addEventListener('dragover', function(e) {
    e.preventDefault();
    document.querySelectorAll('.order-row-dragover').forEach(el=>el.classList.remove('order-row-dragover'));
    tr.classList.add('order-row-dragover');
  });
  tr.addEventListener('drop', function(e) {
    e.preventDefault();
    tr.classList.remove('order-row-dragover');
    if(dragSrcIdx === null || dragSrcIdx === idx) return;
    const moved = orderItems.splice(dragSrcIdx, 1)[0];
    orderItems.splice(idx, 0, moved);
    dragSrcIdx = null;
    renderOrder();
  });
}

// ============================================================
// KEYBOARD SHORTCUTS
// ============================================================
document.addEventListener('keydown', function(e) {
  const isMac = navigator.platform.toUpperCase().includes('MAC');
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if(!mod) return;
  switch(e.key) {
    case 'k': case 'K':
      e.preventDefault();
      document.getElementById('searchInput')?.focus();
      break;
    case 's': case 'S':
      e.preventDefault();
      saveToHistory();
      break;
    case 'p': case 'P':
      if(!e.shiftKey) { e.preventDefault(); showPrint(); }
      break;
  }
  // Escape closes lightbox
  if(e.key === 'Escape') closeLightbox();
});
function clearShipDraft() {
  SHIP_FIELD_IDS.forEach(function(id){ const el=document.getElementById(id); if(el) el.value = (id==='ship-partial' ? 'Not Allowed' : ''); });
  try { localStorage.removeItem('morello_ship_draft'); } catch(e){}
}
// ============================================================
// SHAREABLE WEB PROFORMA LINK + VIEW TRACKING
// ============================================================
// Fabric/color options shown to customer on web proforma.
// Fill when fabric photos+codes are ready: {code:'ANT-01', name:'Antrasit', hex:'#3A3A3C'} or {code:'..', name:'..', img:'https://...jpg'}
const FABRIC_OPTIONS = [];

function computeExpiryDate() {
  // Parse "30 Days" style validity into a concrete date from the PI date
  const validity = document.getElementById('pfValidity')?.value || '';
  const m = validity.match(/(\d+)/);
  if(!m) return undefined;
  const days = parseInt(m[1]);
  if(!days || days > 365) return undefined;
  const base = document.getElementById('pfDate')?.value ? new Date(document.getElementById('pfDate').value) : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString().split('T')[0];
}

function buildQRHtml() {
  // Placeholder — filled asynchronously with a SHORT link QR after render (see fillQRSlot)
  return '<div id="pf-qr-slot" style="width:72px;height:88px;margin-top:8px;margin-left:auto;text-align:right;overflow:hidden;"></div>';
}

async function fillQRSlot() {
  const slot = document.getElementById('pf-qr-slot');
  if(!slot) return;
  const short = await createShortLink();
  const link = short || buildShareLinkSilent();
  if(!link) return;
  const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=90x90&margin=1&data='+encodeURIComponent(link);
  slot.innerHTML = '<img src="'+qrUrl+'" width="72" height="72" style="border:1px solid #E5E5E5;border-radius:4px;" alt="QR"><div style="font-size:6.5px;color:#999;margin-top:2px;letter-spacing:.5px;">SCAN FOR ONLINE VERSION</div>';
}

// ============================================================
// SHORT LINK (Supabase-backed)
// ============================================================
const shortLinkCache = {};
function randomId(n) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for(let i=0;i<n;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return s;
}
function djb2Hash(str) {
  let h = 5381;
  for(let i=0;i<str.length;i++){ h = ((h<<5)+h) ^ str.charCodeAt(i); }
  return (h>>>0).toString(36);
}
async function createShortLink() {
  if(!orderItems.length) return null;
  const pi = document.getElementById('piNumber')?.value || '';
  const longLink = buildShareLinkSilent();
  if(!longLink) return null;
  const payloadB64 = longLink.split('#')[1];
  // Cache key = hash of the FULL payload, so any change in items/prices/qty produces a new link
  const cacheKey = djb2Hash(payloadB64);
  if(shortLinkCache[cacheKey]) return shortLinkCache[cacheKey];
  const id = randomId(8);
  try {
    await supaFetch('/rest/v1/proforma_links', 'POST', { id: id, pi: pi, payload: payloadB64 });
    const short = 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/view.html#s='+id;
    shortLinkCache[cacheKey] = short;
    return short;
  } catch(e) { console.warn('short link failed, falling back to long', e); return null; }
}

function buildShareLinkSilent() {
  // Same as buildShareLink but without toast (safe inside doc builders)
  if(!orderItems.length) return null;
  try {
    const payload = {
      pi: document.getElementById('piNumber')?.value || '',
      date: document.getElementById('pfDate')?.value || '',
      buyer: document.getElementById('buyerCompany')?.value || '',
      country: document.getElementById('buyerCountry')?.value || '',
      cur: currency, lang: document.getElementById('pfLang')?.value || 'en',
      term: document.getElementById('pfPriceTerm')?.value || '',
      pay: document.getElementById('pfPayment')?.value || '',
      lead: document.getElementById('pfLeadTime')?.value || '',
      valid: document.getElementById('pfValidity')?.value || '',
      wph: '902247141303',
      exp: computeExpiryDate(),
      fab: (typeof FABRIC_OPTIONS !== 'undefined' && FABRIC_OPTIONS.length) ? FABRIC_OPTIONS : undefined,
      items: orderItems.map(function(i){ return { id:i.id, n:i.name, q:i.qty, up:i.unitPrice, lp:i.listPrice }; })
    };
    return 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/view.html#'+btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  } catch(e) { return null; }
}

function buildShareLink() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return null; }
  const payload = {
    pi:     document.getElementById('piNumber')?.value || '',
    date:   document.getElementById('pfDate')?.value || '',
    buyer:  document.getElementById('buyerCompany')?.value || '',
    country:document.getElementById('buyerCountry')?.value || '',
    cur:    currency,
    lang:   document.getElementById('pfLang')?.value || 'en',
    term:   document.getElementById('pfPriceTerm')?.value || '',
    pay:    document.getElementById('pfPayment')?.value || '',
    lead:   document.getElementById('pfLeadTime')?.value || '',
    valid:  document.getElementById('pfValidity')?.value || '',
    wph:    '902247141303',
    exp:    computeExpiryDate(),
    fab:    (typeof FABRIC_OPTIONS !== 'undefined' && FABRIC_OPTIONS.length) ? FABRIC_OPTIONS : undefined,
    items:  orderItems.map(function(i){ return { id:i.id, n:i.name, q:i.qty, up:i.unitPrice, lp:i.listPrice }; })
  };
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/view.html#'+b64;
}

async function shareProformaLink() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  showToast('\ud83d\udd17 Link olu\u015fturuluyor\u2026');
  const short = await createShortLink();
  const link = short || buildShareLink();
  if(!link) return;
  navigator.clipboard.writeText(link).then(function(){
    showToast(short ? '\ud83d\udd17 K\u0131sa link kopyaland\u0131!' : '\ud83d\udd17 Link kopyaland\u0131 (uzun format \u2014 ba\u011flant\u0131 hatas\u0131)');
  }).catch(function(){
    prompt('Linki kopyala:', link);
  });
}

async function shareProformaLinkWA() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  showToast('\ud83d\udd17 Link olu\u015fturuluyor\u2026');
  const short = await createShortLink();
  const link = short || buildShareLink();
  if(!link) return;
  const pi = document.getElementById('piNumber')?.value || '';
  const phone = (document.getElementById('buyerPhone')?.value || '').replace(/[^0-9]/g,'');
  const msg = encodeURIComponent('Merhaba,\n\n*'+pi+'* numaral\u0131 proforman\u0131z\u0131 a\u015fa\u011f\u0131daki linkten inceleyebilirsiniz:\n\n'+link+'\n\nSorular\u0131n\u0131z i\u00e7in bu mesaj\u0131 yan\u0131tlayabilirsiniz.');
  window.open('https://wa.me/'+(phone||'')+'?text='+msg, '_blank');
}

let viewCountsCache = null;
async function fetchViewCounts() {
  try {
    const rows = await supaFetch('/rest/v1/proforma_views?select=pi&limit=1000');
    if(!Array.isArray(rows)) return {};
    const counts = {};
    rows.forEach(function(r){ if(r.pi) counts[r.pi] = (counts[r.pi]||0)+1; });
    viewCountsCache = counts;
    return counts;
  } catch(e) { return {}; }
}

async function refreshViewBadges() {
  const counts = await fetchViewCounts();
  document.querySelectorAll('[data-view-pi]').forEach(function(el){
    const n = counts[el.dataset.viewPi] || 0;
    el.textContent = n > 0 ? '\ud83d\udc41 '+n : '';
    el.title = n > 0 ? n+' kez g\u00f6r\u00fcnt\u00fclendi \u2014 detay i\u00e7in t\u0131kla' : '';
    if(n > 0) {
      el.style.cursor = 'pointer';
      el.onclick = function(e){ e.stopPropagation(); showViewDetail(el.dataset.viewPi); };
    }
  });
  syncApprovals();
}

// ============================================================
// VIEW DETAIL TIMELINE MODAL
// ============================================================
function deviceFromUA(ua) {
  ua = ua || '';
  if(/iPhone/i.test(ua)) return '\ud83d\udcf1 iPhone';
  if(/iPad/i.test(ua)) return '\ud83d\udcf1 iPad';
  if(/Android/i.test(ua)) return '\ud83d\udcf1 Android';
  if(/Windows/i.test(ua)) return '\ud83d\udcbb Windows';
  if(/Macintosh/i.test(ua)) return '\ud83d\udcbb Mac';
  if(/Linux/i.test(ua)) return '\ud83d\udcbb Linux';
  return '\ud83d\udda5 Bilinmeyen';
}

async function showViewDetail(pi) {
  let rows = [];
  try {
    rows = await supaFetch('/rest/v1/proforma_views?pi=eq.'+encodeURIComponent(pi)+'&select=created_at,ua,buyer&order=created_at.desc&limit=50');
  } catch(e) {}
  if(!Array.isArray(rows)) rows = [];
  let apprRows = [];
  try {
    apprRows = await supaFetch('/rest/v1/proforma_approvals?pi=eq.'+encodeURIComponent(pi)+'&select=created_at,approver_name,ua&order=created_at.desc&limit=5');
  } catch(e) {}
  if(!Array.isArray(apprRows)) apprRows = [];

  const fmt = function(iso){
    const dt = new Date(iso);
    return dt.toLocaleDateString('tr-TR',{day:'numeric',month:'short'})+' '+dt.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
  };

  const apprHtml = apprRows.map(function(a){
    return '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--success-bg);border-radius:var(--r-sm);margin-bottom:6px;font-size:11.5px;">'
      +'<span>\u2705</span><div><strong style="color:var(--success);">'+a.approver_name+'</strong> onaylad\u0131<div style="font-size:10px;color:var(--muted);">'+fmt(a.created_at)+' \u00b7 '+deviceFromUA(a.ua)+'</div></div></div>';
  }).join('');

  const viewsHtml = rows.length ? rows.map(function(v){
    return '<div style="display:flex;justify-content:space-between;padding:7px 10px;border-bottom:1px solid var(--border-light);font-size:11px;">'
      +'<span style="color:var(--text);">'+fmt(v.created_at)+'</span>'
      +'<span style="color:var(--muted);">'+deviceFromUA(v.ua)+'</span></div>';
  }).join('') : '<div style="padding:14px;text-align:center;color:var(--muted);font-size:11px;">Hen\u00fcz g\u00f6r\u00fcnt\u00fclenme yok</div>';

  const modal = document.createElement('div');
  modal.id = 'view-detail-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10700;display:flex;align-items:center;justify-content:center;';
  modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
  modal.innerHTML = '<div style="background:var(--surface);border-radius:var(--r);width:340px;max-width:90vw;max-height:70vh;overflow-y:auto;box-shadow:var(--shadow-lg);">'
    +'<div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
      +'<div><div style="font-size:13px;font-weight:700;color:var(--text);">\ud83d\udc41 '+pi+'</div><div style="font-size:10px;color:var(--muted);">'+rows.length+' g\u00f6r\u00fcnt\u00fclenme</div></div>'
      +'<button onclick="document.getElementById(\'view-detail-modal\').remove()" style="background:transparent;border:none;font-size:18px;cursor:pointer;color:var(--muted);">\u00d7</button>'
    +'</div>'
    +'<div style="padding:12px 14px;">'+apprHtml+viewsHtml+'</div></div>';
  document.body.appendChild(modal);
}

// ============================================================
// APPROVAL SYNC \u2014 auto-confirm approved PIs
// ============================================================
let approvalsSyncedOnce = false;
async function syncApprovals() {
  let rows = [];
  try {
    rows = await supaFetch('/rest/v1/proforma_approvals?select=pi,approver_name,created_at,selections&order=created_at.desc&limit=200');
  } catch(e) { return; }
  if(!Array.isArray(rows) || !rows.length) return;
  const approvedPIs = {};
  rows.forEach(function(r){ if(!approvedPIs[r.pi]) approvedPIs[r.pi] = r; });

  const hist = getHistory();
  let newApprovals = [];
  hist.forEach(function(h){
    const appr = approvedPIs[h.pi];
    if(!appr) return;
    if(!h.approval) {
      h.approval = { name: appr.approver_name, at: appr.created_at, selections: appr.selections||null };
      if(h.status==='Draft' || h.status==='Sent' || !h.status) h.status = 'Confirmed';
      newApprovals.push(h.pi);
    }
  });
  if(newApprovals.length > 0) {
    saveHistory(hist);
    if(!approvalsSyncedOnce) showToast('\u2705 M\u00fc\u015fteri onay\u0131 al\u0131nd\u0131: '+newApprovals.join(', ')+' \u2192 Confirmed');
    const histTab = document.getElementById('tab-history');
    if(histTab && histTab.classList.contains('active')) setTimeout(renderHistory, 100);
  }
  approvalsSyncedOnce = true;
}

// ============================================================
// ACTIVITY FEED
// ============================================================
async function renderActivityFeed() {
  const card = document.getElementById('activity-feed-card');
  const body = document.getElementById('activity-feed-body');
  if(!card || !body) return;
  const events = [];
  const now = new Date();
  const hist = getHistory().filter(function(h){ return !h.trashed; });

  // 1) Expiring/expired Sent PIs
  hist.forEach(function(h){
    if((h.status||'Draft') !== 'Sent') return;
    try {
      const m = (h.settings?.validity||'').match(/(\d+)/);
      if(!m || !h.settings?.date) return;
      const due = new Date(h.settings.date);
      due.setDate(due.getDate() + parseInt(m[1]));
      const daysLeft = Math.ceil((due - now) / 86400000);
      if(daysLeft <= 3) {
        events.push({ t: due, icon: daysLeft < 0 ? '\ud83d\udd34' : '\u23f3',
          txt: '<strong>'+h.pi+'</strong> ('+h.buyer+') ge\u00e7erlili\u011fi '+(daysLeft<0?Math.abs(daysLeft)+' g\u00fcn \u00f6nce doldu':daysLeft===0?'bug\u00fcn doluyor':daysLeft+' g\u00fcn sonra doluyor'),
          cls: daysLeft < 0 ? 'danger' : 'warning' });
      }
    } catch(e) {}
  });

  // 2) Overdue receivables
  hist.forEach(function(h){
    const st = h.status||'Draft';
    if(st==='Draft'||st==='Lost') return;
    const rem = piTotalNum(h) - piPaidNum(h);
    if(rem <= 0.01) return;
    if(st==='Shipped') {
      const sym = h.currency==='TRY'?'\u20ba':h.currency==='EUR'?'\u20ac':'$';
      events.push({ t: now, icon: '\ud83d\udcb0', txt: '<strong>'+h.pi+'</strong> ('+h.buyer+') sevk edildi ama '+sym+rem.toFixed(0)+' tahsilat a\u00e7\u0131k', cls: 'danger' });
    }
  });

  // 3) Recent views & approvals from Supabase (last 7 days)
  try {
    const since = new Date(now - 7*86400000).toISOString();
    const views = await supaFetch('/rest/v1/proforma_views?select=pi,buyer,created_at&created_at=gte.'+since+'&order=created_at.desc&limit=40');
    if(Array.isArray(views)) {
      const grouped = {};
      views.forEach(function(v){
        const k = v.pi;
        if(!grouped[k]) grouped[k] = { count: 0, latest: v.created_at, buyer: v.buyer };
        grouped[k].count++;
      });
      Object.entries(grouped).forEach(function([pi, g]){
        events.push({ t: new Date(g.latest), icon: '\ud83d\udc41', txt: (g.buyer||'')+' <strong>'+pi+'</strong>\'ye '+g.count+' kez bakt\u0131', cls: 'info' });
      });
    }
    const apprs = await supaFetch('/rest/v1/proforma_approvals?select=pi,buyer,approver_name,created_at&created_at=gte.'+since+'&order=created_at.desc&limit=10');
    if(Array.isArray(apprs)) {
      apprs.forEach(function(a){
        events.push({ t: new Date(a.created_at), icon: '\u2705', txt: '<strong>'+a.approver_name+'</strong> ('+(a.buyer||'')+') <strong>'+a.pi+'</strong>\'yi onaylad\u0131', cls: 'success' });
      });
    }
  } catch(e) {}

  if(!events.length) { card.style.display = 'none'; return; }
  events.sort(function(a,b){ return b.t - a.t; });
  const top = events.slice(0, 8);
  const colorMap = { danger:'var(--danger)', warning:'var(--warning)', success:'var(--success)', info:'#60A5FA' };
  body.innerHTML = top.map(function(ev){
    const dt = ev.t instanceof Date && !isNaN(ev.t) ? ev.t.toLocaleDateString('tr-TR',{day:'numeric',month:'short'})+' '+ev.t.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}) : '';
    return '<div style="display:flex;align-items:flex-start;gap:8px;padding:7px 6px;border-bottom:1px solid var(--border-light);font-size:11.5px;">'
      +'<span style="flex-shrink:0;">'+ev.icon+'</span>'
      +'<span style="flex:1;color:var(--text);">'+ev.txt+'</span>'
      +'<span style="flex-shrink:0;font-size:9.5px;color:'+(colorMap[ev.cls]||'var(--muted)')+';">'+dt+'</span></div>';
  }).join('');
  document.getElementById('activity-feed-count').textContent = events.length+' olay (son 7 g\u00fcn)';
  card.style.display = '';
}

// ============================================================
// FX RISK PANEL (Reports)
// ============================================================
function renderFxRisk(hist) {
  const el = document.getElementById('report-fxrisk');
  if(!el) return;
  const curEur = parseFloat(document.getElementById('fx-eur-try')?.value) || 0;
  const curUsd = parseFloat(document.getElementById('fx-usd-try')?.value) || 0;
  let totalDelta = 0, rows = [], totalOpenTL = 0;
  hist.forEach(function(h){
    if(h.trashed) return;
    const st = h.status||'Draft';
    if(st==='Draft'||st==='Lost') return;
    if(!h.fx || h.currency==='TRY') return;
    const rem = piTotalNum(h) - piPaidNum(h);
    if(rem <= 0.01) return;
    const locked = h.currency==='USD' ? h.fx.usdTry : h.fx.eurTry;
    const current = h.currency==='USD' ? curUsd : curEur;
    if(!locked || !current) return;
    const delta = rem * (current - locked);
    totalDelta += delta;
    totalOpenTL += rem * current;
    const sym = h.currency==='EUR'?'\u20ac':'$';
    rows.push({ pi: h.pi, rem: rem, sym: sym, locked: locked, current: current, delta: delta });
  });
  if(!rows.length) { el.innerHTML = ''; return; }
  const rowsHtml = rows.sort(function(a,b){ return Math.abs(b.delta)-Math.abs(a.delta); }).slice(0,8).map(function(r){
    const col = r.delta >= 0 ? 'var(--success)' : 'var(--danger)';
    return '<div style="display:flex;justify-content:space-between;padding:5px 10px;border-bottom:1px solid var(--border-light);font-size:11px;">'
      +'<span><strong>'+r.pi+'</strong> \u00b7 '+r.sym+r.rem.toFixed(0)+' a\u00e7\u0131k \u00b7 kilit '+r.locked.toFixed(2)+' \u2192 '+r.current.toFixed(2)+'</span>'
      +'<span style="font-weight:700;color:'+col+';">'+(r.delta>=0?'+':'')+'\u20ba'+r.delta.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</span></div>';
  }).join('');
  const tCol = totalDelta >= 0 ? 'var(--success)' : 'var(--danger)';
  el.innerHTML = '<div style="padding:14px;background:var(--surface2);border-radius:var(--r);">'
    +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">'
      +'<span style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);">\ud83d\udcb1 D\u00f6viz Riski / Kur Fark\u0131</span>'
      +'<span style="font-size:15px;font-weight:800;color:'+tCol+';">'+(totalDelta>=0?'+':'')+'\u20ba'+totalDelta.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</span></div>'
    +'<div style="font-size:10px;color:var(--muted);margin-bottom:8px;">A\u00e7\u0131k alacaklar bug\u00fcnk\u00fc kurdan tahsil edilirse, kilitli kura g\u00f6re TL fark\u0131. Toplam a\u00e7\u0131k: \u2248\u20ba'+totalOpenTL.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div>'
    +rowsHtml+'</div>';
}

// ============================================================
// LOST ANALYSIS
// ============================================================
const LOST_REASONS = ['Fiyat', 'Rakip', 'Termin', '\u0130leti\u015fim koptu', 'M\u00fc\u015fteri vazge\u00e7ti', 'Di\u011fer'];
function markAsLost(histIdx) {
  const hist = getHistory();
  const h = hist[histIdx];
  if(!h) return;
  const opts = LOST_REASONS.map(function(r,i){ return (i+1)+') '+r; }).join('\n');
  const sel = prompt('Kay\u0131p sebebi se\u00e7 (numara gir):\n'+opts);
  if(sel === null) return;
  const i = parseInt(sel) - 1;
  const reason = LOST_REASONS[i] || sel.trim() || 'Di\u011fer';
  h.status = 'Lost';
  h.lostReason = reason;
  h.lostAt = new Date().toISOString();
  saveHistory(hist);
  if(h._supa_id) saveHistoryToCloud(h);
  renderHistory();
  showToast('\ud83d\udcc9 '+h.pi+' kay\u0131p olarak i\u015faretlendi: '+reason);
}
function renderLostAnalysis(hist) {
  const el = document.getElementById('report-lost');
  if(!el) return;
  const lost = hist.filter(function(h){ return !h.trashed && h.status==='Lost'; });
  if(!lost.length) { el.innerHTML = ''; return; }
  const byReason = {};
  let lostValue = 0;
  lost.forEach(function(h){
    const r = h.lostReason || 'Di\u011fer';
    byReason[r] = (byReason[r]||0) + 1;
    lostValue += piTotalNum(h);
  });
  const maxN = Math.max.apply(null, Object.values(byReason));
  const bars = Object.entries(byReason).sort(function(a,b){ return b[1]-a[1]; }).map(function([r,n]){
    return '<div style="margin-bottom:6px;"><div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;"><span style="color:var(--text);font-weight:600;">'+r+'</span><span style="color:var(--muted);">'+n+' PI</span></div>'
      +'<div style="height:12px;background:var(--surface2);border-radius:6px;overflow:hidden;"><div style="height:100%;width:'+Math.max(6,n/maxN*100).toFixed(0)+'%;background:var(--danger);opacity:.75;border-radius:6px;"></div></div></div>';
  }).join('');
  el.innerHTML = '<div style="padding:14px;background:var(--surface2);border-radius:var(--r);">'
    +'<div style="display:flex;justify-content:space-between;margin-bottom:10px;"><span style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);">\ud83d\udcc9 Kay\u0131p Analizi</span>'
    +'<span style="font-size:11px;color:var(--danger);font-weight:700;">'+lost.length+' PI \u00b7 \u2248'+lostValue.toLocaleString(undefined,{maximumFractionDigits:0})+' kaybedildi</span></div>'
    +bars+'</div>';
}

// ============================================================
// FREIGHT QUOTE BOOK
// ============================================================
function getFreightQuotes() { try { return JSON.parse(localStorage.getItem('morello_freight')||'[]'); } catch(e){ return []; } }
function saveFreightQuotes(a) { localStorage.setItem('morello_freight', JSON.stringify(a)); }
function addFreightQuote() {
  const route = document.getElementById('fq-route').value.trim();
  const price = parseFloat(document.getElementById('fq-price').value);
  if(!route || !price) { showToast('Rota ve fiyat gerekli'); return; }
  const quotes = getFreightQuotes();
  quotes.unshift({ route: route, forwarder: document.getElementById('fq-forwarder').value.trim(), vehicle: document.getElementById('fq-vehicle').value, price: price, cur: document.getElementById('fq-cur').value, date: new Date().toISOString().split('T')[0] });
  saveFreightQuotes(quotes);
  document.getElementById('fq-route').value=''; document.getElementById('fq-price').value=''; document.getElementById('fq-forwarder').value='';
  renderFreightQuotes();
  showToast('\ud83d\ude9a Navlun teklifi kaydedildi');
}
function deleteFreightQuote(i) {
  const q = getFreightQuotes(); q.splice(i,1); saveFreightQuotes(q); renderFreightQuotes();
}

// ── Container sekmesinden fiyat girişi: Details'teki alanlarla çift yönlü bağlı ──
function cxLoad() {
  const t = document.getElementById('cx-term'), src = document.getElementById('pfPriceTerm');
  if(!t || !src) return;
  if(!t.options.length) t.innerHTML = src.innerHTML;
  t.value = src.value;
  const g = function(id){ const v = document.getElementById(id)?.value; return v==null?'':v; };
  document.getElementById('cx-container').value = g('pfContainerFee');
  document.getElementById('cx-freight').value = g('pfFreight');
  document.getElementById('cx-insurance').value = g('pfInsurance');
  cxToggle(); cxSummary();
}
function cxToggle() {
  const term = document.getElementById('cx-term')?.value || 'EXW';
  const f = document.getElementById('cx-freight-row'), i = document.getElementById('cx-insurance-row');
  if(f) f.style.display = FREIGHT_TERMS.has(term) ? '' : 'none';
  if(i) i.style.display = INSURANCE_TERMS.has(term) ? '' : 'none';
}
function cxApply() {
  const term = document.getElementById('cx-term').value;
  document.getElementById('pfPriceTerm').value = term;
  updateIncotermFields();              // yeni şartta geçersiz navlun/sigorta alanlarını temizler
  cxToggle();
  const set = function(id, v){ const el = document.getElementById(id); if(el) el.value = v; };
  set('pfContainerFee', document.getElementById('cx-container').value);
  if(FREIGHT_TERMS.has(term)) set('pfFreight', document.getElementById('cx-freight').value);
  if(INSURANCE_TERMS.has(term)) set('pfInsurance', document.getElementById('cx-insurance').value);
  refreshDepositMini();
  cxSummary();
}
function cxSummary() {
  const el = document.getElementById('cx-summary'); if(!el) return;
  if(!orderItems.length) { el.innerHTML = '<div><span>Önce siparişe ürün ekle.</span></div>'; return; }
  const sym = currency==='TRY'?'₺':currency==='EUR'?'€':'$';
  const goods = orderItems.reduce((s,i)=>s+i.unitPrice*i.qty,0);
  const sd = getSpecialDiscount(goods);
  const net = goods - sd.amount;
  const fi = getFreightInsurance();
  const total = net + fi.freight + fi.insurance + fi.containerFee;
  const term = document.getElementById('pfPriceTerm')?.value || 'EXW';
  const row = function(k,v,cls){ return '<div'+(cls?' class="'+cls+'"':'')+'><span>'+k+'</span><span>'+v+'</span></div>'; };
  el.innerHTML = row('Mal bedeli', sym+goods.toFixed(2))
    + (sd.amount>0 ? row('Özel indirim', '− '+sym+sd.amount.toFixed(2)) : '')
    + (fi.containerFee>0 ? row('Konteyner bedeli', sym+fi.containerFee.toFixed(2)) : '')
    + (fi.freight>0 ? row('Navlun', sym+fi.freight.toFixed(2)) : '')
    + (fi.insurance>0 ? row('Sigorta', sym+fi.insurance.toFixed(2)) : '')
    + row(term+' Toplam', sym+total.toFixed(2), 'cx-total')
    + row('Kapora (%30)', sym+(total*0.3).toFixed(2))
    + row('Bakiye (%70)', sym+(total*0.7).toFixed(2));
}
// Navlun teklifini (kendi para biriminden siparişin para birimine çevirerek) proformaya aktar
function applyFreightQuote(i) {
  const q = getFreightQuotes()[i]; if(!q) return;
  const fx = getLockedFX();
  const rate = function(c){ return c==='EUR'?fx.eurTry : c==='USD'?fx.usdTry : 1; };
  let price = q.price;
  if(q.cur !== currency) price = Math.round(q.price*rate(q.cur)/rate(currency)*100)/100;
  const termEl = document.getElementById('pfPriceTerm');
  if(!FREIGHT_TERMS.has(termEl.value)) termEl.value = 'CFR';
  updateIncotermFields();
  document.getElementById('pfFreight').value = price;
  cxLoad(); refreshDepositMini();
  showToast('✓ Navlun proformaya aktarıldı: '+price.toFixed(2)+' '+currency+(q.cur!==currency?' ('+q.price+' '+q.cur+' çevrildi)':'')+' · '+termEl.value);
}

function renderFreightQuotes() {
  const el = document.getElementById('freight-list');
  if(!el) return;
  const quotes = getFreightQuotes();
  if(!quotes.length) { el.innerHTML = '<div style="padding:12px;text-align:center;color:var(--muted);font-size:11px;">Hen\u00fcz navlun teklifi kaydedilmedi.</div>'; return; }
  // Group by route+vehicle for trend
  const groups = {};
  quotes.forEach(function(q, i){
    const k = q.route.toLowerCase()+'|'+q.vehicle;
    if(!groups[k]) groups[k] = [];
    groups[k].push({ ...q, _i: i });
  });
  let html = '';
  Object.values(groups).forEach(function(list){
    // list is newest-first
    html += '<div style="margin-bottom:10px;">'
      +'<div style="font-size:11px;font-weight:700;color:var(--accent);margin-bottom:4px;">'+list[0].route+' \u00b7 '+list[0].vehicle+'</div>';
    list.forEach(function(q, j){
      const prev = list[j+1];
      let trend = '';
      if(prev && prev.cur === q.cur) {
        const diff = q.price - prev.price;
        if(Math.abs(diff) > 0.5) trend = ' <span style="color:'+(diff>0?'var(--danger)':'var(--success)')+';font-weight:700;">'+(diff>0?'\u25b2':'\u25bc')+Math.abs(diff).toFixed(0)+'</span>';
      }
      const sym = q.cur==='TRY'?'\u20ba':q.cur==='EUR'?'\u20ac':'$';
      html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 10px;border-bottom:1px solid var(--border-light);font-size:11px;">'
        +'<span>'+q.date+(q.forwarder?' \u00b7 '+q.forwarder:'')+'</span>'
        +'<span style="display:flex;align-items:center;gap:8px;"><strong>'+sym+q.price.toLocaleString()+'</strong>'+trend
        +'<button class="btn btn-ghost btn-sm" style="font-size:10px;padding:2px 8px;" onclick="applyFreightQuote('+q._i+')">→ Proformaya</button>'+'<button class="hist-del-btn" onclick="deleteFreightQuote('+q._i+')">\u00d7</button></span></div>';
    });
    html += '</div>';
  });
  el.innerHTML = html;
}

// ============================================================
// CUSTOMER CREDIT LIMIT
// ============================================================
function openReceivableFor(buyerName) {
  const hist = getHistory();
  let total = 0, cur = null;
  hist.forEach(function(h){
    if(h.trashed) return;
    const st = h.status||'Draft';
    if(st==='Draft'||st==='Lost') return;
    const b = (h.buyer||'').toLowerCase(), n = (buyerName||'').toLowerCase();
    if(!(b.includes(n.slice(0,10)) || n.includes(b.slice(0,10)))) return;
    const rem = piTotalNum(h) - piPaidNum(h);
    if(rem > 0.01) { total += rem; cur = h.currency; }
  });
  return { total: total, cur: cur };
}
function checkCreditLimit(companyName) {
  const cust = getCustomers().find(function(x){ return x.company === companyName; });
  if(!cust || !cust.creditLimit) return;
  const open = openReceivableFor(companyName);
  if(open.total <= 0) return;
  const sym = open.cur==='TRY'?'\u20ba':open.cur==='EUR'?'\u20ac':'$';
  const pct = open.total / cust.creditLimit * 100;
  if(pct >= 100) {
    showToast('\ud83d\udd34 KRED\u0130 L\u0130M\u0130T\u0130 A\u015eILDI: '+companyName+' a\u00e7\u0131k '+sym+open.total.toFixed(0)+' / limit '+sym+cust.creditLimit);
  } else if(pct >= 75) {
    showToast('\u26a0\ufe0f Limit uyar\u0131s\u0131: '+companyName+' a\u00e7\u0131k '+sym+open.total.toFixed(0)+' (limitin %'+pct.toFixed(0)+'\u0131)');
  }
}

// ============================================================
// FILE ATTACHMENTS (Supabase Storage bucket: "attachments")
// ============================================================
const STORAGE_BUCKET = 'attachments';

async function uploadAttachment(pi, file) {
  const token = (currentUser && currentUser.access_token) ? currentUser.access_token : SUPA_KEY;
  const safePi = (pi||'misc').replace(/[^A-Za-z0-9\-]/g,'_');
  const safeName = file.name.replace(/[^A-Za-z0-9._\-]/g,'_');
  const path = safePi + '/' + Date.now() + '_' + safeName;
  const r = await fetch(SUPA_URL + '/storage/v1/object/' + STORAGE_BUCKET + '/' + encodeURIComponent(path), {
    method: 'POST',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer '+token, 'Content-Type': file.type||'application/octet-stream', 'x-upsert': 'true' },
    body: file
  });
  if(!r.ok) throw new Error('upload failed: '+r.status+' '+(await r.text()));
  return path;
}

async function listAttachments(pi) {
  const token = (currentUser && currentUser.access_token) ? currentUser.access_token : SUPA_KEY;
  const safePi = (pi||'misc').replace(/[^A-Za-z0-9\-]/g,'_');
  const r = await fetch(SUPA_URL + '/storage/v1/object/list/' + STORAGE_BUCKET, {
    method: 'POST',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer '+token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: safePi + '/', limit: 100, sortBy: { column:'created_at', order:'desc' } })
  });
  if(!r.ok) return [];
  const rows = await r.json();
  return Array.isArray(rows) ? rows.map(function(f){ return { name: f.name, path: safePi+'/'+f.name, size: f.metadata?.size||0 }; }) : [];
}

async function getAttachmentUrl(path) {
  const token = (currentUser && currentUser.access_token) ? currentUser.access_token : SUPA_KEY;
  const r = await fetch(SUPA_URL + '/storage/v1/object/sign/' + STORAGE_BUCKET + '/' + encodeURIComponent(path), {
    method: 'POST',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer '+token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: 3600 })
  });
  if(!r.ok) return null;
  const d = await r.json();
  return d.signedURL ? SUPA_URL + '/storage/v1' + d.signedURL : null;
}

async function deleteAttachment(path) {
  const token = (currentUser && currentUser.access_token) ? currentUser.access_token : SUPA_KEY;
  const r = await fetch(SUPA_URL + '/storage/v1/object/' + STORAGE_BUCKET + '/' + encodeURIComponent(path), {
    method: 'DELETE',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer '+token }
  });
  return r.ok;
}

function fileIcon(name) {
  const ext = (name.split('.').pop()||'').toLowerCase();
  if(['pdf'].includes(ext)) return '\ud83d\udcc4';
  if(['jpg','jpeg','png','gif','webp'].includes(ext)) return '\ud83d\uddbc\ufe0f';
  if(['xls','xlsx','csv'].includes(ext)) return '\ud83d\udcca';
  if(['doc','docx'].includes(ext)) return '\ud83d\udcdd';
  if(['zip','rar'].includes(ext)) return '\ud83d\udddc\ufe0f';
  return '\ud83d\udcce';
}
function fmtSize(b) {
  if(!b) return '';
  if(b < 1024) return b+' B';
  if(b < 1048576) return (b/1024).toFixed(0)+' KB';
  return (b/1048576).toFixed(1)+' MB';
}

async function showAttachments(histIdx) {
  const h = getHistory()[histIdx];
  if(!h) return;
  const modal = document.createElement('div');
  modal.id = 'attach-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10700;display:flex;align-items:center;justify-content:center;';
  modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
  modal.innerHTML = '<div style="background:var(--surface);border-radius:var(--r);width:400px;max-width:92vw;max-height:78vh;overflow-y:auto;box-shadow:var(--shadow-lg);">'
    +'<div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
      +'<div><div style="font-size:13px;font-weight:700;color:var(--text);">\ud83d\udcce '+h.pi+' \u2014 Ekler</div>'
      +'<div style="font-size:10px;color:var(--muted);">B/L, swift, g\u00fcmr\u00fck evrak\u0131 vb.</div></div>'
      +'<button onclick="document.getElementById(\'attach-modal\').remove()" style="background:transparent;border:none;font-size:18px;cursor:pointer;color:var(--muted);">\u00d7</button></div>'
    +'<div style="padding:14px 16px;">'
      +'<button class="btn btn-gold btn-sm" style="width:100%;margin-bottom:12px;" onclick="pickAttachment('+histIdx+')">\u2795 Dosya Ekle</button>'
      +'<div id="attach-list" style="font-size:11px;color:var(--muted);text-align:center;padding:12px;">Y\u00fckleniyor\u2026</div>'
    +'</div></div>';
  document.body.appendChild(modal);
  refreshAttachList(h.pi);
}

async function refreshAttachList(pi) {
  const el = document.getElementById('attach-list');
  if(!el) return;
  let files = [];
  try { files = await listAttachments(pi); } catch(e) { el.innerHTML = '<div style="color:var(--danger);">Depo eri\u015filemedi. Bucket kurulu mu?</div>'; return; }
  if(!files.length) { el.innerHTML = '<div style="padding:8px;">Hen\u00fcz ek yok.</div>'; return; }
  el.style.textAlign = 'left'; el.style.padding = '0';
  el.innerHTML = files.map(function(f){
    const displayName = f.name.replace(/^\d+_/, '');
    return '<div style="display:flex;align-items:center;gap:8px;padding:8px 6px;border-bottom:1px solid var(--border-light);font-size:11.5px;">'
      +'<span style="flex-shrink:0;font-size:15px;">'+fileIcon(f.name)+'</span>'
      +'<span style="flex:1;color:var(--text);word-break:break-all;cursor:pointer;" onclick="openAttachment(\''+f.path.replace(/'/g,"\\'")+'\')">'+displayName+'<div style="font-size:9px;color:var(--muted);">'+fmtSize(f.size)+'</div></span>'
      +'<button class="hist-del-btn" onclick="removeAttachment(\''+f.path.replace(/'/g,"\\'")+'\',\''+pi.replace(/'/g,"\\'")+'\')">\u00d7</button></div>';
  }).join('');
}

function pickAttachment(histIdx) {
  const h = getHistory()[histIdx];
  if(!h) return;
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx,.zip';
  inp.onchange = async function(){
    const file = inp.files[0]; if(!file) return;
    if(file.size > 15*1048576) { showToast('Dosya 15MB\'\u0131 a\u015f\u0131yor'); return; }
    const el = document.getElementById('attach-list');
    if(el) el.innerHTML = '<div style="padding:12px;text-align:center;">\u2b06 Y\u00fckleniyor\u2026</div>';
    try {
      await uploadAttachment(h.pi, file);
      showToast('\ud83d\udcce Eklendi: '+file.name);
      refreshAttachList(h.pi);
    } catch(e) {
      showToast('\u274c Y\u00fckleme ba\u015far\u0131s\u0131z \u2014 bucket kurulu mu?');
      if(el) el.innerHTML = '<div style="color:var(--danger);padding:12px;">Hata: '+e.message.slice(0,80)+'</div>';
    }
  };
  inp.click();
}

async function openAttachment(path) {
  showToast('\ud83d\udd17 A\u00e7\u0131l\u0131yor\u2026');
  const url = await getAttachmentUrl(path);
  if(url) window.open(url, '_blank');
  else showToast('Link al\u0131namad\u0131');
}

async function removeAttachment(path, pi) {
  if(!confirm('Bu ek silinsin mi?')) return;
  const ok = await deleteAttachment(path);
  if(ok) { showToast('\ud83d\uddd1 Silindi'); refreshAttachList(pi); }
  else showToast('Silinemedi');
}

// ============================================================
// ORDER SUMMARY CARD (SVG -> PNG for WhatsApp)
// ============================================================
let _summaryCardBlob = null;

function buildSummaryCardSVG() {
  const pi = document.getElementById('piNumber')?.value || '';
  const buyer = document.getElementById('buyerCompany')?.value || '';
  const country = document.getElementById('buyerCountry')?.value || '';
  const dateStr = new Date().toLocaleDateString('tr-TR');
  const sym = currency==='TRY'?'\u20ba':currency==='EUR'?'\u20ac':'$';
  const total = orderItems.reduce(function(s,i){ return s+i.unitPrice*i.qty; }, 0);
  const qtyTotal = orderItems.reduce(function(s,i){ return s+i.qty; }, 0);
  const cbmTotal = orderItems.reduce(function(s,i){ return s+(i.cbm||0)*i.qty; }, 0);

  // Layout constants
  const W = 720;
  const padX = 44;
  const headerH = 150;
  const rowH = 46;
  const maxRows = 12;
  const shownItems = orderItems.slice(0, maxRows);
  const extraCount = orderItems.length - shownItems.length;
  const itemsH = shownItems.length * rowH + (extraCount > 0 ? 34 : 0);
  const footerH = 168;
  const H = headerH + 44 + itemsH + footerH;

  function esc(s){ return String(s||'').replace(/[<>&]/g,function(ch){return{'<':'&lt;','>':'&gt;','&':'&amp;'}[ch];}); }
  function truncate(s, n){ s=String(s||''); return s.length>n ? s.slice(0,n-1)+'\u2026' : s; }

  let rows = '';
  shownItems.forEach(function(it, i){
    const y = headerH + 44 + i*rowH;
    const lineTotal = (it.unitPrice*it.qty).toFixed(2);
    rows += '<text x="'+padX+'" y="'+(y+20)+'" font-family="Arial,sans-serif" font-size="17" font-weight="600" fill="#2A2622">'+esc(truncate(it.name, 42))+'</text>';
    rows += '<text x="'+padX+'" y="'+(y+38)+'" font-family="Arial,sans-serif" font-size="13" fill="#8A8479">'+it.qty+' x '+sym+it.unitPrice.toFixed(2)+'</text>';
    rows += '<text x="'+(W-padX)+'" y="'+(y+28)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="17" font-weight="700" fill="#74113D">'+sym+lineTotal+'</text>';
    if(i < shownItems.length-1) rows += '<line x1="'+padX+'" y1="'+(y+rowH-4)+'" x2="'+(W-padX)+'" y2="'+(y+rowH-4)+'" stroke="#EFEAE2" stroke-width="1"/>';
  });
  if(extraCount > 0) {
    const y = headerH + 44 + shownItems.length*rowH;
    rows += '<text x="'+padX+'" y="'+(y+18)+'" font-family="Arial,sans-serif" font-size="14" font-style="italic" fill="#8A8479">+ '+extraCount+' \u00fcr\u00fcn daha\u2026</text>';
  }

  const footerY = headerH + 44 + itemsH + 20;
  const depositAmt = (total*0.3).toFixed(2);

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'
    // Background
    +'<rect width="'+W+'" height="'+H+'" fill="#FAF8F4"/>'
    // Header dark band
    +'<rect width="'+W+'" height="'+headerH+'" fill="#1F1B17"/>'
    +'<rect y="'+(headerH-5)+'" width="'+W+'" height="5" fill="#B8935A"/>'
    // Logo text
    +'<text x="'+padX+'" y="60" font-family="Georgia,serif" font-size="34" font-weight="700" letter-spacing="6" fill="#FFFFFF">M<tspan fill="#B8935A">O</tspan>RELLO</text>'
    +'<text x="'+padX+'" y="80" font-family="Arial,sans-serif" font-size="11" letter-spacing="3" fill="#8A8479">MOBILYA \u00b7 FURNITURE</text>'
    // PI badge
    +'<rect x="'+(W-padX-180)+'" y="34" width="180" height="34" rx="17" fill="rgba(184,147,90,0.18)" stroke="#B8935A" stroke-width="1"/>'
    +'<text x="'+(W-padX-90)+'" y="56" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#B8935A">'+esc(pi)+'</text>'
    // Buyer
    +'<text x="'+padX+'" y="116" font-family="Arial,sans-serif" font-size="19" font-weight="700" fill="#FFFFFF">'+esc(truncate(buyer, 34))+'</text>'
    +'<text x="'+padX+'" y="136" font-family="Arial,sans-serif" font-size="13" fill="#8A8479">'+esc(country)+(country?' \u00b7 ':'')+dateStr+'</text>'
    // Items section label
    +'<text x="'+padX+'" y="'+(headerH+28)+'" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="1.5" fill="#8A8479">\u00dcR\u00dcNLER ('+orderItems.length+')</text>'
    +rows
    // Footer separator
    +'<line x1="'+padX+'" y1="'+footerY+'" x2="'+(W-padX)+'" y2="'+footerY+'" stroke="#B8935A" stroke-width="1.5"/>'
    // Totals
    +'<text x="'+padX+'" y="'+(footerY+34)+'" font-family="Arial,sans-serif" font-size="14" fill="#8A8479">'+qtyTotal+' adet \u00b7 '+cbmTotal.toFixed(2)+' m\u00b3</text>'
    +'<text x="'+(W-padX)+'" y="'+(footerY+40)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="30" font-weight="800" fill="#74113D">'+sym+total.toFixed(2)+'</text>'
    +'<text x="'+(W-padX)+'" y="'+(footerY+62)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="12" fill="#8A8479">GENEL TOPLAM</text>'
    // Deposit line
    +'<rect x="'+padX+'" y="'+(footerY+78)+'" width="'+(W-2*padX)+'" height="40" rx="8" fill="#F7F1E8"/>'
    +'<text x="'+(padX+16)+'" y="'+(footerY+103)+'" font-family="Arial,sans-serif" font-size="14" font-weight="600" fill="#74113D">Kapora (30%): '+sym+depositAmt+'</text>'
    +'<text x="'+(W-padX-16)+'" y="'+(footerY+103)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="12" fill="#8A8479">Bakiye: '+sym+(total*0.7).toFixed(2)+'</text>'
    // Footer note
    +'<text x="'+(W/2)+'" y="'+(H-16)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#B0AAA0">Morello Mobilya \u00b7 \u0130neg\u00f6l / Bursa / T\u00fcrkiye \u00b7 export@morellomobilya.com</text>'
    +'</svg>';
  return { svg: svg, W: W, H: H };
}

function showSummaryCard() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  const { svg, W, H } = buildSummaryCardSVG();
  const wrap = document.getElementById('summary-card-canvas-wrap');
  // Show SVG preview scaled to fit
  wrap.innerHTML = '<div style="width:100%;max-width:380px;box-shadow:0 8px 32px rgba(0,0,0,.35);border-radius:8px;overflow:hidden;">'
    + svg.replace('<svg ', '<svg style="width:100%;height:auto;display:block;" ') + '</div>';
  document.getElementById('summary-card-modal').style.display = 'flex';

  // Render to PNG blob in background
  renderCardToPng(svg, W, H).then(function(blob){ _summaryCardBlob = blob; }).catch(function(e){ console.warn('png render fail', e); });
}

function renderCardToPng(svg, W, H) {
  return new Promise(function(resolve, reject){
    const scale = 2; // retina
    const canvas = document.createElement('canvas');
    canvas.width = W*scale; canvas.height = H*scale;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    const svgBlob = new Blob([svg], {type:'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(svgBlob);
    img.onload = function(){
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob(function(blob){ resolve(blob); }, 'image/png');
    };
    img.onerror = function(e){ URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

function closeSummaryCard() { document.getElementById('summary-card-modal').style.display = 'none'; }

function downloadSummaryCard() {
  const pi = (document.getElementById('piNumber')?.value || 'proforma').replace(/[^A-Za-z0-9\-]/g,'');
  function doDownload(blob){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = pi+'-ozet.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  }
  if(_summaryCardBlob) { doDownload(_summaryCardBlob); showToast('\u2b07 \u0130ndirildi'); }
  else {
    const { svg, W, H } = buildSummaryCardSVG();
    renderCardToPng(svg, W, H).then(function(blob){ _summaryCardBlob = blob; doDownload(blob); });
  }
}

async function shareSummaryCardWA() {
  const pi = (document.getElementById('piNumber')?.value || 'proforma');
  const phone = (document.getElementById('buyerPhone')?.value || '').replace(/[^0-9]/g,'');
  // Ensure blob ready
  if(!_summaryCardBlob) {
    const { svg, W, H } = buildSummaryCardSVG();
    try { _summaryCardBlob = await renderCardToPng(svg, W, H); } catch(e) {}
  }
  // Try native share with image (mobile)
  if(_summaryCardBlob && navigator.canShare) {
    const file = new File([_summaryCardBlob], pi+'-ozet.png', {type:'image/png'});
    if(navigator.canShare({ files:[file] })) {
      try {
        await navigator.share({ files:[file], text: pi+' \u2014 Morello Mobilya' });
        return;
      } catch(e) { /* user cancelled or unsupported, fall through */ }
    }
  }
  // Fallback: download the image + open WhatsApp chat so user attaches it
  downloadSummaryCard();
  showToast('\ud83d\udcbe Kart indirildi \u2014 WhatsApp\'ta g\u00f6rsel olarak ekleyebilirsin');
  const msg = encodeURIComponent(pi+' numaral\u0131 sipari\u015f \u00f6zetiniz ekte. / Your order summary is attached.');
  setTimeout(function(){ window.open('https://wa.me/'+(phone||'')+'?text='+msg, '_blank'); }, 600);
}

// ============================================================
// PAYMENT TRACKING
// ============================================================
function piTotalNum(h) { return parseFloat(String(h.total).replace(/[^0-9.]/g,'')) || 0; }
function piPaidNum(h) { return (h.payments||[]).reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0); }

// Sipariş ekranından, ilgili proformayı Geçmiş'e gitmeden doğrudan bulup
// ödeme/depozito giriş penceresini açar. Kayıtlı değilse önce otomatik kaydeder.
function openDepositEntry() {
  const pi = document.getElementById('piNumber')?.value?.trim();
  if (!pi) { showToast('Önce PI Number girin'); return; }
  let hist = getHistory();
  let idx = hist.findIndex(h => h.pi === pi);
  if (idx < 0) {
    saveToHistory();
    hist = getHistory();
    idx = hist.findIndex(h => h.pi === pi);
    if (idx < 0) { showToast('Proforma kaydedilemedi, önce 💾 Save ile kaydedin'); return; }
    showToast('Proforma otomatik kaydedildi, şimdi ödeme girebilirsiniz');
  }
  showPayments(idx);
}

// PI Number değiştikçe (veya sekme açıldıkça) o proformanın güncel ödeme
// durumunu Invoice Details kartının altında küçük bir özet olarak gösterir.
function refreshDepositMini() {
  const el = document.getElementById('deposit-status-mini');
  if (!el) return;
  const pi = document.getElementById('piNumber')?.value?.trim();
  if (!pi) { el.textContent = ''; return; }
  const h = getHistory().find(x => x.pi === pi);
  if (!h) { el.textContent = ''; return; }
  const sym = h.currency==='TRY'?'₺':h.currency==='EUR'?'€':'$';
  const total = piTotalNum(h);
  const paid = piPaidNum(h);
  if (paid <= 0) { el.textContent = ''; return; }
  const remaining = total - paid;
  el.innerHTML = remaining <= 0.01
    ? '<span style="color:var(--success);font-weight:700;">✓ Tamamı Ödendi (' + sym + paid.toFixed(2) + ')</span>'
    : '<span style="color:var(--success);font-weight:700;">Alınan: ' + sym + paid.toFixed(2) + '</span> · <span style="color:var(--danger);font-weight:700;">Kalan: ' + sym + remaining.toFixed(2) + '</span>';
}

function showPayments(histIdx) {
  const h = getHistory()[histIdx];
  if(!h) return;
  const sym = h.currency==='TRY'?'\u20ba':h.currency==='EUR'?'\u20ac':'$';
  const total = piTotalNum(h);
  const paid = piPaidNum(h);
  const remaining = total - paid;

  const rows = (h.payments||[]).map(function(p, i){
    return '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--border-light);font-size:11.5px;">'
      +'<span style="flex-shrink:0;">'+(p.type==='deposit'?'\ud83d\udd10':'\ud83d\udcb5')+'</span>'
      +'<div style="flex:1;"><strong>'+sym+parseFloat(p.amount).toFixed(2)+'</strong> \u00b7 '+(p.type==='deposit'?'Kapora':'Bakiye/Di\u011fer')
      +'<div style="font-size:10px;color:var(--muted);">'+p.date+(p.note?' \u00b7 '+p.note:'')+'</div></div>'
      +'<button class="hist-del-btn" onclick="deletePayment('+histIdx+','+i+')">\u00d7</button></div>';
  }).join('') || '<div style="padding:14px;text-align:center;color:var(--muted);font-size:11px;">Hen\u00fcz \u00f6deme kayd\u0131 yok</div>';

  const pctPaid = total > 0 ? Math.min(100, paid/total*100) : 0;

  const modal = document.createElement('div');
  modal.id = 'pay-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10700;display:flex;align-items:center;justify-content:center;';
  modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
  modal.innerHTML = '<div style="background:var(--surface);border-radius:var(--r);width:380px;max-width:92vw;max-height:80vh;overflow-y:auto;box-shadow:var(--shadow-lg);">'
    +'<div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
      +'<div><div style="font-size:13px;font-weight:700;color:var(--text);">\ud83d\udcb0 '+h.pi+' \u2014 Tahsilat</div>'
      +'<div style="font-size:10px;color:var(--muted);">'+h.buyer+'</div></div>'
      +'<button onclick="document.getElementById(\'pay-modal\').remove()" style="background:transparent;border:none;font-size:18px;cursor:pointer;color:var(--muted);">\u00d7</button></div>'
    +'<div style="padding:12px 16px;">'
      +'<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span style="color:var(--success);font-weight:700;">Al\u0131nan: '+sym+paid.toFixed(2)+'</span><span style="color:'+(remaining>0.01?'var(--danger)':'var(--muted)')+';font-weight:700;">Kalan: '+sym+remaining.toFixed(2)+'</span></div>'
      +'<div style="height:10px;background:var(--surface2);border-radius:5px;overflow:hidden;margin-bottom:14px;"><div style="height:100%;width:'+pctPaid.toFixed(1)+'%;background:var(--success);border-radius:5px;"></div></div>'
      +rows
      +'<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">'
        +'<div style="font-size:10px;font-weight:700;color:var(--muted);margin-bottom:8px;text-transform:uppercase;letter-spacing:.5px;">+ Yeni \u00d6deme</div>'
        +'<div style="display:flex;gap:6px;margin-bottom:8px;">'
          +'<input type="number" id="pay-amount" placeholder="Tutar" style="flex:1;padding:8px;border:1.5px solid var(--border);border-radius:var(--r-sm);font-size:12px;background:var(--bg);color:var(--text);outline:none;">'
          +'<select id="pay-type" style="padding:8px;border:1.5px solid var(--border);border-radius:var(--r-sm);font-size:12px;background:var(--bg);color:var(--text);outline:none;"><option value="deposit">Kapora</option><option value="balance">Bakiye</option></select>'
        +'</div>'
        +'<input type="text" id="pay-note" placeholder="Not (swift ref vb.)" style="width:100%;padding:8px;border:1.5px solid var(--border);border-radius:var(--r-sm);font-size:12px;background:var(--bg);color:var(--text);outline:none;box-sizing:border-box;margin-bottom:8px;">'
        +'<button class="btn btn-gold btn-sm" style="width:100%;" onclick="addPayment('+histIdx+')">\ud83d\udcb0 \u00d6deme Kaydet</button>'
      +'</div>'
    +'</div></div>';
  document.body.appendChild(modal);
}

function addPayment(histIdx) {
  const amount = parseFloat(document.getElementById('pay-amount').value);
  if(!amount || amount <= 0) { showToast('Ge\u00e7erli tutar girin'); return; }
  const hist = getHistory();
  const h = hist[histIdx];
  if(!h) return;
  if(!h.payments) h.payments = [];
  h.payments.push({ amount: amount, type: document.getElementById('pay-type').value, note: document.getElementById('pay-note').value.trim(), date: new Date().toLocaleDateString('tr-TR') });
  saveHistory(hist);
  if(h._supa_id) saveHistoryToCloud(h);
  document.getElementById('pay-modal').remove();
  renderHistory();
  refreshDepositMini();
  showToast('\ud83d\udcb0 \u00d6deme kaydedildi');
  showPayments(histIdx);
}

function deletePayment(histIdx, payIdx) {
  if(!confirm('\u00d6deme kayd\u0131 silinsin mi?')) return;
  const hist = getHistory();
  hist[histIdx].payments.splice(payIdx, 1);
  saveHistory(hist);
  if(hist[histIdx]._supa_id) saveHistoryToCloud(hist[histIdx]);
  document.getElementById('pay-modal').remove();
  renderHistory();
  refreshDepositMini();
  showPayments(histIdx);
}

// ============================================================
// PI REVISION
// ============================================================
function saveAsRevision() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  const curPI = document.getElementById('piNumber').value.trim();
  if(!curPI) { showToast('PI numaras\u0131 bo\u015f'); return; }
  const base = curPI.replace(/-R\d+$/, '');
  const hist = getHistory();
  let maxR = 1;
  hist.forEach(function(h){
    if(!h.pi) return;
    if(h.pi === base) maxR = Math.max(maxR, 1);
    const m = h.pi.match(new RegExp('^'+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'-R(\\d+)$'));
    if(m) maxR = Math.max(maxR, parseInt(m[1]));
  });
  const newPI = base + '-R' + (maxR + 1);
  document.getElementById('piNumber').value = newPI;
  saveToHistory();
  showToast('\ud83d\udd04 Revizyon kaydedildi: '+newPI);
}

function showRevisionDiff(histIdx) {
  const hist = getHistory();
  const h = hist[histIdx];
  if(!h) return;
  const base = h.pi.replace(/-R\d+$/, '');
  const family = hist.filter(function(x){
    return x.pi === base || (x.pi && x.pi.indexOf(base+'-R') === 0);
  }).sort(function(a,b){
    const ra = (a.pi.match(/-R(\d+)$/)||[0,1])[1], rb = (b.pi.match(/-R(\d+)$/)||[0,1])[1];
    return parseInt(ra) - parseInt(rb);
  });
  if(family.length < 2) { showToast('Kar\u015f\u0131la\u015ft\u0131r\u0131lacak revizyon yok'); return; }
  const idx = family.findIndex(function(x){ return x.pi === h.pi; });
  const prev = family[Math.max(0, idx-1)];
  const cur = family[idx] || h;
  if(prev.pi === cur.pi) { showToast('Bu ilk revizyon'); return; }

  function itemsMap(x){ const m={}; (x.items||[]).forEach(function(i){ m[i.id]={qty:i.qty, up:i.unitPrice, name:i.name}; }); return m; }
  const pm = itemsMap(prev), cm = itemsMap(cur);
  const allIds = Array.from(new Set(Object.keys(pm).concat(Object.keys(cm))));
  const sym = cur.currency==='TRY'?'\u20ba':cur.currency==='EUR'?'\u20ac':'$';
  let rows = '';
  allIds.forEach(function(id){
    const a = pm[id], b = cm[id];
    if(a && !b) rows += '<div style="padding:6px 10px;font-size:11px;background:var(--danger-bg);border-radius:var(--r-sm);margin-bottom:4px;color:var(--danger);">\u2212 '+a.name+' (kald\u0131r\u0131ld\u0131, '+a.qty+' adet)</div>';
    else if(!a && b) rows += '<div style="padding:6px 10px;font-size:11px;background:var(--success-bg);border-radius:var(--r-sm);margin-bottom:4px;color:var(--success);">+ '+b.name+' \u00d7'+b.qty+' @ '+sym+b.up.toFixed(2)+'</div>';
    else if(a && b && (a.qty !== b.qty || Math.abs(a.up-b.up) > 0.005)) {
      let changes = [];
      if(a.qty !== b.qty) changes.push('adet '+a.qty+' \u2192 '+b.qty);
      if(Math.abs(a.up-b.up) > 0.005) changes.push('fiyat '+sym+a.up.toFixed(2)+' \u2192 '+sym+b.up.toFixed(2));
      rows += '<div style="padding:6px 10px;font-size:11px;background:var(--warning-bg);border-radius:var(--r-sm);margin-bottom:4px;color:var(--warning);">\u0394 '+b.name+': '+changes.join(', ')+'</div>';
    }
  });
  if(!rows) rows = '<div style="padding:14px;text-align:center;color:var(--muted);font-size:11px;">Kalem de\u011fi\u015fikli\u011fi yok</div>';

  const modal = document.createElement('div');
  modal.id = 'rev-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10700;display:flex;align-items:center;justify-content:center;';
  modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
  modal.innerHTML = '<div style="background:var(--surface);border-radius:var(--r);width:400px;max-width:92vw;max-height:75vh;overflow-y:auto;box-shadow:var(--shadow-lg);">'
    +'<div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
      +'<div style="font-size:13px;font-weight:700;color:var(--text);">\ud83d\udd04 '+prev.pi+' \u2192 '+cur.pi+'</div>'
      +'<button onclick="document.getElementById(\'rev-modal\').remove()" style="background:transparent;border:none;font-size:18px;cursor:pointer;color:var(--muted);">\u00d7</button></div>'
    +'<div style="padding:12px 16px;">'
      +'<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:10px;color:var(--muted);"><span>'+prev.total+'</span><span>\u2192</span><span style="font-weight:700;color:var(--text);">'+cur.total+'</span></div>'
      +rows
    +'</div></div>';
  document.body.appendChild(modal);
}

// ============================================================
// SIGNATURE & STAMP
// ============================================================
function getSignature() { try { return localStorage.getItem('morello_signature') || ''; } catch(e){ return ''; } }
function uploadSignature() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = function(){
    const f = inp.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = function(){
      localStorage.setItem('morello_signature', r.result);
      showToast('\u270d\ufe0f \u0130mza/ka\u015fe kaydedildi \u2014 belgelerde otomatik g\u00f6r\u00fcnecek');
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
function clearSignature() { localStorage.removeItem('morello_signature'); showToast('\u0130mza kald\u0131r\u0131ld\u0131'); }
function getSignatureHtml(label) {
  const sig = getSignature();
  if(!sig) return '';
  return '<div style="margin-top:6px;"><img src="'+sig+'" style="max-height:56px;max-width:160px;object-fit:contain;" alt="signature"><div style="font-size:8px;color:#999;">'+(label||'')+'</div></div>';
}

// ============================================================
// COUNTRY SALES DISTRIBUTION (Reports)
// ============================================================
const COUNTRY_FLAGS = {'bulgaria':'\ud83c\udde7\ud83c\uddec','greece':'\ud83c\uddec\ud83c\uddf7','libya':'\ud83c\uddf1\ud83c\uddfe','somalia':'\ud83c\uddf8\ud83c\uddf4','senegal':'\ud83c\uddf8\ud83c\uddf3','ghana':'\ud83c\uddec\ud83c\udded','togo':'\ud83c\uddf9\ud83c\uddec','uae':'\ud83c\udde6\ud83c\uddea','dubai':'\ud83c\udde6\ud83c\uddea','saudi':'\ud83c\uddf8\ud83c\udde6','kuwait':'\ud83c\uddf0\ud83c\uddfc','qatar':'\ud83c\uddf6\ud83c\udde6','turkey':'\ud83c\uddf9\ud83c\uddf7','t\u00fcrkiye':'\ud83c\uddf9\ud83c\uddf7','cote':'\ud83c\udde8\ud83c\uddee','ivory':'\ud83c\udde8\ud83c\uddee','congo':'\ud83c\udde8\ud83c\udde9','drc':'\ud83c\udde8\ud83c\udde9','morocco':'\ud83c\uddf2\ud83c\udde6','italy':'\ud83c\uddee\ud83c\uddf9','france':'\ud83c\uddeb\ud83c\uddf7','germany':'\ud83c\udde9\ud83c\uddea','romania':'\ud83c\uddf7\ud83c\uddf4'};
function flagFor(country) {
  const k = (country||'').toLowerCase();
  for(const key in COUNTRY_FLAGS) { if(k.includes(key)) return COUNTRY_FLAGS[key]; }
  return '\ud83c\udff3\ufe0f';
}
function renderCountryDist(hist) {
  const el = document.getElementById('report-countries');
  if(!el) return;
  const agg = {};
  hist.forEach(function(h){
    if(h.trashed) return;
    const country = (h.buyer_data?.country || 'Bilinmiyor').trim() || 'Bilinmiyor';
    if(!agg[country]) agg[country] = { total: 0, count: 0 };
    agg[country].total += piTotalNum(h);
    agg[country].count++;
  });
  const entries = Object.entries(agg).sort(function(a,b){ return b[1].total - a[1].total; });
  if(!entries.length) { el.innerHTML = ''; return; }
  const maxV = entries[0][1].total || 1;
  const bars = entries.map(function([country, v]){
    const pct = Math.max(3, v.total/maxV*100);
    return '<div style="margin-bottom:7px;">'
      +'<div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;">'
        +'<span style="font-weight:600;color:var(--text);">'+flagFor(country)+' '+country+'</span>'
        +'<span style="color:var(--muted);">'+v.count+' PI \u00b7 '+v.total.toLocaleString(undefined,{maximumFractionDigits:0})+'</span></div>'
      +'<div style="height:14px;background:var(--surface2);border-radius:7px;overflow:hidden;">'
        +'<div style="height:100%;width:'+pct.toFixed(1)+'%;background:linear-gradient(90deg,var(--gold-mid),var(--gold));border-radius:7px;"></div></div></div>';
  }).join('');
  el.innerHTML = '<div style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);margin-bottom:10px;">\ud83c\udf0d \u00dclke Da\u011f\u0131l\u0131m\u0131</div>'+bars;
}

// ============================================================
// OPEN RECEIVABLES (Reports)
// ============================================================
function renderReceivables(hist) {
  const el = document.getElementById('report-receivables');
  if(!el) return;
  const open = [];
  hist.forEach(function(h){
    if(h.trashed) return;
    const st = h.status || 'Draft';
    if(st === 'Draft') return; // not yet a receivable
    const tot = piTotalNum(h), paid = piPaidNum(h);
    const rem = tot - paid;
    if(rem > 0.01) {
      // Overdue if validity date passed
      let overdue = false;
      try {
        const m = (h.settings?.validity||'').match(/(\d+)/);
        if(m && h.settings?.date) {
          const due = new Date(h.settings.date);
          due.setDate(due.getDate() + parseInt(m[1]));
          overdue = new Date() > due;
        }
      } catch(e) {}
      open.push({ pi: h.pi, buyer: h.buyer, rem: rem, cur: h.currency, overdue: overdue, status: st });
    }
  });
  if(!open.length) { el.innerHTML = ''; return; }
  const byC = {};
  open.forEach(function(o){ byC[o.cur] = (byC[o.cur]||0) + o.rem; });
  const totStr = Object.entries(byC).map(function([cur,v]){
    const s = cur==='TRY'?'\u20ba':cur==='EUR'?'\u20ac':'$';
    return s+v.toLocaleString(undefined,{maximumFractionDigits:0});
  }).join(' + ');
  const rows = open.sort(function(a,b){ return (b.overdue?1:0)-(a.overdue?1:0) || b.rem-a.rem; }).slice(0,10).map(function(o){
    const s = o.cur==='TRY'?'\u20ba':o.cur==='EUR'?'\u20ac':'$';
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid var(--border-light);font-size:11px;">'
      +'<span><strong>'+o.pi+'</strong> \u00b7 '+o.buyer+(o.overdue?' <span style="color:var(--danger);font-weight:700;">\u26a0 vadesi ge\u00e7ti</span>':'')+'</span>'
      +'<span style="font-weight:700;color:'+(o.overdue?'var(--danger)':'var(--warning)')+';">'+s+o.rem.toLocaleString(undefined,{maximumFractionDigits:0})+'</span></div>';
  }).join('');
  el.innerHTML = '<div style="padding:14px;background:var(--danger-bg);border:1px solid rgba(220,38,38,.25);border-radius:var(--r);">'
    +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">'
      +'<span style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--danger);">\ud83d\udcb0 A\u00e7\u0131k Alacaklar ('+open.length+' PI)</span>'
      +'<span style="font-size:15px;font-weight:800;color:var(--danger);">'+totStr+'</span></div>'
    +rows+'</div>';
}

// Salt-okunur kumaş kataloğu linki — müşteriye WhatsApp/e-posta ile atılabilir,
// admin ekranına gerek kalmadan tüm kartelaları arayıp inceleyebilirler.
function shareFabricCatalog() {
  const link = 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/fabrics.html';
  navigator.clipboard.writeText(link).then(function(){
    showToast('🧵 Kumaş kataloğu linki kopyalandı');
  }).catch(function(){ prompt('Linki kopyala:', link); });
}

// ============================================================
// DEALER PRICE LIST LINK
// ============================================================
function copyPriceListLink(companyName, currencyPref, discountPref) {
  const payload = { name: companyName || '', cur: currencyPref || 'EUR', disc: discountPref || 0 };
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const link = 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/pricelist.html#'+b64;
  navigator.clipboard.writeText(link).then(function(){ showToast('\ud83d\udcb2 Fiyat listesi linki kopyaland\u0131: '+(companyName||'genel')); }).catch(function(){ prompt('Linki kopyala:', link); });
}
function copyPriceListForCustomer(companyName) {
  const c = getCustomers().find(function(x){ return x.company === companyName; });
  copyPriceListLink(companyName, c?.defaults?.currency || 'EUR', c?.discount || 0);
}

// ============================================================
// DEPOSIT INVOICE (auto after approval)
// ============================================================
function showDepositInvoice(histIdx) {
  const h = getHistory()[histIdx];
  if(!h) return;
  const sym = h.currency==='TRY'?'\u20ba':h.currency==='EUR'?'\u20ac':'$';
  const totalNum = parseFloat(String(h.total).replace(/[^0-9.]/g,'')) || 0;
  const deposit = totalNum * 0.30;
  const balance = totalNum - deposit;
  const today = new Date().toLocaleDateString('en-GB');
  const apprLine = h.approval ? '<div style="background:#F0FDF4;border:1px solid #BBF7D0;border-radius:6px;padding:10px 14px;margin-bottom:14px;font-size:10.5px;color:#065F46;">\u2713 Approved by <strong>'+h.approval.name+'</strong> on '+new Date(h.approval.at).toLocaleString('en-GB')+'</div>' : '';

  const itemRows = (h.items||[]).map(function(it, i){
    return '<tr><td style="padding:6px 8px;border-bottom:1px solid #EBEBEB;">'+(i+1)+'</td><td style="padding:6px 8px;border-bottom:1px solid #EBEBEB;">'+it.name+'</td><td style="padding:6px 8px;border-bottom:1px solid #EBEBEB;text-align:center;">'+it.qty+'</td><td style="padding:6px 8px;border-bottom:1px solid #EBEBEB;text-align:right;">'+sym+(it.unitPrice*it.qty).toFixed(2)+'</td></tr>';
  }).join('');

  const html = '<div style="max-width:700px;margin:0 auto;padding:36px;background:#fff;color:#222;font-family:-apple-system,Segoe UI,sans-serif;">'
    +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:26px;">'
      +'<div><div style="font-family:Georgia,serif;font-size:24px;font-weight:700;letter-spacing:4px;">M<span style="color:#B8935A;">O</span>RELLO</div><div style="font-size:8px;letter-spacing:2px;color:#999;text-transform:uppercase;">mobilya \u00b7 furniture</div></div>'
      +'<div style="text-align:right;"><div style="font-size:16px;font-weight:800;color:#74113D;">DEPOSIT INVOICE</div><div style="font-size:10px;color:#666;margin-top:4px;">Ref: '+h.pi+'-DEP<br>Date: '+today+'</div></div>'
    +'</div>'
    +apprLine
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:18px;font-size:10.5px;">'
      +'<div><div style="font-size:8px;font-weight:700;letter-spacing:1px;color:#999;text-transform:uppercase;margin-bottom:4px;">Seller</div>SELINA MOBILYA ORMAN \u00dcRN.SAN.T\u0130C.LTD.\u015eT\u0130.<br>Yenicek\u00f6y Mah. Mobilya Cad. No:30, \u0130neg\u00f6l / Bursa</div>'
      +'<div><div style="font-size:8px;font-weight:700;letter-spacing:1px;color:#999;text-transform:uppercase;margin-bottom:4px;">Buyer</div>'+(h.buyer_data?.company||h.buyer||'')+'<br>'+(h.buyer_data?.country||'')+'</div>'
    +'</div>'
    +'<table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:18px;"><thead><tr style="background:#F5F5F5;"><th style="padding:6px 8px;text-align:left;width:24px;">#</th><th style="padding:6px 8px;text-align:left;">Product</th><th style="padding:6px 8px;text-align:center;">Qty</th><th style="padding:6px 8px;text-align:right;">Total</th></tr></thead><tbody>'+itemRows+'</tbody></table>'
    +'<div style="display:flex;justify-content:flex-end;"><div style="width:300px;font-size:11px;">'
      +'<div style="display:flex;justify-content:space-between;padding:7px 12px;border-bottom:1px solid #EBEBEB;"><span>Order Total ('+h.pi+')</span><span>'+sym+totalNum.toFixed(2)+'</span></div>'
      +'<div style="display:flex;justify-content:space-between;padding:9px 12px;background:#74113D;color:#fff;font-weight:800;font-size:13px;"><span>DEPOSIT DUE (30%)</span><span>'+sym+deposit.toFixed(2)+'</span></div>'
      +'<div style="display:flex;justify-content:space-between;padding:7px 12px;color:#888;"><span>Balance before loading (70%)</span><span>'+sym+balance.toFixed(2)+'</span></div>'
    +'</div></div>'
    +'<div style="margin-top:22px;padding:12px 16px;background:#F8F8F8;border:1px solid #E5E5E5;border-radius:6px;font-size:10px;line-height:1.7;">'
      +'<div style="font-size:8px;font-weight:700;letter-spacing:1px;color:#999;text-transform:uppercase;margin-bottom:5px;">Payment Instructions</div>'
      +'Please transfer the deposit amount referencing <strong>'+h.pi+'</strong> to the bank account stated on the proforma invoice. Production begins upon receipt of deposit.'
    +'</div>'
    +'<div style="margin-top:26px;text-align:center;font-size:8.5px;color:#AAA;">This document was generated automatically upon customer approval \u00b7 Morello Mobilya Export Department</div>'
  +'</div>';

  document.getElementById('all-docs-print').innerHTML = '<div class="all-docs-page">'+html+'</div>';
  setOv('all-docs-overlay', true);
  window.scrollTo(0,0);
}

// ============================================================
// ORDER TEMPLATES
// ============================================================
function getTemplates() { try { return JSON.parse(localStorage.getItem('morello_templates')||'[]'); } catch(e){ return []; } }
function saveTemplates(arr) { localStorage.setItem('morello_templates', JSON.stringify(arr)); }

function saveAsTemplate() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  const name = prompt('\u015eablon ad\u0131 (\u00f6rn: "Ralica Standart Konteyner"):');
  if(!name || !name.trim()) return;
  const tpls = getTemplates();
  tpls.push({ name: name.trim(), createdAt: new Date().toISOString(), currency: currency, items: orderItems.map(function(i){ return { id:i.id, qty:i.qty }; }) });
  saveTemplates(tpls);
  showToast('\ud83d\udcd0 \u015eablon kaydedildi: '+name.trim());
}

function showTemplates() {
  const tpls = getTemplates();
  const modal = document.createElement('div');
  modal.id = 'tpl-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10700;display:flex;align-items:center;justify-content:center;';
  modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
  const rows = tpls.length ? tpls.map(function(t, i){
    return '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border-light);">'
      +'<div style="flex:1;"><div style="font-size:12px;font-weight:700;color:var(--text);">'+t.name+'</div><div style="font-size:10px;color:var(--muted);">'+t.items.length+' kalem \u00b7 '+t.currency+' \u00b7 '+new Date(t.createdAt).toLocaleDateString('tr-TR')+'</div></div>'
      +'<button class="hist-load-btn" onclick="loadTemplate('+i+')">Y\u00fckle</button>'
      +'<button class="hist-del-btn" onclick="deleteTemplate('+i+')">\u00d7</button></div>';
  }).join('') : '<div style="padding:24px;text-align:center;color:var(--muted);font-size:11.5px;">Hen\u00fcz \u015fablon yok.<br>Sipari\u015fi olu\u015fturup "\u015eablon Kaydet" ile ba\u015flayabilirsin.</div>';
  modal.innerHTML = '<div style="background:var(--surface);border-radius:var(--r);width:380px;max-width:92vw;max-height:70vh;overflow-y:auto;box-shadow:var(--shadow-lg);">'
    +'<div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">'
      +'<div style="font-size:13px;font-weight:700;color:var(--text);">\ud83d\udcd0 Sipari\u015f \u015eablonlar\u0131</div>'
      +'<button onclick="document.getElementById(\'tpl-modal\').remove()" style="background:transparent;border:none;font-size:18px;cursor:pointer;color:var(--muted);">\u00d7</button></div>'
    +rows+'</div>';
  document.body.appendChild(modal);
}

function loadTemplate(i) {
  const t = getTemplates()[i]; if(!t) return;
  if(orderItems.length && !confirm('Mevcut sipari\u015f satırlar\u0131n\u0131n \u00fczerine \u015fablon eklensin mi? (\u0130ptal = vazge\u00e7)')) return;
  let added = 0, skipped = 0;
  t.items.forEach(function(ti){
    const cat = findItem(ti.id);
    if(!cat) { skipped++; return; }
    const lp = getP(cat);
    if(lp == null) { skipped++; return; }
    orderItems.push({ id:ti.id, name:cat.name, listPrice:lp, unitPrice:lp, qty:ti.qty||1, cbm:CBM_DATA[ti.id]||0, bundled:cat.bundled||false, note:'', endCustomer:'' });
    added++;
  });
  renderOrder(); showTab('order');
  const m = document.getElementById('tpl-modal'); if(m) m.remove();
  showToast('\ud83d\udcd0 '+t.name+': '+added+' kalem y\u00fcklendi'+(skipped?' \u00b7 '+skipped+' atland\u0131':''));
}

function deleteTemplate(i) {
  if(!confirm('\u015eablon silinsin mi?')) return;
  const tpls = getTemplates(); tpls.splice(i,1); saveTemplates(tpls);
  const m = document.getElementById('tpl-modal'); if(m) m.remove();
  showTemplates();
}

// ============================================================
// CUSTOMER PORTAL LINK
// ============================================================
function buildPortalLink(companyName) {
  const hist = getHistory().filter(function(h){
    if(h.trashed) return false;
    const b = (h.buyer||'').toLowerCase(), n = (companyName||'').toLowerCase();
    return b.includes(n.slice(0,10)) || n.includes(b.slice(0,10));
  });
  if(!hist.length) { showToast('Bu m\u00fc\u015fteriye ait proforma yok'); return null; }
  const list = hist.map(function(h){
    // Rebuild individual share link from stored data
    const payload = {
      pi: h.pi, date: (h.settings?.date)||h.date, buyer: h.buyer_data?.company||h.buyer, country: h.buyer_data?.country||'',
      cur: h.currency, lang: 'en', term: h.settings?.priceTerm||'', pay: h.settings?.payment||'', lead: h.settings?.leadTime||'',
      valid: h.settings?.validity||'', wph: '902247141303',
      items: (h.items||[]).map(function(i){ return { id:i.id, n:i.name, q:i.qty, up:i.unitPrice, lp:i.listPrice }; })
    };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return { pi: h.pi, date: h.date, total: h.total, status: h.status||'Draft', link: 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/view.html#'+b64 };
  });
  const portalPayload = { customer: companyName, generated: new Date().toISOString().split('T')[0], pis: list };
  const b64p = btoa(unescape(encodeURIComponent(JSON.stringify(portalPayload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return 'https://brsclk16.github.io/MORELLO-PROFORMA-GENERATOR/portal.html#'+b64p;
}

function copyPortalLink(companyName) {
  const link = buildPortalLink(companyName);
  if(!link) return;
  navigator.clipboard.writeText(link).then(function(){ showToast('\ud83c\udfe0 Portal linki kopyaland\u0131: '+companyName); }).catch(function(){ prompt('Linki kopyala:', link); });
}

// ============================================================
// AI EMAIL DRAFT (Claude via Cloudflare Worker)
// ============================================================
function closeEmailModal() { document.getElementById('email-modal').style.display = 'none'; }

function copyEmailDraft() {
  const subj = document.getElementById('email-subject').value;
  const body = document.getElementById('email-body').value;
  navigator.clipboard.writeText('Subject: '+subj+'\n\n'+body).then(function(){ showToast('\ud83d\udccb E-posta kopyaland\u0131'); });
}

function openEmailInMail() {
  const to = document.getElementById('buyerEmail')?.value || '';
  const subj = encodeURIComponent(document.getElementById('email-subject').value);
  const body = encodeURIComponent(document.getElementById('email-body').value);
  window.location.href = 'mailto:'+to+'?subject='+subj+'&body='+body;
}

async function generateEmailDraft() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  const modal = document.getElementById('email-modal');
  modal.style.display = 'flex';
  document.getElementById('email-loading').style.display = 'block';
  document.getElementById('email-result').style.display = 'none';
  document.getElementById('email-copy-btn').style.display = 'none';
  document.getElementById('email-mailto-btn').style.display = 'none';

  const lang = document.getElementById('pfLang')?.value || 'en';
  const langNames = { en:'English', tr:'T\u00fcrk\u00e7e', fr:'Fran\u00e7ais', ar:'Arabic', de:'Deutsch' };
  document.getElementById('email-lang-note').textContent = 'Dil: '+(langNames[lang]||lang)+' (proforma dili) \u00b7 Al\u0131c\u0131: '+(document.getElementById('buyerCompany')?.value||'\u2014');

  const pi     = document.getElementById('piNumber')?.value || '';
  const buyer  = document.getElementById('buyerCompany')?.value || '';
  const contact= document.getElementById('buyerContact')?.value || '';
  const total  = orderItems.reduce(function(s,i){ return s+i.unitPrice*i.qty; }, 0);
  const sym    = currency==='TRY'?'\u20ba':currency==='EUR'?'\u20ac':'$';
  const itemsSummary = orderItems.map(function(i){ return i.name+' x'+i.qty; }).join(', ');
  const term   = document.getElementById('pfPriceTerm')?.value || '';
  const pay    = document.getElementById('pfPayment')?.value || '';
  const lead   = document.getElementById('pfLeadTime')?.value || '';
  const valid  = document.getElementById('pfValidity')?.value || '';
  const link   = buildShareLink() || '';

  const sys = 'You are an export sales assistant for Morello Mobilya, a Turkish furniture manufacturer in Inegol/Bursa. Write a professional, warm but concise B2B cover email for a proforma invoice. Write ENTIRELY in '+(langNames[lang]||'English')+'. Output STRICT JSON only, no markdown: {"subject":"...","body":"..."}. The body should: greet the contact person by name if given, reference the PI number, summarize the order in one sentence, state the total, mention payment terms / price term / lead time / validity briefly, include the online proforma link on its own line, and end with a professional sign-off as "Baris Celik, Export Department, Morello Mobilya". Keep under 180 words. No placeholders like [Name].';
  const usr = 'PI: '+pi+'\nBuyer company: '+buyer+'\nContact person: '+contact+'\nItems: '+itemsSummary+'\nTotal: '+sym+total.toFixed(2)+'\nPrice term: '+term+'\nPayment: '+pay+'\nLead time: '+lead+'\nValidity: '+valid+'\nOnline proforma link: '+link;

  try {
    const response = await fetch('https://morello-ai-proxy.brsclk16.workers.dev', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 800,
        system: sys,
        messages: [{role:'user', content:[{type:'text', text:usr}]}]
      })
    });
    const data = await response.json();
    if(data.error) throw new Error(data.error.message||'API error');
    const raw = data.content && data.content[0] ? data.content[0].text : '{}';
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : {};
    document.getElementById('email-subject').value = parsed.subject || (pi+' \u2014 Proforma Invoice \u2014 Morello Mobilya');
    document.getElementById('email-body').value = parsed.body || raw;
    document.getElementById('email-loading').style.display = 'none';
    document.getElementById('email-result').style.display = 'block';
    document.getElementById('email-copy-btn').style.display = '';
    document.getElementById('email-mailto-btn').style.display = '';
  } catch(e) {
    document.getElementById('email-loading').textContent = '\u274c Hata: '+e.message+' \u2014 tekrar dene';
    console.error(e);
  }
}

// ============================================================
// CONVERSION FUNNEL (Reports tab)
// ============================================================
function renderFunnel(hist) {
  const el = document.getElementById('report-funnel');
  if(!el) return;
  const stages = ['Draft','Sent','Confirmed','Production','Shipped'];
  const stageColors = ['#9CA3AF','#60A5FA','#34D399','#FBBF24','#A78BFA'];
  const counts = {}, values = {};
  stages.forEach(function(s){ counts[s]=0; values[s]=0; });
  hist.forEach(function(h){
    if(h.trashed) return;
    const st = h.status || 'Draft';
    if(counts[st] === undefined) return;
    counts[st]++;
    const num = parseFloat(String(h.total).replace(/[^0-9.]/g,'')) || 0;
    values[st] += num;
  });
  const reach = {};
  let running = 0;
  for(let i = stages.length-1; i >= 0; i--) { running += counts[stages[i]]; reach[stages[i]] = running; }
  const totalPIs = reach['Draft'] || 1;
  const confirmedPlus = reach['Confirmed'] || 0;
  const sentPlus = reach['Sent'] || 0;
  const convRate = sentPlus > 0 ? (confirmedPlus / sentPlus * 100).toFixed(0) : '\u2014';

  let bars = '';
  stages.forEach(function(s, i){
    const pct = Math.max(4, reach[s] / totalPIs * 100);
    bars += '<div style="margin-bottom:8px;">'
      + '<div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:3px;">'
        + '<span style="font-weight:600;color:var(--text);">'+s+'</span>'
        + '<span style="color:var(--muted);">'+reach[s]+' PI \u00b7 '+counts[s]+' \u015fu an</span>'
      + '</div>'
      + '<div style="height:18px;background:var(--surface2);border-radius:9px;overflow:hidden;">'
        + '<div style="height:100%;width:'+pct.toFixed(1)+'%;background:'+stageColors[i]+';border-radius:9px;transition:width .5s ease;display:flex;align-items:center;justify-content:flex-end;padding-right:8px;color:#fff;font-size:9px;font-weight:700;">'+(reach[s]>0?Math.round(reach[s]/totalPIs*100)+'%':'')+'</div>'
      + '</div></div>';
  });

  el.innerHTML = '<div style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);margin-bottom:10px;">\ud83d\udd3b D\u00f6n\u00fc\u015f\u00fcm Hunisi</div>'
    + bars
    + '<div style="display:flex;gap:14px;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">'
      + '<div style="flex:1;text-align:center;"><div style="font-size:20px;font-weight:800;color:var(--gold);">'+convRate+'%</div><div style="font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;">Sent \u2192 Confirmed</div></div>'
      + '<div style="flex:1;text-align:center;"><div style="font-size:20px;font-weight:800;color:var(--accent);">'+totalPIs+'</div><div style="font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;">Toplam PI</div></div>'
      + '<div style="flex:1;text-align:center;"><div style="font-size:20px;font-weight:800;color:#A78BFA;">'+(reach['Shipped']||0)+'</div><div style="font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;">Sevk Edildi</div></div>'
    + '</div>';
}

function buildShipInfoBoxHtml() {
  const s = getShipBlock();
  const rows = [
    ['Konteyner No', s.container], ['Mühür No', s.seal], ['Gemi / Sefer', s.vessel],
    ['B/L No', s.bl], ['Yükleme Limanı', s.pol], ['Boşaltma Limanı', s.pod],
    ['Acente', s.agent], ['GTİP', s.gtip], ['Kısmi Yükleme', s.partial && s.partial!=='Not Allowed' ? s.partial : '']
  ].filter(function(r){ return r[1]; });
  if(!rows.length) return '';
  const cells = rows.map(function(r){
    return '<div class="doc-footer-row"><span class="doc-footer-key">'+r[0]+':</span><span>'+r[1]+'</span></div>';
  }).join('');
  return '<div class="doc-footer-box" style="margin-bottom:14px;">'+cells+'</div>';
}

// ============================================================
// SHARED DOC HELPERS
// ============================================================
const SELLER_INFO = 'SELİNA MOBİLYA ORMAN ÜRÜNLERİ İNŞAAT TAAHHUT<br>SAN.TİC.LTD.ŞTİ.<br>İnegöl/ Bursa<br>Tel: 2247141303<br>EPosta: morellomobilya@hotmail.com<br>Vergi Dairesi: İNEGOL VERGİ DAİRESİ (016202)<br>VKN: 7600395840<br>MERSİSNO: 0760039584000013<br>TİCARETSİCİLNO: 5498';
function getDocDate() {
  const d=document.getElementById('pfDate')?.value||'';
  return d?new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}):new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'});
}
function getBuyerBlock() {
  return [document.getElementById('buyerCompany')?.value||'',document.getElementById('buyerContact')?.value||'',document.getElementById('buyerAddress')?.value||'',document.getElementById('buyerCountry')?.value||''].filter(Boolean).join('<br>');
}
function getDocTotals() {
  let totalQty=0,totalPkgs=0,totalGross=0,totalNet=0,totalVal=0;
  orderItems.forEach(item=>{ const pd=PACKAGE_DATA[item.id]; totalQty+=item.qty; totalVal+=item.unitPrice*item.qty; if(pd){ totalPkgs+=Math.ceil(pd.pkgs*item.qty); totalGross+=pd.kg*item.qty; totalNet+=pd.kg*item.qty-pd.pkgs*item.qty; } });
  return {totalQty,totalPkgs,totalGross,totalNet,totalVal};
}
function getINVNo() { const pi=document.getElementById('piNumber')?.value||''; const yr=new Date().getFullYear(); const num=pi.replace('PI-'+yr+'-','').replace('PI-',''); return 'MOR'+yr+String(num).padStart(9,'0'); }
function getPriceTerm() { return document.getElementById('pfPriceTerm')?.value||'EXW'; }
function getCurrency() { return currency; }
function getCurrencySym() { const c=getCurrency(); return c==='TRY'?'\u20ba':c==='EUR'?'\u20ac':'$'; }
function infoRow(key,val) { return val?'<div class="doc-footer-row"><span class="doc-footer-key">'+key+'</span><span>'+val+'</span></div>':''; }
function buildDocRows(withPrice) {
  let rows='';
  orderItems.forEach(item=>{
    const pd=PACKAGE_DATA[item.id]; const pkgs=pd?Math.ceil(pd.pkgs*item.qty):'\u2014'; const gross=pd?(pd.kg*item.qty).toFixed(2):'\u2014'; const net=pd?(pd.kg*item.qty-Math.ceil(pd.pkgs*item.qty)).toFixed(2):'\u2014';
    const endC=item.endCustomer?' \u2014 '+item.endCustomer:''; const note=item.note?' ('+item.note+')':'';
    if(withPrice) rows+='<tr><td>'+item.name+endC+'</td><td class="c">'+item.qty+'</td><td class="r">'+getCurrencySym()+item.unitPrice.toFixed(2)+'</td><td class="r">'+getCurrencySym()+(item.unitPrice*item.qty).toFixed(2)+'</td></tr>';
    else rows+='<tr><td>'+item.name+endC+note+'</td><td class="c">'+item.qty+'</td><td class="c"><strong>'+pkgs+'</strong></td><td class="c">'+gross+'</td><td class="c">'+net+'</td></tr>';
  });
  return rows;
}

// ============================================================
// PACKING LIST
// ============================================================
function showPackingList() {
  if(!orderItems.length) { showToast('Önce ürün ekleyin'); return; }
  try {
  const {totalQty,totalPkgs,totalGross,totalNet}=getDocTotals();
  const piNo=document.getElementById('piNumber')?.value||'';
  const buyerCo=document.getElementById('buyerCompany')?.value||'';
  const buyerCt=document.getElementById('buyerContact')?.value||'';
  const buyerAd=document.getElementById('buyerAddress')?.value||'';
  const buyerCn=document.getElementById('buyerCountry')?.value||'';
  let rows='';
  orderItems.forEach(item=>{
    const pd=PACKAGE_DATA[item.id];
    const pkgs=pd?Math.ceil(pd.pkgs*item.qty):'—';
    const gross=pd?(pd.kg*item.qty).toFixed(2):'—';
    const net=pd?(pd.kg*item.qty - Math.ceil(pd.pkgs*item.qty)*0.5).toFixed(2):'—';
    const note=item.note?' <span style="font-size:9px;color:#888;">('+item.note+')</span>':'';
    rows+='<tr><td>'+item.name+note+'</td>'
      +'<td class="c">'+item.qty+'</td>'
      +'<td class="c"><strong>'+pkgs+'</strong></td>'
      +'<td class="c">'+gross+'</td>'
      +'<td class="c">'+net+'</td>'
      +'</tr>';
  });
  document.getElementById('pl-print').innerHTML=
    '<div class="doc-paper">'
    +'<div class="doc-hdr">'
      +'<div class="doc-hdr-left">'+getPfLogoHtml()+'</div>'
      +'<div class="doc-hdr-right">'
        +'<div class="doc-title">Packing List</div>'
        +'<div class="doc-ref-block">'
          +(piNo?'<div>PI No &nbsp;&nbsp;&nbsp; <strong>'+piNo+'</strong></div>':'')
          +'<div>Date &nbsp;&nbsp;&nbsp;&nbsp; <strong>'+getDocDate()+'</strong></div>'
        +'</div>'
      +'</div>'
    +'</div>'
    +'<div class="doc-parties-grid">'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Seller</div>'
        +'<div class="doc-party-name">SELİNA MOBİLYA ORMAN ÜRÜNLERİ</div>'
        +'<div class="doc-party-detail">İnegöl / Bursa, Türkiye<br>Tel: +90 224 714 13 03<br>export@morellomobilya.com</div>'
      +'</div>'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Buyer</div>'
        +(buyerCo?'<div class="doc-party-name">'+buyerCo+'</div>':'<div class="doc-party-name" style="color:#bbb;font-style:italic;">—</div>')
        +'<div class="doc-party-detail">'+(buyerCt?buyerCt+'<br>':'')+buyerAd+(buyerCn?'<br>'+buyerCn:'')+'</div>'
      +'</div>'
    +'</div>'
    +buildShipInfoBoxHtml()
    +'<table class="doc-table">'
      +'<thead><tr>'
        +'<th style="width:42%;text-align:left;">Type of Goods</th>'
        +'<th style="width:10%;">Qty</th>'
        +'<th style="width:10%;">Packs</th>'
        +'<th style="width:14%;">Gross KG</th>'
        +'<th style="width:14%;">Net KG</th>'
      +'</tr></thead>'
      +'<tbody>'+rows+'</tbody>'
      +'<tfoot><tr>'
        +'<td><strong>TOTAL</strong></td>'
        +'<td class="c">'+totalQty+'</td>'
        +'<td class="c"><strong>'+(totalPkgs||'—')+'</strong></td>'
        +'<td class="c">'+(totalGross?totalGross.toFixed(2):'—')+'</td>'
        +'<td class="c">'+(totalNet?totalNet.toFixed(2):'—')+'</td>'
      +'</tr></tfoot>'
    +'</table>'
    +'</div>';
  setOv('pl-overlay', true); window.scrollTo(0,0);
  } catch(e) { console.error('PL error:', e); showToast('Hata: ' + e.message); }
}
function closePL() { setOv('pl-overlay', false); }

// ============================================================
// COMMERCIAL INVOICE
// ============================================================
function showCI() {
  if(!orderItems.length) { showToast('Önce ürün ekleyin'); return; }
  const {totalQty,totalVal}=getDocTotals();
  const sym=getCurrencySym(); const priceTerm=getPriceTerm();
  const piNo=document.getElementById('piNumber')?.value||'';
  const buyerCo=document.getElementById('buyerCompany')?.value||'';
  const buyerCt=document.getElementById('buyerContact')?.value||'';
  const buyerAd=document.getElementById('buyerAddress')?.value||'';
  const buyerCn=document.getElementById('buyerCountry')?.value||'';
  const buyerTax=document.getElementById('buyerTaxId')?.value||'';
  let rows='';
  orderItems.forEach(item=>{
    rows+='<tr>'
      +'<td>'+item.name+(item.note?' <span style="font-size:9px;color:#888;">('+item.note+')</span>':'')+'</td>'
      +'<td class="c">'+item.qty+'</td>'
      +'<td class="c">'+sym+item.unitPrice.toFixed(2)+'</td>'
      +'<td class="r">'+sym+(item.unitPrice*item.qty).toFixed(2)+'</td>'
      +'</tr>';
  });
  document.getElementById('ci-print').innerHTML=
    '<div class="doc-paper">'
    +'<div class="doc-hdr">'
      +'<div class="doc-hdr-left">'+getPfLogoHtml()+'</div>'
      +'<div class="doc-hdr-right">'
        +'<div class="doc-title">Commercial Invoice</div>'
        +'<div class="doc-ref-block">'
          +(piNo?'<div>INV No &nbsp; <strong>'+getINVNo()+'</strong></div>':'')
          +'<div>Date &nbsp;&nbsp;&nbsp;&nbsp; <strong>'+getDocDate()+'</strong></div>'
        +'</div>'
      +'</div>'
    +'</div>'
    +'<div class="doc-parties-grid">'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Seller</div>'
        +'<div class="doc-party-name">SEL\u0130NA MOB\u0130LYA ORMAN \u00dcR\u00dcNLER\u0130</div>'
        +'<div class="doc-party-detail">\u0130neg\u00f6l / Bursa, T\u00fcrkiye<br>Tel: +90 224 714 13 03<br>export@morellomobilya.com</div>'
      +'</div>'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Buyer</div>'
        +(buyerCo?'<div class="doc-party-name">'+buyerCo+'</div>':'<div class="doc-party-name" style="color:#bbb;font-style:italic;">\u2014</div>')
        +'<div class="doc-party-detail">'+(buyerCt?buyerCt+'<br>':'')+buyerAd+(buyerCn?'<br>'+buyerCn:'')+(buyerTax?'<br>Tax ID: '+buyerTax:'')+'</div>'
      +'</div>'
    +'</div>'
    +buildShipInfoBoxHtml()
    +'<table class="doc-table">'
      +'<thead><tr>'
        +'<th style="width:46%;text-align:left;">Type of Goods</th>'
        +'<th style="width:10%;">Qty</th>'
        +'<th style="width:18%;">Unit Price</th>'
        +'<th style="width:18%;">Total Price</th>'
      +'</tr></thead>'
      +'<tbody>'+rows+'</tbody>'
      +'<tfoot><tr>'
        +'<td><strong>TOTAL</strong></td>'
        +'<td class="c"><strong>'+totalQty+'</strong></td>'
        +'<td class="c" style="font-size:10px;color:#666;">'+priceTerm+'</td>'
        +'<td class="r"><strong>'+sym+totalVal.toFixed(2)+'</strong></td>'
      +'</tr></tfoot>'
    +'</table>'
    +(function(){
      const {freight,insurance,containerFee}=getFreightInsurance();
      if(!freight && !insurance && !containerFee) return '';
      const ciGrand = totalVal + freight + insurance + containerFee;
      return '<div style="margin-top:6px;text-align:right;font-size:11px;">'
        +'<div>Goods Total: <strong>'+sym+totalVal.toFixed(2)+'</strong></div>'
        +(freight?'<div>Freight: <strong>'+sym+freight.toFixed(2)+'</strong></div>':'')
        +(insurance?'<div>Insurance: <strong>'+sym+insurance.toFixed(2)+'</strong></div>':'')
        +(containerFee?'<div>Container Fee: <strong>'+sym+containerFee.toFixed(2)+'</strong></div>':'')
        +'<div style="font-size:13px;margin-top:3px;">'+priceTerm+' Total: <strong>'+sym+ciGrand.toFixed(2)+'</strong></div>'
      +'</div>';
    })()
    +'<div class="doc-footer-box">'
      +'<div class="doc-footer-row"><span class="doc-footer-key">Payment:</span><span>Cash Against Goods</span></div>'
      +'<div class="doc-footer-row"><span class="doc-footer-key">Bank:</span><span>T\u00dcRK\u0130YE \u0130\u015e BANKASI A.\u015e. \u0130NEGOL OSB \u015eUBES\u0130 \u2014 IBAN: TR52 0006 4000 0022 2480 0012 20 \u2014 SWIFT: ISBKTRIS</span></div>'
      +'<div class="doc-footer-row"><span class="doc-footer-key">Terms:</span><span>By Vessel</span></div>'
    +'</div>'
    +'</div>';
  setOv('ci-overlay', true); window.scrollTo(0,0);
}
function closeCI() { setOv('ci-overlay', false); }

// ============================================================
// CEKI LISTESI
// ============================================================
function showCeki() {
  if(!orderItems.length) { showToast('Önce ürün ekleyin'); return; }
  const {totalPkgs,totalGross,totalNet}=getDocTotals();
  const s=getShipBlock();
  const piNo=document.getElementById('piNumber')?.value||'';
  const buyerCo=document.getElementById('buyerCompany')?.value||'';
  const buyerCt=document.getElementById('buyerContact')?.value||'';
  const buyerAd=document.getElementById('buyerAddress')?.value||'';
  const buyerCn=document.getElementById('buyerCountry')?.value||'';
  let rows='';
  orderItems.forEach(item=>{
    const pd=PACKAGE_DATA[item.id];
    const pkgs=pd?Math.ceil(pd.pkgs*item.qty):'\u2014';
    const gross=pd?(pd.kg*item.qty).toFixed(2):'\u2014';
    const net=pd?(pd.kg*item.qty - Math.ceil(pd.pkgs*item.qty)*0.5).toFixed(2):'\u2014';
    rows+='<tr>'
      +'<td>'+item.name+(item.note?' <span style="font-size:9px;color:#888;">('+item.note+')</span>':'')+'</td>'
      +'<td class="c">'+item.qty+'</td>'
      +'<td class="c"><strong>'+pkgs+'</strong></td>'
      +'<td class="c">'+gross+'</td>'
      +'<td class="c">'+net+'</td>'
      +'</tr>';
  });
  const shipBoxHtml = buildShipInfoBoxHtml();
  document.getElementById('ceki-print').innerHTML=
    '<div class="doc-paper">'
    +'<div class="doc-hdr">'
      +'<div class="doc-hdr-left">'+getPfLogoHtml()+'</div>'
      +'<div class="doc-hdr-right">'
        +'<div class="doc-title">\u00c7eki Listesi</div>'
        +'<div class="doc-ref-block">'
          +(piNo?'<div>Ref &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>'+piNo+'</strong></div>':'')
          +'<div>Tarih &nbsp;&nbsp; <strong>'+getDocDate()+'</strong></div>'
        +'</div>'
      +'</div>'
    +'</div>'
    +'<div class="doc-parties-grid">'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Sat\u0131c\u0131</div>'
        +'<div class="doc-party-name">SEL\u0130NA MOB\u0130LYA ORMAN \u00dcR\u00dcNLER\u0130</div>'
        +'<div class="doc-party-detail">\u0130neg\u00f6l / Bursa, T\u00fcrkiye<br>Tel: +90 224 714 13 03</div>'
      +'</div>'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Al\u0131c\u0131</div>'
        +(buyerCo?'<div class="doc-party-name">'+buyerCo+'</div>':'<div class="doc-party-name" style="color:#bbb;font-style:italic;">\u2014</div>')
        +'<div class="doc-party-detail">'+(buyerCt?buyerCt+'<br>':'')+buyerAd+(buyerCn?'<br>'+buyerCn:'')+'</div>'
      +'</div>'
    +'</div>'
    +'<table class="doc-table">'
      +'<thead><tr>'
        +'<th style="width:42%;text-align:left;">Mal Tan\u0131m\u0131</th>'
        +'<th style="width:10%;">Miktar</th>'
        +'<th style="width:10%;">Paket</th>'
        +'<th style="width:14%;">Br\u00fct KG</th>'
        +'<th style="width:14%;">Net KG</th>'
      +'</tr></thead>'
      +'<tbody>'+rows+'</tbody>'
      +'<tfoot><tr>'
        +'<td><strong>TOPLAM</strong></td>'
        +'<td></td>'
        +'<td class="c"><strong>'+(totalPkgs||'\u2014')+'</strong></td>'
        +'<td class="c">'+(totalGross?totalGross.toFixed(2):'\u2014')+'</td>'
        +'<td class="c">'+(totalNet?totalNet.toFixed(2):'\u2014')+'</td>'
      +'</tr></tfoot>'
    +'</table>'
    +shipBoxHtml
    +'</div>';
  setOv('ceki-overlay', true); window.scrollTo(0,0);
}
function closeCeki() { setOv('ceki-overlay', false); }

// ============================================================
// TALIMAT
// ============================================================
function showTalimat() {
  if(!orderItems.length) { showToast('Önce ürün ekleyin'); return; }
  const {totalPkgs,totalGross,totalNet}=getDocTotals();
  const s=getShipBlock();
  const piNo=document.getElementById('piNumber')?.value||'';
  const buyerCo=document.getElementById('buyerCompany')?.value||'';
  const buyerCt=document.getElementById('buyerContact')?.value||'';
  const buyerAd=document.getElementById('buyerAddress')?.value||'';
  const buyerCn=document.getElementById('buyerCountry')?.value||'';
  let rows='';
  orderItems.forEach(item=>{
    const pd=PACKAGE_DATA[item.id];
    const pkgs=pd?Math.ceil(pd.pkgs*item.qty):'\u2014';
    const gross=pd?(pd.kg*item.qty).toFixed(2):'\u2014';
    const net=pd?(pd.kg*item.qty - Math.ceil(pd.pkgs*item.qty)*0.5).toFixed(2):'\u2014';
    rows+='<tr>'
      +'<td>'+item.name+(item.note?' <span style="font-size:9px;color:#888;">('+item.note+')</span>':'')+'</td>'
      +'<td class="c">'+item.qty+'</td>'
      +'<td class="c"><strong>'+pkgs+'</strong></td>'
      +'<td class="c">'+gross+'</td>'
      +'<td class="c">'+net+'</td>'
      +'</tr>';
  });
  const buyer=buyerCo||'\u2014';
  const buyerDetail=(buyerCt?buyerCt+'<br>':'')+buyerAd+(buyerCn?'<br>'+buyerCn:'');
  document.getElementById('talimat-print').innerHTML=
    '<div class="doc-paper">'
    +'<div class="doc-hdr">'
      +'<div class="doc-hdr-left">'+getPfLogoHtml()+'</div>'
      +'<div class="doc-hdr-right">'
        +'<div class="doc-title">Y\u00fckleme Talimat\u0131</div>'
        +'<div class="doc-ref-block">'
          +(piNo?'<div>Ref &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>'+piNo+'</strong></div>':'')
          +'<div>Tarih &nbsp;&nbsp; <strong>'+getDocDate()+'</strong></div>'
        +'</div>'
      +'</div>'
    +'</div>'
    +'<div class="doc-parties-grid">'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Beneficiary / Sat\u0131c\u0131</div>'
        +'<div class="doc-party-name">SEL\u0130NA MOB\u0130LYA ORMAN \u00dcR\u00dcNLER\u0130</div>'
        +'<div class="doc-party-detail">\u0130neg\u00f6l / Bursa, T\u00fcrkiye<br>Tel: +90 224 714 13 03</div>'
      +'</div>'
      +'<div class="doc-party-box">'
        +'<div class="doc-party-label">Applicant / Al\u0131c\u0131 &amp; Notify</div>'
        +(buyerCo?'<div class="doc-party-name">'+buyerCo+'</div>':'<div class="doc-party-name" style="color:#bbb;font-style:italic;">\u2014</div>')
        +'<div class="doc-party-detail">'+buyerDetail+'</div>'
      +'</div>'
    +'</div>'
    +'<table class="doc-table">'
      +'<thead><tr>'
        +'<th style="width:42%;text-align:left;">Mal Tan\u0131m\u0131 / Type of Goods</th>'
        +'<th style="width:10%;">Miktar</th>'
        +'<th style="width:10%;">Paket</th>'
        +'<th style="width:14%;">Br\u00fct KG</th>'
        +'<th style="width:14%;">Net KG</th>'
      +'</tr></thead>'
      +'<tbody>'+rows+'</tbody>'
      +'<tfoot><tr>'
        +'<td><strong>TOPLAM</strong></td>'
        +'<td></td>'
        +'<td class="c"><strong>'+(totalPkgs||'\u2014')+'</strong></td>'
        +'<td class="c">'+(totalGross?totalGross.toFixed(2):'\u2014')+'</td>'
        +'<td class="c">'+(totalNet?totalNet.toFixed(2):'\u2014')+'</td>'
      +'</tr></tfoot>'
    +'</table>'
    +'<div class="doc-footer-box">'
      +(s.vessel?'<div class="doc-footer-row"><span class="doc-footer-key">Gemi Ad\u0131:</span><span>'+s.vessel+'</span></div>':'')
      +(s.pol?'<div class="doc-footer-row"><span class="doc-footer-key">Y\u00fckleme Liman\u0131:</span><span>'+s.pol+'</span></div>':'')
      +(s.pod?'<div class="doc-footer-row"><span class="doc-footer-key">Bo\u015faltma Liman\u0131:</span><span>'+s.pod+'</span></div>':'')
      +(s.agent?'<div class="doc-footer-row"><span class="doc-footer-key">Acente:</span><span>'+s.agent+'</span></div>':'')
      +(s.container?'<div class="doc-footer-row"><span class="doc-footer-key">Konteyner No:</span><span>'+s.container+'</span></div>':'')
      +(s.seal?'<div class="doc-footer-row"><span class="doc-footer-key">M\u00fch\u00fcr No:</span><span>'+s.seal+'</span></div>':'')
      +(s.bl?'<div class="doc-footer-row"><span class="doc-footer-key">B/L No:</span><span>'+s.bl+'</span></div>':'')
      +(s.gtip?'<div class="doc-footer-row"><span class="doc-footer-key">GT\u0130P Kodu:</span><span>'+s.gtip+'</span></div>':'')
      +'<div class="doc-footer-row"><span class="doc-footer-key">Teslim \u015eekli:</span><span>'+(s.terms||getPriceTerm())+'</span></div>'
      +'<div class="doc-footer-row"><span class="doc-footer-key">Toplam A\u011f\u0131rl\u0131k:</span><span>'+(totalGross?totalGross.toFixed(2)+' KG':'\u2014')+'</span></div>'
      +'<div class="doc-footer-row"><span class="doc-footer-key">Toplam Paket:</span><span>'+(totalPkgs||'\u2014')+'</span></div>'
      +(s.note?'<div class="doc-footer-row"><span class="doc-footer-key">Not:</span><span>'+s.note+'</span></div>':'')
    +'</div>'
    +'<div class="doc-sigs">'
      +'<div class="doc-sig-line">Haz\u0131rlayan<br><span style="font-size:9px;">Selina Mobilya</span>'+getSignatureHtml('')+'</div>'
      +'<div class="doc-sig-line">Teslim Eden</div>'
      +'<div class="doc-sig-line">Onaylayan</div>'
    +'</div>'
    +'</div>';
  setOv('talimat-overlay', true); window.scrollTo(0,0);
}
function closeTalimat() { setOv('talimat-overlay', false); }

// ============================================================
// IRSALIYE
// ============================================================
function showIrsaliye() {
  if(!orderItems.length) { showToast('\u00d6nce \u00fcr\u00fcn ekleyin'); return; }
  const piNo=document.getElementById('piNumber')?.value||'\u2014';
  const pfDate=document.getElementById('pfDate')?.value||'';
  const dateStr=pfDate?new Date(pfDate).toLocaleDateString('tr-TR',{year:'numeric',month:'long',day:'numeric'}):new Date().toLocaleDateString('tr-TR',{year:'numeric',month:'long',day:'numeric'});
  const priceTerm=document.getElementById('pfPriceTerm')?.value||'EXW';
  const buyer=document.getElementById('buyerCompany')?.value||'\u2014';
  const buyerContact=document.getElementById('buyerContact')?.value||'';
  const buyerCountry=document.getElementById('buyerCountry')?.value||'';
  const buyerAddress=document.getElementById('buyerShipAddress')?.value.trim() || document.getElementById('buyerAddress')?.value||'';
  let totalQty=0,totalCBM=0,totalGW=0,totalPkgs=0; let rows='';
  orderItems.forEach((item,idx)=>{
    const pd=PACKAGE_DATA[item.id]; const pkgs=pd?pd.pkgs*item.qty:'\u2014'; const gw=pd?pd.kg*item.qty:(item.cbm?(item.cbm*item.qty*180).toFixed(0):'\u2014');
    const cbmVal=item.cbm>0?(item.cbm*item.qty).toFixed(2):'\u2014';
    totalQty+=item.qty; totalCBM+=(item.cbm||0)*item.qty;
    if(pd){totalGW+=pd.kg*item.qty; totalPkgs+=pd.pkgs*item.qty;} else if(item.cbm) totalGW+=item.cbm*item.qty*180;
    const pkgStr=typeof pkgs==='number'?pkgs+' pkg':'\u2014'; const gwStr=typeof gw==='number'?gw+' kg':gw;
    rows+='<tr><td class="c" style="color:#999;">'+(idx+1)+'</td><td><div style="font-weight:600;">'+item.name+'</div>'+(item.endCustomer?'<div style="font-size:8px;color:#5B21B6;font-weight:700;">\ud83d\udc64 '+item.endCustomer+'</div>':'')+(item.note?'<div style="font-size:8px;color:#888;font-style:italic;">'+item.note+'</div>':'')+'</td><td class="c">'+item.qty+'</td><td class="c" style="font-weight:600;color:#5B21B6;">'+pkgStr+'</td><td class="c">'+cbmVal+' m\u00b3</td><td class="c">'+gwStr+'</td><td style="width:80px;border-bottom:1px solid #ccc;"></td></tr>';
  });
  const contHtml=buildContainerHTML(totalCBM);
  document.getElementById('irsaliye-print').innerHTML='<div class="irs-hdr"><div>'+getPfLogoHtml()+'<div class="irs-title-sub" style="margin-top:4px;">SEL\u0130NA MOB\u0130LYA ORMAN \u00dcRN.SAN.T\u0130C.LTD.\u015eT\u0130.</div><div style="font-size:9px;color:#888;">Yeniceк\u00f6y Mah. Mobilya Cad. No:30, \u0130neg\u00f6l / Bursa</div></div><div style="text-align:right;"><div class="irs-title">\u0130RSAL\u0130YE</div><div class="irs-title-sub">WAYBILL / DELIVERY NOTE</div><div style="font-size:9.5px;color:#888;margin-top:6px;line-height:1.8;"><div>Belge No: <strong>'+piNo+'-WB</strong></div><div>Tarih: '+dateStr+'</div><div>Teslim \u015eekli: '+priceTerm+'</div></div></div></div><div class="irs-info-grid"><div><div class="irs-sec-lbl">G\u00f6nderen / Shipper</div><div class="irs-frow"><span class="irs-fk">Firma:</span><span class="irs-fv">SEL\u0130NA MOB\u0130LYA ORMAN \u00dcRN.SAN.T\u0130C.LTD.\u015eT\u0130.</span></div><div class="irs-frow"><span class="irs-fk">Adres:</span><span class="irs-fv">Yeniceк\u00f6y Mah. Mobilya Cad. No:30, \u0130neg\u00f6l / BURSA / T\u00dcRK\u0130YE</span></div><div class="irs-frow"><span class="irs-fk">Tel:</span><span class="irs-fv">+90 224 714 13 03</span></div></div><div><div class="irs-sec-lbl">Al\u0131c\u0131 / Consignee</div><div class="irs-frow"><span class="irs-fk">Firma:</span><span class="irs-fv">'+buyer+'</span></div>'+(buyerContact?'<div class="irs-frow"><span class="irs-fk">Yetkili:</span><span class="irs-fv">'+buyerContact+'</span></div>':'')+(buyerAddress?'<div class="irs-frow"><span class="irs-fk">Adres:</span><span class="irs-fv">'+buyerAddress+'</span></div>':'')+(buyerCountry?'<div class="irs-frow"><span class="irs-fk">\u00dclke:</span><span class="irs-fv">'+buyerCountry+'</span></div>':'')+'<div class="irs-frow"><span class="irs-fk">Ref:</span><span class="irs-fv">'+piNo+'</span></div></div></div><table class="irs-table"><thead><tr><th class="c" style="width:24px;">No</th><th>\u00dcr\u00fcn Ad\u0131 / Description</th><th class="c" style="width:40px;">Adet</th><th class="c" style="width:60px;">Paket</th><th class="c" style="width:60px;">CBM</th><th class="c" style="width:70px;">A\u011f\u0131rl\u0131k</th><th style="width:80px;">Parti No</th></tr></thead><tbody>'+rows+'</tbody></table><div class="irs-totals"><div class="irs-totals-box"><div class="irs-trow"><span>Toplam Kalem</span><span>'+orderItems.length+'</span></div><div class="irs-trow"><span>Toplam Adet</span><span>'+totalQty+'</span></div><div class="irs-trow"><span>Toplam Paket</span><span style="font-weight:700;color:#5B21B6;">'+(totalPkgs||'\u2014')+'</span></div><div class="irs-trow"><span>Toplam CBM</span><span>'+totalCBM.toFixed(2)+' m\u00b3</span></div><div class="irs-trow"><span>Est. A\u011f\u0131rl\u0131k</span><span>'+totalGW.toFixed(0)+' kg</span></div></div></div>'+contHtml+'<div class="irs-notes"><strong>NOTLAR:</strong> Bu belge nakliye ve teslimat ama\u00e7l\u0131d\u0131r, ticari de\u011fer i\u00e7ermez.</div><div class="irs-sig"><div class="irs-sig-box">Haz\u0131rlayan<br><span style="font-weight:400;font-size:8px;">Selina Mobilya</span>'+getSignatureHtml('')+'</div><div class="irs-sig-box">Teslim Eden</div><div class="irs-sig-box">Teslim Alan<br><span style="font-weight:400;font-size:8px;">'+buyer+'</span></div></div>';
  setOv('irsaliye-overlay', true); window.scrollTo(0,0);
}
function closeIrsaliye() { setOv('irsaliye-overlay', false); }

// ============================================================
// GENERATE ALL DOCUMENTS (combined print)
// ============================================================
function generateAllDocuments() {
  if(!orderItems.length) { showToast('Önce ürün ekleyin'); return; }

  // Build each document's HTML by invoking existing builders, then read back their content
  showPrint();
  const piHtml = document.getElementById('proforma-print').innerHTML;
  setOv('print-overlay', false);

  showPackingList();
  const plHtml = document.getElementById('pl-print').innerHTML;
  setOv('pl-overlay', false);

  showCI();
  const ciHtml = document.getElementById('ci-print').innerHTML;
  setOv('ci-overlay', false);

  showCeki();
  const cekiHtml = document.getElementById('ceki-print').innerHTML;
  setOv('ceki-overlay', false);

  showTalimat();
  const talimatHtml = document.getElementById('talimat-print').innerHTML;
  setOv('talimat-overlay', false);

  showIrsaliye();
  const irsHtml = document.getElementById('irsaliye-print').innerHTML;
  setOv('irsaliye-overlay', false);

  const pages = [piHtml, plHtml, ciHtml, cekiHtml, talimatHtml, irsHtml];
  document.getElementById('all-docs-print').innerHTML = pages.map(function(p){
    return '<div class="all-docs-page">'+p+'</div>';
  }).join('');

  setOv('all-docs-overlay', true);
  window.scrollTo(0,0);
  // Fill any QR slots in the combined view
  createShortLink().then(function(short){
    const link = short || buildShareLinkSilent();
    if(!link) return;
    const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=90x90&margin=1&data='+encodeURIComponent(link);
    document.querySelectorAll('#all-docs-print [id="pf-qr-slot"]').forEach(function(slot){
      slot.innerHTML = '<img src="'+qrUrl+'" width="72" height="72" style="border:1px solid #E5E5E5;border-radius:4px;" alt="QR"><div style="font-size:6.5px;color:#999;margin-top:2px;letter-spacing:.5px;">SCAN FOR ONLINE VERSION</div>';
    });
  });
}
function closeAllDocuments() { setOv('all-docs-overlay', false); }

// ============================================================
// REPORTS
// ============================================================
let reportPeriod='all';
function setReportPeriod(period,btn) { reportPeriod=period; document.querySelectorAll('.period-btn').forEach(b=>b.classList.remove('active')); if(btn) btn.classList.add('active'); renderReport(period); }
function filterHistByPeriod(hist,period) { if(period==='all') return hist; const now=Date.now(); const days=period==='month'?30:period==='3m'?90:period==='6m'?180:365; return hist.filter(h=>{ const parts=(h.date||'').split('/'); const d=parts.length===3?new Date(parts[2],parts[1]-1,parts[0]):new Date(h.date); return (now-d.getTime())/86400000<=days; }); }
function parseAmount(s) { return parseFloat((s||'').replace(/[^0-9.]/g,''))||0; }
function renderReport(period) {
  const hist=filterHistByPeriod(getHistory(),period||reportPeriod);
  renderFunnel(hist);
  renderCountryDist(hist);
  renderReceivables(hist);
  renderFxRisk(hist);
  renderLostAnalysis(hist);
  const se=document.getElementById('report-stats'); if(!se) return;
  const total=hist.reduce((s,h)=>s+parseAmount(h.total),0); const avg=hist.length?total/hist.length:0;
  const cur=(hist[0]?.currency)||'EUR'; const sym=cur==='TRY'?'\u20ba':cur==='EUR'?'\u20ac':'$';
  const sent=hist.filter(h=>['Sent','Confirmed','Production','Shipped'].includes(h.status)).length;
  se.innerHTML='<div class="report-stat"><div class="rs-lbl">Toplam Ciro</div><div class="rs-val">'+sym+total.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div><div class="rs-sub">'+hist.length+' proforma</div></div><div class="report-stat"><div class="rs-lbl">Ort. Sipari\u015f</div><div class="rs-val">'+sym+avg.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div></div><div class="report-stat"><div class="rs-lbl">G\u00f6nderilen</div><div class="rs-val">'+sent+'</div></div><div class="report-stat"><div class="rs-lbl">M\u00fc\u015fteri</div><div class="rs-val">'+new Set(hist.map(h=>h.buyer)).size+'</div></div>';
  const pm={};
  hist.forEach(h=>{ (h.items||[]).forEach(i=>{ if(!pm[i.name]) pm[i.name]={qty:0,total:0}; pm[i.name].qty+=i.qty||1; pm[i.name].total+=(i.unitPrice||0)*(i.qty||1); }); });
  const tp=Object.entries(pm).sort((a,b)=>b[1].total-a[1].total).slice(0,8); const mp=tp[0]?.[1]?.total||1;
  const tpEl=document.getElementById('report-top-products'); if(tpEl) tpEl.innerHTML=tp.map(([n,d])=>'<tr><td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+n+'</td><td style="text-align:right;">'+d.qty+'</td><td style="text-align:right;"><div>'+sym+d.total.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div><div class="report-bar" style="width:'+(d.total/mp*100).toFixed(0)+'%;"></div></td></tr>').join('')||'<tr><td colspan="3" style="color:var(--muted);padding:12px;">Veri yok</td></tr>';
  const cm={}; hist.forEach(h=>{ const b=h.buyer||'?'; if(!cm[b]) cm[b]={count:0,total:0}; cm[b].count++; cm[b].total+=parseAmount(h.total); });
  const tc=Object.entries(cm).sort((a,b)=>b[1].total-a[1].total).slice(0,8); const mc=tc[0]?.[1]?.total||1;
  const tcEl=document.getElementById('report-top-customers'); if(tcEl) tcEl.innerHTML=tc.map(([n,d])=>'<tr><td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+n+'</td><td style="text-align:right;">'+d.count+'</td><td style="text-align:right;"><div>'+sym+d.total.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</div><div class="report-bar" style="width:'+(d.total/mc*100).toFixed(0)+'%;background:#5B21B6;"></div></td></tr>').join('')||'<tr><td colspan="3" style="color:var(--muted);padding:12px;">Veri yok</td></tr>';
  const ctm={}; hist.forEach(h=>{ const c=(h.buyer_data?.country)||'Unknown'; if(!ctm[c]) ctm[c]={count:0,total:0}; ctm[c].count++; ctm[c].total+=parseAmount(h.total); });
  const tfc=Object.values(ctm).reduce((s,d)=>s+d.total,0)||1; const tctries=Object.entries(ctm).sort((a,b)=>b[1].total-a[1].total).slice(0,10);
  const cEl=document.getElementById('report-countries'); if(cEl) cEl.innerHTML=tctries.map(([c,d])=>'<tr><td>'+c+'</td><td style="text-align:right;">'+d.count+'</td><td style="text-align:right;">'+sym+d.total.toLocaleString('tr-TR',{maximumFractionDigits:0})+'</td><td style="text-align:right;">'+(d.total/tfc*100).toFixed(1)+'%</td></tr>').join('')||'<tr><td colspan="4" style="color:var(--muted);padding:12px;">Veri yok</td></tr>';
  renderTopFabrics(hist);
}
// Hangi kartela kodları en çok kullanılmış — geçmiş proformalardaki (tekli
// item.fabric ve çoklu item.fabrics) tüm kayıtları tarar, adet bazlı sıralar.
function renderTopFabrics(hist) {
  const el=document.getElementById('report-top-fabrics'); if(!el) return;
  const fm={};
  hist.forEach(function(h){
    (h.items||[]).forEach(function(it){
      const codes = Array.isArray(it.fabrics) ? it.fabrics.filter(Boolean) : (it.fabric?[it.fabric]:[]);
      codes.forEach(function(code){
        if(!fm[code]) fm[code]={count:0};
        fm[code].count += (it.qty||1);
      });
    });
  });
  const top = Object.entries(fm).sort((a,b)=>b[1].count-a[1].count).slice(0,12);
  if(!top.length) { el.innerHTML='<div style="color:var(--muted);font-size:11px;padding:8px;">Veri yok</div>'; return; }
  const maxC = top[0][1].count||1;
  el.innerHTML = top.map(function(entry){
    const code=entry[0], cnt=entry[1].count;
    const url=(typeof fabricUrl==='function')?fabricUrl(code):'';
    return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:72px;">'
      +(url?'<img src="'+url+'" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--border);">':'<div style="width:56px;height:56px;border-radius:6px;border:1px dashed var(--border);display:flex;align-items:center;justify-content:center;font-size:18px;color:var(--muted);">🧵</div>')
      +'<div style="font-size:8.5px;font-weight:700;text-align:center;">'+code+'</div>'
      +'<div class="report-bar" style="width:'+Math.max(12,(cnt/maxC*56)).toFixed(0)+'px;height:4px;background:#B45309;border-radius:2px;"></div>'
      +'<div style="font-size:8px;color:var(--muted);">'+cnt+' adet</div>'
      +'</div>';
  }).join('');
}

// ============================================================
// PRICE EDITOR
// ============================================================
let priceEdits={};
function renderPriceEditor() {
  const tbody=document.getElementById('pe-tbody'); if(!tbody) return;
  const cf=document.getElementById('pe-cat-filter')?.value||'all'; tbody.innerHTML='';
  try { priceEdits=JSON.parse(localStorage.getItem('morello_price_edits')||'{}'); } catch(e){ priceEdits={}; }
  Object.entries(CATALOG).forEach(([cn,cd])=>{ if(cf!=='all'&&cn!==cf) return; Object.entries(cd.series).forEach(([sn,sd])=>{ const hr=document.createElement('tr'); hr.className='pe-series-hdr'; hr.innerHTML='<td colspan="4">'+cd.icon+' '+cn+' \u2014 '+sn+'</td>'; tbody.appendChild(hr); sd.items.forEach(item=>{ const ed=priceEdits[item.id]||{}; const eur=ed.eur!==undefined?ed.eur:item.eur; const usd=ed.usd!==undefined?ed.usd:item.usd; const tl=ed.tl!==undefined?ed.tl:(TL_PRICES[item.id]||null); const has=ed.eur!==undefined||ed.usd!==undefined||ed.tl!==undefined; const tr=document.createElement('tr'); tr.innerHTML='<td style="font-size:11px;">'+item.name+(item.bundled?' <span style="font-size:8.5px;color:var(--gold);">SET</span>':'')+'</td><td><input class="pe-inp '+(has&&ed.eur!==undefined?'changed':'')+'" type="number" value="'+(eur||'')+'" placeholder="\u2014" data-id="'+item.id+'" data-cur="eur" oninput="markPriceEdit(this)" step="1" min="0"></td><td><input class="pe-inp '+(has&&ed.usd!==undefined?'changed':'')+'" type="number" value="'+(usd||'')+'" placeholder="\u2014" data-id="'+item.id+'" data-cur="usd" oninput="markPriceEdit(this)" step="1" min="0"></td><td><input class="pe-inp '+(has&&ed.tl!==undefined?'changed':'')+'" type="number" value="'+(tl||'')+'" placeholder="\u2014" data-id="'+item.id+'" data-cur="tl" oninput="markPriceEdit(this)" step="100" min="0"></td>'; tbody.appendChild(tr); }); }); });
}
function markPriceEdit(inp) { const id=inp.dataset.id,cur=inp.dataset.cur; const val=parseFloat(inp.value)||null; if(!priceEdits[id]) priceEdits[id]={}; if(val){priceEdits[id][cur]=val;inp.classList.add('changed');}else{delete priceEdits[id][cur];inp.classList.remove('changed');} }
function savePriceEdits() { let count=0; Object.entries(priceEdits).forEach(([id,edits])=>{ for(const [cn,cd] of Object.entries(CATALOG)) { for(const [sn,sd] of Object.entries(cd.series)) { const item=sd.items.find(i=>i.id===id); if(item){ if(edits.eur!==undefined) item.eur=edits.eur; if(edits.usd!==undefined) item.usd=edits.usd; if(edits.tl!==undefined) TL_PRICES[id]=edits.tl; count++; } } } }); localStorage.setItem('morello_price_edits',JSON.stringify(priceEdits)); buildCatalog(); renderOrder(); showToast('\u2713 '+count+' \u00fcr\u00fcn fiyat\u0131 g\u00fcncellendi'); }
function resetPriceEdits() { if(!confirm('T\u00fcm fiyat d\u00fczenleme sif\u0131rlans\u0131n m\u0131?')) return; priceEdits={}; localStorage.removeItem('morello_price_edits'); renderPriceEditor(); showToast('Fiyatlar s\u0131f\u0131rland\u0131'); }
function loadPriceEdits() { try { const saved=JSON.parse(localStorage.getItem('morello_price_edits')||'{}'); Object.entries(saved).forEach(([id,edits])=>{ for(const [cn,cd] of Object.entries(CATALOG)) { for(const [sn,sd] of Object.entries(cd.series)) { const item=sd.items.find(i=>i.id===id); if(item){ if(edits.eur!==undefined) item.eur=edits.eur; if(edits.usd!==undefined) item.usd=edits.usd; if(edits.tl!==undefined) TL_PRICES[id]=edits.tl; } } } }); } catch(e){} }

// ============================================================
// CUSTOMER NOTE EDIT
// ============================================================
function editCustNote(idx) { const custs=getCustomers(); const c=custs[idx]; if(!c) return; const note=prompt('Not ekle/d\u00fczenle:',c.note||''); if(note===null) return; custs[idx].note=note; saveCustomers(custs); renderCustomers(); showToast('Not kaydedildi'); }

// ============================================================
// PRINT BOTH
// ============================================================
function printBoth() { window.print(); setTimeout(()=>{ closePrint(); showIrsaliye(); setTimeout(()=>window.print(),800); },500); }


