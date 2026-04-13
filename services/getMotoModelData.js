const fs = require('fs').promises;
const path = require('path');

const getMotoModelData = async (brandId) => {
    const filePath = path.join(__dirname, '..', 'json', 'motoModelIdJSON', `${brandId}.json`);
    try {
        const rawData = await fs.readFile(filePath, 'utf8');
        const data = JSON.parse(rawData);
        return await data;
  } catch (error) {
        console.error('Ошибка запроса:', error);
  }
}

module.exports = {
    getMotoModelData
}