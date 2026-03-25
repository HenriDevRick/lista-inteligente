import React, { useState, useMemo, useCallback, useEffect, memo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView,
  KeyboardAvoidingView, Platform, StatusBar, Alert, SectionList, ScrollView, Share,
  ActivityIndicator, Keyboard, useColorScheme, Dimensions, Image, Modal, FlatList
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

/**
 * CONFIGURAÇÕES E CONSTANTES
 */
const STORAGE_KEYS = {
  MONTHLY: '@shopping_monthly_v14',
  MARKET:  '@shopping_market_v14',
  BUDGET:  '@shopping_budget_v14',
};

const CATEGORIES = ['Alimentos', 'Higiene', 'Limpeza', 'Frios/Carnes', 'Bebidas', 'Outros'];

// Feature 1 – Unidades de Medida
const UNITS = ['un', 'kg', 'g', 'l', 'ml', 'dz', 'pct'];

// Feature 5 – Localização de Preços
const STORES = ['Não definido', 'Mercado A', 'Mercado B', 'Mercado C', 'Atacado'];

/** Helper: label do mês atual para histórico de preços */
const getCurrentMonthLabel = () => {
  const d = new Date();
  const short = d.toLocaleString('pt-BR', { month: 'short' });
  return `${short.charAt(0).toUpperCase() + short.slice(1)}/${String(d.getFullYear()).slice(2)}`;
};

/** Feature 4 – checa se a data (DD/MM/AAAA) vence em até `days` dias */
const getDaysToExpiry = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split('/');
  if (parts.length !== 3) return null;
  const exp = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
  if (isNaN(exp)) return null;
  return Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
};

/** Adiciona campos novos a itens antigos que não os possuam */
const migrateItem = (i) => ({
  unit:        i.unit        ?? 'un',
  priceHistory: i.priceHistory ?? [],
  expiryDate:  i.expiryDate  ?? null,
  store:       i.store       ?? '',
  photo:       i.photo       ?? null,
  ...i,
});

const migrateSections = (sections) =>
  sections.map(s => ({ ...s, data: s.data.map(migrateItem) }));

/**
 * DADOS INICIAIS
 */
const INITIAL_MONTHLY = [
  {
    title: 'Alimentos',
    data: [
      { id: 'a1',  name: 'Arroz',              quantity: 1,  price: 0, lastMonthPrice: 24.50, checked: false },
      { id: 'a2',  name: 'Feijão',             quantity: 2,  price: 0, lastMonthPrice:  7.90, checked: false },
      { id: 'a3',  name: 'Óleo',               quantity: 2,  price: 0, lastMonthPrice:  5.40, checked: false },
      { id: 'a4',  name: 'Açúcar',             quantity: 1,  price: 0, lastMonthPrice:  3.80, checked: false },
      { id: 'a5',  name: 'Sal',                quantity: 1,  price: 0, lastMonthPrice:  1.20, checked: false },
      { id: 'a6',  name: 'Macarrão',           quantity: 3,  price: 0, lastMonthPrice:  3.50, checked: false },
      { id: 'a7',  name: 'Molho de Tomate',    quantity: 4,  price: 0, lastMonthPrice:  2.20, checked: false },
      { id: 'a8',  name: 'Shoyu',              quantity: 2,  price: 0, lastMonthPrice: 14.90, checked: false },
      { id: 'a9',  name: 'Leite Integral',     quantity: 12, price: 0, lastMonthPrice:  4.50, checked: false },
      { id: 'a10', name: 'Pão de Forma',       quantity: 2,  price: 0, lastMonthPrice:  6.80, checked: false },
      { id: 'a11', name: 'Manteiga',           quantity: 1,  price: 0, lastMonthPrice:  9.90, checked: false },
      { id: 'a12', name: 'Pipoca',             quantity: 1,  price: 0, lastMonthPrice: 12.00, checked: false },
      { id: 'a13', name: 'Tapioca',            quantity: 1,  price: 0, lastMonthPrice: 18.50, checked: false },
      { id: 'a14', name: 'Chá',                quantity: 2,  price: 0, lastMonthPrice: 15.90, checked: false },
      { id: 'a15', name: 'Farinha de Trigo',   quantity: 1,  price: 0, lastMonthPrice:  4.50, checked: false },
      { id: 'a16', name: 'Biscoito Recheado',  quantity: 3,  price: 0, lastMonthPrice:  2.50, checked: false },
      { id: 'a17', name: 'Maionese',           quantity: 1,  price: 0, lastMonthPrice:  8.90, checked: false },
      { id: 'a18', name: 'Milho de Pipoca',    quantity: 1,  price: 0, lastMonthPrice:  5.20, checked: false },
    ],
  },
  {
    title: 'Frios/Carnes',
    data: [
      { id: 'c1', name: 'Linguiça',        quantity: 1, price: 0, lastMonthPrice: 18.90, checked: false },
      { id: 'c2', name: 'Peito de Frango', quantity: 2, price: 0, lastMonthPrice: 19.90, checked: false },
      { id: 'c3', name: 'Carne Moída',     quantity: 1, price: 0, lastMonthPrice: 28.50, checked: false },
      { id: 'c4', name: 'Presunto',        quantity: 1, price: 0, lastMonthPrice:  7.50, checked: false },
      { id: 'c5', name: 'Queijo Muçarela', quantity: 1, price: 0, lastMonthPrice: 12.90, checked: false },
      { id: 'c6', name: 'Coxa de Frango',  quantity: 1, price: 0, lastMonthPrice:  6.50, checked: false },
    ],
  },
  {
    title: 'Higiene',
    data: [
      { id: 'h1',  name: 'Papel Higiênico',       quantity: 1, price: 0, lastMonthPrice: 15.90, checked: false },
      { id: 'h2',  name: 'Creme Dental',          quantity: 3, price: 0, lastMonthPrice:  4.20, checked: false },
      { id: 'h3',  name: 'Sabonete',              quantity: 6, price: 0, lastMonthPrice:  2.10, checked: false },
      { id: 'h4',  name: 'Shampoo',               quantity: 1, price: 0, lastMonthPrice: 18.90, checked: false },
      { id: 'h5',  name: 'Condicionador',         quantity: 4, price: 0, lastMonthPrice: 45.00, checked: false },
      { id: 'h6',  name: 'Lenços Umedecidos',     quantity: 5, price: 0, lastMonthPrice:  9.90, checked: false },
      { id: 'h7',  name: 'Desodorante',           quantity: 1, price: 0, lastMonthPrice: 14.50, checked: false },
      { id: 'h8',  name: 'Absorvente Feminino',   quantity: 2, price: 0, lastMonthPrice:  8.50, checked: false },
      { id: 'h9',  name: 'Fio Dental',            quantity: 1, price: 0, lastMonthPrice:  9.90, checked: false },
      { id: 'h10', name: 'Algodão',              quantity: 1, price: 0, lastMonthPrice:  4.50, checked: false },
    ],
  },
  {
    title: 'Limpeza',
    data: [
      { id: 'l1', name: 'Sabão em Pó',        quantity: 1, price: 0, lastMonthPrice: 22.90, checked: false },
      { id: 'l2', name: 'Detergente',         quantity: 5, price: 0, lastMonthPrice:  2.30, checked: false },
      { id: 'l3', name: 'Desinfetante',       quantity: 2, price: 0, lastMonthPrice:  6.90, checked: false },
      { id: 'l4', name: 'Água Sanitária',     quantity: 2, price: 0, lastMonthPrice:  4.50, checked: false },
      { id: 'l5', name: 'Amaciante',          quantity: 1, price: 0, lastMonthPrice: 15.90, checked: false },
      { id: 'l6', name: 'Esponja de Pratos',  quantity: 1, price: 0, lastMonthPrice:  4.50, checked: false },
      { id: 'l7', name: 'Saco de Lixo',       quantity: 2, price: 0, lastMonthPrice:  6.90, checked: false },
      { id: 'l8', name: 'Palha de Aço',       quantity: 1, price: 0, lastMonthPrice:  2.50, checked: false },
      { id: 'l9', name: 'Papel Toalha',       quantity: 2, price: 0, lastMonthPrice:  5.90, checked: false },
    ],
  },
  {
    title: 'Bebidas',
    data: [
      { id: 'b1', name: 'Água Mineral',      quantity: 2, price: 0, lastMonthPrice:  9.50, checked: false },
      { id: 'b2', name: 'Suco de Uva',    quantity: 2, price: 0, lastMonthPrice: 12.90, checked: false },
      { id: 'b3', name: 'Refrigerante',   quantity: 2, price: 0, lastMonthPrice:  8.50, checked: false },
    ],
  },
];

