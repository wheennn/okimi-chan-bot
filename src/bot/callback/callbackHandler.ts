import TelegramBot from "node-telegram-bot-api";
import type { CallbackQuery } from "node-telegram-bot-api";
import type { Message } from "node-telegram-bot-api";
import { Queries } from "./queries.ts";
import Link from "../../db/models/Link.ts";
import log from "../../services/logs/logger.ts";
import escapeHtml from "../utils/escapeHtml.ts";

export default async function onCallback(bot: TelegramBot, query: CallbackQuery): Promise<Message | undefined> {
  await bot.answerCallbackQuery(query.id);

  if (query.data !== Queries.Unlink && query.data !== Queries.Null) {
    return;
  }

  const message = query.message;

  if (!message) {
    return;
  }

  try {
    await bot.deleteMessage(message.chat.id, message.message_id);
  } catch {
    // Deleting the prompt is best-effort; the action itself should still be handled.
  }

  const tgName = query.from.username;

  if (!tgName) {
    return;
  }

  if (query.data === Queries.Unlink) {
    const link = await Link.findOne({ tgName });

    if (!link) {
      await bot.sendMessage(message.chat.id, `Ваш Telegram-аккаунт @${ tgName } не привязан к osu! профилю.`);
      return;
    }

    const { osuName } = link;
    await Link.deleteOne({ tgName });

    const osuSafeName = escapeHtml(osuName);

    await bot.sendMessage(message.chat.id, `<b>Привязка успешно удалена.</b> Ваш Telegram-аккаунт больше не связан с профилем <b>${ osuSafeName }</b>.`, { parse_mode: "HTML" });

    log("INFO", `${ tgName } unlinked his account from ${ osuName }`);

  } else if (query.data === Queries.Null) {
    await bot.sendMessage(message.chat.id, "Отвязка отменена.");
  }
}
