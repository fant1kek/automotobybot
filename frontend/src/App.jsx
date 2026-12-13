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
    setModels([]);
    setGenerations([]);

    const path = tab === 'car' ? 'offer-types/cars/filters/main/init' : 'offer-types/motorcycles/filters/main/init';
    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        // Find brand filter options
        const brandFilter = data.parameters?.find((p) => p.name === 'brand');
        if (brandFilter && brandFilter.options) {
          setBrands(brandFilter.options);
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
      setGenerations([]);
      setSelectedGeneration('');
      return;
    }

    const path = tab === 'car'
      ? `offer-types/cars/filters/main/init?brand[0]=${selectedBrand}`
      : `offer-types/motorcycles/filters/main/init?brand[0]=${selectedBrand}`;

    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        const modelFilter = data.parameters?.find((p) => p.name === 'model');
        if (modelFilter && modelFilter.options) {
          setModels(modelFilter.options);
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
      return;
    }

    const path = `offer-types/cars/filters/main/init?brand[0]=${selectedBrand}&model[0]=${selectedModel}`;

    fetch(`/api/av?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data) => {
        const genFilter = data.parameters?.find((p) => p.name === 'generation');
        if (genFilter && genFilter.options) {
          setGenerations(genFilter.options);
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
      model: selectedModel,
      generation: selectedGeneration,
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
    <div className="max-w-md mx-auto p-4 min-h-screen flex flex-col gap-4">
      <h1 className="text-xl font-bold text-center text-[#FAFAFA]">AutoMotoBy Фильтры</h1>

      {/* Tabs */}
      <div className="flex bg-[#18181B] p-1 rounded-[10px] border border-[#27272A]">
        <button
          type="button"
          onClick={() => setTab('car')}
          className={`flex-1 py-2 text-sm font-medium rounded-[8px] transition-colors ${
            tab === 'car' ? 'bg-[#6366F1] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          Авто
        </button>
        <button
          type="button"
          onClick={() => setTab('moto')}
          className={`flex-1 py-2 text-sm font-medium rounded-[8px] transition-colors ${
            tab === 'moto' ? 'bg-[#6366F1] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          Мото
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 bg-[#18181B] p-4 rounded-[10px] border border-[#27272A]">
        {/* Row 1: Brand -> Model -> Generation */}
        <div className="flex flex-col gap-2">
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1]"
          >
            <option value="">Все марки</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={!selectedBrand}
            className="bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1] disabled:opacity-50"
          >
            <option value="">Все модели</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          {tab === 'car' && (
            <select
              value={selectedGeneration}
              onChange={(e) => setSelectedGeneration(e.target.value)}
              disabled={!selectedModel || generations.length === 0}
              className="bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1] disabled:opacity-50"
            >
              <option value="">Любое поколение</option>
              {generations.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Row 2: Year from & Price to */}
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Год от"
            value={yearFrom}
            onChange={(e) => setYearFrom(e.target.value)}
            className="flex-1 bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1]"
          />
          <input
            type="number"
            placeholder="Цена до ($)"
            value={priceTo}
            onChange={(e) => setPriceTo(e.target.value)}
            className="flex-1 bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1]"
          />
        </div>

        {/* Row 3: Engine & Transmission (Car only) */}
        {tab === 'car' && (
          <div className="flex gap-2">
            <select
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              className="flex-1 bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1]"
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
              className="flex-1 bg-[#09090B] border border-[#27272A] rounded-[10px] p-2.5 text-[#FAFAFA] text-sm focus:outline-none focus:border-[#6366F1]"
            >
              <option value="">Коробка (любая)</option>
              <option value="automatic">Автомат</option>
              <option value="manual">Механика</option>
            </select>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 bg-[#FFFFFF] text-[#09090B] font-semibold py-2.5 rounded-[10px] text-sm hover:opacity-95 transition-opacity disabled:opacity-50"
        >
          {loading ? 'Сохранение...' : 'Сохранить подписку'}
        </button>
      </form>

      {/* Subscriptions List */}
      <div className="flex flex-col gap-2">
        <h2 className="text-md font-semibold text-[#FAFAFA]">Активные подписки</h2>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-[#A1A1AA]">Нет активных подписок</p>
        ) : (
          subscriptions.map((sub) => (
            <div
              key={sub._id || sub.id}
              className="bg-[#18181B] border border-[#27272A] rounded-[10px] p-3 flex justify-between items-center"
            >
              <div className="flex flex-col text-xs text-[#A1A1AA] gap-1">
                <span className="text-sm text-[#FAFAFA] font-medium uppercase">
                  {sub.type === 'car' ? '🚗 Авто' : '🏍 Мото'} (Марка: {sub.brand || 'любая'})
                </span>
                <span>
                  {sub.yearFrom ? `От ${sub.yearFrom}г.` : ''} {sub.priceTo ? `До $${sub.priceTo}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(sub._id || sub.id)}
                className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded border border-red-900/50"
              >
                Удалить
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