const INITIAL_MARKET = [
  {
    title: 'Frutas e Legumes',
    data: [
      { id: 'f1',  name: 'Banana',   quantity: 1, price: 0, checked: false },
      { id: 'f2',  name: 'Maçã',     quantity: 1, price: 0, checked: false },
      { id: 'f3',  name: 'Laranja',  quantity: 2, price: 0, checked: false },
      { id: 'f4',  name: 'Batata',   quantity: 2, price: 0, checked: false },
      { id: 'f5',  name: 'Cebola',   quantity: 1, price: 0, checked: false },
      { id: 'f6',  name: 'Alho',     quantity: 1, price: 0, checked: false },
      { id: 'f7',  name: 'Tomate',   quantity: 1, price: 0, checked: false },
      { id: 'f8',  name: 'Cenoura',  quantity: 1, price: 0, checked: false },
      { id: 'f9',  name: 'Alface',   quantity: 1, price: 0, checked: false },
      { id: 'f10', name: 'Brócolis', quantity: 1, price: 0, checked: false },
      { id: 'f11', name: 'Pimentão', quantity: 1, price: 0, checked: false },
      { id: 'f12', name: 'Limão',    quantity: 1, price: 0, checked: false },
      { id: 'f13', name: 'Ovos',     quantity: 1, price: 0, checked: false },
    ],
  },
];

/* ─────────────────────────────────────────────────────────────
   Feature 3 – Gráfico de Histórico de Preços (modal)
───────────────────────────────────────────────────────────── */
const PriceHistoryModal = ({ visible, item, onClose, isDark }) => {
  if (!item) return null;

  const history     = item.priceHistory || [];
  const allPrices   = [...history.map(h => h.price), item.price || 0].filter(p => p > 0);
  const maxPrice    = allPrices.length ? Math.max(...allPrices) : 1;
  const minPrice    = allPrices.length ? Math.min(...allPrices) : 0;
  const chartHeight = 100;

  const points = [
    ...history,
    ...(item.price > 0 ? [{ month: 'Atual', price: item.price }] : []),
  ].filter(h => h.price > 0);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={[styles.modalContent, isDark && styles.itemCardDark]}>
          <Text style={[styles.modalTitle, isDark && styles.textDark]}>📈 {item.name}</Text>
          <Text style={{ color: '#9E9E9E', marginBottom: 20, fontSize: 13 }}>
            Histórico de Preços – toque em "Fechar Mês" para registrar
          </Text>

          {points.length < 2 ? (
            <View style={{ alignItems: 'center', paddingVertical: 30 }}>
              <Ionicons name="bar-chart-outline" size={48} color="#BDBDBD" />
              <Text style={{ color: '#9E9E9E', marginTop: 12, textAlign: 'center' }}>
                Sem histórico suficiente ainda.{'\n'}Registre pelo menos 2 meses para ver o gráfico.
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ paddingHorizontal: 8 }}>
                {/* Linha de referência */}
                <View style={{ position: 'relative', height: chartHeight + 30, minWidth: points.length * 60 }}>
                  {points.map((h, idx) => {
                    const barH = Math.max(10, ((h.price - minPrice) / (maxPrice - minPrice || 1)) * chartHeight);
                    const isLast = idx === points.length - 1;
                    const prev   = idx > 0 ? points[idx - 1].price : h.price;
                    const color  = isLast ? '#2196F3' : h.price > prev ? '#FF5252' : h.price < prev ? '#4CAF50' : '#90CAF9';

                    return (
                      <View key={idx} style={{ position: 'absolute', bottom: 20, left: idx * 60, alignItems: 'center', width: 56 }}>
                        <Text style={{ fontSize: 10, color, fontWeight: 'bold', marginBottom: 4 }}>
                          R${h.price.toFixed(2)}
                        </Text>
                        <View style={{ width: 36, height: barH, backgroundColor: color, borderRadius: 6, opacity: isLast ? 1 : 0.75 }} />
                        <Text style={{ fontSize: 9, color: '#9E9E9E', marginTop: 4, textAlign: 'center' }}>{h.month}</Text>
                      </View>
                    );
                  })}
                </View>

                {/* Legenda */}
                <View style={{ flexDirection: 'row', marginTop: 8, gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 10, height: 10, backgroundColor: '#FF5252', borderRadius: 2, marginRight: 4 }} />
                    <Text style={{ fontSize: 11, color: '#9E9E9E' }}>Alta</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 10, height: 10, backgroundColor: '#4CAF50', borderRadius: 2, marginRight: 4 }} />
                    <Text style={{ fontSize: 11, color: '#9E9E9E' }}>Baixa</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 10, height: 10, backgroundColor: '#2196F3', borderRadius: 2, marginRight: 4 }} />
                    <Text style={{ fontSize: 11, color: '#9E9E9E' }}>Atual</Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={[styles.modalBtn, { marginTop: 24, backgroundColor: '#2196F3' }]}
            onPress={onClose}
          >
            <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

