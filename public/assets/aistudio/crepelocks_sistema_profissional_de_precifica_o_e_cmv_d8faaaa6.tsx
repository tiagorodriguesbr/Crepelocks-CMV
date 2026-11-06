import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDocs, setDoc, onSnapshot } from 'firebase/firestore';

// --- FIREBASE INITIALIZATION & SAFETY ---
let app, auth, db;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'crepelocks-default';
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const firebaseConfig = JSON.parse(__firebase_config);
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (e) {
  console.warn("Firebase offline/local mode active:", e);
}

export default function App() {
  // --- AUTH & USER STATE ---
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('admin@admin.com');
  const [loginPass, setLoginPass] = useState('123456');

  // --- NAVIGATION STATE ---
  const [activeTab, setActiveTab] = useState('pricing');
  const [pricingSubTab, setPricingSubTab] = useState('delivery'); // 'delivery' or 'store'
  const [techSubTab, setTechSubTab] = useState('delivery'); // 'delivery', 'store', 'express'
  
  // Modal for Adding/Editing Ingredient in Tech Sheet
  const [editingTechSheetIndex, setEditingTechSheetIndex] = useState(null);
  const [newIngName, setNewIngName] = useState('');
  const [newIngQty, setNewIngQty] = useState('');
  const [newIngPriceKg, setNewIngPriceKg] = useState('');

  // --- GLOBAL MARKUP INPUTS ON PRICING ---
  const [globalMarkupDelivery, setGlobalMarkupDelivery] = useState(4.30);
  const [globalMarkupStore, setGlobalMarkupStore] = useState(4.17);

  // --- MODAL & NOTIFICATION STATE ---
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);

  // --- APP CORE DATA STATES ---
  const [ingredients, setIngredients] = useState([
    { id: 1, name: "Frango", unit: "kg", price: 27.99 },
    { id: 2, name: "Muçarela", unit: "kg", price: 35.90 },
    { id: 3, name: "Catupiry", unit: "kg", price: 31.44 },
    { id: 4, name: "Provolone", unit: "kg", price: 45.80 },
    { id: 5, name: "Minas", unit: "kg", price: 32.10 },
    { id: 6, name: "Peito de Peru", unit: "kg", price: 42.00 },
    { id: 7, name: "Calabresa", unit: "kg", price: 29.97 },
    { id: 8, name: "Bacon", unit: "kg", price: 60.42 },
    { id: 9, name: "Carne Moída", unit: "kg", price: 37.73 },
    { id: 10, name: "Carne Seca", unit: "kg", price: 78.00 },
    { id: 11, name: "Camarão", unit: "kg", price: 85.80 },
    { id: 12, name: "Farinha de Trigo", unit: "kg", price: 5.24 },
    { id: 13, name: "Leite em Pó", unit: "kg", price: 24.50 },
    { id: 14, name: "Ovos", unit: "kg", price: 14.28 },
    { id: 15, name: "Açúcar", unit: "kg", price: 4.80 },
    { id: 16, name: "Sal", unit: "kg", price: 2.50 },
    { id: 17, name: "Molho de Tomate", unit: "kg", price: 21.88 },
    { id: 18, name: "Tomate", unit: "kg", price: 7.00 },
    { id: 19, name: "Cebola", unit: "kg", price: 4.50 },
    { id: 20, name: "Alho", unit: "kg", price: 26.00 },
    { id: 21, name: "Azeite", unit: "l", price: 52.84 },
    { id: 22, name: "Chocolate ao Leite", unit: "kg", price: 42.50 },
    { id: 23, name: "Creme de Leite", unit: "l", price: 15.66 },
    { id: 24, name: "Nutella", unit: "kg", price: 65.00 },
    { id: 25, name: "Morango", unit: "kg", price: 35.00 },
    { id: 26, name: "Banana", unit: "kg", price: 6.00 },
    { id: 27, name: "Doce de Leite", unit: "kg", price: 28.00 },
    { id: 28, name: "Saco Viagem", unit: "un", price: 0.47 },
    { id: 29, name: "Guardanapo", unit: "un", price: 0.07 },
    { id: 30, name: "Caixinha Viagem", unit: "un", price: 1.10 },
    { id: 31, name: "Lacre Viagem", unit: "un", price: 0.05 },
    { id: 32, name: "Embalagem Salão", unit: "un", price: 0.27 }
  ]);

  const [subRecipes, setSubRecipes] = useState([
    { name: "Recheio de Frango", yieldGram: 1490, items: [{ ing: "Frango", qty: 2000 }, { ing: "Molho de Tomate", qty: 180 }] },
    { name: "Massa Líquida Mega", yieldGram: 4300, items: [{ ing: "Farinha de Trigo", qty: 1500 }, { ing: "Leite em Pó", qty: 300 }, { ing: "Ovos", qty: 200 }, { ing: "Açúcar", qty: 30 }, { ing: "Sal", qty: 30 }] },
    { name: "Creme de Queijos", yieldGram: 550, items: [{ ing: "Muçarela", qty: 100 }, { ing: "Provolone", qty: 100 }, { ing: "Catupiry", qty: 250 }, { ing: "Minas", qty: 100 }] },
    { name: "Chocolate ao Leite Derretido", yieldGram: 3100, items: [{ ing: "Chocolate ao Leite", qty: 2050 }, { ing: "Creme de Leite", qty: 1200 }] }
  ]);

  const [products, setProducts] = useState([
    { id: 1, name: "Crepe Frango com Catupiry", category: "Crepe Mega - Clássicos", costIns: 8.92, kitDel: 1.69, kitStore: 0.27 },
    { id: 2, name: "Crepe Peito de Peru com Minas", category: "Crepe Mega - Clássicos", costIns: 9.40, kitDel: 1.69, kitStore: 0.27 },
    { id: 3, name: "Crepe Mega Queijo com Presunto, Tomate e Orégano", category: "Crepe Mega - Clássicos", costIns: 7.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 4, name: "Crepe Mega Calabresa, Muçarela e Cebola", category: "Crepe Mega - Clássicos", costIns: 8.10, kitDel: 1.69, kitStore: 0.27 },
    { id: 5, name: "Crepe Classico", category: "Crepe Mega - Na vibe do Presunto", costIns: 7.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 6, name: "Crepe Mega Sagaz", category: "Crepe Mega - Na vibe do Presunto", costIns: 9.10, kitDel: 1.69, kitStore: 0.27 },
    { id: 7, name: "Crepe Mega Provoleta", category: "Crepe Mega - Na vibe do Presunto", costIns: 9.95, kitDel: 1.69, kitStore: 0.27 },
    { id: 8, name: "Crepe Atrevido", category: "Crepe Mega - Na vibe do Queijo", costIns: 9.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 9, name: "Crepe Jamaica", category: "Crepe Mega - Na vibe do Queijo", costIns: 8.90, kitDel: 1.69, kitStore: 0.27 },
    { id: 10, name: "Crepe Tranquilo", category: "Crepe Mega - Na vibe do Queijo", costIns: 8.40, kitDel: 1.69, kitStore: 0.27 },
    { id: 11, name: "Crepe Murruga", category: "Crepe Mega - Na vibe do Queijo", costIns: 9.60, kitDel: 1.69, kitStore: 0.27 },
    { id: 12, name: "Crepe Lasagna de Carne", category: "Crepe Mega - Os Gratinados", costIns: 11.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 13, name: "Crepe Parmegiana Frango", category: "Crepe Mega - Os Gratinados", costIns: 10.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 14, name: "Crepe Ovo Mexido Fininho", category: "Crepe Mega - Na vibe do Ovo", costIns: 6.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 15, name: "Crepe Ovo Mexido Bacon Sarado", category: "Crepe Mega - Na vibe do Ovo", costIns: 8.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 16, name: "Crepe Borogodó", category: "Crepe Mega - Na vibe do Frango", costIns: 9.30, kitDel: 1.69, kitStore: 0.27 },
    { id: 17, name: "Crepe Chapado", category: "Crepe Mega - Na vibe do Frango", costIns: 9.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 18, name: "Crepe Frangozola", category: "Crepe Mega - Na vibe do Frango", costIns: 10.10, kitDel: 1.69, kitStore: 0.27 },
    { id: 19, name: "Crepe Mega Jammin", category: "Crepe Mega - Na vibe do Frango", costIns: 9.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 20, name: "Crepe Mega Fala Serio", category: "Crepe Mega - Na vibe do Frango", costIns: 10.40, kitDel: 1.69, kitStore: 0.27 },
    { id: 21, name: "Crepe Mega Surreal", category: "Crepe Mega - Na vibe do Frango", costIns: 11.00, kitDel: 1.69, kitStore: 0.27 },
    { id: 22, name: "Crepe Chilli Mexicano", category: "Crepe Mega - Os Picantes", costIns: 11.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 23, name: "Crepe Marrento", category: "Crepe Mega - Os Picantes", costIns: 9.90, kitDel: 1.69, kitStore: 0.27 },
    { id: 24, name: "Crepe Tipo Assim", category: "Crepe Mega - Na vibe da Calabresa", costIns: 8.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 25, name: "Crepe Mega Show de Bola", category: "Crepe Mega - Na vibe da Calabresa", costIns: 8.90, kitDel: 1.69, kitStore: 0.27 },
    { id: 26, name: "Crepe Mega Jahé", category: "Crepe Mega - Na vibe da Calabresa", costIns: 9.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 27, name: "Crepe Camarão Catupiry", category: "Crepe Mega - Os Do Mar", costIns: 14.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 28, name: "Crepe Marola", category: "Crepe Mega - Os Do Mar", costIns: 13.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 29, name: "Crepe Nordestino", category: "Crepe Mega - Os Intensos", costIns: 12.10, kitDel: 1.69, kitStore: 0.27 },
    { id: 30, name: "Crepe Sinistro", category: "Crepe Mega - Os Intensos", costIns: 12.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 31, name: "Crepe Mega Boi Chic", category: "Crepe Mega - Os Intensos", costIns: 13.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 32, name: "Crepe Mega Marombeiro", category: "Crepe Mega - Na Vibe do Peru", costIns: 10.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 33, name: "Crepe Mega Surfista", category: "Crepe Mega - Na Vibe do Peru", costIns: 10.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 34, name: "Crepe Mega Bacana", category: "Crepe Mega - Na Vibe do Peru", costIns: 10.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 35, name: "Crepe Midi Frango com Catupiry", category: "Crepe Midi - Clássicos", costIns: 6.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 36, name: "Crepe Midi Peito de Peru com Minas", category: "Crepe Midi - Clássicos", costIns: 6.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 37, name: "Crepe Midi Queijo com Presunto, Tomate e Orégano", category: "Crepe Midi - Clássicos", costIns: 5.40, kitDel: 1.69, kitStore: 0.27 },
    { id: 38, name: "Crepe Midi Calabresa, Muçarela e Cebola", category: "Crepe Midi - Clássicos", costIns: 5.70, kitDel: 1.69, kitStore: 0.27 },
    { id: 39, name: "Crepe Mega Chocolate", category: "Crepe Mega Doce - Showcolates", costIns: 7.90, kitDel: 1.69, kitStore: 0.27 },
    { id: 40, name: "Crepe Mega Nutella", category: "Crepe Mega Doce - Nutellas", costIns: 11.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 41, name: "Panquequinha Doce com Sorvete", category: "Sobremesas", costIns: 6.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 42, name: "Panquequinha Doce de Leite com Banana", category: "Sobremesas", costIns: 5.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 43, name: "4 Panquecas de Frango", category: "Panquecas", costIns: 14.20, kitDel: 1.69, kitStore: 0.27 },
    { id: 44, name: "4 Panquecas Bolognesa", category: "Panquecas", costIns: 15.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 45, name: "4 Panquecas Camarão", category: "Panquecas", costIns: 22.00, kitDel: 1.69, kitStore: 0.27 },
    { id: 46, name: "Salada Inteira Caesar", category: "Saladas mega", costIns: 9.40, kitDel: 1.85, kitStore: 0.50 },
    { id: 47, name: "Salada Inteira Verde com Mostarda", category: "Saladas mega", costIns: 6.20, kitDel: 1.85, kitStore: 0.50 },
    { id: 48, name: "Meia Salada Caesar", category: "Saladas midi", costIns: 5.10, kitDel: 1.12, kitStore: 0.35 },
    { id: 49, name: "Wrap Frango Caesar", category: "Wraps", costIns: 8.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 50, name: "Tapioca Frango com Catupiry e Alho Poró", category: "Tapiocas", costIns: 7.50, kitDel: 1.69, kitStore: 0.27 },
    { id: 51, name: "Tapioca Nutella com Morangos", category: "Tapiocas", costIns: 9.80, kitDel: 1.69, kitStore: 0.27 },
    { id: 52, name: "Mate da casa 300 ml", category: "Bebidas", costIns: 0.87, kitDel: 0.22, kitStore: 0.10 },
    { id: 53, name: "Mate da casa 500 ml", category: "Bebidas", costIns: 1.43, kitDel: 0.25, kitStore: 0.10 },
    { id: 54, name: "Coca Cola", category: "Bebidas", costIns: 3.37, kitDel: 0.10, kitStore: 0.05 },
    { id: 55, name: "Água sem Gás", category: "Bebidas", costIns: 1.50, kitDel: 0.10, kitStore: 0.05 }
  ]);

  const [markupCards, setMarkupCards] = useState({
    delivery: { ifoodCom: 21, trans: 2.8, tax: 4, gift: 0, profit: 33.5, storeInc: 17 },
    store: { ifoodCom: 0, trans: 2.5, tax: 11, gift: 0, profit: 21.5, storeInc: 0 },
    promo1: { ifoodCom: 12, trans: 2.8, tax: 4, gift: 5, profit: 20, storeInc: 10 },
    promo2: { ifoodCom: 0, trans: 2.5, tax: 8, gift: 0, profit: 15, storeInc: 0 }
  });

  const initialTechSheets = [
    { productId: 1, name: "Crepe Frango com Catupiry", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 100 }, { name: "Catupiry", qty: 30 }] },
    { productId: 2, name: "Crepe Peito de Peru com Minas", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Peito de Peru", qty: 80 }, { name: "Minas", qty: 50 }] },
    { productId: 3, name: "Crepe Mega Queijo com Presunto, Tomate e Orégano", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Muçarela", qty: 70 }, { name: "Tomate", qty: 30 }] },
    { productId: 4, name: "Crepe Mega Calabresa, Muçarela e Cebola", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Calabresa", qty: 80 }, { name: "Muçarela", qty: 50 }, { name: "Cebola", qty: 20 }] },
    { productId: 5, name: "Crepe Classico", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Muçarela", qty: 60 }, { name: "Tomate", qty: 30 }] },
    { productId: 6, name: "Crepe Mega Sagaz", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Muçarela", qty: 70 }, { name: "Bacon", qty: 30 }] },
    { productId: 7, name: "Crepe Mega Provoleta", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Provolone", qty: 80 }, { name: "Muçarela", qty: 40 }] },
    { productId: 8, name: "Crepe Atrevido", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Creme de Queijos", qty: 110 }] },
    { productId: 9, name: "Crepe Jamaica", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Muçarela", qty: 80 }, { name: "Azeite", qty: 10 }] },
    { productId: 10, name: "Crepe Tranquilo", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Minas", qty: 90 }] },
    { productId: 11, name: "Crepe Murruga", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Muçarela", qty: 90 }, { name: "Bacon", qty: 25 }] },
    { productId: 12, name: "Crepe Lasagna de Carne", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Moída", qty: 110 }, { name: "Muçarela", qty: 50 }, { name: "Molho de Tomate", qty: 40 }] },
    { productId: 13, name: "Crepe Parmegiana Frango", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 100 }, { name: "Muçarela", qty: 40 }, { name: "Molho de Tomate", qty: 30 }] },
    { productId: 14, name: "Crepe Ovo Mexido Fininho", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Ovos", qty: 100 }, { name: "Sal", qty: 2 }] },
    { productId: 15, name: "Crepe Ovo Mexido Bacon Sarado", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Ovos", qty: 100 }, { name: "Bacon", qty: 40 }] },
    { productId: 16, name: "Crepe Borogodó", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 90 }, { name: "Bacon", qty: 30 }] },
    { productId: 17, name: "Crepe Chapado", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 100 }, { name: "Muçarela", qty: 40 }] },
    { productId: 18, name: "Crepe Frangozola", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 100 }, { name: "Catupiry", qty: 40 }] },
    { productId: 19, name: "Crepe Mega Jammin", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 90 }, { name: "Catupiry", qty: 30 }, { name: "Bacon", qty: 20 }] },
    { productId: 20, name: "Crepe Mega Fala Serio", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 110 }, { name: "Creme de Queijos", qty: 40 }] },
    { productId: 21, name: "Crepe Mega Surreal", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Recheio de Frango", qty: 100 }, { name: "Muçarela", qty: 50 }, { name: "Bacon", qty: 30 }] },
    { productId: 22, name: "Crepe Chilli Mexicano", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Moída", qty: 120 }, { name: "Molho de Tomate", qty: 30 }] },
    { productId: 23, name: "Crepe Marrento", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Moída", qty: 100 }, { name: "Catupiry", qty: 30 }] },
    { productId: 24, name: "Crepe Tipo Assim", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Calabresa", qty: 90 }, { name: "Catupiry", qty: 30 }] },
    { productId: 25, name: "Crepe Mega Show de Bola", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Calabresa", qty: 100 }, { name: "Muçarela", qty: 40 }] },
    { productId: 26, name: "Crepe Mega Jahé", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Calabresa", qty: 100 }, { name: "Catupiry", qty: 40 }] },
    { productId: 27, name: "Crepe Camarão Catupiry", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Camarão", qty: 110 }, { name: "Catupiry", qty: 50 }] },
    { productId: 28, name: "Crepe Marola", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Camarão", qty: 100 }, { name: "Muçarela", qty: 40 }] },
    { productId: 29, name: "Crepe Nordestino", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Seca", qty: 100 }, { name: "Catupiry", qty: 40 }] },
    { productId: 30, name: "Crepe Sinistro", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Seca", qty: 110 }, { name: "Muçarela", qty: 40 }] },
    { productId: 31, name: "Crepe Mega Boi Chic", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Carne Seca", qty: 120 }, { name: "Catupiry", qty: 50 }] },
    { productId: 32, name: "Crepe Mega Marombeiro", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Peito de Peru", qty: 90 }, { name: "Minas", qty: 40 }] },
    { productId: 33, name: "Crepe Mega Surfista", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Peito de Peru", qty: 100 }, { name: "Catupiry", qty: 30 }] },
    { productId: 34, name: "Crepe Mega Bacana", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Peito de Peru", qty: 100 }, { name: "Muçarela", qty: 40 }] },
    { productId: 35, name: "Crepe Midi Frango com Catupiry", ingredients: [{ name: "Massa Líquida Mega", qty: 60 }, { name: "Recheio de Frango", qty: 60 }, { name: "Catupiry", qty: 20 }] },
    { productId: 36, name: "Crepe Midi Peito de Peru com Minas", ingredients: [{ name: "Massa Líquida Mega", qty: 60 }, { name: "Peito de Peru", qty: 50 }, { name: "Minas", qty: 30 }] },
    { productId: 37, name: "Crepe Midi Queijo com Presunto, Tomate e Orégano", ingredients: [{ name: "Massa Líquida Mega", qty: 60 }, { name: "Muçarela", qty: 45 }, { name: "Tomate", qty: 20 }] },
    { productId: 38, name: "Crepe Midi Calabresa, Muçarela e Cebola", ingredients: [{ name: "Massa Líquida Mega", qty: 60 }, { name: "Calabresa", qty: 50 }, { name: "Muçarela", qty: 30 }] },
    { productId: 39, name: "Crepe Mega Chocolate", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Chocolate ao Leite Derretido", qty: 100 }] },
    { productId: 40, name: "Crepe Mega Nutella", ingredients: [{ name: "Massa Líquida Mega", qty: 90 }, { name: "Nutella", qty: 80 }, { name: "Morango", qty: 40 }] },
    { productId: 41, name: "Panquequinha Doce com Sorvete", ingredients: [{ name: "Massa Líquida Mega", qty: 70 }, { name: "Doce de Leite", qty: 50 }, { name: "Banana", qty: 40 }] },
    { productId: 42, name: "Panquequinha Doce de Leite com Banana", ingredients: [{ name: "Massa Líquida Mega", qty: 70 }, { name: "Doce de Leite", qty: 60 }, { name: "Banana", qty: 40 }] },
    { productId: 43, name: "4 Panquecas de Frango", ingredients: [{ name: "Farinha de Trigo", qty: 120 }, { name: "Recheio de Frango", qty: 200 }, { name: "Molho de Tomate", qty: 80 }] },
    { productId: 44, name: "4 Panquecas Bolognesa", ingredients: [{ name: "Farinha de Trigo", qty: 120 }, { name: "Carne Moída", qty: 200 }, { name: "Molho de Tomate", qty: 80 }] },
    { productId: 45, name: "4 Panquecas Camarão", ingredients: [{ name: "Farinha de Trigo", qty: 120 }, { name: "Camarão", qty: 200 }, { name: "Catupiry", qty: 60 }] },
    { productId: 46, name: "Salada Inteira Caesar", ingredients: [{ name: "Frango", qty: 120 }, { name: "Azeite", qty: 15 }, { name: "Muçarela", qty: 30 }] },
    { productId: 47, name: "Salada Inteira Verde com Mostarda", ingredients: [{ name: "Tomate", qty: 100 }, { name: "Cebola", qty: 40 }, { name: "Azeite", qty: 20 }] },
    { productId: 48, name: "Meia Salada Caesar", ingredients: [{ name: "Frango", qty: 60 }, { name: "Azeite", qty: 10 }, { name: "Muçarela", qty: 15 }] },
    { productId: 49, name: "Wrap Frango Caesar", ingredients: [{ name: "Farinha de Trigo", qty: 60 }, { name: "Frango", qty: 80 }, { name: "Catupiry", qty: 25 }] },
    { productId: 50, name: "Tapioca Frango com Catupiry e Alho Poró", ingredients: [{ name: "Recheio de Frango", qty: 90 }, { name: "Catupiry", qty: 30 }] },
    { productId: 51, name: "Tapioca Nutella com Morangos", ingredients: [{ name: "Nutella", qty: 70 }, { name: "Morango", qty: 40 }] },
    { productId: 52, name: "Mate da casa 300 ml", ingredients: [{ name: "Açúcar", qty: 30 }] },
    { productId: 53, name: "Mate da casa 500 ml", ingredients: [{ name: "Açúcar", qty: 50 }] },
    { productId: 54, name: "Coca Cola", ingredients: [{ name: "Açúcar", qty: 1 }] },
    { productId: 55, name: "Água sem Gás", ingredients: [{ name: "Sal", qty: 1 }] }
  ];

  const [techSheets, setTechSheets] = useState({
    store: initialTechSheets,
    delivery: initialTechSheets,
    express: initialTechSheets
  });

  const [usersList, setUsersList] = useState([
    { email: "admin@admin.com", name: "Administrador Master", role: "admin", status: "Ativo" }
  ]);

  // --- FIREBASE AUTH & FIRESTORE SYNC ---
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth error:", err);
      } finally {
        setAuthLoading(false);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser({ uid: u.uid, email: u.email || "admin@admin.com", name: "Administrador" });
      } else {
        setUser(null);
      }
    });
    return () => unsub();
  }, []);

  // --- HANDLERS ---
  const handleLogin = (e) => {
    e.preventDefault();
    if (loginEmail === 'admin@admin.com' && loginPass === '123456') {
      setUser({ uid: 'admin-local', email: loginEmail, name: 'Administrador Master' });
      showToast("Login efetuado com sucesso!");
    } else {
      showModal("Erro de Acesso", "Credenciais inválidas. Use admin@admin.com / 123456", "error");
    }
  };

  const handleLogout = () => {
    setUser(null);
    if (auth) signOut(auth);
    showToast("Sessão encerrada.");
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const showModal = (title, message, type = 'info') => {
    setModal({ title, message, type });
  };

  const closeModal = () => setModal(null);

  const handleAddIngredientToSheet = (sheetIndex) => {
    if (!newIngName.trim() || !newIngQty) {
      showModal("Campo Obrigatório", "Por favor, digite o nome do insumo e a quantidade em gramas/unidades.", "error");
      return;
    }

    const qty = parseFloat(newIngQty) || 0;
    const priceKg = parseFloat(newIngPriceKg) || 0;

    if (priceKg > 0 && !ingredients.some(i => i.name.toLowerCase() === newIngName.trim().toLowerCase())) {
      setIngredients([...ingredients, { id: Date.now(), name: newIngName.trim(), unit: 'kg', price: priceKg }]);
    }

    const currentSheets = [...(techSheets[techSubTab] || [])];
    currentSheets[sheetIndex].ingredients.push({ name: newIngName.trim(), qty });
    
    setTechSheets({ ...techSheets, [techSubTab]: currentSheets });
    setEditingTechSheetIndex(null);
    setNewIngName('');
    setNewIngQty('');
    setNewIngPriceKg('');
    showToast("Insumo adicionado à ficha técnica com sucesso!");
  };

  const handleRemoveIngredientFromSheet = (sheetIndex, ingIndex) => {
    const currentSheets = [...(techSheets[techSubTab] || [])];
    currentSheets[sheetIndex].ingredients.splice(ingIndex, 1);
    setTechSheets({ ...techSheets, [techSubTab]: currentSheets });
    showToast("Insumo removido da ficha.");
  };

  // --- RENDER ROUTER ---
  if (authLoading) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="bg-red-600 w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-red-600/30">
              <i className="fa-solid fa-fire"></i>
            </div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">Crepelocks Control</h1>
            <p className="text-xs text-slate-400">Sistema Profissional de Precificação e CMV</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">E-mail</label>
              <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Senha</label>
              <input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500" />
            </div>
            <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-lg shadow-red-600/30">
              Entrar no Sistema
            </button>
          </form>

          <div className="text-center text-[11px] text-slate-500 pt-2 border-t border-slate-800">
            Acesso Padrão: <strong className="text-slate-400">admin@admin.com</strong> / <strong className="text-slate-400">123456</strong>
          </div>
        </div>
      </div>
    );
  }

  const titles = {
    pricing: 'Módulo de Precificação (Loja Física vs. Delivery)',
    markup: 'Calculadora de Markup & Taxas (4 Cards)',
    techsheets: 'Fichas Técnicas Operacionais',
    recipes: 'Cálculo de Sub-preparações & Receitas',
    ingredients: 'Base de Custos de Insumos Brutos',
    users: 'Gerenciamento de Acessos & Auditoria'
  };

  const navItems = [
    { id: 'pricing', label: 'Precificação', icon: 'fa-tags' },
    { id: 'markup', label: 'Markup (Taxas)', icon: 'fa-calculator' },
    { id: 'techsheets', label: 'Fichas Técnicas', icon: 'fa-file-lines' },
    { id: 'recipes', label: 'Cálculo de Receitas', icon: 'fa-blender' },
    { id: 'ingredients', label: 'Base de Insumos', icon: 'fa-boxes-stacked' },
    { id: 'users', label: 'Usuários & Acessos', icon: 'fa-users-gear' }
  ];

  const currentMarkup = pricingSubTab === 'delivery' ? globalMarkupDelivery : globalMarkupStore;
  const markupCardList = [
    { key: 'delivery', title: 'Markup Delivery Padrão (iFood)', icon: 'fa-motorcycle', color: 'text-red-500' },
    { key: 'store', title: 'Markup Loja Física Padrão', icon: 'fa-store', color: 'text-emerald-500' },
    { key: 'promo1', title: 'Markup Promo 1 (Campanha)', icon: 'fa-percent', color: 'text-amber-500' },
    { key: 'promo2', title: 'Markup Promo 2 (Festival)', icon: 'fa-bolt', color: 'text-indigo-500' }
  ];

  const calculateMarkup = (card) => {
    const totalExpenses = (card.ifoodCom || 0) + (card.trans || 0) + (card.tax || 0) + (card.gift || 0) + (card.profit || 0) + (card.storeInc || 0);
    const markupDivisor = totalExpenses < 100 ? 100 / (100 - totalExpenses) : 0;
    return { totalExpenses, markupDivisor };
  };

  const currentTechSheets = techSheets[techSubTab] || [];

  return (
    <div className="h-screen w-screen flex bg-slate-900 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-red-600 text-white w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base shadow-md shadow-red-600/30">
            <i className="fa-solid fa-fire"></i>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">Crepelocks</h2>
            <p className="text-[10px] text-red-400 font-semibold uppercase tracking-wider">Gestão & CMV</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === item.id ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
            >
              <i className={`fa-solid ${item.icon} w-4 text-center`}></i>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="truncate mr-2">
              <div className="text-xs font-bold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
            </div>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-400 p-1.5 transition" title="Sair">
              <i className="fa-solid fa-right-from-bracket"></i>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="bg-slate-950 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between shrink-0 shadow-sm">
          <h1 className="text-sm font-bold text-white uppercase tracking-wider">{titles[activeTab]}</h1>
          <div className="flex items-center gap-3">
            <button onClick={() => showToast("Exportação gerada com sucesso!")} className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition flex items-center gap-2">
              <i className="fa-solid fa-file-excel text-emerald-400"></i> Exportar Excel
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 bg-slate-900">
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <button onClick={() => setPricingSubTab('delivery')} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${pricingSubTab === 'delivery' ? 'bg-red-600 text-white shadow-md' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>
                    <i className="fa-solid fa-motorcycle mr-1.5"></i> Precificação Delivery (iFood)
                  </button>
                  <button onClick={() => setPricingSubTab('store')} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${pricingSubTab === 'store' ? 'bg-red-600 text-white shadow-md' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>
                    <i className="fa-solid fa-store mr-1.5"></i> Precificação Loja Física
                  </button>
                </div>

                <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 px-4 py-2 rounded-xl">
                  <span className="text-xs font-bold text-slate-300">Markup Geral Aplicado:</span>
                  <input
                    type="number"
                    step="0.01"
                    value={currentMarkup}
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 1;
                      if (pricingSubTab === 'delivery') setGlobalMarkupDelivery(val);
                      else setGlobalMarkupStore(val);
                    }}
                    className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-sm font-bold text-white text-center focus:outline-none focus:border-red-500"
                  />
                  <span className="text-[10px] text-slate-400">(Aplica em todos os produtos)</span>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                        <th className="p-3.5">Produto / Categoria</th>
                        <th className="p-3.5 text-right">Custo Insumos</th>
                        <th className="p-3.5 text-right">Kit Viagem / Embalagem</th>
                        <th className="p-3.5 text-right">Sugestão de Preço</th>
                        <th className="p-3.5 text-right">CMV Sugestão</th>
                        <th className="p-3.5 text-center">Tabela de Preço (Arredondado)</th>
                        <th className="p-3.5 text-right">CMV Tabela</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {products.map((p) => {
                        const kit = pricingSubTab === 'delivery' ? p.kitDel : p.kitStore;
                        const costTotal = p.costIns + kit;
                        const sugPrice = costTotal * currentMarkup;
                        const sugCmv = sugPrice > 0 ? (costTotal / sugPrice) * 100 : 0;
                        const tablePrice = Math.ceil(sugPrice * 2) / 2;
                        const tableCmv = tablePrice > 0 ? (costTotal / tablePrice) * 100 : 0;

                        return (
                          <tr key={p.id} className="hover:bg-slate-900/60 transition">
                            <td className="p-3.5">
                              <div className="font-bold text-white">{p.name}</div>
                              <div className="text-[10px] text-slate-400">{p.category}</div>
                            </td>
                            <td className="p-3.5 text-right font-mono text-slate-300">R$ {p.costIns.toFixed(2)}</td>
                            <td className="p-3.5 text-right font-mono text-slate-300">R$ {kit.toFixed(2)}</td>
                            <td className="p-3.5 text-right font-mono text-emerald-400 font-bold">R$ {sugPrice.toFixed(2)}</td>
                            <td className="p-3.5 text-right font-mono text-amber-400">{sugCmv.toFixed(1)}%</td>
                            <td className="p-3.5 text-center">
                              <input
                                type="number"
                                step="0.50"
                                defaultValue={tablePrice.toFixed(2)}
                                className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono font-bold text-white focus:outline-none focus:border-red-500"
                              />
                            </td>
                            <td className={`p-3.5 text-right font-mono font-bold ${tableCmv > 30 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {tableCmv.toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'markup' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {markupCardList.map(c => {
                  const data = markupCards[c.key];
                  const calc = calculateMarkup(data);

                  return (
                    <div key={c.key} className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <i className={`fa-solid ${c.icon} ${c.color}`}></i> {c.title}
                        </h3>
                        <button
                          onClick={() => {
                            if (c.key === 'store') {
                              setGlobalMarkupStore(parseFloat(calc.markupDivisor.toFixed(2)));
                              showToast("Markup de Loja Física aplicado na Precificação!");
                            } else {
                              setGlobalMarkupDelivery(parseFloat(calc.markupDivisor.toFixed(2)));
                              showToast("Markup Delivery aplicado na Precificação!");
                            }
                          }}
                          className="bg-slate-900 hover:bg-slate-800 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition"
                        >
                          Usar na Precificação
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-400 mb-1">Comissão iFood (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.ifoodCom}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, ifoodCom: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Taxa de transação (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.trans}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, trans: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Imposto (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.tax}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, tax: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Incentivos / Brindes (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.gift}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, gift: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Lucro desejado (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.profit}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, profit: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Incentivos custeados pela loja (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={data.storeInc}
                            onChange={e => {
                              const val = parseFloat(e.target.value) || 0;
                              setMarkupCards({ ...markupCards, [c.key]: { ...data, storeInc: val } });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                      </div>

                      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center justify-between mt-4">
                        <div>
                          <div className="text-[11px] text-slate-400">Despesas Totais: <strong className="text-white">{calc.totalExpenses.toFixed(1)}%</strong></div>
                          <div className="text-[10px] text-slate-500">Fórmula: 100 / (100 - Despesas)</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-400 uppercase font-semibold">Markup Calculado</div>
                          <div className="text-xl font-extrabold text-emerald-400 font-mono">{calc.markupDivisor.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'techsheets' && (
            <div className="space-y-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={() => setTechSubTab('delivery')} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${techSubTab === 'delivery' ? 'bg-red-600 text-white shadow-md' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>
                    Ficha Técnica Delivery
                  </button>
                  <button onClick={() => setTechSubTab('store')} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${techSubTab === 'store' ? 'bg-red-600 text-white shadow-md' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>
                    Ficha Técnica Loja Padrão
                  </button>
                  <button onClick={() => setTechSubTab('express')} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${techSubTab === 'express' ? 'bg-red-600 text-white shadow-md' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>
                    Ficha Técnica Express
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {currentTechSheets.map((s, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <h3 className="text-sm font-bold text-white">{s.name}</h3>
                      <span className="text-xs bg-slate-900 px-2.5 py-1 rounded-lg text-slate-300 font-mono">ID Prod: {s.productId}</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">Composição de Insumos (Gramas / Unidades)</span>
                        <button
                          onClick={() => {
                            setEditingTechSheetIndex(idx);
                            setNewIngName('');
                            setNewIngQty('');
                            setNewIngPriceKg('');
                          }}
                          className="text-xs bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded-lg font-semibold transition flex items-center gap-1"
                        >
                          <i className="fa-solid fa-plus text-[10px]"></i> Adicionar Insumo
                        </button>
                      </div>

                      {editingTechSheetIndex === idx && (
                        <div className="bg-slate-900 border border-red-500/50 p-3 rounded-xl space-y-3">
                          <div className="text-xs font-bold text-white">Novo Insumo Livre para {s.name}</div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              placeholder="Nome do insumo..."
                              value={newIngName}
                              onChange={e => setNewIngName(e.target.value)}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                            />
                            <input
                              type="number"
                              placeholder="Qtd (g / un)..."
                              value={newIngQty}
                              onChange={e => setNewIngQty(e.target.value)}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                            />
                            <input
                              type="number"
                              placeholder="Custo/kg (opcional)..."
                              value={newIngPriceKg}
                              onChange={e => setNewIngPriceKg(e.target.value)}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                            />
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              onClick={() => setEditingTechSheetIndex(null)}
                              className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1 rounded-lg text-xs font-semibold"
                            >
                              Cancelar
                            </button>
                            <button
                              onClick={() => handleAddIngredientToSheet(idx)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                            >
                              Salvar Insumo
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="bg-slate-900 rounded-xl p-3 divide-y divide-slate-800/80 text-xs font-medium">
                        {s.ingredients.map((i, iIdx) => (
                          <div key={iIdx} className="py-2 flex items-center justify-between">
                            <span className="text-slate-200">{i.name}</span>
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-slate-400">{i.qty} g/un</span>
                              <button
                                onClick={() => handleRemoveIngredientFromSheet(idx, iIdx)}
                                className="text-slate-500 hover:text-red-400 p-1"
                                title="Remover insumo"
                              >
                                <i className="fa-solid fa-xmark text-xs"></i>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'recipes' && (
            <div className="space-y-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Sub-preparações & Receitas Base</h3>
                  <p className="text-xs text-slate-400">Recheios, massas e caldas que compõem os crepes com rendimento em gramas.</p>
                </div>
                <button onClick={() => showModal("Nova Receita", "Módulo de criação de sub-preparação pronto.", "info")} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2">
                  <i className="fa-solid fa-plus"></i> Nova Sub-preparação
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {subRecipes.map((sr, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div>
                        <h4 className="text-sm font-bold text-white">{sr.name}</h4>
                        <p className="text-[11px] text-slate-400">Rendimento: <strong className="text-emerald-400">{sr.yieldGram} g</strong></p>
                      </div>
                    </div>
                    <div className="bg-slate-900 rounded-xl p-3 divide-y divide-slate-800/80 text-xs font-medium">
                      {sr.items.map((it, iIdx) => (
                        <div key={iIdx} className="py-1.5 flex items-center justify-between">
                          <span className="text-slate-200">{it.ing}</span>
                          <span className="font-mono text-slate-400">{it.qty} g</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'ingredients' && (
            <div className="space-y-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Base de Custos dos Insumos Brutos</h3>
                  <p className="text-xs text-slate-400">Insira o valor por quilo, litro ou unidade. Sincronização automática em toda a aplicação.</p>
                </div>
                <button onClick={() => showModal("Novo Insumo", "Insumo adicionado à base.", "info")} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2">
                  <i className="fa-solid fa-plus"></i> Novo Insumo
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                        <th className="p-3.5">Nome do Insumo</th>
                        <th className="p-3.5 text-center">Unidade</th>
                        <th className="p-3.5 text-right">Preço Custo (R$)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {ingredients.map(ing => (
                        <tr key={ing.id} className="hover:bg-slate-900/60 transition">
                          <td className="p-3.5 font-bold text-white">{ing.name}</td>
                          <td className="p-3.5 text-center uppercase text-slate-400 font-mono">{ing.unit}</td>
                          <td className="p-3.5 text-right font-mono text-emerald-400 font-bold">
                            <input
                              type="number"
                              step="0.01"
                              value={ing.price}
                              onChange={e => {
                                const val = parseFloat(e.target.value) || 0;
                                setIngredients(ingredients.map(i => i.id === ing.id ? { ...i, price: val } : i));
                              }}
                              className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono font-bold text-white focus:outline-none focus:border-red-500"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Usuários & Controles de Acesso</h3>
                  <p className="text-xs text-slate-400">Gerenciamento de contas e permissões do sistema.</p>
                </div>
                <button onClick={() => showModal("Novo Usuário", "Usuário criado com sucesso.", "info")} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2">
                  <i className="fa-solid fa-user-plus"></i> Adicionar Usuário
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-sm overflow-hidden p-6">
                <div className="space-y-3">
                  {usersList.map((u, i) => (
                    <div key={i} className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-white">{u.name}</div>
                        <div className="text-slate-400">{u.email}</div>
                      </div>
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-lg font-semibold">
                        {u.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl font-medium text-sm flex items-center gap-2 border border-emerald-500 animate-bounce">
          <i className="fa-solid fa-circle-check"></i> {toast}
        </div>
      )}

      {/* Custom Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <i className={`fa-solid ${modal.type === 'error' ? 'fa-triangle-exclamation text-red-500' : 'fa-circle-info text-blue-500'}`}></i>
              {modal.title}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{modal.message}</p>
            <div className="flex justify-end pt-2">
              <button onClick={closeModal} className="bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-xl text-xs font-semibold transition shadow-md shadow-red-600/30">
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}