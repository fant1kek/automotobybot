import React, { useState, useEffect, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [activeNavTab, setActiveNavTab] = useState('create'); // 'create' or 'filters'
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const dragStartRef = useRef(null);
  const navRef = useRef(null);
  const hapticTriggeredRef = useRef(false);
  const [tab, setTab] = useState('car'); // 'car' or 'moto'
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [generations, setGenerations] = useState([]);

  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedGeneration, setSelectedGeneration] = useState('');
  const [selectedBrandName, setSelectedBrandName] = useState('');
  const [selectedModelName, setSelectedModelName] = useState('');
  const [selectedGenerationName, setSelectedGenerationName] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [engine, setEngine] = useState('');
  const [transmission, setTransmission] = useState('');

  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingSubId, setEditingSubId] = useState(null);

  // Telegram WebApp init & viewport height sync
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') {
        tg.disableVerticalSwipes();
      }

      const updateAppHeight = () => {
        const height = tg.viewportStableHeight || window.innerHeight;
        document.documentElement.style.setProperty('--app-height', `${height}px`);
      };

      updateAppHeight();
      tg.onEvent('viewportChanged', updateAppHeight);

      return () => {
        tg.offEvent('viewportChanged', updateAppHeight);
      };
    } else {
      document.documentElement.style.setProperty('--app-height', '100dvh');
    }
  }, []);

  // Fetch brands on tab change
  useEffect(() => {
    const path = tab === 'car' ? 'offer-types/cars/catalog/brand-items' : 'offer-types/moto/catalog/brand-items';
    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setBrands(data);
        } else {
          setBrands([]);
        }
      })
      .catch((err) => console.error('Error fetching brands:', err));
  }, [tab]);

  // Fetch models when brand changes
  useEffect(() => {
    if (!selectedBrand) {
      setModels([]);
      setGenerations([]);
      return;
    }

    const path = tab === 'car'
      ? `offer-types/cars/catalog/brand-items/${selectedBrand}/models`
      : `offer-types/moto/catalog/brand-items/${selectedBrand}/models`;

    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setModels(data);
        } else {
          setModels([]);
        }
      })
      .catch((err) => console.error('Error fetching models:', err));
  }, [selectedBrand, tab]);

  // Fetch generations when model changes (cars only)
  useEffect(() => {
    if (tab !== 'car' || !selectedBrand || !selectedModel) {
      setGenerations([]);
      return;
    }

    const path = `offer-types/cars/catalog/brand-items/${selectedBrand}/models/${selectedModel}/generations`;

    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setGenerations(data);
        } else {
          setGenerations([]);
        }
      })
      .catch((err) => console.error('Error fetching generations:', err));
  }, [selectedModel, selectedBrand, tab]);

  // Fetch user subscriptions
  const fetchSubscriptions = () => {
    const initData = window.Telegram?.WebApp?.initData || '';
    fetch(`${API_BASE_URL}/api/subscriptions`, {
      headers: {
        'X-Telegram-Init-Data': initData
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setSubscriptions(data);
        }
      })
      .catch((err) => console.error('Error fetching subscriptions:', err));
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const resetForm = () => {
    setEditingSubId(null);
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedGeneration('');
    setSelectedBrandName('');
    setSelectedModelName('');
    setSelectedGenerationName('');
    setYearFrom('');
    setPriceTo('');
    setEngine('');
    setTransmission('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    const initData = window.Telegram?.WebApp?.initData || '';
    const payload = {
      type: tab,
      brandId: selectedBrand,
      brandName: selectedBrandName,
      modelId: selectedModel,
      modelName: selectedModelName,
      generationId: selectedGeneration,
      generationName: selectedGenerationName,
      yearFrom: yearFrom ? Number(yearFrom) : null,
      price: priceTo ? Number(priceTo) : null,
      engineType: engine || null,
      transmission: transmission || null
    };

    const url = editingSubId
      ? `${API_BASE_URL}/api/subscriptions/${editingSubId}`
      : `${API_BASE_URL}/api/subscriptions`;
    const method = editingSubId ? 'PUT' : 'POST';

    fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData
      },
      body: JSON.stringify(payload)
    })
      .then((res) => res.json())
      .then(() => {
        setLoading(false);
        resetForm();
        fetchSubscriptions();
        setActiveNavTab('filters');
      })
      .catch((err) => {
        console.error('Error saving subscription:', err);
        setLoading(false);
      });
  };

  const handleDelete = (id) => {
    const initData = window.Telegram?.WebApp?.initData || '';
    fetch(`${API_BASE_URL}/api/subscriptions/${id}`, {
      method: 'DELETE',
      headers: {
        'X-Telegram-Init-Data': initData
      }
    })
      .then(() => {
        fetchSubscriptions();
      })
      .catch((err) => console.error('Error deleting subscription:', err));
  };

  const handleEdit = (sub) => {
    setEditingSubId(sub.subId);
    if (sub.type) setTab(sub.type);
    setSelectedBrand(sub.brandId || '');
    setSelectedBrandName(sub.brandName || '');
    setSelectedModel(sub.modelId || '');
    setSelectedModelName(sub.modelName || '');
    setSelectedGeneration(sub.generationId || '');
    setSelectedGenerationName(sub.generationName || '');
    setYearFrom(sub.yearFrom ? String(sub.yearFrom) : '');
    setPriceTo(sub.price ? String(sub.price) : '');
    setEngine(sub.engineType || '');
    setTransmission(sub.transmission || '');
    setActiveNavTab('create');
  };

  const activeCount = subscriptions.length;

  return (
    <div className="app-container" style={{ maxWidth: '520px', margin: '0 auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h1 className="text-xl font-bold text-center text-[#FAFAFA]">
        {activeNavTab === 'create'
          ? (editingSubId ? 'Редактирование фильтра' : 'AutoMotoBy Фильтры')
          : 'Мои фильтры'}
      </h1>

      {activeNavTab === 'create' ? (
        <div style={{ background: '#18181B', border: '1px solid #27272A', borderRadius: '12px', padding: '16px' }}>
          {/* Tabs */}
          <div style={{ background: '#09090B', padding: '4px', borderRadius: '8px', display: 'flex', gap: '4px', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => {
                setTab('car');
                resetForm();
                setEditingSubId(null);
                setTab('car');
              }}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '14px',
                background: tab === 'car' ? '#6366F1' : '#27272A',
                color: '#FAFAFA',
                transition: 'background 0.2s'
              }}
            >
              Авто
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('moto');
                resetForm();
                setEditingSubId(null);
                setTab('moto');
              }}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '14px',
                background: tab === 'moto' ? '#6366F1' : '#27272A',
                color: '#FAFAFA',
                transition: 'background 0.2s'
              }}
            >
              Мото
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Row 1: Brand */}
            <div>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedBrand(val);
                  const found = brands.find((b) => String(b.id) === String(val));
                  setSelectedBrandName(found ? found.name : '');
                  setSelectedModel('');
                  setSelectedModelName('');
                  setSelectedGeneration('');
                  setSelectedGenerationName('');
                }}
              >
                <option value="">Все марки</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 2: Model & Generation */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select
                value={selectedModel}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedModel(val);
                  const found = models.find((m) => String(m.id) === String(val));
                  setSelectedModelName(found ? found.name : '');
                  setSelectedGeneration('');
                  setSelectedGenerationName('');
                }}
                disabled={!selectedBrand}
                style={{ opacity: !selectedBrand ? 0.5 : 1 }}
              >
                <option value="">Все модели</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              {tab === 'car' ? (
                <select
                  value={selectedGeneration}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedGeneration(val);
                    const found = generations.find((g) => String(g.id) === String(val));
                    setSelectedGenerationName(found ? found.name : '');
                  }}
                  disabled={!selectedModel || generations.length === 0}
                  style={{ opacity: (!selectedModel || generations.length === 0) ? 0.5 : 1 }}
                >
                  <option value="">Поколение</option>
                  {generations.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div />
              )}
            </div>

            {/* Row 3: Year from & Price to */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input
                type="number"
                placeholder="Год от"
                value={yearFrom}
                onChange={(e) => setYearFrom(e.target.value)}
              />
              <input
                type="number"
                placeholder="Цена до ($)"
                value={priceTo}
                onChange={(e) => setPriceTo(e.target.value)}
              />
            </div>

            {/* Row 4: Engine & Transmission (Car only) */}
            {tab === 'car' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select
                  value={engine}
                  onChange={(e) => setEngine(e.target.value)}
                >
                  <option value="">Двигатель</option>
                  <option value="gasoline">Бензин</option>
                  <option value="diesel">Дизель</option>
                  <option value="electro">Электро</option>
                  <option value="hybrid">Гибрид</option>
                </select>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                >
                  <option value="">Коробка</option>
                  <option value="automatic">Автомат</option>
                  <option value="manual">Механика</option>
                </select>
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  flex: 1,
                  background: '#FFFFFF',
                  color: '#09090B',
                  fontWeight: 600,
                  border: 'none',
                  borderRadius: '8px',
                  padding: '12px',
                  cursor: 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {loading ? 'Сохранение...' : (editingSubId ? 'Сохранить изменения' : 'Сохранить подписку')}
              </button>
              {editingSubId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveNavTab('filters');
                  }}
                  style={{
                    background: '#27272A',
                    color: '#FAFAFA',
                    fontWeight: 600,
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px 16px',
                    cursor: 'pointer'
                  }}
                >
                  Отмена
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {subscriptions.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] text-center" style={{ marginTop: '32px' }}>Нет активных подписок</p>
          ) : (
            subscriptions.map((sub) => {
              const title = `${sub.brandName || 'Любая марка'} ${sub.modelName || ''} ${sub.generationName ? `(${sub.generationName})` : ''}`.trim();
              const details = [
                sub.type === 'car' ? 'Авто' : 'Мото',
                sub.yearFrom ? `от ${sub.yearFrom} г.` : null,
                sub.price ? `до ${sub.price} $` : null,
                sub.engineType ? `двигатель: ${sub.engineType}` : null,
                sub.transmission ? `коробка: ${sub.transmission}` : null
              ].filter(Boolean).join(', ');

              return (
                <div
                  key={sub._id || sub.subId}
                  style={{
                    background: '#18181B',
                    border: '1px solid #27272A',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '75%' }}>
                    <span style={{ color: '#FAFAFA', fontWeight: 500, fontSize: '14px', wordBreak: 'break-word' }}>
                      {title}
                    </span>
                    <span style={{ color: '#A1A1AA', fontSize: '12px', wordBreak: 'break-word' }}>
                      {details}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleEdit(sub)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#A1A1AA',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Редактировать"
                    >
                      {/* Pencil Icon */}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(sub.subId)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#A1A1AA',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Удалить"
                    >
                      {/* Trash/Close Icon */}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Floating Capsule Nav Bar */}
      <nav 
        ref={navRef}
        className={`bottom-nav ${activeNavTab === 'filters' && !isDragging ? 'tab-saved' : ''}`}
        onPointerDown={(e) => {
          const navEl = navRef.current;
          if (!navEl) return;
          const rect = navEl.getBoundingClientRect();
          const pillWidth = rect.width / 2 - 9;
          const navLeft = rect.left + 6;
          const navWidth = rect.width - 12;
          
          dragStartRef.current = {
            startX: e.clientX,
            startProgress: activeNavTab === 'filters' ? 1 : 0,
            hasMoved: false
          };
          hapticTriggeredRef.current = false;
        }}
        onPointerMove={(e) => {
          if (!dragStartRef.current || !navRef.current) return;
          const dx = e.clientX - dragStartRef.current.startX;
          if (!dragStartRef.current.hasMoved && Math.abs(dx) > 5) {
            dragStartRef.current.hasMoved = true;
            setIsDragging(true);
            try {
              e.target.setPointerCapture(e.pointerId);
            } catch (err) {}
          }

          if (dragStartRef.current.hasMoved) {
            const rect = navRef.current.getBoundingClientRect();
            const pillWidth = rect.width / 2 - 9;
            const navWidth = rect.width - 12 - pillWidth;
            const navLeft = rect.left + 6 + pillWidth / 2;
            
            const rawProgress = (e.clientX - navLeft) / navWidth;
            const progress = Math.min(1, Math.max(0, rawProgress));
            setDragProgress(progress);

            if (!hapticTriggeredRef.current && Math.abs(progress - 0.5) < 0.05) {
              hapticTriggeredRef.current = true;
              try {
                window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
              } catch (err) {}
            }
          }
        }}
        onPointerUp={(e) => {
          if (!dragStartRef.current) return;
          if (dragStartRef.current.hasMoved) {
            const finalProgress = dragProgress;
            const targetTab = finalProgress >= 0.5 ? 'filters' : 'create';
            if (targetTab === 'create' && activeNavTab !== 'create') {
              resetForm();
            }
            setActiveNavTab(targetTab);
          }
          setIsDragging(false);
          dragStartRef.current = null;
          hapticTriggeredRef.current = false;
        }}
        onPointerCancel={() => {
          setIsDragging(false);
          dragStartRef.current = null;
          hapticTriggeredRef.current = false;
        }}
        style={{
          position: 'fixed',
          left: '16px',
          right: '16px',
          bottom: 'calc(12px + env(safe-area-inset-bottom, 8px))',
          maxWidth: '488px',
          margin: '0 auto',
          zIndex: 50,
          background: 'rgba(24, 24, 27, 0.92)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1px solid #27272A',
          borderRadius: '999px',
          padding: '6px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
        }}
      >
        <div 
          className="nav-indicator" 
          style={
            isDragging 
              ? { transform: `translateX(${dragProgress * 100}%)`, transition: 'none' } 
              : {}
          }
        />
        {/* Button 1: Create */}
        <button
          type="button"
          onClick={() => {
            if (activeNavTab !== 'create') {
              resetForm();
            }
            setActiveNavTab('create');
          }}
          style={{
            position: 'relative',
            zIndex: 2,
            height: '44px',
            borderRadius: '999px',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            background: 'transparent',
            color: activeNavTab === 'create' ? '#FAFAFA' : '#A1A1AA',
            fontSize: '13px',
            fontWeight: 500,
            transition: 'color 0.2s ease'
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
          <span>Создать</span>
        </button>

        {/* Button 2: My Filters */}
        <button
          type="button"
          onClick={() => setActiveNavTab('filters')}
          style={{
            position: 'relative',
            zIndex: 2,
            height: '44px',
            borderRadius: '999px',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            background: 'transparent',
            color: activeNavTab === 'filters' ? '#FAFAFA' : '#A1A1AA',
            fontSize: '13px',
            fontWeight: 500,
            transition: 'color 0.2s ease'
          }}
        >
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            {activeCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-4px',
                right: '-6px',
                background: '#6366F1',
                color: '#FAFAFA',
                fontSize: '9px',
                fontWeight: 600,
                padding: '1px 4px',
                borderRadius: '999px',
                lineHeight: '10px',
                minWidth: '14px',
                textAlign: 'center'
              }}>
                {activeCount}
              </span>
            )}
          </div>
          <span>Мои фильтры</span>
        </button>
      </nav>
    </div>
  );
}
