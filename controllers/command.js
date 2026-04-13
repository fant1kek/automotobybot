const { menuButton } = require("../utils/buttons");

const menu = async (ctx) => {
    await ctx.deleteMessage().catch(() => {});
    await ctx.reply('Выберите действие в меню ниже, чтобы начать отслеживание транспорта 🚗', {
        parse_mode: 'HTML',
        ...menuButton
    });
}

module.exports = {
    menu
}