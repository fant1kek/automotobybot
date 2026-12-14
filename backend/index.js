require('dotenv').config({ path: '../config/.env' });
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const { setupBot } = require('./bot');
const { DBTrigger } = require('./DB/DBTrigger');
const { validateTelegramInitData, getSubscriptions, addSubscription, deleteSubscription, updateSubscription } = require('./controllers/webappController');

const app = express();

const getCorsOrigin = () => {
    const url = process.env.WEBAPP_URL;
    if (!url) return '*';
    if (!url.startsWith('https://') && !url.startsWith('http://')) {
        return `https://${url}`;
    }
    return url;
};

app.use(cors({
    origin: getCorsOrigin(),
    allowedHeaders: ['Content-Type', 'X-Telegram-Init-Data']
}));
app.use(express.json());

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const OWNER = process.env.OWNER;
const REPO = process.env.REPO;
const WORKFLOW = 'run.yml';

mongoose.connect(process.env.MONGODB)
    .then(() => {
        console.log('✅ MongoDB подключена');
        DBTrigger();
    })
    .catch(err => console.error('Ошибка подключения:', err));

(async function () {
    try {
        const initializedBot = await setupBot();
        if (process.env.RENDER_EXTERNAL_URL) {
            const webhookUrl = `${process.env.RENDER_EXTERNAL_URL}/telegraf`;
            app.use(initializedBot.webhookCallback('/telegraf'));
            
            const PORT = process.env.PORT || 3000;
            app.listen(PORT, '0.0.0.0', async () => {
                console.log(`Server is running on port ${PORT}`);
                const setWebhookWithRetry = async (url, retries = 3, delay = 5000) => {
                    for (let attempt = 1; attempt <= retries; attempt++) {
                        try {
                            await initializedBot.telegram.setWebhook(url);
                            console.log(`🔗 Webhook установлен: ${url}`);
                            return;
                        } catch (err) {
                            console.error(`Ошибка установки вебхука (попытка ${attempt}/${retries}):`, err.message || err);
                            if (attempt === retries) {
                                throw err;
                            }
                            await new Promise(resolve => setTimeout(resolve, delay));
                        }
                    }
                };
                try {
                    await setWebhookWithRetry(webhookUrl);
                } catch (err) {
                    console.error('Не удалось установить вебхук после нескольких попыток:', err);
                }
            });
        } else {
            const PORT = process.env.PORT || 3000;
            app.listen(PORT, '0.0.0.0', () => {
                console.log(`Server is running on port ${PORT}`);
            });
            await initializedBot.launch();
            console.log('🤖 Бот успешно запущен в режиме polling');
        }
    } catch (error) {
        console.log(`Ошибка запуска ${error}`);
    }
}());

function trigger() {
    const url = `https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/dispatches`;

    fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${GITHUB_TOKEN}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({ ref: 'main' })
    }).catch(err => console.error('Ошибка отправки github action:', err.message));
    console.log('Запрос для github action отправлен');
}

function getDynamicInterval() {
    const hour = parseInt(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Moscow',
        hour: 'numeric', hour12: false
    }).format(new Date()));
    
    if (hour >= 1 && hour < 6) {
        return 40 * 60 * 1000;
    } 
    if ((hour >= 23) || (hour >= 6 && hour < 8)) {
        return 15 * 60 * 1000;
    }
    return 7 * 60 * 1000;
}

const nextRequest = () => {
    trigger();
    setTimeout(nextRequest, getDynamicInterval());
}

nextRequest();

app.get('/', (req, res) => {
    res.send('Бот запущен и работает!');
});

app.get('/api/subscriptions', validateTelegramInitData, getSubscriptions);
app.post('/api/subscriptions', validateTelegramInitData, addSubscription);
app.put('/api/subscriptions/:subId', validateTelegramInitData, updateSubscription);
app.delete('/api/subscriptions/:subId', validateTelegramInitData, deleteSubscription);

const PORT = process.env.PORT || 3000;