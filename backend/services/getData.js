const fs = require('fs').promises;

const getData = async(path) => {
    try {
        const rawData = await fs.readFile(`../json/${path}`, 'utf8');
        console.log(rawData);
        const data = JSON.parse(rawData);
        console.log(data);
    
        return await data;
  } catch (error) {
    console.error('Ошибка запроса:', error);
  }
}

module.exports = {
    getData
}