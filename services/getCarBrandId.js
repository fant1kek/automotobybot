const data = require('../json/brandsCar.json');

const getCarBrandId = async (brand) => {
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
    getCarBrandId
}