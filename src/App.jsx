import React,{useEffect,useState} from 'react';
import { Routes,Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import {CustomPage,AboutPage,ContactPage,GuidePage} from './pages/Info';
import Admin from './pages/Admin';
import {loadCatalog} from './lib/data';

function PublicApp(){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{loadCatalog().then(setData).catch(e=>setError(e.message))},[]);
 if(error)return <div className="loading-screen">Katalog belum dapat dimuat: {error}</div>;
 if(!data)return <div className="loading-screen"><span className="loading-flower">✿</span><p>Menyiapkan little things for you...</p></div>;
 return <Layout settings={data.settings}><Routes>
  <Route path="/" element={<Home data={data}/>}/>
  <Route path="/katalog" element={<Catalog data={data}/>}/>
  <Route path="/produk/:id" element={<Product data={data}/>}/>
  <Route path="/custom" element={<CustomPage settings={data.settings}/>}/>
  <Route path="/tentang" element={<AboutPage/>}/>
  <Route path="/hubungi" element={<ContactPage settings={data.settings}/>}/>
  <Route path="/panduan" element={<GuidePage/>}/>
  <Route path="*" element={<Home data={data}/>}/>
 </Routes></Layout>;
}
export default function App(){return <Routes><Route path="/admin" element={<Admin/>}/><Route path="*" element={<PublicApp/>}/></Routes>}
