const API_BASE_URL = '';

let transportType = 'car'; // 'car' or 'moto'
let brandsData = [];
let modelsData = [];
let generationsData = [];

let selectedBrand = null;
let selectedModel = null;
let selectedGeneration = null;

const btnCar = document.getElementById('btnCar');
const btnMoto = document.getElementById('btnMoto');
const brandSelect = document.getElementById('brandSelect');
const modelSelect = document.getElementById('modelSelect');
const generationGroup = document.getElementById('generationGroup');
const generationSelect = document.getElementById('generationSelect');
const maxPriceInput = document.getElementById('maxPriceInput');
const subscriptionForm = document.getElementById('subscriptionForm');
const subscriptionsList = document.getElementById('subscriptionsList');

document.addEventListener('DOMContentLoaded', () => {
    if (window.Telegram && window.Telegram.WebApp) {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
    }

    initEvents();
    loadBrands();
    loadSubscriptions();
});

function initEvents() {
    btnCar.addEventListener('click', () => setTransportType('car'));
    btnMoto.addEventListener('click', () => setTransportType('moto'));

    brandSelect.addEventListener('change', (e) => {
        const brandId = e.target.value;
        selectedBrand = brandsData.find(b => String(b.id) === String(brandId)) || null;
        selectedModel = null;
        selectedGeneration = null;
        
        modelSelect.innerHTML = '<option value="">Выберите модель...</option>';
        generationSelect.innerHTML = '<option value="">Все поколения</option>';
        generationGroup.style.display = 'none';

        if (brandId) {
            modelSelect.disabled = false;
            loadModels(brandId);
        } else {
            modelSelect.disabled = true;
        }
    });

    modelSelect.addEventListener('change', (e) => {
        const modelId = e.target.value;
        selectedModel = modelsData.find(m => String(m.id) === String(modelId)) || null;
        selectedGeneration = null;

        generationSelect.innerHTML = '<option value="">Все поколения</option>';
        generationGroup.style.display = 'none';

        if (selectedModel && selectedModel.generations && selectedModel.generations.length > 0) {
            generationGroup.style.display = 'block';
            loadGenerations(selectedModel.generations);
        }
    });

    generationSelect.addEventListener('change', (e) => {
        const genId = e.target.value;
        selectedGeneration = generationsData.find(g => String(g.id) === String(genId)) || null;
    });

    subscriptionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        createSubscription();
    });
}

function setTransportType(type) {
    if (transportType === type) return;
    transportType = type;

    if (type === 'car') {
        btnCar.classList.add('active');
        btnMoto.classList.remove('active');
    } else {
        btnMoto.classList.add('active');
        btnCar.classList.remove('active');
    }

    selectedBrand = null;
    selectedModel = null;
    selectedGeneration = null;

    brandSelect.innerHTML = '<option value="">Загрузка марок...</option>';
    modelSelect.innerHTML = '<option value="">Сначала выберите марку...</option>';
    modelSelect.disabled = true;
    generationGroup.style.display = 'none';

    loadBrands();
}

async function loadBrands() {
    try {
        const jsonFile = transportType === 'car' ? './json/brandsCar.json' : './json/brandsMoto.json';
        const response = await fetch(jsonFile);
        brandsData = await response.json();

        brandSelect.innerHTML = '<option value="">Выберите марку...</option>';
        brandsData.forEach(brand => {
            const opt = document.createElement('option');
            opt.value = brand.id;
            opt.textContent = brand.name;
            brandSelect.appendChild(opt);
        });
    } catch (err) {
        console.error('Failed to load brands:', err);
        brandSelect.innerHTML = '<option value="">Ошибка загрузки марок</option>';
    }
}

async function loadModels(brandId) {
    try {
        const folder = transportType === 'car' ? 'carModelIdJSON' : 'motoModelIdJSON';
        const response = await fetch(`./json/${folder}/${brandId}.json`);
        modelsData = await response.json();

        modelSelect.innerHTML = '<option value="">Выберите модель...</option>';
        modelsData.forEach(model => {
            const opt = document.createElement('option');
            opt.value = model.id;
            opt.textContent = model.name;
            modelSelect.appendChild(opt);
        });
    } catch (err) {
        console.error('Failed to load models:', err);
        modelSelect.innerHTML = '<option value="">Ошибка загрузки моделей</option>';
    }
}

