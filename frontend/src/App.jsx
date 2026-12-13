import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export default function App() {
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

  // Fetch brands on tab change
  useEffect(() => {
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedGeneration('');
    setSelectedBrandName('');
    setSelectedModelName('');
    setSelectedGenerationName('');
    setModels([]);
    setGenerations([]);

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
      setSelectedModel('');
      setSelectedModelName('');
      setGenerations([]);
      setSelectedGeneration('');
      setSelectedGenerationName('');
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
      setSelectedGeneration('');
      setSelectedGenerationName('');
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

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    const initData = window.Telegram?.WebApp?.initData || '';
    const payload = {
      type: tab,
      brand: selectedBrand,
      brandName: selectedBrandName,
      model: selectedModel,
      modelName: selectedModelName,
      generation: selectedGeneration,
      generationName: selectedGenerationName,
      yearFrom: yearFrom ? Number(yearFrom) : null,
      priceTo: priceTo ? Number(priceTo) : null,
      engine: engine || null,
      transmission: transmission || null
    };

    fetch(`${API_BASE_URL}/api/subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData
      },
      body: JSON.stringify(payload)
    })
      .then((res) => res.json())
      .then(() => {
        setLoading(false);
        fetchSubscriptions();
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

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h1 className="text-xl font-bold text-center text-[#FAFAFA]">AutoMotoBy Фильтры</h1>

      {/* Card for Form */}
      <div style={{ background: '#18181B', border: '1px solid #27272A', borderRadius: '12px', padding: '16px' }}>
        {/* Tabs */}
        <div style={{ background: '#09090B', padding: '4px', borderRadius: '8px', display: 'flex', gap: '4px', marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => setTab('car')}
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
            onClick={() => setTab('moto')}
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
                <option value="">Любое поколение</option>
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

          {/* Row 4: Engine & Transmission (Car only, or full width if moto) */}
          {tab === 'car' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
              >
                <option value="">Двигатель (любой)</option>
                <option value="gasoline">Бензин</option>
                <option value="diesel">Дизель</option>
                <option value="electro">Электро</option>
                <option value="hybrid">Гибрид</option>
              </select>
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
              >
                <option value="">Коробка (любая)</option>
                <option value="automatic">Автомат</option>
                <option value="manual">Механика</option>
              </select>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: '#FFFFFF',
              color: '#09090B',
              fontWeight: 600,
              border: 'none',
              borderRadius: '8px',
              padding: '12px',
              cursor: 'pointer',
              marginTop: '4px',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? 'Сохранение...' : 'Сохранить подписку'}
          </button>
        </form>
      </div>

      {/* Subscriptions List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h2 className="text-md font-semibold text-[#FAFAFA]">Активные подписки</h2>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-[#A1A1AA]">Нет активных подписок</p>
        ) : (
          subscriptions.map((sub) => {
            const title = `${sub.brandName || 'Любая марка'} ${sub.modelName || ''} ${sub.generationName ? `(${sub.generationName})` : ''}`.trim();
            const details = [
              sub.type === 'car' ? 'Авто' : 'Мото',
              sub.yearFrom ? `от ${sub.yearFrom} г.` : null,
              sub.priceTo ? `до ${sub.priceTo} $` : null,
              sub.engine ? `двигатель: ${sub.engine}` : null,
              sub.transmission ? `коробка: ${sub.transmission}` : null
            ].filter(Boolean).join(', ');

            return (
              <div
                key={sub._id || sub.id}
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: '#FAFAFA', fontWeight: 500, fontSize: '14px' }}>
                    {title}
                  </span>
                  <span style={{ color: '#A1A1AA', fontSize: '12px' }}>
                    {details}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(sub._id || sub.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#A1A1AA',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    borderRadius: '6px'
                  }}
                  title="Удалить подписку"
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

