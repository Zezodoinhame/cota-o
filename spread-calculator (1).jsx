import React, { useState, useEffect } from 'react';

const currencies = [
  { code: 'USD', name: 'Dólar Americano', symbol: '$', flag: '🇺🇸', apiCode: 'USD' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺', apiCode: 'EUR' },
  { code: 'GBP', name: 'Libra Esterlina', symbol: '£', flag: '🇬🇧', apiCode: 'GBP' },
  { code: 'CHF', name: 'Franco Suíço', symbol: 'Fr', flag: '🇨🇭', apiCode: 'CHF' },
  { code: 'JPY', name: 'Iene Japonês', symbol: '¥', flag: '🇯🇵', apiCode: 'JPY' },
  { code: 'CAD', name: 'Dólar Canadense', symbol: 'C$', flag: '🇨🇦', apiCode: 'CAD' },
  { code: 'AUD', name: 'Dólar Australiano', symbol: 'A$', flag: '🇦🇺', apiCode: 'AUD' },
];

const defaultInstitutions = [
  { id: 'dama', name: 'DAMA Investimentos', spread: 0.8, color: '#C9A227', premium: true, editable: true },
  { id: 'banco1', name: 'Banco Tradicional A', spread: 4.5, color: '#64748b', editable: true },
  { id: 'banco2', name: 'Banco Tradicional B', spread: 5.2, color: '#64748b', editable: true },
  { id: 'corretora', name: 'Corretora Digital', spread: 2.8, color: '#64748b', editable: true },
  { id: 'banco3', name: 'Banco Premium', spread: 3.2, color: '#64748b', editable: true },
];

export default function SpreadCalculator() {
  const [selectedCurrency, setSelectedCurrency] = useState(currencies[0]);
  const [volume, setVolume] = useState(100000);
  const [operation, setOperation] = useState('compra');
  const [showResults, setShowResults] = useState(false);
  const [animatedSavings, setAnimatedSavings] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [institutions, setInstitutions] = useState(defaultInstitutions);
  const [rates, setRates] = useState({});
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [editingInstitution, setEditingInstitution] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInstitution, setNewInstitution] = useState({ name: '', spread: '' });

  // Fetch exchange rates from AwesomeAPI
  const fetchRates = async () => {
    try {
      setLoading(true);
      const response = await fetch('https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL,GBP-BRL,CHF-BRL,JPY-BRL,CAD-BRL,AUD-BRL');
      const data = await response.json();
      
      const formattedRates = {};
      Object.keys(data).forEach(key => {
        const currency = key.replace('BRL', '');
        formattedRates[currency] = {
          bid: parseFloat(data[key].bid),
          ask: parseFloat(data[key].ask),
          high: parseFloat(data[key].high),
          low: parseFloat(data[key].low),
          pctChange: parseFloat(data[key].pctChange),
          timestamp: data[key].create_date,
        };
      });
      
      setRates(formattedRates);
      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching rates:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
    const interval = setInterval(fetchRates, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const baseRate = rates[selectedCurrency.apiCode]?.bid || 0;
  const askRate = rates[selectedCurrency.apiCode]?.ask || 0;
  const pctChange = rates[selectedCurrency.apiCode]?.pctChange || 0;

  const calculateRate = (spread, isCompra) => {
    const spreadFactor = spread / 100;
    const rate = isCompra ? askRate : baseRate;
    return isCompra 
      ? rate * (1 + spreadFactor) 
      : rate * (1 - spreadFactor);
  };

  const calculateTotal = (spread) => {
    const rate = calculateRate(spread, operation === 'compra');
    return operation === 'compra' 
      ? volume * rate 
      : volume / rate;
  };

  const damaInst = institutions.find(i => i.premium);
  const damaTotal = damaInst ? calculateTotal(damaInst.spread) : 0;
  const competitors = institutions.filter(i => !i.premium);
  const worstBankTotal = competitors.length > 0 
    ? calculateTotal(Math.max(...competitors.map(i => i.spread)))
    : damaTotal;
  const savings = Math.abs(worstBankTotal - damaTotal);
  const savingsPercent = worstBankTotal > 0 
    ? ((Math.abs(worstBankTotal - damaTotal) / worstBankTotal) * 100).toFixed(2)
    : '0.00';

  useEffect(() => {
    if (showResults) {
      let start = 0;
      const end = savings;
      const duration = 1500;
      const increment = end / (duration / 16);
      
      const timer = setInterval(() => {
        start += increment;
        if (start >= end) {
          setAnimatedSavings(end);
          clearInterval(timer);
        } else {
          setAnimatedSavings(start);
        }
      }, 16);
      
      return () => clearInterval(timer);
    }
  }, [showResults, savings]);

  const handleCalculate = () => {
    setShowResults(true);
    setAnimatedSavings(0);
  };

  const formatCurrency = (value, currency = 'BRL') => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };

  const updateSpread = (id, newSpread) => {
    setInstitutions(prev => prev.map(inst => 
      inst.id === id ? { ...inst, spread: parseFloat(newSpread) || 0 } : inst
    ));
  };

  const updateName = (id, newName) => {
    setInstitutions(prev => prev.map(inst => 
      inst.id === id ? { ...inst, name: newName } : inst
    ));
  };

  const removeInstitution = (id) => {
    setInstitutions(prev => prev.filter(inst => inst.id !== id));
  };

  const addInstitution = () => {
    if (newInstitution.name && newInstitution.spread) {
      setInstitutions(prev => [...prev, {
        id: `custom-${Date.now()}`,
        name: newInstitution.name,
        spread: parseFloat(newInstitution.spread),
        color: '#64748b',
        editable: true,
        premium: false,
      }]);
      setNewInstitution({ name: '', spread: '' });
      setShowAddForm(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a1628 0%, #1a2744 50%, #0d1b2a 100%)',
      fontFamily: "'Outfit', sans-serif",
      color: '#fff',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');
        
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
        .gold-gradient {
          background: linear-gradient(135deg, #C9A227 0%, #F4D03F 50%, #C9A227 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .glow-effect {
          box-shadow: 0 0 60px rgba(201, 162, 39, 0.15);
        }
        
        .card-hover {
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .card-hover:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }
        
        .pulse-gold {
          animation: pulseGold 2s ease-in-out infinite;
        }
        
        @keyframes pulseGold {
          0%, 100% { box-shadow: 0 0 20px rgba(201, 162, 39, 0.3); }
          50% { box-shadow: 0 0 40px rgba(201, 162, 39, 0.6); }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .animate-in {
          animation: fadeInUp 0.6s ease-out forwards;
        }
        
        .animate-scale {
          animation: scaleIn 0.5s ease-out forwards;
        }
        
        .animate-pulse {
          animation: pulse 1.5s ease-in-out infinite;
        }
        
        .delay-1 { animation-delay: 0.1s; }
        .delay-2 { animation-delay: 0.2s; }
        .delay-3 { animation-delay: 0.3s; }
        .delay-4 { animation-delay: 0.4s; }
        .delay-5 { animation-delay: 0.5s; }
        
        input[type="range"] {
          -webkit-appearance: none;
          width: 100%;
          height: 6px;
          border-radius: 3px;
          background: linear-gradient(90deg, #C9A227 0%, #1e3a5f 100%);
        }
        
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #C9A227 0%, #F4D03F 100%);
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(201, 162, 39, 0.4);
          transition: transform 0.2s;
        }
        
        input[type="range"]::-webkit-slider-thumb:hover {
          transform: scale(1.1);
        }
        
        .grid-pattern {
          background-image: 
            linear-gradient(rgba(201, 162, 39, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(201, 162, 39, 0.03) 1px, transparent 1px);
          background-size: 50px 50px;
        }
        
        .savings-bar {
          background: linear-gradient(90deg, #10b981 0%, #34d399 100%);
          transition: width 1.5s ease-out;
        }
        
        .competitor-bar {
          background: linear-gradient(90deg, #64748b 0%, #94a3b8 100%);
        }
        
        .select-custom {
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23C9A227' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 16px center;
          background-size: 20px;
        }
        
        .spread-input {
          width: 80px;
          padding: 8px 12px;
          font-size: 16px;
          font-weight: 600;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(201, 162, 39, 0.3);
          border-radius: 8px;
          color: #fff;
          text-align: center;
          outline: none;
          transition: all 0.3s;
        }
        
        .spread-input:focus {
          border-color: #C9A227;
          box-shadow: 0 0 0 3px rgba(201, 162, 39, 0.2);
        }
        
        .name-input {
          padding: 8px 12px;
          font-size: 14px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(201, 162, 39, 0.3);
          border-radius: 8px;
          color: #fff;
          outline: none;
          width: 180px;
          transition: all 0.3s;
        }
        
        .name-input:focus {
          border-color: #C9A227;
          box-shadow: 0 0 0 3px rgba(201, 162, 39, 0.2);
        }
        
        .edit-btn {
          padding: 6px 12px;
          font-size: 12px;
          background: rgba(201, 162, 39, 0.2);
          border: 1px solid rgba(201, 162, 39, 0.3);
          border-radius: 6px;
          color: #C9A227;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .edit-btn:hover {
          background: rgba(201, 162, 39, 0.3);
        }
        
        .remove-btn {
          padding: 6px 12px;
          font-size: 12px;
          background: rgba(239, 68, 68, 0.2);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 6px;
          color: #ef4444;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .remove-btn:hover {
          background: rgba(239, 68, 68, 0.3);
        }
        
        .add-btn {
          padding: 12px 24px;
          font-size: 14px;
          font-weight: 600;
          background: rgba(16, 185, 129, 0.2);
          border: 1px dashed rgba(16, 185, 129, 0.5);
          border-radius: 12px;
          color: #10b981;
          cursor: pointer;
          transition: all 0.3s;
          width: 100%;
        }
        
        .add-btn:hover {
          background: rgba(16, 185, 129, 0.3);
          border-style: solid;
        }
      `}</style>

      {/* Background Elements */}
      <div style={{
        position: 'absolute',
        top: '-50%',
        right: '-20%',
        width: '800px',
        height: '800px',
        background: 'radial-gradient(circle, rgba(201, 162, 39, 0.08) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-30%',
        left: '-10%',
        width: '600px',
        height: '600px',
        background: 'radial-gradient(circle, rgba(30, 58, 95, 0.3) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none',
      }} />
      <div className="grid-pattern" style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }} />

      {/* Header */}
      <header style={{
        padding: '24px 48px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(201, 162, 39, 0.1)',
        position: 'relative',
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'Playfair Display', serif",
            fontWeight: '700',
            fontSize: '20px',
            color: '#0a1628',
          }}>
            D
          </div>
          <div>
            <h1 style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '24px',
              fontWeight: '600',
              letterSpacing: '0.5px',
            }}>
              <span className="gold-gradient">DAMA</span> Investimentos
            </h1>
            <p style={{
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.5)',
              letterSpacing: '2px',
              textTransform: 'uppercase',
            }}>
              Assessoria de Investimentos
            </p>
          </div>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          fontSize: '14px',
          color: 'rgba(255, 255, 255, 0.6)',
        }}>
          <button
            onClick={fetchRates}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '8px',
              color: '#10b981',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
            }}
          >
            🔄 Atualizar Cotações
          </button>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <div className={loading ? 'animate-pulse' : ''} style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: loading ? '#f59e0b' : '#10b981',
              boxShadow: `0 0 8px ${loading ? '#f59e0b' : '#10b981'}`,
            }} />
            <span>{loading ? 'Atualizando...' : 'Cotação ao vivo'}</span>
          </div>
          <div style={{
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#C9A227',
          }}>
            {currentTime.toLocaleTimeString('pt-BR')}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '48px',
        position: 'relative',
        zIndex: 10,
      }}>
        {/* Title Section */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '48px',
            fontWeight: '600',
            marginBottom: '16px',
            lineHeight: '1.2',
          }}>
            Simulador de <span className="gold-gradient">Spread Cambial</span>
          </h2>
          <p style={{
            fontSize: '18px',
            color: 'rgba(255, 255, 255, 0.6)',
            maxWidth: '600px',
            margin: '0 auto',
          }}>
            Compare taxas em tempo real e descubra quanto você economiza operando com a DAMA
          </p>
        </div>

        {/* Calculator Panel */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '32px',
          marginBottom: '32px',
        }}>
          {/* Input Section */}
          <div className="card-hover glow-effect" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)',
            borderRadius: '24px',
            border: '1px solid rgba(201, 162, 39, 0.2)',
            padding: '32px',
            backdropFilter: 'blur(10px)',
          }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '600',
              marginBottom: '32px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <span style={{
                width: '32px',
                height: '32px',
                background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
              }}>⚙️</span>
              Configure sua Operação
            </h3>

            {/* Currency Selection */}
            <div style={{ marginBottom: '28px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '12px',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}>
                Moeda
              </label>
              <select
                className="select-custom"
                value={selectedCurrency.code}
                onChange={(e) => setSelectedCurrency(currencies.find(c => c.code === e.target.value))}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  fontSize: '16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(201, 162, 39, 0.3)',
                  borderRadius: '12px',
                  color: '#fff',
                  cursor: 'pointer',
                  outline: 'none',
                  transition: 'all 0.3s',
                }}
              >
                {currencies.map(currency => (
                  <option key={currency.code} value={currency.code} style={{ background: '#1a2744', color: '#fff' }}>
                    {currency.flag} {currency.code} - {currency.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Operation Type */}
            <div style={{ marginBottom: '28px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '12px',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}>
                Tipo de Operação
              </label>
              <div style={{ display: 'flex', gap: '12px' }}>
                {['compra', 'venda'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setOperation(type)}
                    style={{
                      flex: 1,
                      padding: '16px 24px',
                      fontSize: '15px',
                      fontWeight: '600',
                      border: operation === type 
                        ? '2px solid #C9A227' 
                        : '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      background: operation === type 
                        ? 'linear-gradient(135deg, rgba(201, 162, 39, 0.2) 0%, rgba(201, 162, 39, 0.05) 100%)' 
                        : 'rgba(255, 255, 255, 0.02)',
                      color: operation === type ? '#C9A227' : 'rgba(255, 255, 255, 0.6)',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}
                  >
                    {type === 'compra' ? '📥 Compra' : '📤 Venda'}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume */}
            <div style={{ marginBottom: '32px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '12px',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}>
                Volume ({selectedCurrency.code})
              </label>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px 20px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(201, 162, 39, 0.3)',
                borderRadius: '12px',
                marginBottom: '12px',
              }}>
                <span style={{ fontSize: '24px', color: '#C9A227' }}>{selectedCurrency.flag}</span>
                <input
                  type="text"
                  value={formatNumber(volume)}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    setVolume(parseInt(value) || 0);
                  }}
                  style={{
                    flex: 1,
                    fontSize: '28px',
                    fontWeight: '600',
                    background: 'transparent',
                    border: 'none',
                    color: '#fff',
                    outline: 'none',
                    fontFamily: 'inherit',
                  }}
                />
                <span style={{ fontSize: '18px', color: 'rgba(255, 255, 255, 0.5)' }}>{selectedCurrency.code}</span>
              </div>
              <input
                type="range"
                min="1000"
                max="1000000"
                step="1000"
                value={volume}
                onChange={(e) => setVolume(parseInt(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '8px',
                fontSize: '12px',
                color: 'rgba(255, 255, 255, 0.4)',
              }}>
                <span>1K</span>
                <span>250K</span>
                <span>500K</span>
                <span>750K</span>
                <span>1M</span>
              </div>
            </div>

            {/* Calculate Button */}
            <button
              onClick={handleCalculate}
              className="pulse-gold"
              disabled={loading || baseRate === 0}
              style={{
                width: '100%',
                padding: '20px 32px',
                fontSize: '18px',
                fontWeight: '700',
                background: loading || baseRate === 0 
                  ? 'rgba(100, 116, 139, 0.5)' 
                  : 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
                border: 'none',
                borderRadius: '16px',
                color: '#0a1628',
                cursor: loading || baseRate === 0 ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s',
                textTransform: 'uppercase',
                letterSpacing: '2px',
              }}
            >
              {loading ? 'Carregando...' : 'Calcular Economia'}
            </button>
          </div>

          {/* Live Rates Section */}
          <div className="card-hover glow-effect" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)',
            borderRadius: '24px',
            border: '1px solid rgba(201, 162, 39, 0.2)',
            padding: '32px',
            backdropFilter: 'blur(10px)',
          }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '600',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <span style={{
                width: '32px',
                height: '32px',
                background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
              }}>📊</span>
              Cotação em Tempo Real: {selectedCurrency.flag} {selectedCurrency.code}/BRL
            </h3>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px',
              background: 'rgba(201, 162, 39, 0.1)',
              borderRadius: '16px',
              marginBottom: '24px',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Taxa Comercial (Compra)
                </div>
                <div style={{
                  fontSize: '48px',
                  fontWeight: '700',
                  fontFamily: "'Playfair Display', serif",
                }}>
                  <span className="gold-gradient">
                    {loading ? '...' : `R$ ${baseRate.toFixed(4)}`}
                  </span>
                </div>
                {!loading && (
                  <div style={{
                    marginTop: '8px',
                    fontSize: '14px',
                    color: pctChange >= 0 ? '#10b981' : '#ef4444',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}>
                    {pctChange >= 0 ? '▲' : '▼'} {Math.abs(pctChange).toFixed(2)}% hoje
                  </div>
                )}
                {lastUpdate && (
                  <div style={{
                    marginTop: '12px',
                    fontSize: '12px',
                    color: 'rgba(255, 255, 255, 0.4)',
                  }}>
                    Atualizado: {lastUpdate.toLocaleTimeString('pt-BR')}
                  </div>
                )}
              </div>
            </div>

            {/* Spread Comparison Mini */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
            }}>
              <div style={{
                padding: '20px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(16, 185, 129, 0.05) 100%)',
                borderRadius: '12px',
                border: '1px solid rgba(16, 185, 129, 0.3)',
              }}>
                <div style={{
                  fontSize: '12px',
                  color: '#10b981',
                  marginBottom: '4px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  DAMA Spread
                </div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: '700',
                  color: '#10b981',
                }}>
                  {damaInst?.spread || 0}%
                </div>
              </div>
              <div style={{
                padding: '20px',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}>
                <div style={{
                  fontSize: '12px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '4px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Média Concorrentes
                </div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: '700',
                  color: '#ef4444',
                }}>
                  {competitors.length > 0 
                    ? (competitors.reduce((a, b) => a + b.spread, 0) / competitors.length).toFixed(1)
                    : '0.0'}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Spread Editor Section */}
        <div className="card-hover glow-effect" style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)',
          borderRadius: '24px',
          border: '1px solid rgba(201, 162, 39, 0.2)',
          padding: '32px',
          marginBottom: '32px',
          backdropFilter: 'blur(10px)',
        }}>
          <h3 style={{
            fontSize: '20px',
            fontWeight: '600',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <span style={{
              width: '32px',
              height: '32px',
              background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
            }}>✏️</span>
            Configurar Spreads
            <span style={{
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.4)',
              fontWeight: '400',
              marginLeft: '8px',
            }}>
              (Clique para editar)
            </span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {institutions.map((inst) => (
              <div
                key={inst.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px 20px',
                  background: inst.premium 
                    ? 'linear-gradient(135deg, rgba(201, 162, 39, 0.15) 0%, rgba(201, 162, 39, 0.05) 100%)' 
                    : 'rgba(255, 255, 255, 0.02)',
                  borderRadius: '12px',
                  border: inst.premium 
                    ? '2px solid rgba(201, 162, 39, 0.5)' 
                    : '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                {inst.premium && (
                  <span style={{
                    background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
                    color: '#0a1628',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                  }}>
                    DAMA
                  </span>
                )}
                
                {editingInstitution === inst.id ? (
                  <input
                    type="text"
                    className="name-input"
                    value={inst.name}
                    onChange={(e) => updateName(inst.id, e.target.value)}
                    onBlur={() => setEditingInstitution(null)}
                    autoFocus
                  />
                ) : (
                  <span 
                    style={{ 
                      flex: 1, 
                      fontSize: '16px', 
                      fontWeight: inst.premium ? '600' : '400',
                      color: inst.premium ? '#C9A227' : '#fff',
                      cursor: 'pointer',
                    }}
                    onClick={() => setEditingInstitution(inst.id)}
                  >
                    {inst.name}
                  </span>
                )}
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>Spread:</span>
                  <input
                    type="number"
                    className="spread-input"
                    value={inst.spread}
                    onChange={(e) => updateSpread(inst.id, e.target.value)}
                    step="0.1"
                    min="0"
                    max="20"
                    style={{
                      color: inst.premium ? '#10b981' : '#fff',
                    }}
                  />
                  <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>%</span>
                </div>
                
                {!inst.premium && (
                  <button
                    className="remove-btn"
                    onClick={() => removeInstitution(inst.id)}
                  >
                    ✕ Remover
                  </button>
                )}
              </div>
            ))}
            
            {/* Add New Institution */}
            {showAddForm ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px 20px',
                background: 'rgba(16, 185, 129, 0.1)',
                borderRadius: '12px',
                border: '1px dashed rgba(16, 185, 129, 0.5)',
              }}>
                <input
                  type="text"
                  className="name-input"
                  placeholder="Nome da instituição"
                  value={newInstitution.name}
                  onChange={(e) => setNewInstitution(prev => ({ ...prev, name: e.target.value }))}
                  style={{ flex: 1, width: 'auto' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>Spread:</span>
                  <input
                    type="number"
                    className="spread-input"
                    placeholder="0.0"
                    value={newInstitution.spread}
                    onChange={(e) => setNewInstitution(prev => ({ ...prev, spread: e.target.value }))}
                    step="0.1"
                    min="0"
                    max="20"
                  />
                  <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>%</span>
                </div>
                <button
                  className="edit-btn"
                  onClick={addInstitution}
                  style={{ background: 'rgba(16, 185, 129, 0.3)', color: '#10b981', borderColor: '#10b981' }}
                >
                  ✓ Adicionar
                </button>
                <button
                  className="remove-btn"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewInstitution({ name: '', spread: '' });
                  }}
                >
                  ✕ Cancelar
                </button>
              </div>
            ) : (
              <button
                className="add-btn"
                onClick={() => setShowAddForm(true)}
              >
                + Adicionar Concorrente
              </button>
            )}
          </div>
        </div>

        {/* Results Section */}
        {showResults && baseRate > 0 && (
          <div className="animate-scale" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)',
            borderRadius: '32px',
            border: '2px solid rgba(201, 162, 39, 0.3)',
            padding: '48px',
            backdropFilter: 'blur(10px)',
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '40px',
            }}>
              <h3 style={{
                fontSize: '28px',
                fontWeight: '600',
                fontFamily: "'Playfair Display', serif",
              }}>
                Comparativo de <span className="gold-gradient">Taxas</span>
              </h3>
              <div style={{
                padding: '16px 32px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(16, 185, 129, 0.1) 100%)',
                borderRadius: '16px',
                border: '2px solid #10b981',
              }}>
                <div style={{
                  fontSize: '12px',
                  color: '#10b981',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  fontWeight: '600',
                }}>
                  Sua Economia com DAMA
                </div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: '700',
                  color: '#10b981',
                }}>
                  {formatCurrency(animatedSavings)}
                  <span style={{
                    fontSize: '16px',
                    marginLeft: '12px',
                    background: 'rgba(16, 185, 129, 0.3)',
                    padding: '4px 12px',
                    borderRadius: '8px',
                  }}>
                    -{savingsPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* Institution Comparison */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {institutions.map((inst, index) => {
                const rate = calculateRate(inst.spread, operation === 'compra');
                const total = calculateTotal(inst.spread);
                const diff = Math.abs(total - damaTotal);
                const maxTotal = Math.max(...institutions.map(i => calculateTotal(i.spread)));
                const barWidth = (total / maxTotal) * 100;
                
                return (
                  <div
                    key={inst.id}
                    className={`animate-in delay-${Math.min(index + 1, 5)}`}
                    style={{
                      opacity: 0,
                      padding: '24px',
                      background: inst.premium 
                        ? 'linear-gradient(135deg, rgba(201, 162, 39, 0.15) 0%, rgba(201, 162, 39, 0.05) 100%)' 
                        : 'rgba(255, 255, 255, 0.02)',
                      borderRadius: '16px',
                      border: inst.premium 
                        ? '2px solid #C9A227' 
                        : '1px solid rgba(255, 255, 255, 0.1)',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {inst.premium && (
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: 'linear-gradient(135deg, #C9A227 0%, #F4D03F 100%)',
                        color: '#0a1628',
                        padding: '6px 16px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                      }}>
                        ★ Recomendado
                      </div>
                    )}
                    
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '200px 1fr 120px 180px 150px',
                      alignItems: 'center',
                      gap: '24px',
                    }}>
                      <div>
                        <div style={{
                          fontSize: '18px',
                          fontWeight: '600',
                          color: inst.premium ? '#C9A227' : '#fff',
                          marginBottom: '4px',
                        }}>
                          {inst.name}
                        </div>
                        <div style={{
                          fontSize: '13px',
                          color: 'rgba(255, 255, 255, 0.4)',
                        }}>
                          Spread: {inst.spread}%
                        </div>
                      </div>
                      
                      <div style={{ position: 'relative', height: '12px' }}>
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(255, 255, 255, 0.1)',
                          borderRadius: '6px',
                        }} />
                        <div 
                          className={inst.premium ? 'savings-bar' : 'competitor-bar'}
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            height: '100%',
                            width: `${barWidth}%`,
                            borderRadius: '6px',
                            transition: 'width 1s ease-out',
                          }} 
                        />
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          fontSize: '12px',
                          color: 'rgba(255, 255, 255, 0.4)',
                          marginBottom: '2px',
                        }}>
                          Taxa
                        </div>
                        <div style={{
                          fontSize: '16px',
                          fontWeight: '600',
                          color: inst.premium ? '#10b981' : '#fff',
                        }}>
                          R$ {rate.toFixed(4)}
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          fontSize: '12px',
                          color: 'rgba(255, 255, 255, 0.4)',
                          marginBottom: '2px',
                        }}>
                          Total ({operation === 'compra' ? 'R$' : selectedCurrency.code})
                        </div>
                        <div style={{
                          fontSize: '18px',
                          fontWeight: '700',
                          color: inst.premium ? '#10b981' : '#fff',
                        }}>
                          {operation === 'compra' 
                            ? formatCurrency(total) 
                            : `${selectedCurrency.symbol} ${formatNumber(total.toFixed(2))}`}
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'right' }}>
                        {!inst.premium && (
                          <>
                            <div style={{
                              fontSize: '12px',
                              color: '#ef4444',
                              marginBottom: '2px',
                            }}>
                              Você perde
                            </div>
                            <div style={{
                              fontSize: '18px',
                              fontWeight: '700',
                              color: '#ef4444',
                            }}>
                              +{formatCurrency(diff)}
                            </div>
                          </>
                        )}
                        {inst.premium && (
                          <div style={{
                            fontSize: '16px',
                            fontWeight: '700',
                            color: '#10b981',
                          }}>
                            Melhor taxa ✓
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary Footer */}
            <div style={{
              marginTop: '40px',
              padding: '32px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(16, 185, 129, 0.05) 100%)',
              borderRadius: '20px',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '32px',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Volume Operado
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#fff',
                }}>
                  {selectedCurrency.symbol} {formatNumber(volume)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Cotação Base
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#C9A227',
                }}>
                  R$ {baseRate.toFixed(4)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Economia Total
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#10b981',
                }}>
                  {formatCurrency(savings)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>
                  Percentual Economizado
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#10b981',
                }}>
                  {savingsPercent}%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer CTA */}
        <div style={{
          marginTop: '48px',
          textAlign: 'center',
          padding: '40px',
          background: 'linear-gradient(135deg, rgba(201, 162, 39, 0.1) 0%, rgba(201, 162, 39, 0.02) 100%)',
          borderRadius: '24px',
          border: '1px solid rgba(201, 162, 39, 0.2)',
        }}>
          <p style={{
            fontSize: '24px',
            fontFamily: "'Playfair Display', serif",
            marginBottom: '16px',
          }}>
            Maximize seus resultados com a <span className="gold-gradient">DAMA Investimentos</span>
          </p>
          <p style={{
            fontSize: '16px',
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '24px',
          }}>
            Assessoria personalizada • Taxas competitivas • Atendimento exclusivo
          </p>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '16px',
            flexWrap: 'wrap',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '12px',
              fontSize: '14px',
            }}>
              <span>📞</span> (92) 9xxxx-xxxx
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '12px',
              fontSize: '14px',
            }}>
              <span>✉️</span> contato@damainvestimentos.com.br
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '12px',
              fontSize: '14px',
            }}>
              <span>📍</span> Manaus, AM
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
