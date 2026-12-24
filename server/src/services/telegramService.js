import { getEffectiveTelegramConfig } from "./settingsService.js";

const CURRENCY = "جنيه";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function formatTelegramOrderMessage(order, newPointsBalance = 0) {
  const itemsLines = order.items
    .map((item, idx) => {
      const label = item.optionLabel
        ? `${item.name} (${item.optionLabel})`
        : item.name;
      return `${idx + 1}. <b>${escapeHtml(label)}</b> × ${item.quantity} — ${item.lineTotal} ${CURRENCY}`;
    })
    .join("\n");

  const customerType = order.isGuest
    ? "ضيف (بدون تسجيل حساب — لا تُحتسب نقاط)"
    : `عضو مسجّل (رصيده بعد الطلب: ${newPointsBalance} نقطة)`;

  const paymentLine = order.isCompletelyFree
    ? `🎁 <b>أوردر مجاني بالكامل بالنقاط (0 ${CURRENCY})</b>`
    : `💵 <b>المطلوب كاش للدليفري: ${order.finalTotal} ${CURRENCY}</b>`;

  const createdAt = new Date(order.createdAt || Date.now()).toLocaleString(
    "ar-EG",
    { dateStyle: "medium", timeStyle: "short" },
  );

  const lines = [
    `🍔 <b>طلب جديد من موقع FOMO</b>`,
    `━━━━━━━━━━━━━━━━━━`,
    `🆔 <b>رقم الطلب:</b> <code>#${escapeHtml(order.orderId)}</code>`,
    `👤 <b>الاسم:</b> ${escapeHtml(order.customerName)}`,
    `📞 <b>التليفون:</b> <code>${escapeHtml(order.phone)}</code>`,
  ];

  if (order.altPhone) {
    lines.push(`📱 <b>تليفون إضافي:</b> <code>${escapeHtml(order.altPhone)}</code>`);
  }

  lines.push(`📍 <b>العنوان:</b> ${escapeHtml(order.address)}`);

  if (order.notes) {
    lines.push(`📝 <b>ملاحظات:</b> ${escapeHtml(order.notes)}`);
  }

  lines.push(`🏷️ <b>حالة العميل:</b> ${customerType}`);
  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push(`🧾 <b>تفاصيل الأوردر:</b>`);
  lines.push(itemsLines);
  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push(`💰 <b>المجموع الفرعي:</b> ${order.subtotal} ${CURRENCY}`);

  if (order.deliveryFee > 0) {
    lines.push(`🛵 <b>رسوم التوصيل:</b> +${order.deliveryFee} ${CURRENCY}`);
  }

  if (order.discount > 0) {
    lines.push(
      `🎁 <b>خصم استبدال النقاط (${order.pointsRedeemed} نقطة):</b> -${order.discount} ${CURRENCY}`,
    );
  }

  lines.push(paymentLine);
  lines.push(`💳 <b>طريقة الدفع:</b> كاش عند الاستلام (للدليفري)`);

  if (!order.isGuest && order.pointsEarned > 0) {
    lines.push(`⭐ <b>نقاط مكتسبة من الطلب:</b> +${order.pointsEarned} نقطة`);
  }

  lines.push(`⏰ <b>الوقت:</b> ${escapeHtml(createdAt)}`);

  return lines.join("\n");
}

export function isTelegramConfigured() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  return Boolean(
    token && chatId && !token.includes("YOUR_") && !chatId.includes("YOUR_"),
  );
}

async function postTelegramMessage(token, chatId, text) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
      }),
    },
  );

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data?.description || "فشل إرسال الرسالة لبوت التليجرام");
  }
  return data.result?.message_id ?? null;
}

export async function sendOrderToTelegram(order, newPointsBalance = 0) {
  let token = "";
  let recipients = [];

  try {
    const cfg = await getEffectiveTelegramConfig();
    token = cfg.token;
    recipients = cfg.activeRecipients;
  } catch {
    const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
    const envChat = process.env.TELEGRAM_CHAT_ID?.trim() || "";
    if (envToken && !envToken.includes("YOUR_")) token = envToken;
    if (envChat && !envChat.includes("YOUR_")) {
      recipients = [{ name: "الإدارة الرئيسية", chatId: envChat }];
    }
  }

  if (!token) {
    return {
      ok: false,
      notConfigured: true,
      sentCount: 0,
      totalRecipients: 0,
      error: "TELEGRAM_BOT_TOKEN غير مضاف في server/.env أو في إعدادات الداش بورد",
    };
  }

  if (recipients.length === 0) {
    return {
      ok: false,
      notConfigured: true,
      sentCount: 0,
      totalRecipients: 0,
      error: "لا يوجد مستلمين نشطين في قائمة بوت التليجرام",
    };
  }

  const text = formatTelegramOrderMessage(order, newPointsBalance);

  const settled = await Promise.allSettled(
    recipients.map(async (r) => {
      const messageId = await postTelegramMessage(token, r.chatId, text);
      return { recipient: r, messageId };
    }),
  );

  const succeeded = [];
  const failed = [];

  settled.forEach((result, idx) => {
    const r = recipients[idx];
    if (result.status === "fulfilled") {
      succeeded.push(result.value);
    } else {
      failed.push({
        name: r.name,
        chatId: r.chatId,
        error: result.reason?.message || "فشل الإرسال",
      });
    }
  });

  if (succeeded.length === 0) {
    return {
      ok: false,
      sentCount: 0,
      totalRecipients: recipients.length,
      failed,
      error: failed[0]?.error || "فشل إرسال الرسالة لبوت التليجرام",
    };
  }

  return {
    ok: true,
    sentCount: succeeded.length,
    totalRecipients: recipients.length,
    messageId: succeeded[0].messageId,
    failed,
  };
}

