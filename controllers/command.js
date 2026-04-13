const { menuButton } = require("../utils/buttons");
const { getUserData } = require('../DB/getUserData');

const menu = async (ctx) => {
    await ctx.deleteMessage().catch(() => {});
    const user = await getUserData(ctx.from.id); 
    if (user.isBanned) {
        return await ctx.reply(`Вы были заблокированы.\nПричина: ${user.reasonBan}`, {
            parse_mode: 'HTML',
            ...menuButton
        });
    }
    await ctx.reply('Выберите действие в меню ниже, чтобы начать отслеживание транспорта 🚗', {
        parse_mode: 'HTML',
        ...menuButton
    });
}

module.exports = {
    menu
}