/* ─────────────────────────────────────────────────────────────
   COMPONENTE: ShoppingItem
   Melhorias: unidade (1), histórico (3), validade (4), mercado (5)
───────────────────────────────────────────────────────────── */
const ShoppingItem = memo(({
  item, sectionTitle,
  onUpdate, onToggle, onDelete, isDark,
  onPhotoAdd, onShowHistory, onCycleUnit, onSetStore, onSetExpiry,
}) => {
  const [showExpiryRow, setShowExpiryRow] = useState(!!item.expiryDate);

  const subtotal        = item.quantity * item.price;
  const priceDiff       = item.lastMonthPrice > 0 && item.price > 0 ? item.price - item.lastMonthPrice : 0;
  const inflationPct    = item.lastMonthPrice > 0 ? (priceDiff / item.lastMonthPrice) * 100 : 0;
  const hasInflation    = inflationPct > 20;

  // Feature 4 – Validade
  const daysToExpiry    = getDaysToExpiry(item.expiryDate);
  const isExpiringSoon  = daysToExpiry !== null && daysToExpiry <= 7 && daysToExpiry >= 0;
  const isExpired       = daysToExpiry !== null && daysToExpiry < 0;

  // Feature 5 – Cor do mercado
  const storeSet = item.store && item.store !== '' && item.store !== 'Não definido';

  return (
    <View style={[styles.itemCard, isDark && styles.itemCardDark, item.checked && styles.itemChecked]}>

      {/* Feature 5 – Tag do mercado */}
      {storeSet && (
        <View style={styles.storeTag}>
          <Text style={styles.storeTagText}>{item.store}</Text>
        </View>
      )}

      <View style={{ flexDirection: 'row' }}>
        <TouchableOpacity onPress={() => onToggle(sectionTitle, item.id)} style={styles.checkButton}>
          <Ionicons
            name={item.checked ? 'checkbox' : 'square-outline'}
            size={26}
            color={item.checked ? '#4CAF50' : (isDark ? '#666' : '#BDBDBD')}
          />
        </TouchableOpacity>

        <View style={styles.itemInfo}>
          {/* Nome + ações */}
          <View style={styles.itemNameRow}>
            <View style={{ flex: 1 }}>
              {/* Feature 3 – tap no nome abre histórico */}
              <TouchableOpacity onPress={() => onShowHistory(item)} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                <Text style={[styles.itemName, isDark && styles.textDark, item.checked && styles.textStrikethrough]}>
                  {item.name}
                </Text>
                {hasInflation   && <Text style={{ fontSize: 15, marginLeft: 4 }}>🔥</Text>}
                {isExpiringSoon && <Text style={{ fontSize: 15, marginLeft: 4 }}>⚠️</Text>}
                {isExpired      && <Text style={{ fontSize: 15, marginLeft: 4 }}>🚫</Text>}
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {/* Feature 5 – Mercado */}
              <TouchableOpacity onPress={() => onSetStore(sectionTitle, item.id)} style={styles.iconBtn}>
                <Ionicons name="storefront-outline" size={18} color={storeSet ? '#FF9800' : '#9E9E9E'} />
              </TouchableOpacity>
              {/* Feature 4 – Validade */}
              <TouchableOpacity onPress={() => setShowExpiryRow(v => !v)} style={styles.iconBtn}>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={isExpired ? '#FF5252' : isExpiringSoon ? '#FFC107' : item.expiryDate ? '#E91E63' : '#9E9E9E'}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onPhotoAdd(sectionTitle, item.id)} style={styles.iconBtn}>
                <Ionicons name={item.photo ? 'image' : 'image-outline'} size={18} color={item.photo ? '#2196F3' : '#9E9E9E'} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onDelete(sectionTitle, item.id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={18} color="#FF5252" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Feature 4 – Campo de validade */}
          {showExpiryRow && (
            <View style={[styles.expiryRow, isExpiringSoon && { backgroundColor: '#FFF3E0' }, isExpired && { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="calendar" size={14} color={isExpired ? '#FF5252' : '#E91E63'} style={{ marginRight: 6 }} />
              <Text style={styles.expiryLabel}>Validade:</Text>
              <TextInput
                style={[styles.expiryInput, isDark && styles.inputDark, isDark && styles.textDark]}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#BDBDBD"
                value={item.expiryDate || ''}
                onChangeText={(val) => onSetExpiry(sectionTitle, item.id, val)}
                keyboardType="numeric"
                maxLength={10}
              />
              {isExpiringSoon && (
                <Text style={{ color: '#FFC107', fontSize: 11, fontWeight: 'bold', marginLeft: 6 }}>
                  {daysToExpiry === 0 ? 'Hoje!' : `${daysToExpiry}d`}
                </Text>
              )}
              {isExpired && (
                <Text style={{ color: '#FF5252', fontSize: 11, fontWeight: 'bold', marginLeft: 6 }}>Vencido!</Text>
              )}
            </View>
          )}

          {/* Linha de inputs: Qtd | Unidade | Preço | Subtotal */}
          <View style={styles.inputsRow}>
            {/* Qtd */}
            <View style={[styles.inputGroup, { maxWidth: 54 }]}>
              <Text style={styles.label}>Qtd</Text>
              <TextInput
                style={[styles.inputSmall, isDark && styles.inputDark, isDark && styles.textDark]}
                keyboardType="numeric"
                defaultValue={item.quantity.toString()}
                onChangeText={(val) => onUpdate(sectionTitle, item.id, 'quantity', val)}
              />
            </View>

            {/* Feature 1 – Unidade (toque para ciclar) */}
            <View style={{ justifyContent: 'flex-end', marginRight: 8 }}>
              <Text style={styles.label}>Un.</Text>
              <TouchableOpacity
                onPress={() => onCycleUnit(sectionTitle, item.id, item.unit || 'un')}
                style={[styles.unitBtn, isDark && styles.inputDark]}
              >
                <Text style={[styles.unitBtnText, isDark && styles.textDark]}>{item.unit || 'un'}</Text>
              </TouchableOpacity>
            </View>

            {/* Preço */}
            <View style={[styles.inputGroup, { flex: 1.4 }]}>
              <Text style={styles.label}>Preço R$</Text>
              <TextInput
                style={[styles.inputMedium, isDark && styles.inputDark, isDark && styles.textDark]}
                keyboardType="numeric"
                placeholder="0,00"
                placeholderTextColor="#999"
                value={item.price > 0 ? item.price.toString().replace('.', ',') : ''}
                onChangeText={(val) => onUpdate(sectionTitle, item.id, 'price', val)}
              />
            </View>

            {/* Subtotal */}
            <View style={styles.subtotalGroup}>
              <Text style={styles.label}>Subtotal</Text>
              <Text style={[styles.subtotalText, isDark && { color: '#81C784' }]}>
                R$ {subtotal.toFixed(2).replace('.', ',')}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});

/* ─────────────────────────────────────────────────────────────
   APP PRINCIPAL
───────────────────────────────────────────────────────────── */
export default function App() {
  const isDark = useColorScheme() === 'dark';

  const [activeTab,     setActiveTab]     = useState('monthly');
  const [monthlyData,   setMonthlyData]   = useState(migrateSections(INITIAL_MONTHLY));
  const [marketData,    setMarketData]    = useState(migrateSections(INITIAL_MARKET));
  const [isLoaded,      setIsLoaded]      = useState(false);
  const [newItemName,   setNewItemName]   = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Alimentos');
  const [showVoiceModal,  setShowVoiceModal]  = useState(false);
  const [voiceInput,   setVoiceInput]    = useState('');

  // Feature 3 – modal de histórico de preços
  const [historyItem,  setHistoryItem]   = useState(null);

  // Feature 2 – Orçamento mensal
  const [budget,       setBudget]        = useState(0);
  const [budgetInput,  setBudgetInput]   = useState('');

  /* ── Carregamento ─────────────────────────────────────────── */
  useEffect(() => {
    const load = async () => {
      const m = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY);
      const f = await AsyncStorage.getItem(STORAGE_KEYS.MARKET);
      const b = await AsyncStorage.getItem(STORAGE_KEYS.BUDGET);
      if (m) setMonthlyData(migrateSections(JSON.parse(m)));
      if (f) setMarketData(migrateSections(JSON.parse(f)));
      if (b) { const val = parseFloat(b); setBudget(val); setBudgetInput(val > 0 ? val.toString() : ''); }
      setIsLoaded(true);
    };
    load();
  }, []);

  /* ── Salvamento ───────────────────────────────────────────── */
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEYS.MONTHLY, JSON.stringify(monthlyData));
      AsyncStorage.setItem(STORAGE_KEYS.MARKET,  JSON.stringify(marketData));
      AsyncStorage.setItem(STORAGE_KEYS.BUDGET,  String(budget));
    }
  }, [monthlyData, marketData, budget, isLoaded]);

  const currentData    = activeTab === 'market' ? marketData    : monthlyData;
  const setCurrentData = activeTab === 'market' ? setMarketData : setMonthlyData;

  /* ── Handlers genéricos ───────────────────────────────────── */
  const updateItem = useCallback((sectionTitle, id, field, val) => {
    const cleanVal = field === 'price'
      ? (parseFloat(val.replace(',', '.')) || 0)
      : (parseInt(val) || 0);
    const updater = prev => prev.map(s =>
      s.title === sectionTitle
        ? { ...s, data: s.data.map(i => i.id === id ? { ...i, [field]: cleanVal } : i) }
        : s
    );
    setMonthlyData(updater);
    setMarketData(updater);
  }, []);

  const toggleItem = useCallback((sectionTitle, id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const updater = prev => prev.map(s =>
      s.title === sectionTitle
        ? { ...s, data: s.data.map(i => i.id === id ? { ...i, checked: !i.checked } : i) }
        : s
    );
    setMonthlyData(updater);
    setMarketData(updater);
  }, []);

  const deleteItem = useCallback((sectionTitle, id) => {
    const updater = prev => prev.map(s =>
      s.title === sectionTitle
        ? { ...s, data: s.data.filter(i => i.id !== id) }
        : s
    );
    setMonthlyData(updater);
    setMarketData(updater);
  }, []);

  /* ── Feature 1 – Ciclar unidade ──────────────────────────── */
  const cycleUnit = useCallback((sectionTitle, id, currentUnit) => {
    const idx      = UNITS.indexOf(currentUnit);
    const nextUnit = UNITS[(idx + 1) % UNITS.length];
    const updater  = prev => prev.map(s =>
      s.title === sectionTitle
        ? { ...s, data: s.data.map(i => i.id === id ? { ...i, unit: nextUnit } : i) }
        : s
    );
    setMonthlyData(updater);
    setMarketData(updater);
  }, []);

  /* ── Feature 4 – Definir validade ────────────────────────── */
  const setExpiry = useCallback((sectionTitle, id, dateStr) => {
    const updater = prev => prev.map(s =>
      s.title === sectionTitle
        ? { ...s, data: s.data.map(i => i.id === id ? { ...i, expiryDate: dateStr || null } : i) }
        : s
    );
    setMonthlyData(updater);
    setMarketData(updater);
  }, []);

  /* ── Feature 5 – Selecionar mercado ─────────────────────── */
  const selectStore = useCallback((sectionTitle, id) => {
    Alert.alert(
      '🏪 Onde Comprou?',
      'Selecione o mercado para este item',
      STORES.map(store => ({
        text: store,
        onPress: () => {
          const updater = prev => prev.map(s =>
            s.title === sectionTitle
              ? { ...s, data: s.data.map(i => i.id === id ? { ...i, store } : i) }
              : s
          );
          setMonthlyData(updater);
          setMarketData(updater);
        },
      }))
    );
  }, []);

  /* ── Adicionar item ───────────────────────────────────────── */
  const addItem = (name = newItemName) => {
    if (!name.trim()) return;
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      quantity: 1,
      price: 0,
      lastMonthPrice: 0,
      checked: false,
      photo: null,
      unit: 'un',
      priceHistory: [],
      expiryDate: null,
      store: '',
    };
    const cat = activeTab === 'market' ? 'Frutas e Legumes' : selectedCategory;
    setCurrentData(prev => prev.map(s => s.title === cat ? { ...s, data: [newItem, ...s.data] } : s));
    setNewItemName('');
    setVoiceInput('');
    Keyboard.dismiss();
  };

  const addPhotoToItem = (sectionTitle, itemId) => {
    Alert.alert('Adicionar Foto', 'Escolha uma opção', [
      { text: 'Câmera',   onPress: () => {} },
      { text: 'Galeria',  onPress: () => {} },
      { text: 'Cancelar' },
    ]);
  };

  /* ── Feature 2 – Orçamento ───────────────────────────────── */
  const globalTotal = useMemo(() =>
    [...monthlyData, ...marketData].reduce(
      (a, s) => a + s.data.reduce((sa, i) => sa + i.price * i.quantity, 0), 0
    ),
    [monthlyData, marketData]
  );

  const budgetProgress = budget > 0 ? Math.min(globalTotal / budget, 1) : 0;
  const budgetColor    = budgetProgress < 0.7 ? '#4CAF50' : budgetProgress < 0.9 ? '#FFC107' : '#FF5252';

  /* ── Feature 3 – Histórico de comparação ─────────────────── */
  const comparisonData = useMemo(() => {
    const allItems    = [...monthlyData.flatMap(s => s.data), ...marketData.flatMap(s => s.data)];
    const increased   = allItems.filter(i => i.price > i.lastMonthPrice && i.lastMonthPrice > 0);
    const decreased   = allItems.filter(i => i.price < i.lastMonthPrice && i.lastMonthPrice > 0);
    const totalCurrent = allItems.reduce((a, b) => a + b.price * b.quantity, 0);
    const totalLast    = allItems.reduce((a, b) => a + b.lastMonthPrice * b.quantity, 0);
    return { increased, decreased, totalCurrent, totalLast };
  }, [monthlyData, marketData]);

  /* ── Feature 4 – Itens com validade próxima ─────────────── */
  const expiringItems = useMemo(() => {
    const allItems = [...monthlyData.flatMap(s => s.data), ...marketData.flatMap(s => s.data)];
    return allItems
      .map(i => ({ ...i, days: getDaysToExpiry(i.expiryDate) }))
      .filter(i => i.days !== null && i.days <= 7)
      .sort((a, b) => a.days - b.days);
  }, [monthlyData, marketData]);

  /* ── Feature 5 – Comparativo por mercado ────────────────── */
  const storePrices = useMemo(() => {
    const map = {};
    [...monthlyData.flatMap(s => s.data), ...marketData.flatMap(s => s.data)]
      .filter(i => i.store && i.store !== '' && i.store !== 'Não definido' && i.price > 0)
      .forEach(i => {
        if (!map[i.store]) map[i.store] = { total: 0, items: [] };
        map[i.store].total += i.price * i.quantity;
        map[i.store].items.push({ name: i.name, price: i.price, unit: i.unit || 'un', quantity: i.quantity });
      });
    return map;
  }, [monthlyData, marketData]);

  /* ── Fechar Mês – salva histórico de preços ─────────────── */
  const handleCloseMonth = () => {
    Alert.alert('Fechar Mês', 'Salvar preços atuais como histórico?', [
      { text: 'Não' },
      {
        text: 'Sim',
        onPress: () => {
          const monthLabel = getCurrentMonthLabel();
          const saveHistory = (data) =>
            data.map(s => ({
              ...s,
              data: s.data.map(i => ({
                ...i,
                // Feature 3 – append ao histórico
                priceHistory: i.price > 0
                  ? [...(i.priceHistory || []).slice(-5), { month: monthLabel, price: i.price }]
                  : (i.priceHistory || []),
                lastMonthPrice: i.price,
                checked: false,
              })),
            }));
          setMonthlyData(saveHistory(monthlyData));
          setMarketData(saveHistory(marketData));
        },
      },
    ]);
  };

  if (!isLoaded)
    return (
      <View style={[styles.container, isDark && styles.bgDark, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );

  /* ── RENDER ───────────────────────────────────────────────── */
  return (
    <SafeAreaView style={[styles.container, isDark && styles.bgDark]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* ── HEADER ── */}
      <View style={[styles.header, isDark && styles.headerDark]}>
        <Text style={[styles.headerTitle, isDark && styles.textDark]}>Lista Inteligente 🛒</Text>
        <TouchableOpacity onPress={handleCloseMonth} style={styles.headerBtn}>
          <Ionicons name="calendar-outline" size={22} color="#2196F3" />
        </TouchableOpacity>
      </View>

      {/* ── TABS ── */}
      <View style={[styles.tabBar, isDark && styles.headerDark]}>
        {[
          { id: 'monthly',  icon: 'cart',        label: 'Mensal'  },
          { id: 'market',   icon: 'leaf',         label: 'Feira'   },
          { id: 'insights', icon: 'stats-chart',  label: 'Gastos'  },
          { id: 'settings', icon: 'options',      label: 'Ajustes' },
        ].map(t => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tabItem, activeTab === t.id && styles.tabItemActive]}
            onPress={() => setActiveTab(t.id)}
          >
            <Ionicons name={t.icon} size={22} color={activeTab === t.id ? '#2196F3' : '#9E9E9E'} />
            <Text style={[styles.tabText, activeTab === t.id && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>

        {/* ── ÁREA DE ADICIONAR ITEM ── */}
        {(activeTab === 'monthly' || activeTab === 'market') && (
          <View style={[styles.addArea, isDark && styles.headerDark]}>
            <View style={styles.addInputRow}>
              <TextInput
                style={[styles.inputMain, isDark && styles.inputDark, isDark && styles.textDark]}
                placeholder="O que vamos comprar?"
                placeholderTextColor="#999"
                value={newItemName}
                onChangeText={setNewItemName}
                onSubmitEditing={() => addItem()}
              />
              <TouchableOpacity onPress={() => addItem()} style={styles.addBtn}>
                <Ionicons name="add" size={30} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowVoiceModal(true)} style={[styles.addBtn, { marginLeft: 8, backgroundColor: '#E91E63' }]}>
                <Ionicons name="mic" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>

            {activeTab === 'monthly' && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[styles.catBtn, isDark && styles.inputDark, selectedCategory === cat && styles.catBtnActive]}
                  >
                    <Text style={[styles.catBtnText, selectedCategory === cat && styles.catBtnTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {/* ══ INSIGHTS ══════════════════════════════════════════ */}
        {activeTab === 'insights' ? (
          <ScrollView style={styles.tabContent} contentContainerStyle={{ paddingBottom: 140 }}>
            <Text style={[styles.pageTitle, isDark && styles.textDark]}>Comparativo 📊</Text>

            {/* ── Feature 2 – Orçamento Mensal ── */}
            <View style={[styles.summaryCard, isDark && styles.itemCardDark]}>
              <Text style={[styles.subTitle, { marginTop: 0, marginBottom: 12 }, isDark && styles.textDark]}>💰 Orçamento Mensal</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Text style={[styles.summaryLabel, isDark && styles.textDark, { marginRight: 12 }]}>Limite (R$):</Text>
                <TextInput
                  style={[styles.inputMedium, isDark && styles.inputDark, isDark && styles.textDark, { flex: 1 }]}
                  keyboardType="numeric"
                  placeholder="Ex: 800,00"
                  placeholderTextColor="#999"
                  value={budgetInput}
                  onChangeText={text => {
                    setBudgetInput(text);
                    setBudget(parseFloat(text.replace(',', '.')) || 0);
                  }}
                />
              </View>

              {budget > 0 ? (
                <>
                  <View style={styles.budgetBarBg}>
                    <View style={[styles.budgetBarFill, { width: `${budgetProgress * 100}%`, backgroundColor: budgetColor }]} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                    <Text style={{ color: budgetColor, fontWeight: 'bold', fontSize: 13 }}>
                      R$ {globalTotal.toFixed(2).replace('.', ',')} gastos
                    </Text>
                    <Text style={{ color: '#9E9E9E', fontSize: 13 }}>
                      Limite: R$ {budget.toFixed(2).replace('.', ',')}
                    </Text>
                  </View>
                  <Text style={{ textAlign: 'center', color: budgetColor, fontWeight: 'bold', fontSize: 15, marginTop: 6 }}>
                    {(budgetProgress * 100).toFixed(0)}% utilizado
                    {budgetProgress >= 1 ? ' 🚨 LIMITE ATINGIDO!' : budgetProgress >= 0.9 ? ' ⚠️ Quase no limite' : ' ✅'}
                  </Text>
                </>
              ) : (
                <Text style={{ color: '#9E9E9E', fontSize: 13, textAlign: 'center' }}>
                  Defina um limite acima para ver a barra de progresso
                </Text>
              )}
            </View>

            {/* Resumo mensal */}
            <View style={[styles.summaryCard, isDark && styles.itemCardDark]}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, isDark && styles.textDark]}>Mês Anterior:</Text>
                <Text style={[styles.summaryValue, { color: '#757575' }]}>R$ {comparisonData.totalLast.toFixed(2).replace('.', ',')}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, isDark && styles.textDark]}>Mês Atual:</Text>
                <Text style={[styles.summaryValue, { color: '#2196F3' }]}>R$ {comparisonData.totalCurrent.toFixed(2).replace('.', ',')}</Text>
              </View>
              <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 10, marginTop: 10 }]}>
                <Text style={[styles.summaryLabel, isDark && styles.textDark]}>Diferença:</Text>
                <Text style={[styles.summaryValue, { color: comparisonData.totalCurrent > comparisonData.totalLast ? '#FF5252' : '#4CAF50' }]}>
                  {comparisonData.totalCurrent > comparisonData.totalLast ? '+' : ''}
                  R$ {(comparisonData.totalCurrent - comparisonData.totalLast).toFixed(2).replace('.', ',')}
                </Text>
              </View>
            </View>

            {/* ── Feature 4 – Produtos próximos do vencimento ── */}
            {expiringItems.length > 0 && (
              <>
                <Text style={[styles.subTitle, isDark && styles.textDark]}>⚠️ Próximos do Vencimento</Text>
                {expiringItems.map(i => (
                  <View key={i.id} style={[styles.compItem, isDark && styles.itemCardDark, { borderLeftWidth: 4, borderLeftColor: i.days < 0 ? '#FF5252' : '#FFC107' }]}>
                    <Text style={[styles.compName, isDark && styles.textDark]}>{i.name}</Text>
                    <Text style={{ color: i.days < 0 ? '#FF5252' : '#FFC107', fontSize: 12, fontWeight: 'bold' }}>
                      {i.days < 0 ? `Vencido há ${Math.abs(i.days)} dia(s)` : i.days === 0 ? 'Vence hoje!' : `Vence em ${i.days} dia(s)`}
                      {i.expiryDate ? ` • ${i.expiryDate}` : ''}
                    </Text>
                  </View>
                ))}
              </>
            )}

            <Text style={[styles.subTitle, isDark && styles.textDark]}>Subiram de Preço 🔥</Text>
            {comparisonData.increased.length === 0 && (
              <Text style={{ color: '#9E9E9E', marginBottom: 12 }}>Nenhum item com alta de preço ainda.</Text>
            )}
            {comparisonData.increased.map(i => (
              <View key={i.id} style={[styles.compItem, isDark && styles.itemCardDark]}>
                <Text style={[styles.compName, isDark && styles.textDark]}>{i.name}</Text>
                <Text style={{ color: '#FF5252', fontWeight: 'bold' }}>
                  R$ {i.lastMonthPrice.toFixed(2)} → R$ {i.price.toFixed(2)}
                </Text>
              </View>
            ))}

            <Text style={[styles.subTitle, isDark && styles.textDark]}>Baixaram de Preço ⬇️</Text>
            {comparisonData.decreased.length === 0 && (
              <Text style={{ color: '#9E9E9E', marginBottom: 12 }}>Nenhum item com queda de preço ainda.</Text>
            )}
            {comparisonData.decreased.map(i => (
              <View key={i.id} style={[styles.compItem, isDark && styles.itemCardDark]}>
                <Text style={[styles.compName, isDark && styles.textDark]}>{i.name}</Text>
                <Text style={{ color: '#4CAF50', fontWeight: 'bold' }}>
                  R$ {i.lastMonthPrice.toFixed(2)} → R$ {i.price.toFixed(2)}
                </Text>
              </View>
            ))}

            {/* ── Feature 5 – Comparativo por Mercado ── */}
            {Object.keys(storePrices).length > 0 && (
              <>
                <Text style={[styles.subTitle, isDark && styles.textDark]}>🏪 Por Mercado</Text>
                {Object.entries(storePrices)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([store, data]) => (
                    <View key={store} style={[styles.compItem, isDark && styles.itemCardDark, { borderLeftWidth: 4, borderLeftColor: '#FF9800' }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.compName, isDark && styles.textDark]}>{store}</Text>
                        <Text style={{ color: '#FF9800', fontWeight: 'bold', fontSize: 15 }}>
                          R$ {data.total.toFixed(2).replace('.', ',')}
                        </Text>
                      </View>
                      <Text style={{ color: '#9E9E9E', fontSize: 12, marginTop: 4 }}>
                        {data.items.length} item(s): {data.items.map(i => i.name).join(', ')}
                      </Text>
                    </View>
                  ))}
              </>
            )}
          </ScrollView>

        /* ══ AJUSTES ═══════════════════════════════════════════ */
        ) : activeTab === 'settings' ? (
          <ScrollView style={styles.tabContent} contentContainerStyle={{ paddingBottom: 140 }}>
            <Text style={[styles.pageTitle, isDark && styles.textDark]}>Ajustes ⚙️</Text>

            <Text style={[styles.subTitle, isDark && styles.textDark]}>Backup e Exportação 📁</Text>
            <TouchableOpacity style={styles.settingsBtn} onPress={() => {
              let txt = 'LISTA DE COMPRAS\n';
              txt += `Data: ${new Date().toLocaleDateString('pt-BR')}\n\n`;
              currentData.forEach(s => {
                if (s.data.length > 0) {
                  txt += `${s.title.toUpperCase()}\n`;
                  s.data.forEach(i => {
                    txt += `  ${i.checked ? '[X]' : '[ ]'} ${i.name} (${i.quantity}${i.unit || 'un'} × R$ ${i.price.toFixed(2)})`;
                    if (i.store && i.store !== 'Não definido') txt += ` – ${i.store}`;
                    if (i.expiryDate) txt += ` – val. ${i.expiryDate}`;
                    txt += '\n';
                  });
                  txt += '\n';
                }
              });
              Share.share({ message: txt, title: 'Lista de Compras' });
            }}>
              <Ionicons name="document-text-outline" size={22} color="#FFF" style={{ marginRight: 10 }} />
              <Text style={styles.settingsBtnText}>EXPORTAR LISTA (TXT)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: '#4CAF50', marginTop: 10 }]} onPress={() => {
              const backup = { monthlyData, marketData, budget, exportDate: new Date().toISOString() };
              Share.share({ message: JSON.stringify(backup, null, 2), title: 'Backup da Lista de Compras' });
            }}>
              <Ionicons name="cloud-download-outline" size={22} color="#FFF" style={{ marginRight: 10 }} />
              <Text style={styles.settingsBtnText}>BACKUP JSON</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: '#FF5252', marginTop: 20 }]} onPress={() => {
              Alert.alert('Reset', 'Apagar todos os dados?', [
                { text: 'Não' },
                { text: 'Sim', onPress: () => { setMonthlyData(migrateSections(INITIAL_MONTHLY)); setMarketData(migrateSections(INITIAL_MARKET)); setBudget(0); setBudgetInput(''); } },
              ]);
            }}>
              <Ionicons name="trash-outline" size={22} color="#FFF" style={{ marginRight: 10 }} />
              <Text style={styles.settingsBtnText}>LIMPAR TUDO</Text>
            </TouchableOpacity>
          </ScrollView>

        /* ══ LISTAS (Mensal / Feira) ════════════════════════════ */
        ) : (
          <SectionList
            sections={currentData}
            keyExtractor={i => i.id}
            renderItem={({ item, section }) => (
              <ShoppingItem
                item={item}
                sectionTitle={section.title}
                onUpdate={updateItem}
                onToggle={toggleItem}
                onDelete={deleteItem}
                isDark={isDark}
                onPhotoAdd={addPhotoToItem}
                onShowHistory={setHistoryItem}
                onCycleUnit={cycleUnit}
                onSetStore={selectStore}
                onSetExpiry={setExpiry}
              />
            )}
            renderSectionHeader={({ section: { title, data } }) =>
              data.length > 0 ? (
                <Text style={[styles.sectionHeader, isDark && { backgroundColor: '#1A1A1A', color: '#999' }]}>
                  {title}
                </Text>
              ) : null
            }
            contentContainerStyle={{ paddingBottom: 140 }}
          />
        )}
      </KeyboardAvoidingView>

      {/* ── FOOTER ── */}
      <View style={[styles.footer, isDark && { backgroundColor: '#000' }]}>
        <View>
          <Text style={styles.totalLabel}>TOTAL ESTIMADO</Text>
          <Text style={styles.totalValue}>
            R$ {currentData.reduce((a, s) => a + s.data.reduce((sa, i) => sa + i.price * i.quantity, 0), 0).toFixed(2).replace('.', ',')}
          </Text>
          {/* Feature 2 – mini barra no footer */}
          {budget > 0 && (
            <View style={{ height: 4, backgroundColor: '#333', borderRadius: 2, marginTop: 4, width: 120 }}>
              <View style={{ height: 4, width: `${Math.min(budgetProgress, 1) * 100}%`, backgroundColor: budgetColor, borderRadius: 2 }} />
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.resetBtn} onPress={() => {
          const all = currentData.flatMap(s => s.data);
          const msg = all.map(i => `${i.checked ? '[X]' : '[ ]'} ${i.name} (${i.quantity}${i.unit || 'un'} × R$ ${i.price.toFixed(2)})`).join('\n');
          Share.share({ message: `Minha Lista:\n${msg}` });
        }}>
          <Ionicons name="share-social" size={24} color="#2196F3" />
        </TouchableOpacity>
      </View>

      {/* ══ MODAIS ══════════════════════════════════════════════ */}

      {/* Feature 3 – Histórico de Preços */}
      <PriceHistoryModal
        visible={!!historyItem}
        item={historyItem}
        onClose={() => setHistoryItem(null)}
        isDark={isDark}
      />

      {/* Modal de Voz */}
      <Modal visible={showVoiceModal} transparent animationType="slide">
        <View style={[styles.modalContainer, isDark && styles.bgDark]}>
          <View style={[styles.modalContent, isDark && styles.itemCardDark]}>
            <Text style={[styles.modalTitle, isDark && styles.textDark]}>Comando de Voz 🎤</Text>
            <TextInput
              style={[styles.voiceInput, isDark && styles.inputDark, isDark && styles.textDark]}
              placeholder="Dite o item..."
              placeholderTextColor="#999"
              value={voiceInput}
              onChangeText={setVoiceInput}
            />
            <View style={{ flexDirection: 'row', marginTop: 20 }}>
              <TouchableOpacity style={[styles.modalBtn, { flex: 1 }]} onPress={() => setShowVoiceModal(false)}>
                <Text style={styles.modalBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { flex: 1, backgroundColor: '#2196F3', marginLeft: 10 }]}
                onPress={() => { addItem(voiceInput); setShowVoiceModal(false); }}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ─────────────────────────────────────────────────────────────
   ESTILOS
