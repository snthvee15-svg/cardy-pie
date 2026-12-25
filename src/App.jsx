
import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { Heart, Menu, X, Search, ArrowRight, Instagram, Send, Plus, Pencil, Trash2, LogOut, Upload, Flower2, Sparkles } from 'lucide-react';

const money = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n || 0));
const telegram = (username='zhaolusyh', product='') => `https://t.me/${String(username).replace('@','')}?text=${encodeURIComponent(product ? `Halo! Aku tertarik dengan produk ${product} dari CARDY PIE.` : 'Halo CARDY PIE! Aku mau tanya tentang produk dan jasa custom.')}`;

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({brand_name:'CARDY PIE', tagline:'A Little Piece of Creativity ♡', brand_description:'A little creative space for all your lovely ideas.', telegram_username:'zhaolusyh'});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState('home');
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  const [menuOpen, setMenuOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [session, setSession] = useState(null);
  const [form, setForm] = useState({name:'',catalog_code:'',price:'',description:'',category_id:'',images:[],package_options:'',order_terms:'',is_best_seller:false,is_published:true});
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    const [{data:p,error:pe},{data:c},{data:s}] = await Promise.all([
      supabase.from('products').select('*').eq('is_published',true).order('sort_order'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('site_settings').select('*').eq('id',1).maybeSingle()
    ]);
    if (pe) setNotice(pe.message);
    setProducts(p || []); setCategories(c || []);
    if (s) setSettings(s);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({data}) => setSession(data.session));
      const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
      return () => subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/admin') setAdmin(true);
  }, []);

  const filtered = useMemo(() => products.filter(p =>
    (category === 'Semua' || p.category_id === categories.find(c => c.name === category)?.id) &&
    `${p.name} ${p.description} ${p.catalog_code}`.toLowerCase().includes(query.toLowerCase())
  ), [products, category, query, categories]);

  const go = (next) => { setPage(next); setSelected(null); setMenuOpen(false); window.history.pushState({}, '', next === 'home' ? '/' : `/${next}`); window.scrollTo(0,0); };
  const openProduct = (p) => { setSelected(p); setPage('product'); window.history.pushState({}, '', `/produk/${p.id}`); window.scrollTo(0,0); };
  const login = async (e) => {
    e.preventDefault(); setNotice('');
    const {error} = await supabase.auth.signInWithPassword({email,password});
    if (error) setNotice(error.message); else { setNotice('Berhasil masuk!'); setAdmin(true); }
  };
  const logout = async () => { await supabase.auth.signOut(); setSession(null); setAdmin(false); setPage('home'); window.history.pushState({},'','/'); };
  const resetForm = () => { setForm({name:'',catalog_code:'',price:'',description:'',category_id:'',images:[],package_options:'',order_terms:'',is_best_seller:false,is_published:true}); setEditing(null); };
  const saveProduct = async (e) => {
    e.preventDefault(); setNotice('');
    if (!session) return setNotice('Silakan login admin terlebih dahulu.');
    const payload = {...form, price:Number(form.price || 0)};
    const result = editing
      ? await supabase.from('products').update(payload).eq('id',editing)
      : await supabase.from('products').insert(payload);
    if (result.error) return setNotice(result.error.message);
    setNotice('Produk berhasil disimpan.'); resetForm(); await loadAdminProducts();
  };
  const loadAdminProducts = async () => {
    const {data,error} = await supabase.from('products').select('*').order('sort_order');
    if (error) setNotice(error.message); else setProducts(data || []);
  };
  const editProduct = (p) => { setEditing(p.id); setForm({...p, price:String(p.price), images:p.images || []}); };
  const deleteProduct = async (id) => {
    if (!confirm('Hapus produk ini?')) return;
    const {error} = await supabase.from('products').delete().eq('id',id);
    setNotice(error ? error.message : 'Produk dihapus.'); await loadAdminProducts();
  };
  const uploadImages = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!session) return setNotice('Login admin diperlukan untuk upload gambar.');
    const urls = [];
    for (const file of files) {
      const safe = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
      const {error} = await supabase.storage.from('product-images').upload(safe,file,{upsert:true});
      if (error) { setNotice(error.message); return; }
      const {data} = supabase.storage.from('product-images').getPublicUrl(safe);
      urls.push(data.publicUrl);
    }
    setForm(f => ({...f,images:[...(f.images || []),...urls]}));
    event.target.value = '';
  };

  if (admin) {
    if (!isSupabaseConfigured) return <main className="admin-wrap"><div className="admin-card"><h1>Admin CARDY PIE</h1><p>Hubungkan Supabase melalui Environment Variables Vercel terlebih dahulu.</p></div></main>;
    if (!session) return <main className="admin-wrap"><form className="admin-card" onSubmit={login}><div className="brand-mark">✿</div><p className="eyebrow">CARDY PIE · ADMIN</p><h1>Welcome back!</h1><p>Masuk untuk mengelola katalog kecilmu.</p><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label><button className="btn primary full">Masuk ke dashboard</button>{notice && <p className="notice">{notice}</p>}<button type="button" className="text-button" onClick={()=>{setAdmin(false);go('home')}}>Kembali ke website</button></form></main>;
    return <main className="admin-wrap"><div className="admin-panel"><header className="admin-head"><div><p className="eyebrow">CARDY PIE · DASHBOARD</p><h1>Kelola katalog</h1></div><button className="btn pale" onClick={logout}><LogOut size={16}/> Keluar</button></header>
      {notice && <p className="notice">{notice}</p>}
      <form className="editor" onSubmit={saveProduct}><h2>{editing ? 'Edit produk' : 'Tambah produk baru'}</h2><div className="form-grid">
        <label>Nama produk<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></label>
        <label>Kode katalog<input value={form.catalog_code} onChange={e=>setForm({...form,catalog_code:e.target.value})} required /></label>
        <label>Harga (angka)<input type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required /></label>
        <label>Kategori<select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Pilih kategori</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div><label>Deskripsi<textarea rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <label>Foto produk<input type="file" accept="image/*" multiple onChange={uploadImages}/></label>
      <div className="image-chips">{(form.images || []).map((u,i)=><img src={u} key={i} alt="Preview" />)}</div>
      <label>Pilihan paket<input value={form.package_options} onChange={e=>setForm({...form,package_options:e.target.value})}/></label>
      <label>Ketentuan order<textarea rows="2" value={form.order_terms} onChange={e=>setForm({...form,order_terms:e.target.value})}/></label>
      <label className="check"><input type="checkbox" checked={form.is_best_seller} onChange={e=>setForm({...form,is_best_seller:e.target.checked})}/> Best seller</label>
      <div className="actions"><button type="button" className="btn pale" onClick={resetForm}>Kosongkan</button><button className="btn primary"><Plus size={16}/> Simpan produk</button></div></form>
      <section className="admin-list"><h2>Daftar produk</h2>{products.map(p=><div className="admin-row" key={p.id}><div><b>{p.name}</b><small>{p.catalog_code} · {money(p.price)}</small></div><button onClick={()=>editProduct(p)} aria-label="Edit"><Pencil size={16}/></button><button onClick={()=>deleteProduct(p.id)} aria-label="Hapus"><Trash2 size={16}/></button></div>)}</section>
    </div></main>;
  }

  return <div className="app-shell">
    <header className="navbar"><button className="brand" onClick={()=>go('home')}><span className="brand-mark">✿</span><span>CARDY PIE<small>A Little Creative Wonderland</small></span></button>
      <nav className={menuOpen?'nav open':'nav'}><button onClick={()=>go('home')}>Beranda</button><button onClick={()=>go('katalog')}>Katalog</button><button onClick={()=>go('custom')}>Custom Project</button><a href={telegram(settings.telegram_username)} target="_blank" rel="noreferrer" className="nav-cta"><Send size={15}/> Hubungi kami</a></nav>
      <button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button>
    </header>
    {notice && <div className="notice-bar">{notice}</div>}
    {page==='product' && selected ? <main className="container detail"><button className="text-button" onClick={()=>go('katalog')}>← Kembali ke katalog</button><div className="detail-grid"><div className="detail-photo">{selected.images?.[0]?<img src={selected.images[0]} alt={selected.name}/>:<div className="placeholder">✿</div>}</div><div><p className="eyebrow">{selected.catalog_code}</p><h1>{selected.name}</h1><h2 className="price">{money(selected.price)}</h2><p>{selected.description}</p>{selected.package_options && <p><b>Pilihan paket:</b> {selected.package_options}</p>}{selected.order_terms && <p><b>Ketentuan:</b> {selected.order_terms}</p>}<a className="btn primary" href={telegram(settings.telegram_username,selected.name)} target="_blank" rel="noreferrer">Pesan melalui Telegram <ArrowRight size={16}/></a></div></div></main>
    : page==='custom' ? <main className="container custom-page"><p className="eyebrow">MADE WITH LOVE ♡</p><h1>Something special, made just for you.</h1><p>Punya ide kreatif sendiri? Ceritakan keinginanmu dan kita buat bersama.</p><a className="btn primary" href={telegram(settings.telegram_username,'Custom Project')} target="_blank" rel="noreferrer">Diskusikan custom project <Send size={16}/></a></main>
    : <><section className="hero container"><div className="hero-copy"><p className="eyebrow"><Sparkles size={14}/> LITTLE THINGS, MADE WITH LOVE</p><h1>A little piece of <em>creativity</em> for you.</h1><p className="lead">{settings.brand_description || 'A little creative space for all your lovely ideas.'}</p><div className="hero-actions"><button className="btn primary" onClick={()=>go('katalog')}>Jelajahi katalog <ArrowRight size={16}/></button><a className="btn pale" href={telegram(settings.telegram_username)} target="_blank" rel="noreferrer">Custom order <Heart size={16}/></a></div><p className="hand-note">♡ made with love, just for you</p></div><div className="hero-art"><div className="art-sheet"><Flower2 size={100}/><span>little<br/>creative<br/>things</span></div><i className="doodle d1">✦</i><i className="doodle d2">♡</i></div></section>
    <section className="container intro"><p className="eyebrow">EXPLORE OUR LITTLE WORLD</p><h2>Find something lovely</h2><p>Digital creations for your sweetest moments.</p></section>
    <main className="container catalog" id="catalog"><div className="catalog-head"><div><p className="eyebrow">THE COLLECTION</p><h2>{page==='katalog'?'Our catalog':'A few lovely picks'}</h2></div><button className="text-button" onClick={()=>go('katalog')}>Lihat semua <ArrowRight size={15}/></button></div>
      <div className="filters"><div className="search"><Search size={17}/><input placeholder="Cari produk..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="chips"><button className={category==='Semua'?'active':''} onClick={()=>setCategory('Semua')}>Semua</button>{categories.map(c=><button key={c.id} className={category===c.name?'active':''} onClick={()=>setCategory(c.name)}>{c.name}</button>)}</div></div>
      {loading ? <div className="empty">Menyiapkan little things for you... ✿</div> : !isSupabaseConfigured ? <div className="empty">Supabase belum terhubung. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di Vercel.</div> : filtered.length===0 ? <div className="empty">Belum ada produk yang ditampilkan. Produk bisa ditambahkan melalui halaman admin.</div> : <div className="product-grid">{(page==='home'?filtered.slice(0,8):filtered).map(p=><article className="product-card" key={p.id} onClick={()=>openProduct(p)}><div className="product-image">{p.images?.[0]?<img src={p.images[0]} alt={p.name}/>:<div className="placeholder">✿<small>made with love</small></div>}{p.is_best_seller && <span className="tag">BEST SELLER</span>}</div><div className="product-info"><small>{categories.find(c=>c.id===p.category_id)?.name || 'CREATIVE DESIGN'}</small><h3>{p.name}</h3><div className="product-bottom"><b>{money(p.price)}</b><span>Lihat detail ↗</span></div></div></article>)}</div>}
    </main></>}
    <footer className="footer"><div className="footer-brand"><span className="brand-mark">✿</span><div><b>CARDY PIE</b><small>A Little Creative Wonderland</small></div></div><p>{settings.tagline}</p><a href={telegram(settings.telegram_username)} target="_blank" rel="noreferrer"><Send size={15}/> Telegram @ {settings.telegram_username}</a><small>© {new Date().getFullYear()} CARDY PIE. Made with ♡</small></footer>
    <a className="admin-shortcut" href="/admin" aria-label="Admin">Admin</a>
  </div>;
}
export default App;