export async function sendTelegramTestMessage({ chatId = null, name = "" } = {}) {
  const cfg = await getEffectiveTelegramConfig();
  if (!cfg.token) {
    return { ok: false, error: "التوكن (TELEGRAM_BOT_TOKEN) غير مضاف." };
  }

  const targets = chatId
    ? [{ chatId: String(chatId).trim(), name: name || "مستلم" }]
    : cfg.activeRecipients;

  if (targets.length === 0) {
    return { ok: false, error: "لا يوجد مستلمين نشطين لإرسال رسالة تجريبية." };
  }

  const timeStr = new Date().toLocaleString("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const results = await Promise.allSettled(
    targets.map(async (t) => {
      const text = [
        `✅ <b>رسالة تجريبية من لوحة تحكم FOMO</b>`,
        `مرحباً <b>${escapeHtml(t.name)}</b>!`,
        `تم ربط هذا الحساب بنجاح لاستقبال طلبات مطعم <b>FOMO</b> فورياً.`,
        `⏰ ${escapeHtml(timeStr)}`,
      ].join("\n");
      await postTelegramMessage(cfg.token, t.chatId, text);
      return t;
    }),
  );

  const sentCount = results.filter((r) => r.status === "fulfilled").length;
  const failed = results
    .map((r, idx) =>
      r.status === "rejected"
        ? {
          name: targets[idx].name,
          chatId: targets[idx].chatId,
          error: r.reason?.message || "فشل الإرسال",
        }
        : null,
    )
    .filter(Boolean);

  return {
    ok: sentCount > 0,
    sentCount,
    total: targets.length,
    failed,
    error: sentCount === 0 ? failed[0]?.error || "فشل الإرسال" : null,
  };
}

export async function getTelegramBotInfo() {
  const cfg = await getEffectiveTelegramConfig();
  if (!cfg.token) {
    return { configured: false, bot: null };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/getMe`);
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return {
        configured: true,
        bot: null,
        error: data?.description || "التوكن غير صالح",
      };
    }

    return {
      configured: true,
      bot: {
        id: data.result.id,
        name: data.result.first_name,
        username: data.result.username,
        link: data.result.username ? `https://t.me/${data.result.username}` : "",
      },
    };
  } catch (err) {
    return {
      configured: true,
      bot: null,
      error: err?.message || "تعذّر الاتصال بسيرفر تليجرام",
    };
  }
}

export async function discoverTelegramChats() {
  const cfg = await getEffectiveTelegramConfig();
  if (!cfg.token) {
    return { ok: false, chats: [], error: "التوكن غير مضاف." };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${cfg.token}/getUpdates?limit=50`,
    );
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        chats: [],
        error: data?.description || "تعذّر جلب رسائل البوت",
      };
    }

    const existingIds = new Set(
      cfg.recipients.map((r) => String(r.chatId).trim()),
    );
    const map = new Map();

    for (const upd of data.result || []) {
      const msg =
        upd.message ||
        upd.edited_message ||
        upd.channel_post ||
        upd.my_chat_member;
      const chat = msg?.chat;
      if (!chat?.id) continue;

      const idStr = String(chat.id);
      const displayName =
        chat.title ||
        [chat.first_name, chat.last_name].filter(Boolean).join(" ") ||
        chat.username ||
        `Chat ${idStr}`;

      map.set(idStr, {
        chatId: idStr,
        name: displayName,
        username: chat.username ? `@${chat.username}` : "",
        type: chat.type || "private",
        lastText: msg?.text ? String(msg.text).slice(0, 60) : "",
        alreadyAdded: existingIds.has(idStr),
      });
    }

    return { ok: true, chats: Array.from(map.values()).reverse() };
  } catch (err) {
    return {
      ok: false,
      chats: [],
      error: err?.message || "تعذّر الاتصال بسيرفر تليجرام",
    };
  }
}
