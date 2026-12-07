import { bodies, formatPrice, lineAmount, services } from "../../src/quote.js"

// Chat ID is not a secret; it can be overridden with TELEGRAM_CHAT_ID.
const DEFAULT_CHAT_ID = "1449222330"

const json = (data, status = 200) => Response.json(data, { status })

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

function isValidPhone(value) {
  const digits = value.replace(/\D/g, "")
  if (digits.length === 10) return true
  return digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))
}

function buildMessage({ name, phone, body, lines, total }) {
  const items = lines
    .map((line) => `  • ${escapeHtml(line.title)} — <b>${escapeHtml(formatPrice(line.amount))}</b>`)
    .join("\n")

  return [
    "🔥 <b>Новая заявка с сайта APEX</b>",
    "",
    `👤 <b>Имя:</b> ${escapeHtml(name)}`,
    `📞 <b>Телефон:</b> <code>${escapeHtml(phone)}</code>`,
    `🚗 <b>Тип кузова:</b> ${escapeHtml(body.title)}`,
    "",
    "🧾 <b>Услуги:</b>",
    items,
    "",
    `💰 <b>Итого:</b> ${escapeHtml(formatPrice(total))}`,
  ].join("\n")
}

async function handleBooking(req) {
  let payload
  try {
    payload = await req.json()
  } catch {
    return json({ error: "Некорректный запрос" }, 400)
  }

  const name = typeof payload?.name === "string" ? payload.name.trim().slice(0, 80) : ""
  const phone = typeof payload?.phone === "string" ? payload.phone.trim().slice(0, 32) : ""
  const serviceIds = Array.isArray(payload?.services) ? payload.services : []
  const body = bodies.find((item) => item.id === payload?.bodyId)

  if (!/^[\p{L}\s'-]{2,}$/u.test(name)) return json({ error: "Введите имя" }, 400)
  if (!isValidPhone(phone)) return json({ error: "Укажите корректный телефон" }, 400)
  if (!body) return json({ error: "Выберите тип кузова" }, 400)

  // Prices are recalculated on the server so the message can't be tampered with.
  const lines = services
    .filter((service) => serviceIds.includes(service.id))
    .map((service) => ({ title: service.title, amount: lineAmount(service.price, body.coef) }))
  if (lines.length === 0) return json({ error: "Выберите услуги" }, 400)
  const total = lines.reduce((sum, line) => sum + line.amount, 0)

  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not configured")
    return json({ error: "Сервис заявок временно недоступен" }, 500)
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildMessage({ name, phone, body, lines, total }),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || !result?.ok) {
      console.error("Telegram API error", response.status, result?.description)
      return json({ error: "Не удалось отправить заявку" }, 502)
    }
  } catch (error) {
    console.error("Telegram request failed", error)
    return json({ error: "Не удалось отправить заявку" }, 502)
  }

  return json({ ok: true, name, phone, bodyTitle: body.title, lines, total })
}

export default async (req) => {
  const { pathname } = new URL(req.url)
  if (pathname === "/api/booking") {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405)
    return handleBooking(req)
  }
  return json({ error: "Not found" }, 404)
}

export const config = { path: "/api/*" }