async function loadGenerations(genIds) {
    generationsData = [];
    generationSelect.innerHTML = '<option value="">Все поколения</option>';

    for (const genId of genIds) {
        try {
            const response = await fetch(`./json/carGenerationIdJSON/${selectedBrand.id}_${genId}.json`);
            const genInfo = await response.json();
            generationsData.push(genInfo);
            const opt = document.createElement('option');
            opt.value = genInfo.id;
            opt.textContent = genInfo.name || `Поколение ${genInfo.id}`;
            generationSelect.appendChild(opt);
        } catch (err) {
            console.error(`Failed to load generation ${genId}:`, err);
        }
    }
}

async function loadSubscriptions() {
    try {
        const initData = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp.initData : '';
        const response = await fetch(`${API_BASE_URL}/api/subscriptions`, {
            headers: {
                'X-Telegram-Init-Data': initData
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch subscriptions');
        }

        const subscriptions = await response.json();
        renderSubscriptions(subscriptions);
    } catch (err) {
        console.error('Error loading subscriptions:', err);
        subscriptionsList.innerHTML = '<p class="empty-text">Не удалось загрузить подписки</p>';
    }
}

function renderSubscriptions(subscriptions) {
    if (!subscriptions || subscriptions.length === 0) {
        subscriptionsList.innerHTML = '<p class="empty-text">У вас пока нет активных подписок</p>';
        return;
    }

    subscriptionsList.innerHTML = '';
    subscriptions.forEach(sub => {
        const card = document.createElement('div');
        card.className = 'sub-card';

        const typeLabel = sub.transportType === 'moto' ? 'Мото' : 'Авто';
        const brandName = sub.brandName || 'Любая марка';
        const modelName = sub.modelName ? ` / ${sub.modelName}` : '';
        const genName = sub.generationName ? ` (${sub.generationName})` : '';
        const priceText = sub.maxPrice ? `до $${sub.maxPrice}` : 'без ограничения цены';

        card.innerHTML = `
            <div class="sub-info">
                <div class="sub-title">[${typeLabel}] ${brandName}${modelName}${genName}</div>
                <div class="sub-details">Цена: ${priceText}</div>
            </div>
            <button class="delete-btn" onclick="deleteSubscription('${sub.id || sub._id}')">Удалить</button>
        `;
        subscriptionsList.appendChild(card);
    });
}

async function createSubscription() {
    if (!selectedBrand) {
        alert('Пожалуйста, выберите марку');
        return;
    }

    const payload = {
        transportType,
        brandId: selectedBrand.id,
        brandName: selectedBrand.name,
        modelId: selectedModel ? selectedModel.id : null,
        modelName: selectedModel ? selectedModel.name : null,
        generationId: selectedGeneration ? selectedGeneration.id : null,
        generationName: selectedGeneration ? selectedGeneration.name : null,
        maxPrice: maxPriceInput.value ? Number(maxPriceInput.value) : null
    };

    try {
        const initData = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp.initData : '';
        const response = await fetch(`${API_BASE_URL}/api/subscriptions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Telegram-Init-Data': initData
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error('Failed to create subscription');
        }

        subscriptionForm.reset();
        selectedBrand = null;
        selectedModel = null;
        selectedGeneration = null;
        modelSelect.innerHTML = '<option value="">Сначала выберите марку...</option>';
        modelSelect.disabled = true;
        generationGroup.style.display = 'none';

        loadSubscriptions();
    } catch (err) {
        console.error('Error creating subscription:', err);
        alert('Не удалось создать подписку');
    }
}

async function deleteSubscription(subId) {
    if (!confirm('Удалить эту подписку?')) return;

    try {
        const initData = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp.initData : '';
        const response = await fetch(`${API_BASE_URL}/api/subscriptions/${subId}`, {
            method: 'DELETE',
            headers: {
                'X-Telegram-Init-Data': initData
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete subscription');
        }

        loadSubscriptions();
    } catch (err) {
        console.error('Error deleting subscription:', err);
        alert('Не удалось удалить подписку');
    }
}
