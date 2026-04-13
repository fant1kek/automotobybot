const fs = require('fs').promises;
const path = require('path');

const getCarGenerationData = async (brandId, modelId) => {
    const filePath = path.join(__dirname, '..', 'json', 'carGenerationIdJSON', `${brandId}_${modelId}.json`);
    try {
        const rawData = await fs.readFile(filePath, 'utf8');
        const data = JSON.parse(rawData);
        return await data;
  } catch (error) {
        console.error('Ошибка запроса:', error);
  }
}

module.exports = {
    getCarGenerationData
}