───────────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#F8F9FA' },
  bgDark:           { backgroundColor: '#121212' },
  textDark:         { color: '#FFF' },

  header:           { padding: 20, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  headerDark:       { backgroundColor: '#1E1E1E', borderBottomColor: '#333' },
  headerTitle:      { fontSize: 22, fontWeight: 'bold', color: '#212121' },
  headerBtn:        { marginLeft: 15, padding: 8 },

  tabBar:           { flexDirection: 'row', backgroundColor: '#FFF', paddingBottom: 5 },
  tabItem:          { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabItemActive:    { borderBottomWidth: 2, borderBottomColor: '#2196F3' },
  tabText:          { fontSize: 11, color: '#9E9E9E', marginTop: 4, fontWeight: 'bold' },
  tabTextActive:    { color: '#2196F3' },

  addArea:          { padding: 15, backgroundColor: '#FFF', borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5 },
  addInputRow:      { flexDirection: 'row', alignItems: 'center' },
  inputMain:        { flex: 1, height: 50, borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 12, paddingHorizontal: 15, backgroundColor: '#FAFAFA' },
  inputDark:        { backgroundColor: '#2C2C2C', borderColor: '#444' },
  addBtn:           { width: 50, height: 50, backgroundColor: '#2196F3', borderRadius: 12, marginLeft: 10, justifyContent: 'center', alignItems: 'center' },

  catBtn:           { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F5F5F5', marginRight: 8 },
  catBtnActive:     { backgroundColor: '#2196F3' },
  catBtnText:       { fontSize: 13, color: '#757575' },
  catBtnTextActive: { color: '#FFF', fontWeight: 'bold' },

  sectionHeader:    { fontSize: 12, fontWeight: 'bold', backgroundColor: '#F8F9FA', color: '#757575', padding: 10, paddingHorizontal: 20, textTransform: 'uppercase' },

  itemCard:         { backgroundColor: '#FFF', marginHorizontal: 15, marginVertical: 6, borderRadius: 16, padding: 15, elevation: 2, overflow: 'hidden' },
  itemCardDark:     { backgroundColor: '#1E1E1E' },
  itemChecked:      { opacity: 0.4 },
  checkButton:      { justifyContent: 'center', paddingRight: 12 },
  itemInfo:         { flex: 1 },
  itemNameRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  itemName:         { fontSize: 15, fontWeight: '600', color: '#212121', flexShrink: 1 },
  textStrikethrough:{ textDecorationLine: 'line-through', color: '#999' },

  // Feature 5 – store tag
  storeTag:         { position: 'absolute', top: 0, right: 0, backgroundColor: '#FF9800', borderBottomLeftRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  storeTagText:     { color: '#FFF', fontSize: 10, fontWeight: 'bold' },

  iconBtn:          { padding: 6, marginRight: 2 },
  deleteBtn:        { padding: 6 },

  // Feature 4 – expiry row
  expiryRow:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF3F3', borderRadius: 8, padding: 6, marginBottom: 8 },
  expiryLabel:      { fontSize: 10, fontWeight: 'bold', color: '#E91E63', marginRight: 6 },
  expiryInput:      { flex: 1, borderWidth: 1, borderColor: '#F8BBD0', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, fontSize: 13 },

  inputsRow:        { flexDirection: 'row', alignItems: 'flex-end' },
  inputGroup:       { flex: 1, marginRight: 8 },
  label:            { fontSize: 9, color: '#9E9E9E', marginBottom: 4, fontWeight: 'bold' },
  inputSmall:       { borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, padding: 8, textAlign: 'center', fontSize: 13 },
  inputMedium:      { borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, padding: 8, fontSize: 13 },

  // Feature 1 – unit button
  unitBtn:          { borderWidth: 1, borderColor: '#2196F3', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#E3F2FD', minWidth: 40, alignItems: 'center' },
  unitBtnText:      { fontSize: 12, fontWeight: 'bold', color: '#1565C0' },

  subtotalGroup:    { alignItems: 'flex-end', justifyContent: 'flex-end' },
  subtotalText:     { fontSize: 15, fontWeight: 'bold', color: '#2E7D32' },

  footer:           { position: 'absolute', bottom: 20, left: 20, right: 20, backgroundColor: '#212121', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 24, elevation: 10 },
  totalLabel:       { color: '#9E9E9E', fontSize: 10, fontWeight: 'bold' },
  totalValue:       { color: '#FFF', fontSize: 26, fontWeight: 'bold' },
  resetBtn:         { backgroundColor: '#FFF', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },

  tabContent:       { flex: 1, padding: 20 },
  pageTitle:        { fontSize: 26, fontWeight: 'bold', color: '#212121', marginBottom: 20 },

  summaryCard:      { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 20, elevation: 3 },
  summaryRow:       { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel:     { fontSize: 14, color: '#757575' },
  summaryValue:     { fontSize: 16, fontWeight: 'bold' },
  subTitle:         { fontSize: 18, fontWeight: 'bold', marginTop: 10, marginBottom: 15 },
  compItem:         { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 8, elevation: 1 },
  compName:         { fontSize: 15, fontWeight: '600', marginBottom: 4 },

  // Feature 2 – budget bar
  budgetBarBg:      { height: 14, backgroundColor: '#F0F0F0', borderRadius: 7 },
  budgetBarFill:    { height: 14, borderRadius: 7 },

  settingsBtn:      { backgroundColor: '#2196F3', flexDirection: 'row', padding: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingsBtnText:  { color: '#FFF', fontWeight: 'bold' },

  modalContainer:   { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent:     { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  modalTitle:       { fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  voiceInput:       { borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 12, padding: 15, fontSize: 16 },
  modalBtn:         { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  modalBtnText:     { fontSize: 16, fontWeight: 'bold', color: '#212121' },
});