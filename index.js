require('dotenv').config({ path: './config/.env' });
const mongoose = require('mongoose');
const express = require('express');
const { setupBot } = require('./bot');
const { DBTrigger } = require('./DB/DBTrigger')
const app = express();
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
        await setupBot().launch();
    } catch (error) {
        console.log(`Ошибка запуска ${error}`)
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

trigger(); 
setInterval(trigger, 7 * 60 * 1000);

app.get('/', (req, res) => {
    res.send('Бот запущен и работает!');
});

const PORT = process.env.PORT || 3000; 

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
});