const { notification } = require('../services/notification');
const Car = require('./carSchema');
const Moto = require('./motoSchema');
const EventEmitter = require('events');

const eventBus = new EventEmitter();

async function DBTrigger() {
    const models = [
        { model: Car, type: 'cars' },
        { model: Moto, type: 'motos' }
    ];

    models.forEach(({ model, type }) => {
        const changeStream = model.watch([
            { $match: { operationType: 'insert' } }
        ], { fullDocument: 'updateLookup' });

        changeStream.on('change', (change) => {
            eventBus.emit('new_item', { 
                item: change.fullDocument, 
                type 
            });
        });
        changeStream.on('error', (err) => console.error(`❌ Watcher Error (${type}):`, err));
    });
}

eventBus.on('new_item', async ({ item, type }) => {
    try {
        console.log(`🆕 Новый объект в ${type}: [${item.brandName}] за ${item.price}$. [${item.url}]`);
        const fallbackType = type === 'motos' ? 'moto' : 'car';
        notification(item, fallbackType).catch(err => console.error('Ошибка в сервисе уведомлений:', err.message));
    } catch (err) {
        console.error('Ошибка обработки события:', err);
    }
});

module.exports = { DBTrigger };