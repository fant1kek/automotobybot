const { menuButton } = require("../utils/buttons");
const { getUserData } = require('../DB/getUserData');
const User = require('../DB/userSchema');
const mskTime = new Date().toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });

//users command
const menu = async (ctx) => {
    await ctx.deleteMessage().catch(() => {});
    const user = await getUserData(ctx.from.id); 
    if (user?.isBanned) {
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

//admin command
const ban = async (ctx) => {
    if (await isAdmin(ctx.from.id)) {
        await ctx.deleteMessage().catch(() => {});
        const args = ctx.payload.trim().split(/\s+/);
        const banId = Number(args[0]);
        const reason = args.slice(1).join(' ') || 'Причина не указана';
        if (!banId) {
            return ctx.reply('Введите корректный ID');
        }
        if (Number(ctx.from.id) === banId) {
            return ctx.reply('Вы не можете забанить самого себя.');
        }
        const user = await User.findOneAndUpdate(
            { userId: banId }, 
            { isBanned: true },
            { reasonBan: reason},
            { returnDocument: 'after' }
        );
        if (user) {
            await ctx.reply(
                `Пользователь [ID ${banId}](tg://user?id=${banId}) заблокирован по причине: ${reason}.`, { 
                    parse_mode: 'Markdown' 
                }
            );
            console.log(`[BAN] Админ ${ctx.from.id} забанил пользователя ${banId} по причине: ${reason} (${mskTime})`);
        } else {
            await ctx.reply(`ID ${banId} не найден в базе.`);
        }
    }
}

const unban = async (ctx) => {
    if (await isAdmin(ctx.from.id)) {
        await ctx.deleteMessage().catch(() => {});
        const unbanId = Number(ctx.payload);
        if (!unbanId) {
            return ctx.reply('Введите корректный ID');
        }
        if (Number(ctx.from.id) === unbanId) {
            return ctx.reply('Вы не можете разбанить самого себя.');
        }
        const user = await User.findOneAndUpdate(
            { userId: unbanId }, 
            { isBanned: false },
            { returnDocument: 'after' }
        );
        if (user) {
            await ctx.reply(
                `Пользователь [ID ${unbanId}](tg://user?id=${unbanId}) разблокирован.`, { 
                    parse_mode: 'Markdown' 
                }
            );
            console.log(`[UNBAN] Админ ${ctx.from.id} разабанил пользователя ${unbanId} (${mskTime})`);
        } else {
            await ctx.reply(`Пользователь с ID ${unbanId} не найден в базе.`);
        }
    }
}

async function isAdmin(userId) {
    const user = await getUserData(userId);
    return user.isAdmin;
}

module.exports = {
    menu,
    ban,
    unban
}