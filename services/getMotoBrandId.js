const data = require('../json/brandsMoto.json');

const getMotoBrandId = async (brand) => {
    const brandFind = data.find(item => 
        item.slug === brand.toLowerCase() || 
        item.name.toLowerCase() === brand.toLowerCase()
    );

    if (brandFind) {
        return { name: brandFind.name, id: brandFind.id };
    } else {
        return `К сожалению, марка <b>${brand}</b> не найдена. 🧐`;
    }
}

module.exports = {
    getMotoBrandId
}