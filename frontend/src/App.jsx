import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BELARUS_LOCATIONS } from './data/belarusLocations';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const YEAR_OPTIONS = Array.from({ length: 2026 - 1970 + 1 }, (_, i) => 2026 - i);

const CAPACITY_OPTIONS = [
  '0.6',
  '0.8',
  ...Array.from({ length: 81 }, (_, i) => (1.0 + i * 0.1).toFixed(1))
];

const MOTO_CAPACITY_OPTIONS = [
  '50', '125', '250', '300', '400', '500', '600', '650',
  '750', '800', '900', '1000', '1100', '1200', '1400', '1600', '1800', '2000'
];

const ENGINE_LABELS = {
  gasoline: 'бензин',
  petrol: 'бензин',
  diesel: 'дизель',
  electro: 'электро',
  electric: 'электро',
  hybrid: 'гибрид'
};

const TRANSMISSION_LABELS = {
  automatic: 'автомат',
  manual: 'механика'
};

const POPULAR_BRANDS = [
  'Audi', 'BMW', 'Mercedes-Benz', 'Volkswagen', 'Toyota',
  'Ford', 'Opel', 'Renault', 'Mazda', 'Nissan', 'Skoda', 'Volvo'
];

function getSeasonTheme() {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('season');
    if (param === 'winter' || param === 'spring' || param === 'summer' || param === 'autumn' || param === 'halloween') {
      return param;
    }
  }
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  if (month === 11 || (month === 0 && day <= 15)) return 'winter';
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if ((month === 9 && day >= 25) || (month === 10 && day <= 2)) return 'halloween';
  if (month >= 8 && month <= 10) return 'autumn';
  return null;
}

function useDropdownPosition(isOpen, containerRef, hasSearch = false) {
  const [position, setPosition] = useState({ openUp: false, maxHeight: 260 });

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const topMargin = 16;
      const bottomMargin = 20;
      const spaceBelow = viewportHeight - rect.bottom - bottomMargin;
      const spaceAbove = rect.top - topMargin;
      const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
      const availableSpace = openUp ? spaceAbove : spaceBelow;
      const chromeHeight = hasSearch ? 62 : 20;
      const maxHeight = Math.max(120, Math.min(260, Math.floor(availableSpace - chromeHeight)));
      setPosition({ openUp, maxHeight });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, containerRef, hasSearch]);

  return position;
}

