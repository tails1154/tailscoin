const $ = id => document.getElementById(id);
const token = new URLSearchParams(location.search).get('token') || localStorage.getItem('tailscoin_gui_token') || '';
if (token) localStorage.setItem('tailscoin_gui_token', token);

async function api(url, options = {}) {
  options.headers = { ...(options.headers || {}), Authorization: `Bearer ${localStorage.getItem('tailscoin_gui_token') || ''}` };
  const r = await fetch(url, options); const d = await r.json();
  if (!r.ok || d.error) throw new Error(d.error || 'Request failed'); return d;
}

async function refresh() {
  try {
    const d = await api('/api/status', { cache: 'no-store' });
    $('node').classList.add('online'); $('node').lastElementChild.textContent = 'Online';
    $('height').textContent = Number(d.height ?? 0).toLocaleString();
    $('netheight').textContent = Number(d.target_height ?? d.height ?? 0).toLocaleString();
    $('peers').textContent = `${d.outgoing_connections ?? 0} out / ${d.incoming_connections ?? 0} in`;
    $('updated').textContent = `Updated ${new Date().toLocaleTimeString()}`;
  } catch (e) {
    $('node').classList.remove('online'); $('node').lastElementChild.textContent = 'Offline';
    $('height').textContent = $('netheight').textContent = $('peers').textContent = '—';
    $('updated').textContent = e.message;
  }
}

async function wallet(method, params = {}) {
  return api('/api/wallet', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({method,params}) });
}

async function refreshWallet() {
  try {
    const [balance, address] = await Promise.all([wallet('get_balance'), wallet('get_address')]);
    $('walletState').textContent = 'Connected';
    $('walletDetails').textContent = `Balance: ${(Number(balance.balance || 0) / 1e12).toFixed(12)} TAILS\nUnlocked: ${(Number(balance.unlocked_balance || 0) / 1e12).toFixed(12)} TAILS\nAddress: ${address.address || '—'}`;
  } catch (e) { $('walletState').textContent = 'Wallet RPC offline'; $('walletDetails').textContent = e.message; }
}

$('create').addEventListener('click', async () => { const name = prompt('Wallet filename:', 'tailscoin-wallet'); if (name) { try { await wallet('create_wallet', {filename:name, language:'English'}); await refreshWallet(); } catch(e) { alert(e.message); } } });
$('open').addEventListener('click', async () => { const name = prompt('Wallet filename:'); if (name) { try { await wallet('open_wallet', {filename:name}); await refreshWallet(); } catch(e) { alert(e.message); } } });
$('refreshWallet').addEventListener('click', refreshWallet);
$('send').addEventListener('click', async () => { const address=$('recipient').value.trim(), amount=Number($('amount').value); if (!address || !(amount > 0)) return alert('Enter a recipient and positive amount.'); try { const r=await wallet('transfer',{destinations:[{address,amount:Math.round(amount*1e12)}],get_tx_key:true}); alert(`Transaction submitted:\n${(r.tx_hash || []).join('\n')}`); await refreshWallet(); } catch(e) { alert(e.message); } });
$('refresh').addEventListener('click', refresh); refresh(); refreshWallet(); setInterval(refresh, 5000);