function SearchableSelect({
  value,
  onChange,
  options, // Array of { id, name } or string/number values
  placeholder,
  allOptionLabel = 'Все',
  disabled = false,
  allowClear = true,
  isBrand = false,
  tab = 'car',
  popularBrands = [],
  searchable = true
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const { openUp, maxHeight } = useDropdownPosition(isOpen, containerRef, searchable);

  // Normalize options to [{ id, name }]
  const normalizedOptions = options.map(opt => {
    if (typeof opt === 'object' && opt !== null) {
      return { id: String(opt.id), name: String(opt.name) };
    }
    return { id: String(opt), name: String(opt) };
  });

  const selectedOpt = normalizedOptions.find(o => o.id === String(value));
  const displayText = selectedOpt ? selectedOpt.name : placeholder;

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Autofocus input when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      if (searchable) {
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
          }
        }, 50);
      }
    }
  }, [isOpen, searchable]);

  const query = searchQuery.trim().toLowerCase();

  // Filter options based on query
  const filteredOptions = normalizedOptions.filter(o =>
    o.name.toLowerCase().includes(query)
  );

  // Popular brands section (only if isBrand and query is empty)
  let popularList = [];
  let otherList = filteredOptions;

  if (isBrand && !query) {
    const fallbackBrands = ['Audi', 'BMW', 'Mercedes-Benz', 'Volkswagen', 'Toyota', 'Geely'];
    const backendPopularForType = popularBrands
      .filter(item => item.type === tab)
      .map(item => item.brandName);

    const mergedNames = [...backendPopularForType, ...fallbackBrands];
    // Remove duplicates while preserving order
    const uniqueNames = [];
    for (const name of mergedNames) {
      if (!uniqueNames.some(n => n.toLowerCase() === name.toLowerCase())) {
        uniqueNames.push(name);
      }
    }

    const slicedNames = uniqueNames.slice(0, 6);
    const popularSet = new Set(slicedNames.map(b => b.toLowerCase()));

    popularList = normalizedOptions.filter(o => popularSet.has(o.name.toLowerCase()));
    // Sort popular list in the order of slicedNames
    popularList.sort((a, b) => {
      const idxA = slicedNames.findIndex(pb => pb.toLowerCase() === a.name.toLowerCase());
      const idxB = slicedNames.findIndex(pb => pb.toLowerCase() === b.name.toLowerCase());
      return idxA - idxB;
    });

    const popularIds = new Set(popularList.map(o => o.id));
    otherList = normalizedOptions.filter(o => !popularIds.has(o.id));
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          backgroundColor: '#09090B',
          color: selectedOpt ? '#FAFAFA' : '#A1A1AA',
          border: '1px solid #27272A',
          borderRadius: '8px',
          padding: '10px 36px 10px 12px',
          fontSize: '14px',
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          position: 'relative',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23A1A1AA' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 12px center',
          backgroundSize: '16px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        {displayText}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className="dropdown-panel"
          style={{
            position: 'absolute',
            ...(openUp ? { bottom: 'calc(100% + 4px)', top: 'auto' } : { top: 'calc(100% + 4px)', bottom: 'auto' }),
            left: 0,
            right: 0,
            background: '#18181B',
            border: '1px solid #27272A',
            borderRadius: '12px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            padding: '8px',
            boxSizing: 'border-box'
          }}
        >
          {/* Search Input Row */}
          {searchable && (
          <div style={{ position: 'relative', marginBottom: '6px' }}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#A1A1AA"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none'
              }}
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              ref={inputRef}
              type="text"
              placeholder="Поиск..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: '#09090B',
                border: '1px solid #27272A',
                borderRadius: '8px',
                padding: '8px 32px 8px 32px',
                fontSize: '16px',
                color: '#FAFAFA',
                boxSizing: 'border-box',
                outline: 'none'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#A1A1AA',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItem: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
          </div>
          )}

          {/* Options List */}
          <div
            style={{
              maxHeight: `${maxHeight}px`,
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px'
            }}
            className="searchable-list"
          >
            {/* Reset / All Option */}
            {allowClear && (
            <div
              onClick={() => {
                onChange('');
                setIsOpen(false);
              }}
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: !value ? '#27272A' : 'transparent',
                color: '#FAFAFA',
                fontSize: '14px',
                fontWeight: !value ? 500 : 400
              }}
              onMouseEnter={(e) => {
                if (value !== '') e.currentTarget.style.background = '#27272A';
              }}
              onMouseLeave={(e) => {
                if (value !== '') e.currentTarget.style.background = 'transparent';
              }}
            >
              <span>{allOptionLabel}</span>
              {!value && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              )}
            </div>
            )}

            {/* Popular Section (Brands only when no query) */}
            {isBrand && !query && popularList.length > 0 && (
              <>
                <div style={{ padding: '6px 12px 4px 12px', fontSize: '11px', fontWeight: 600, color: '#A1A1AA', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Популярные
                </div>
                {popularList.map(opt => {
                  const isSelected = String(value) === opt.id;
                  return (
                    <div
                      key={`pop-${opt.id}`}
                      onClick={() => {
                        onChange(opt.id, opt.name);
                        setIsOpen(false);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: isSelected ? '#27272A' : 'transparent',
                        color: '#FAFAFA',
                        fontSize: '14px',
                        fontWeight: isSelected ? 500 : 400
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) e.currentTarget.style.background = '#27272A';
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      <span>{opt.name}</span>
                      {isSelected && (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      )}
                    </div>
                  );
                })}
                <div style={{ height: '1px', background: '#27272A', margin: '4px 8px' }} />
                <div style={{ padding: '6px 12px 4px 12px', fontSize: '11px', fontWeight: 600, color: '#A1A1AA', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Все марки
                </div>
              </>
            )}

            {/* Main Options / Other List */}
            {otherList.map(opt => {
              const isSelected = String(value) === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => {
                    onChange(opt.id, opt.name);
                    setIsOpen(false);
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: isSelected ? '#27272A' : 'transparent',
                    color: '#FAFAFA',
                    fontSize: '14px',
                    fontWeight: isSelected ? 500 : 400
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = '#27272A';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span>{opt.name}</span>
                  {isSelected && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  )}
                </div>
              );
            })}

            {otherList.length === 0 && (!isBrand || query || popularList.length === 0) && filteredOptions.length === 0 && (
              <div style={{ padding: '16px', textAlign: 'center', color: '#A1A1AA', fontSize: '14px' }}>
                Ничего не найдено
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MultiSelect({
  values = [],
  onChange,
  options,
  placeholder = 'Любая область',
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const { openUp, maxHeight } = useDropdownPosition(isOpen, containerRef, false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const toggleOption = (opt) => {
    if (values.includes(opt)) {
      onChange(values.filter(v => v !== opt));
    } else {
      onChange([...values, opt]);
    }
  };

  let displayText = placeholder;
  if (values.length === 1) {
    displayText = values[0];
  } else if (values.length > 1) {
    displayText = `Выбрано: ${values.length}`;
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          backgroundColor: '#09090B',
          color: values.length > 0 ? '#FAFAFA' : '#A1A1AA',
          border: '1px solid #27272A',
          borderRadius: '8px',
          padding: '10px 36px 10px 12px',
          fontSize: '14px',
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          position: 'relative',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23A1A1AA' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 12px center',
          backgroundSize: '16px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        {displayText}
      </button>

      {isOpen && (
        <div
          className="dropdown-panel"
          style={{
            position: 'absolute',
            ...(openUp ? { bottom: 'calc(100% + 4px)', top: 'auto' } : { top: 'calc(100% + 4px)', bottom: 'auto' }),
            left: 0,
            right: 0,
            background: '#18181B',
            border: '1px solid #27272A',
            borderRadius: '12px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            padding: '8px',
            boxSizing: 'border-box'
          }}
        >
          <div
            style={{
              maxHeight: `${maxHeight}px`,
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px'
            }}
            className="searchable-list"
          >
            {options.map((opt) => {
              const isSelected = values.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: isSelected ? 'rgba(99, 102, 241, 0.14)' : 'transparent',
                    color: isSelected ? '#FAFAFA' : '#D4D4D8',
                    fontSize: '14px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {opt}
                  </span>
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      minWidth: '18px',
                      borderRadius: '4px',
                      border: `1.5px solid ${isSelected ? '#6366F1' : '#52525B'}`,
                      backgroundColor: isSelected ? '#6366F1' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isSelected && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [activeNavTab, setActiveNavTab] = useState('create'); // 'create' or 'filters'
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const didDragRef = useRef(false);
  const dragStartRef = useRef(null);
  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const navRef = useRef(null);
  const scrollContainerRef = useRef(null);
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
  const [yearTo, setYearTo] = useState('');
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [capacityFrom, setCapacityFrom] = useState('');
  const [capacityTo, setCapacityTo] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [driveType, setDriveType] = useState('');
  const [regions, setRegions] = useState([]);
  const [city, setCity] = useState('');
  const [mileageTo, setMileageTo] = useState('');
  const [condition, setCondition] = useState('');
  const [sellerType, setSellerType] = useState('all');
  const [engine, setEngine] = useState('');
  const [transmission, setTransmission] = useState('');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const [subscriptions, setSubscriptions] = useState([]);
  const [popularBrands, setPopularBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(true);
  const [editingSubId, setEditingSubId] = useState(null);

  const [isNavVisible, setIsNavVisible] = useState(true);
  const [safeTopPx, setSafeTopPx] = useState(0);
  const [safeBottomPx, setSafeBottomPx] = useState(0);
  const [isIOS] = useState(() => {
    const tgPlatform = window.Telegram?.WebApp?.platform;
    if (tgPlatform) return tgPlatform === 'ios';
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  });

  useEffect(() => {
    let lastScrollTop = 0;
    const handleScroll = (e) => {
      const target = e.target;
      if (target instanceof HTMLElement && target.closest('.select-dropdown, .custom-dropdown, .dropdown-panel, .searchable-list')) return;

      const currentScrollTop =
        target === document || target === document.documentElement
          ? window.scrollY || document.documentElement.scrollTop
          : target.scrollTop;

      if (typeof currentScrollTop !== 'number') return;
      if (Math.abs(currentScrollTop - lastScrollTop) < 12) return;

      if (currentScrollTop <= 20) {
        setIsNavVisible(true);
      } else if (currentScrollTop > lastScrollTop) {
        setIsNavVisible(false);
      } else {
        setIsNavVisible(true);
      }
      lastScrollTop = currentScrollTop;
    };

    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, []);

  // Telegram WebApp init & viewport height sync
  useEffect(() => {
    let visibilityTimer = null;
    const forceAndroidRepaint = () => {
      if (document.visibilityState === 'hidden') return;
      const el = scrollContainerRef.current || document.getElementById('root');
      if (el) {
        el.style.width = '99.9%';
        void el.offsetHeight; // принудительный reflow браузера
        requestAnimationFrame(() => {
          el.style.width = '';
        });
      }
    };
    const handleVisibilityChange = () => {
      forceAndroidRepaint();
      clearTimeout(visibilityTimer);
      visibilityTimer = setTimeout(forceAndroidRepaint, 120);
    };
    window.addEventListener('focus', forceAndroidRepaint);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', forceAndroidRepaint);

    const tg = window.Telegram?.WebApp;
    if (tg && typeof tg.onEvent === 'function') {
      tg.onEvent('activated', forceAndroidRepaint);
    }

    try {
      if (tg) {
        if (typeof tg.ready === 'function') tg.ready();
        if (typeof tg.expand === 'function') tg.expand();
        tg.setHeaderColor?.('#09090B');
        tg.setBackgroundColor?.('#09090B');
        if (typeof tg.disableVerticalSwipes === 'function') {
          tg.disableVerticalSwipes();
        }

        const isMobileApp = ['ios', 'android', 'android_x'].includes(tg.platform);
        if (isMobileApp) {
          tg.requestFullscreen?.();
        }

        const updateSafeAreas = () => {
          const safeTop = tg.safeAreaInset?.top || 0;
          const contentTop = tg.contentSafeAreaInset?.top || 0;
          const total = safeTop + contentTop;

          if (total > 0) {
            setSafeTopPx(total);
          } else if (isMobileApp && tg.isFullscreen) {
            setSafeTopPx(94);
          } else {
            setSafeTopPx(0);
          }

          const safeBottom = tg.safeAreaInset?.bottom || 0;
          const contentBottom = tg.contentSafeAreaInset?.bottom || 0;
          setSafeBottomPx(safeBottom + contentBottom);
        };

        updateSafeAreas();
        setTimeout(updateSafeAreas, 100);
        setTimeout(updateSafeAreas, 350);

        tg.onEvent?.('safeAreaChanged', updateSafeAreas);
        tg.onEvent?.('contentSafeAreaChanged', updateSafeAreas);
        tg.onEvent?.('fullscreenChanged', updateSafeAreas);

        const updateAppHeight = () => {
          try {
            const height = tg.viewportStableHeight || window.innerHeight;
            document.documentElement.style.setProperty('--app-height', `${height}px`);
          } catch (e) {
            console.warn(e);
          }
        };

        updateAppHeight();
        if (typeof tg.onEvent === 'function') {
          tg.onEvent('viewportChanged', updateAppHeight);
        }

        return () => {
          clearTimeout(visibilityTimer);
          window.removeEventListener('focus', forceAndroidRepaint);
          document.removeEventListener('visibilitychange', handleVisibilityChange);
          window.removeEventListener('pageshow', forceAndroidRepaint);
          if (tg && typeof tg.offEvent === 'function') {
            tg.offEvent('activated', forceAndroidRepaint);
            tg.offEvent('safeAreaChanged', updateSafeAreas);
            tg.offEvent('contentSafeAreaChanged', updateSafeAreas);
            tg.offEvent('fullscreenChanged', updateSafeAreas);
          }
          try {
            if (typeof tg.offEvent === 'function') {
              tg.offEvent('viewportChanged', updateAppHeight);
            }
          } catch (e) {
            console.warn(e);
          }
        };
      } else {
        document.documentElement.style.setProperty('--app-height', '100dvh');
      }
    } catch (e) {
      console.warn(e);
      document.documentElement.style.setProperty('--app-height', '100dvh');
    }

    return () => {
      clearTimeout(visibilityTimer);
      window.removeEventListener('focus', forceAndroidRepaint);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', forceAndroidRepaint);
      const tg = window.Telegram?.WebApp;
      if (tg && typeof tg.offEvent === 'function') {
        tg.offEvent('activated', forceAndroidRepaint);
      }
    };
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

  // Fetch user subscriptions & popular brands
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
        } else if (data && typeof data === 'object') {
          if (Array.isArray(data.subscriptions)) {
            setSubscriptions(data.subscriptions);
          }
          if (Array.isArray(data.popularBrands)) {
            setPopularBrands(data.popularBrands);
          }
        }
        setSubscriptionsLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching subscriptions:', err);
        setSubscriptionsLoading(false);
      });
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const resetForm = (keepEditing = false) => {
    if (!keepEditing) {
      setEditingSubId(null);
    }
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedGeneration('');
    setSelectedBrandName('');
    setSelectedModelName('');
    setSelectedGenerationName('');
    setYearFrom('');
    setYearTo('');
    setPriceFrom('');
    setPriceTo('');
    setCurrency('USD');
    setCapacityFrom('');
    setCapacityTo('');
    setBodyType('');
    setDriveType('');
    setRegions([]);
    setCity('');
    setMileageTo('');
    setCondition('');
    setSellerType('all');
    setEngine('');
    setTransmission('');
    setIsAdvancedOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    const initData = window.Telegram?.WebApp?.initData || '';
    const isCar = tab === 'car';
    const payload = {
      type: tab,
      brandId: selectedBrand,
      brandName: selectedBrandName,
      modelId: selectedModel,
      modelName: selectedModelName,
      generationId: isCar ? selectedGeneration : '',
      generationName: isCar ? selectedGenerationName : '',
      yearFrom: yearFrom ? Number(yearFrom) : null,
      yearTo: yearTo ? Number(yearTo) : null,
      priceFrom: priceFrom ? Number(priceFrom) : null,
      price: priceTo ? Number(priceTo) : null,
      currency: currency,
      capacityFrom: capacityFrom ? Number(capacityFrom) : null,
      capacityTo: capacityTo ? Number(capacityTo) : null,
      bodyType: isCar ? (bodyType || null) : null,
      driveType: isCar ? (driveType || null) : null,
      regions: regions,
      city: city || null,
      mileageTo: mileageTo ? Number(mileageTo) : null,
      condition: condition || null,
      sellerType: sellerType || 'all',
      engineType: isCar ? (engine || null) : null,
      transmission: isCar ? (transmission || null) : null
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

  const handleToggleActive = (sub) => {
    const nextActive = sub.isActive === false;
    const targetId = sub.subId;
    setSubscriptions((prev) =>
      prev.map((item) => (item.subId === targetId ? { ...item, isActive: nextActive } : item))
    );

    const initData = window.Telegram?.WebApp?.initData || '';
    fetch(`${API_BASE_URL}/api/subscriptions/${targetId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData
      },
      body: JSON.stringify({ isActive: nextActive })
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to toggle filter');
        return res.json();
      })
      .then((updated) => {
        setSubscriptions((prev) =>
          prev.map((item) => (item.subId === targetId ? updated : item))
        );
      })
      .catch((err) => {
        console.error('Error toggling filter:', err);
        setSubscriptions((prev) =>
          prev.map((item) => (item.subId === targetId ? { ...item, isActive: !nextActive } : item))
        );
      });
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
    setYearTo(sub.yearTo ? String(sub.yearTo) : '');
    setPriceFrom(sub.priceFrom ? String(sub.priceFrom) : '');
    setPriceTo(sub.price ? String(sub.price) : '');
    setCurrency(sub.currency || 'USD');
    setCapacityFrom(sub.capacityFrom ? String(sub.capacityFrom) : '');
    setCapacityTo(sub.capacityTo ? String(sub.capacityTo) : '');
    setBodyType(sub.bodyType || '');
    setDriveType(sub.driveType || '');
    setRegions(sub.regions?.length ? sub.regions : (sub.region ? [sub.region] : []));
    setCity(sub.city || '');
    setMileageTo(sub.mileageTo ? String(sub.mileageTo) : '');
    setCondition(sub.condition || '');
    setSellerType(sub.sellerType || 'all');
    setEngine(sub.engineType || '');
    setTransmission(sub.transmission || '');

    const isCar = sub.type !== 'moto';
    const hasAdvanced = Boolean(
      sub.priceFrom || sub.capacityFrom || sub.capacityTo ||
      (isCar && (sub.bodyType || sub.driveType)) ||
      (sub.regions?.length > 0) || (sub.region ? sub.region : false) || sub.city || sub.mileageTo ||
      (sub.condition && sub.condition !== '') || (sub.sellerType && sub.sellerType !== 'all')
    );
    setIsAdvancedOpen(hasAdvanced);
    setActiveNavTab('create');
  };

  const activeCount = subscriptions.filter((sub) => sub.isActive !== false).length;

  const cityOptions = regions.length > 0
    ? Array.from(new Set(regions.flatMap(r => BELARUS_LOCATIONS[r] || [])))
    : Array.from(new Set(Object.values(BELARUS_LOCATIONS).flat()));

  const seasonTheme = useMemo(() => getSeasonTheme(), []);

  const bottomPadding = isIOS
    ? `calc(112px + max(env(safe-area-inset-bottom, 0px), ${safeBottomPx}px))`
    : '16px';

  return (
    <div ref={scrollContainerRef} className="app-container" style={{ maxWidth: '520px', margin: '0 auto', padding: `${safeTopPx}px 16px 16px 16px`, paddingBottom: bottomPadding, display: 'flex', flexDirection: 'column', gap: '16px', boxSizing: 'border-box', overflowX: 'hidden', width: '100%' }}>
      <div
        className="top-safe-curtain"
        style={{
          height: safeTopPx > 0 ? `${safeTopPx}px` : 'env(safe-area-inset-top, 0px)'
        }}
        aria-hidden="true"
      />
      <header
        className={`app-header ${!isNavVisible ? 'header-hidden' : ''} ${seasonTheme ? `season-${seasonTheme}` : ''}`}
        style={{
          position: 'sticky',
          top: safeTopPx > 0 ? `${safeTopPx}px` : 'env(safe-area-inset-top, 0px)'
        }}
      >
        {seasonTheme === 'winter' && (
          <>
            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}>
              {[
                { left: '4%', size: 7, dur: '4.4s', delay: '0s' },
                { left: '11%', size: 6, dur: '5.2s', delay: '-1.4s' },
                { left: '18%', size: 8, dur: '4.7s', delay: '-2.8s' },
                { left: '25%', size: 6.5, dur: '5.6s', delay: '-0.7s' },
                { left: '32%', size: 9, dur: '4.3s', delay: '-3.3s' },
                { left: '39%', size: 7, dur: '5.1s', delay: '-1.9s' },
                { left: '46%', size: 8, dur: '4.8s', delay: '-0.4s' },
                { left: '53%', size: 6, dur: '5.7s', delay: '-2.2s' },
                { left: '60%', size: 8.5, dur: '4.5s', delay: '-3.7s' },
                { left: '67%', size: 7, dur: '5.0s', delay: '-1.1s' },
                { left: '74%', size: 9, dur: '4.6s', delay: '-2.5s' },
                { left: '81%', size: 6.5, dur: '5.4s', delay: '-0.9s' },
                { left: '88%', size: 8, dur: '4.9s', delay: '-3.0s' },
                { left: '95%', size: 7, dur: '5.3s', delay: '-1.7s' },
              ].map((f, i) => (
                <svg
                  key={i}
                  width={f.size}
                  height={f.size}
                  viewBox="0 0 12 12"
                  style={{
                    position: 'absolute',
                    top: '-10px',
                    left: f.left,
                    opacity: 0.85,
                    animation: `particleFall ${f.dur} linear ${f.delay} infinite`,
                  }}
                >
                  <path
                    d="M6 0.5V11.5M1.2 3.2L10.8 8.8M10.8 3.2L1.2 8.8"
                    stroke="#E0F2FE"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              ))}
            </div>
            <svg
              aria-hidden="true"
              viewBox="0 0 44 44"
              width="36"
              height="36"
              style={{
                position: 'absolute',
                right: '12px',
                bottom: '2px',
                pointerEvents: 'none',
                zIndex: 2,
                opacity: 0.95,
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }}
            >
              {/* Snowman body */}
              <circle cx="22" cy="31" r="9" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
              <circle cx="22" cy="20" r="7" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
              <circle cx="22" cy="11" r="5.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
              
              {/* Buttons */}
              <circle cx="22" cy="18.5" r="0.8" fill="#334155" />
              <circle cx="22" cy="21" r="0.8" fill="#334155" />
              <circle cx="22" cy="29.5" r="1" fill="#334155" />
              <circle cx="22" cy="32.5" r="1" fill="#334155" />

              {/* Eyes and smile */}
              <circle cx="20.2" cy="10" r="0.7" fill="#1E293B" />
              <circle cx="23.8" cy="10" r="0.7" fill="#1E293B" />
              <path d="M20.5 12.5 Q22 13.5 23.5 12.5" stroke="#1E293B" strokeWidth="0.8" strokeLinecap="round" fill="none" />
              
              {/* Carrot nose */}
              <path d="M22 11.2 L25 11.8 L22 12.2 Z" fill="#F97316" />

              {/* Scarf */}
              <path d="M17.5 15.2 Q22 17 26.5 15.2 L26 16.8 Q22 18.5 18 16.8 Z" fill="#EF4444" />
              <path d="M23.5 16.8 L25 22.5 L23.5 23 L22 17.5 Z" fill="#EF4444" />

              {/* Bucket / Hat */}
              <path d="M19 5 L25 5 L24.2 2 L19.8 2 Z" fill="#3B82F6" />
              <rect x="18" y="5.2" width="8" height="1.2" rx="0.6" fill="#1D4ED8" />
            </svg>
          </>
        )}
        {seasonTheme === 'spring' && (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}>
            {[
              { left: '5%', size: 8, dur: '5.0s', delay: '0s' },
              { left: '13%', size: 9, dur: '5.9s', delay: '-1.5s' },
              { left: '21%', size: 7, dur: '5.4s', delay: '-3.1s' },
              { left: '29%', size: 10, dur: '6.2s', delay: '-0.8s' },
              { left: '38%', size: 8, dur: '4.9s', delay: '-2.3s' },
              { left: '46%', size: 9, dur: '5.7s', delay: '-4.0s' },
              { left: '55%', size: 7.5, dur: '6.1s', delay: '-1.1s' },
              { left: '63%', size: 9.5, dur: '5.3s', delay: '-2.8s' },
              { left: '72%', size: 8, dur: '5.8s', delay: '-0.4s' },
              { left: '80%', size: 10, dur: '5.2s', delay: '-3.5s' },
              { left: '88%', size: 7.5, dur: '6.0s', delay: '-1.8s' },
              { left: '95%', size: 8.5, dur: '5.5s', delay: '-2.6s' },
            ].map((p, i) => (
              <svg
                key={i}
                width={p.size}
                height={p.size}
                viewBox="0 0 12 12"
                style={{
                  position: 'absolute',
                  top: '-10px',
                  left: p.left,
                  opacity: 0.85,
                  animation: `petalDrift ${p.dur} linear ${p.delay} infinite`,
                }}
              >
                <path
                  d="M6 1C8.8 1 11 3.4 10.5 6.4C10 9.2 7.5 11 6 11C4.5 11 2 9.2 1.5 6.4C1 3.4 3.2 1 6 1Z"
                  fill="#F472B6"
                />
              </svg>
            ))}
          </div>
        )}
        {seasonTheme === 'summer' && null}
        {seasonTheme === 'autumn' && (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}>
            {[
              { left: '5%', size: 9, dur: '5.2s', delay: '-0.3s', color: '#F59E0B' },
              { left: '13%', size: 10, dur: '6.0s', delay: '-2.0s', color: '#EA580C' },
              { left: '21%', size: 8, dur: '5.5s', delay: '-3.7s', color: '#F59E0B' },
              { left: '30%', size: 11, dur: '6.3s', delay: '-1.0s', color: '#EA580C' },
              { left: '38%', size: 9, dur: '5.1s', delay: '-2.6s', color: '#F59E0B' },
              { left: '47%', size: 10, dur: '5.9s', delay: '-4.1s', color: '#EA580C' },
              { left: '55%', size: 8.5, dur: '5.6s', delay: '-1.4s', color: '#F59E0B' },
              { left: '64%', size: 10.5, dur: '6.2s', delay: '-2.9s', color: '#EA580C' },
              { left: '72%', size: 9, dur: '5.4s', delay: '-0.7s', color: '#F59E0B' },
              { left: '80%', size: 11, dur: '5.8s', delay: '-3.3s', color: '#EA580C' },
              { left: '88%', size: 8.5, dur: '6.1s', delay: '-1.8s', color: '#F59E0B' },
              { left: '95%', size: 9.5, dur: '5.3s', delay: '-2.4s', color: '#EA580C' },
            ].map((l, i) => (
              <svg
                key={i}
                width={l.size}
                height={l.size}
                viewBox="0 0 12 12"
                style={{
                  position: 'absolute',
                  top: '-11px',
                  left: l.left,
                  opacity: 0.85,
                  animation: `petalDrift ${l.dur} linear ${l.delay} infinite`,
                }}
              >
                <path
                  d="M6 1C8.5 2.5 10.5 5 9.5 8C8.5 10.2 6 11 6 11C6 11 3.5 10.2 2.5 8C1.5 5 3.5 2.5 6 1Z"
                  fill={l.color}
                />
              </svg>
            ))}
          </div>
        )}
        {seasonTheme === 'halloween' && (
          <>
            <svg
              aria-hidden="true"
              width="36"
              height="36"
              viewBox="0 0 36 36"
              style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none', opacity: 0.32 }}
            >
              <path d="M36 0 L18 18 M36 0 L36 24 M36 0 L12 0 M26 0 Q26 10 36 10 M20 0 Q20 16 36 16" stroke="#FB923C" strokeWidth="1" fill="none" />
            </svg>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              style={{ position: 'absolute', bottom: '8px', right: '12px', pointerEvents: 'none', opacity: 0.85 }}
            >
              <path d="M12 3c.5 1.5 1 2 2 2" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              <ellipse cx="12" cy="13" rx="8" ry="6.5" fill="#EA580C" />
              <ellipse cx="12" cy="13" rx="4" ry="6.5" fill="#F97316" />
              <path d="M9 11l1.5 1.5M15 11l-1.5 1.5M9.5 15.5c1.5 1 3.5 1 5 0" stroke="#18181B" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            </svg>
          </>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '34px',
            height: '34px',
            minWidth: '34px',
            borderRadius: '999px',
            background: 'rgba(99, 102, 241, 0.14)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6366F1',
            flexShrink: 0,
            position: 'relative'
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            {seasonTheme === 'spring' && (
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                style={{ position: 'absolute', top: '-4px', right: '-4px', pointerEvents: 'none' }}
              >
                <path d="M12 20V11M12 11C12 7 16 4 20 4C20 8 17 11 12 11ZM12 14C12 10.5 8.5 8 5 8C5 11.5 8 14 12 14Z" fill="#34D399" stroke="#065F46" strokeWidth="1" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div>
            <h1 style={{ fontSize: '16px', fontWeight: 600, color: '#FAFAFA', margin: 0 }}>
              {activeNavTab === 'filters' ? 'Мои фильтры' : (editingSubId ? 'Редактирование фильтра' : 'Новый фильтр')}
            </h1>
            <p style={{ fontSize: '12px', color: '#A1A1AA', margin: '2px 0 0' }}>
              {activeNavTab === 'filters'
                ? `Активных фильтров: ${activeCount}`
                : (tab === 'moto' ? 'Уведомления о свежих мото' : 'Уведомления о свежих авто')}
            </p>
          </div>
        </div>
      </header>

      {activeNavTab === 'create' ? (
        <>
          <div className="form-card" style={{ background: '#18181B', border: '1px solid #27272A', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', fontWeight: 500, color: editingSubId ? '#818CF8' : '#A1A1AA' }}>
              {editingSubId ? 'Редактирование параметров' : 'Параметры фильтра'}
            </span>
            <button
              type="button"
              onClick={() => resetForm(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'rgba(39, 39, 42, 0.6)',
                border: '1px solid #27272A',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '12px',
                fontWeight: 500,
                color: '#A1A1AA',
                cursor: 'pointer'
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Сбросить
            </button>
          </div>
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
              <SearchableSelect
                value={selectedBrand}
                onChange={(id, name) => {
                  setSelectedBrand(id);
                  setSelectedBrandName(name || '');
                  setSelectedModel('');
                  setSelectedModelName('');
                  setSelectedGeneration('');
                  setSelectedGenerationName('');
                }}
                options={brands}
                placeholder="Все марки"
                allOptionLabel="Все марки"
                isBrand={true}
                tab={tab}
                popularBrands={popularBrands}
              />
            </div>

            {/* Row 2: Model & Generation */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <SearchableSelect
                value={selectedModel}
                onChange={(id, name) => {
                  setSelectedModel(id);
                  setSelectedModelName(name || '');
                  setSelectedGeneration('');
                  setSelectedGenerationName('');
                }}
                options={models}
                placeholder="Все модели"
                allOptionLabel="Все модели"
                disabled={!selectedBrand}
              />

              {tab === 'car' ? (
                <SearchableSelect
                  value={selectedGeneration}
                  onChange={(id, name) => {
                    setSelectedGeneration(id);
                    setSelectedGenerationName(name || '');
                  }}
                  options={generations}
                  placeholder="Поколение"
                  allOptionLabel="Любое поколение"
                  disabled={!selectedModel || generations.length === 0}
                />
              ) : (
                <div />
              )}
            </div>

            {/* Row 3: Year from / Year to */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <SearchableSelect
                value={yearFrom}
                onChange={(val) => setYearFrom(val)}
                options={YEAR_OPTIONS.map(y => ({ id: String(y), name: String(y) }))}
                placeholder="Год от"
                allOptionLabel="Год от (Любой)"
                searchable={false}
              />
              <SearchableSelect
                value={yearTo}
                onChange={(val) => setYearTo(val)}
                options={YEAR_OPTIONS.map(y => ({ id: String(y), name: String(y) }))}
                placeholder="Год до"
                allOptionLabel="Год до (Любой)"
                searchable={false}
              />
            </div>

            {/* Row 4: Price from / Price to / Currency */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 84px', gap: '8px' }}>
              <input
                type="number"
                placeholder="Цена от"
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
              />
              <input
                type="number"
                placeholder="Цена до"
                value={priceTo}
                onChange={(e) => setPriceTo(e.target.value)}
              />
              <SearchableSelect
                value={currency}
                onChange={(val) => setCurrency(val)}
                options={[
                  { id: 'USD', name: 'USD' },
                  { id: 'BYN', name: 'BYN' },
                  { id: 'EUR', name: 'EUR' },
                  { id: 'RUB', name: 'RUB' }
                ]}
                placeholder="USD"
                allOptionLabel="USD"
                allowClear={false}
                searchable={false}
              />
            </div>

            {/* Row 5: Engine + Transmission (Car only) */}
            {tab === 'car' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <SearchableSelect
                  value={engine}
                  onChange={(val) => setEngine(val)}
                  options={[
                    { id: 'gasoline', name: 'Бензин' },
                    { id: 'diesel', name: 'Дизель' },
                    { id: 'electro', name: 'Электро' },
                    { id: 'hybrid', name: 'Гибрид' }
                  ]}
                  placeholder="Двигатель"
                  allOptionLabel="Двигатель"
                  searchable={false}
                />
                <SearchableSelect
                  value={transmission}
                  onChange={(val) => setTransmission(val)}
                  options={[
                    { id: 'automatic', name: 'Автомат' },
                    { id: 'manual', name: 'Механика' }
                  ]}
                  placeholder="Коробка"
                  allOptionLabel="Коробка"
                  searchable={false}
                />
              </div>
            ) : null}

            {/* Accordion Button for Advanced Parameters */}
            <button
              type="button"
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              style={{
                background: '#09090B',
                border: '1px solid #27272A',
                borderRadius: '8px',
                padding: '10px 12px',
                color: '#FAFAFA',
                fontSize: '14px',
                fontWeight: 500,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                marginTop: '4px'
              }}
            >
              <span>Дополнительные параметры</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transform: isAdvancedOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease'
                }}
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>

            {/* Advanced Parameters Block */}
            {isAdvancedOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px', animation: 'fadeIn 0.2s ease' }}>
                {/* 6. Capacity from + Capacity to */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <SearchableSelect
                    value={capacityFrom}
                    onChange={(val) => setCapacityFrom(val)}
                    options={(tab === 'moto' ? MOTO_CAPACITY_OPTIONS : CAPACITY_OPTIONS).map(cap => ({
                      id: String(cap),
                      name: tab === 'moto' ? `${cap} см³` : `${cap} л.`
                    }))}
                    placeholder="Объем от"
                    allOptionLabel="Объем от (Любой)"
                    searchable={false}
                  />
                  <SearchableSelect
                    value={capacityTo}
                    onChange={(val) => setCapacityTo(val)}
                    options={(tab === 'moto' ? MOTO_CAPACITY_OPTIONS : CAPACITY_OPTIONS).map(cap => ({
                      id: String(cap),
                      name: tab === 'moto' ? `${cap} см³` : `${cap} л.`
                    }))}
                    placeholder="Объем до"
                    allOptionLabel="Объем до (Любой)"
                    searchable={false}
                  />
                </div>

                {/* Mileage to */}
                <div>
                  <input
                    type="number"
                    placeholder="Пробег до, км"
                    value={mileageTo}
                    onChange={(e) => setMileageTo(e.target.value)}
                  />
                </div>

                {/* 7. Body Type + Drive Type (Car only) */}
                {tab === 'car' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <SearchableSelect
                      value={bodyType}
                      onChange={(val) => setBodyType(val)}
                      options={[
                        { id: 'sedan', name: 'Седан' },
                        { id: 'estate', name: 'Универсал' },
                        { id: 'suv', name: 'Внедорожник' },
                        { id: 'minivan', name: 'Минивэн' },
                        { id: 'hatchback', name: 'Хэтчбек' },
                        { id: 'coupe', name: 'Купе' },
                        { id: 'liftback', name: 'Лифтбек' }
                      ]}
                      placeholder="Кузов"
                      allOptionLabel="Кузов (все)"
                      searchable={false}
                    />
                    <SearchableSelect
                      value={driveType}
                      onChange={(val) => setDriveType(val)}
                      options={[
                        { id: 'front', name: 'Передний' },
                        { id: 'rear', name: 'Задний' },
                        { id: 'full', name: 'Полный' }
                      ]}
                      placeholder="Привод"
                      allOptionLabel="Привод (все)"
                      searchable={false}
                    />
                  </div>
                )}

                {/* 8. Region + City */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <MultiSelect
                    values={regions}
                    onChange={(newRegions) => {
                      setRegions(newRegions);
                      setCity('');
                    }}
                    options={Object.keys(BELARUS_LOCATIONS)}
                    placeholder="Область"
                  />
                 <SearchableSelect
                   value={city}
                   onChange={(id) => setCity(id)}
                   options={cityOptions}
                   placeholder="Все города"
                   allOptionLabel="Все города"
                   disabled={regions.length === 0}
                 />
                </div>

                {/* 9. Condition */}
                <div>
                  <SearchableSelect
                    value={condition}
                    onChange={(val) => setCondition(val)}
                    options={[
                      { id: 'с пробегом', name: 'С пробегом' },
                      { id: 'новый', name: 'Новый' },
                      { id: 'аварийный', name: 'Аварийный' }
                    ]}
                    placeholder="Состояние"
                    allOptionLabel="Состояние (любое)"
                    searchable={false}
                  />
                </div>

                {/* 10. Seller Type (Segmented Switch: Все / Частник / Компания) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: '#A1A1AA' }}>Продавец</span>
                  <div style={{ background: '#09090B', padding: '3px', borderRadius: '8px', display: 'flex', gap: '3px', border: '1px solid #27272A' }}>
                    <button
                      type="button"
                      onClick={() => setSellerType('all')}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 500,
                        background: sellerType === 'all' ? '#27272A' : 'transparent',
                        color: '#FAFAFA'
                      }}
                    >
                      Все
                    </button>
                    <button
                      type="button"
                      onClick={() => setSellerType('private')}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 500,
                        background: sellerType === 'private' ? '#27272A' : 'transparent',
                        color: '#FAFAFA'
                      }}
                    >
                      Частник
                    </button>
                    <button
                      type="button"
                      onClick={() => setSellerType('company')}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 500,
                        background: sellerType === 'company' ? '#27272A' : 'transparent',
                        color: '#FAFAFA'
                      }}
                    >
                      Компания
                    </button>
                  </div>
                </div>
              </div>
            )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  type="submit"
                  disabled={loading}
                  className={
                    seasonTheme === 'summer'
                      ? 'season-summer-btn'
                      : seasonTheme === 'autumn'
                        ? 'season-autumn-btn'
                        : ''
                  }
                  style={{
                    flex: 1,
                    background: '#FFFFFF',
                    color: '#09090B',
                    fontWeight: 600,
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '14px',
                    cursor: 'pointer',
                    opacity: loading ? 0.7 : 1,
                    position: 'relative',
                    overflow: 'visible'
                  }}
                >
                  {loading ? 'Сохранение...' : (editingSubId ? 'Сохранить изменения' : 'Сохранить фильтр')}
                </button>
                {editingSubId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveNavTab('filters');
                    }}
                    style={{
                      background: 'rgba(39, 39, 42, 0.75)',
                      color: '#E4E4E7',
                      fontWeight: 500,
                      fontSize: '14px',
                      border: '1px solid #3F3F46',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      flexShrink: 0
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Отмена
                  </button>
                )}
              </div>
            </form>
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {subscriptionsLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }} aria-label="Загрузка фильтров">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="skeleton-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="skeleton-line" style={{ width: '52%', height: '16px' }} />
                    <div className="skeleton-line" style={{ width: '20%', height: '14px' }} />
                  </div>
                  <div className="skeleton-line" style={{ width: '78%', height: '12px' }} />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                    <div className="skeleton-line" style={{ width: '64px', height: '22px', borderRadius: '999px' }} />
                    <div className="skeleton-line" style={{ width: '82px', height: '22px', borderRadius: '999px' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : subscriptions.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] text-center" style={{ marginTop: '32px' }}>Нет активных фильтров</p>
          ) : (
            subscriptions.map((sub) => {
              const title = `${sub.brandName || 'Любая марка'} ${sub.modelName || ''} ${sub.generationName ? `(${sub.generationName})` : ''}`.trim();
              const curr = sub.currency || 'USD';
              const symMap = { USD: '$', BYN: 'BYN', EUR: '€', RUB: '₽' };
              const sym = symMap[curr] || '$';
              const priceStr = sub.price ? `до ${sub.price.toLocaleString('ru-RU')} ${sym}` : null;

              const yearStr = sub.yearFrom && sub.yearTo
                ? `${sub.yearFrom}–${sub.yearTo} г.`
                : sub.yearFrom
                  ? `от ${sub.yearFrom} г.`
                  : sub.yearTo
                    ? `до ${sub.yearTo} г.`
                    : null;

              const subRegions = sub.regions?.length ? sub.regions : (sub.region ? [sub.region] : []);
              const regionStr = subRegions.length > 0 ? subRegions.join(', ') : null;
              const cityStr = sub.city || null;
              const locationStr = [regionStr, cityStr].filter(Boolean).join(', ');

              const details = [
                sub.type === 'car' ? 'Авто' : 'Мото',
                yearStr,
                priceStr,
                locationStr ? `📍 ${locationStr}` : null,
                sub.engineType ? `двигатель: ${ENGINE_LABELS[sub.engineType] || sub.engineType}` : null,
                sub.type === 'car' && sub.transmission ? `коробка: ${TRANSMISSION_LABELS[sub.transmission] || sub.transmission}` : null
              ].filter(Boolean).join(', ');

              const isFilterActive = sub.isActive !== false;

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
                    alignItems: 'center',
                    gap: '10px',
                    opacity: isFilterActive ? 1 : 0.65,
                    transition: 'opacity 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ color: '#FAFAFA', fontWeight: 500, fontSize: '14px', wordBreak: 'break-word' }}>
                        {title}
                      </span>
                      {!isFilterActive && (
                        <span style={{
                          fontSize: '10px',
                          fontWeight: 500,
                          color: '#A1A1AA',
                          background: '#27272A',
                          padding: '2px 6px',
                          borderRadius: '999px',
                          lineHeight: 1.2
                        }}>
                          На паузе
                        </span>
                      )}
                    </div>
                    <span style={{ color: '#A1A1AA', fontSize: '12px', wordBreak: 'break-word' }}>
                      {details}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isFilterActive}
                      aria-label={isFilterActive ? 'Поставить фильтр на паузу' : 'Включить фильтр'}
                      title={isFilterActive ? 'Поставить на паузу' : 'Включить'}
                      onClick={() => handleToggleActive(sub)}
                      style={{
                        position: 'relative',
                        width: '36px',
                        height: '20px',
                        borderRadius: '999px',
                        border: 'none',
                        background: isFilterActive ? '#6366F1' : '#3F3F46',
                        cursor: 'pointer',
                        padding: 0,
                        transition: 'background 0.2s ease',
                        flexShrink: 0,
                        marginRight: '2px'
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          left: '2px',
                          width: '16px',
                          height: '16px',
                          borderRadius: '999px',
                          background: '#FFFFFF',
                          transform: isFilterActive ? 'translateX(16px)' : 'translateX(0)',
                          transition: 'transform 0.2s ease'
                        }}
                      />
                    </button>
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
        className={`bottom-nav ${activeNavTab === 'filters' && !isDragging ? 'tab-saved' : ''} ${!isNavVisible ? 'nav-hidden' : ''}`}
        onPointerDown={(e) => {
          dragStartRef.current = e.clientX;
          dragStartPosRef.current = { x: e.clientX, y: e.clientY };
          didDragRef.current = false;
          hapticTriggeredRef.current = false;
        }}
        onPointerMove={(e) => {
          if (dragStartRef.current === null || !navRef.current) return;
          const dx = e.clientX - dragStartPosRef.current.x;
          const dy = e.clientY - dragStartPosRef.current.y;
          const distance = Math.hypot(dx, dy);

          if (!didDragRef.current && distance > 6) {
            didDragRef.current = true;
            setIsDragging(true);
            try {
              e.target.setPointerCapture(e.pointerId);
            } catch (err) {}
          }

          if (didDragRef.current) {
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
          if (didDragRef.current) {
            const finalProgress = dragProgress;
            const targetTab = finalProgress >= 0.5 ? 'filters' : 'create';
            setActiveNavTab(targetTab);
          }
          setIsDragging(false);
          dragStartRef.current = null;
          hapticTriggeredRef.current = false;
        }}
        onPointerCancel={() => {
          setIsDragging(false);
          dragStartRef.current = null;
          didDragRef.current = false;
          hapticTriggeredRef.current = false;
        }}
        style={{
          position: 'fixed',
          left: '16px',
          right: '16px',
          bottom: isIOS
            ? `calc(12px + max(env(safe-area-inset-bottom, 0px), ${safeBottomPx}px))`
            : 'calc(12px + env(safe-area-inset-bottom, 8px))',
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
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
          pointerEvents: 'auto'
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
          className="nav-item"
        onClick={() => {
          if (!didDragRef.current) {
            setIsNavVisible(true);
            setActiveNavTab('create');
          }
        }}
          style={{
            position: 'relative',
            zIndex: 2,
            height: '44px',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            background: 'transparent',
            color: activeNavTab === 'create' ? '#FAFAFA' : '#A1A1AA',
            transition: 'color 0.2s ease'
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, display: 'block' }}>
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
          <span>Создать</span>
        </button>

        {/* Button 2: My Filters */}
        <button
          type="button"
          className="nav-item"
        onClick={() => {
          if (!didDragRef.current) {
            setIsNavVisible(true);
            setActiveNavTab('filters');
          }
        }}
          style={{
            position: 'relative',
            zIndex: 2,
            height: '44px',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            background: 'transparent',
            color: activeNavTab === 'filters' ? '#FAFAFA' : '#A1A1AA',
            transition: 'color 0.2s ease'
          }}
        >
          <div className="nav-icon-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill={activeNavTab === 'filters' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, display: 'block' }}>
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
            {activeCount > 0 && (
              <span className="nav-badge" style={{
                background: '#6366F1',
                color: '#FAFAFA',
                fontSize: '9px',
                fontWeight: 600,
                padding: '1px 4px',
            borderRadius: '10px',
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
