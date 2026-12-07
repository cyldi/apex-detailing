import { useEffect, useId, useState } from "react"
import { advantages, bodies, formatPrice, lineAmount, services } from "./quote"

const year = new Date().getFullYear()

const nav = [
  { href: "#services", label: "Услуги" },
  { href: "#calculator", label: "Калькулятор" },
  { href: "#why", label: "Почему мы" },
  { href: "#booking", label: "Запись" },
]

function phoneDigits(value) {
  return value.replace(/\D/g, "")
}

function isValidPhone(value) {
  const digits = phoneDigits(value)
  if (digits.length === 10) return true
  return digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))
}

export default function App() {
  const [bodyId, setBodyId] = useState("sedan")
  const [selected, setSelected] = useState(["polish"])
  const [menuOpen, setMenuOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [errors, setErrors] = useState({})
  const [receipt, setReceipt] = useState(null)
  const [sending, setSending] = useState(false)

  const body = bodies.find((item) => item.id === bodyId) ?? bodies[0]
  const lines = services
    .filter((service) => selected.includes(service.id))
    .map((service) => ({
      ...service,
      amount: lineAmount(service.price, body.coef),
    }))
  const total = lines.reduce((sum, line) => sum + line.amount, 0)

  useEffect(() => {
    if (!receipt) return undefined
    const onKey = (event) => {
      if (event.key === "Escape") setReceipt(null)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [receipt])

  function toggleService(id) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function addAndScroll(id) {
    setSelected((current) => (current.includes(id) ? current : [...current, id]))
    document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" })
  }

  async function submitBooking(event) {
    event.preventDefault()
    if (sending) return
    const nextErrors = {}
    if (!/^[\p{L}\s'-]{2,}$/u.test(name.trim())) {
      nextErrors.name = "Введите имя — хотя бы 2 буквы"
    }
    if (!isValidPhone(phone)) {
      nextErrors.phone = "Укажите телефон: 10 или 11 цифр"
    }
    if (lines.length === 0) {
      nextErrors.services = "Отметьте услуги в калькуляторе"
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSending(true)
    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          bodyId: body.id,
          services: lines.map((line) => line.id),
        }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || "Не удалось отправить заявку")
      }
      setReceipt({
        name: data.name,
        phone: data.phone,
        bodyTitle: data.bodyTitle,
        lines: data.lines,
        total: data.total,
      })
      setName("")
      setPhone("")
      setErrors({})
    } catch (error) {
      setErrors({
        submit: `${error instanceof Error ? error.message : "Не удалось отправить заявку"}. Попробуйте ещё раз или позвоните нам.`,
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink text-zinc-100">
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <main>
        <Hero total={total} count={lines.length} bodyTitle={body.title} />
        <Services onAdd={addAndScroll} selected={selected} />
        <Calculator
          bodyId={bodyId}
          onBody={setBodyId}
          selected={selected}
          onToggle={toggleService}
          lines={lines}
          total={total}
          body={body}
        />
        <Why />
        <Booking
          name={name}
          phone={phone}
          onName={setName}
          onPhone={setPhone}
          lines={lines}
          total={total}
          bodyTitle={body.title}
          errors={errors}
          sending={sending}
          onSubmit={submitBooking}
        />
      </main>
      <Footer />
      {receipt && <SuccessModal receipt={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}

function Header({ menuOpen, setMenuOpen }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <a href="#top" className="flex items-center gap-2.5 font-display text-sm tracking-wide">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-ink">
            <Mark />
          </span>
          APEX
        </a>
        <nav className="hidden items-center gap-7 text-sm text-zinc-300 md:flex">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="transition hover:text-white">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a
            href="tel:+74951204590"
            className="hidden text-sm font-semibold text-zinc-200 sm:inline"
          >
            +7 495 120-45-90
          </a>
          <a
            href="#booking"
            className="hidden rounded-full bg-accent px-4 py-2 text-sm font-semibold text-ink transition hover:bg-orange-400 md:inline-flex"
          >
            Записаться
          </a>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 md:hidden"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="flex w-4 flex-col gap-1.5">
              <span className={`h-px bg-white transition ${menuOpen ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`h-px bg-white transition ${menuOpen ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="border-t border-white/10 bg-ink px-5 py-4 md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-3 text-base text-zinc-100 hover:bg-white/5"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href="tel:+74951204590"
              className="rounded-xl px-3 py-3 text-accent"
              onClick={() => setMenuOpen(false)}
            >
              +7 495 120-45-90
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}

function Hero({ total, count, bodyTitle }) {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
      <div className="pointer-events-none absolute right-0 bottom-0 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:py-28">
        <div>
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
            Студия автодетейлинга
          </p>
          <h1 className="font-display text-[2.45rem] leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl lg:text-[4.25rem]">
            Кузов, который <span className="text-accent">выглядит дороже</span>, чем в день покупки
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Полировка, керамика, химчистка салона и защитная плёнка. Выберите тип кузова
            и услуги — сумма пересчитается сразу, без звонка менеджеру.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#calculator"
              className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3.5 text-base font-semibold text-ink transition hover:bg-orange-400"
            >
              Рассчитать стоимость
            </a>
            <a
              href="#services"
              className="inline-flex items-center justify-center rounded-full border border-white/15 px-6 py-3.5 text-base text-zinc-200 transition hover:border-white/40"
            >
              Смотреть услуги
            </a>
          </div>
          <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-sm">
            <div>
              <dt className="text-zinc-500">В работе</dt>
              <dd className="mt-1 font-display text-lg text-white sm:text-xl">12 лет</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Автомобилей</dt>
              <dd className="mt-1 font-display text-lg text-white sm:text-xl">4 800+</dd>
            </div>
            <div>
              <dt className="text-zinc-500">На керамику</dt>
              <dd className="mt-1 font-display text-lg text-white sm:text-xl">до 3 лет</dd>
            </div>
          </dl>
        </div>
        <QuoteCard total={total} count={count} bodyTitle={bodyTitle} />
      </div>
    </section>
  )
}

function QuoteCard({ total, count, bodyTitle }) {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-[32px] bg-gradient-to-br from-accent/25 via-transparent to-transparent blur-2xl" />
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-panel p-5 shadow-2xl shadow-black/40 sm:p-7">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
          <span>Живой расчёт</span>
          <span className="text-accent">сейчас</span>
        </div>
        <CarSketch />
        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-400">
              {bodyTitle} · {count === 0 ? "услуги не выбраны" : `${count} ${pluralServices(count)}`}
            </p>
            <p className="mt-1 font-display text-4xl tracking-tight text-white tabular-nums">
              {formatPrice(total)}
            </p>
          </div>
          <a
            href="#calculator"
            className="shrink-0 rounded-full border border-accent/40 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent hover:text-ink"
          >
            Изменить
          </a>
        </div>
      </div>
    </div>
  )
}

function CarSketch() {
  return (
    <svg viewBox="0 0 640 250" className="mt-4 h-auto w-full" aria-hidden="true">
      <path d="M40 196 H600" stroke="white" strokeOpacity="0.12" strokeWidth="2" />
      <path
        d="M78 190 C130 190 148 158 196 136 L292 96 C328 78 362 74 418 82 L530 112 C568 124 592 150 608 190"
        stroke="white"
        strokeWidth="2.4"
        fill="none"
      />
      <path d="M214 136 L248 190" stroke="white" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M452 98 L496 190" stroke="white" strokeOpacity="0.35" strokeWidth="2" />
      <path
        d="M300 98 C348 64 410 62 490 104"
        stroke="#ff5a1f"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="196" cy="190" r="30" stroke="#ff5a1f" strokeWidth="2.4" fill="#09090b" />
      <circle cx="196" cy="190" r="10" fill="#ff5a1f" />
      <circle cx="500" cy="190" r="30" stroke="white" strokeWidth="2.4" fill="#09090b" />
      <circle cx="500" cy="190" r="10" fill="white" fillOpacity="0.85" />
    </svg>
  )
}

function Services({ onAdd, selected }) {
  return (
    <section id="services" className="border-t border-white/10 bg-white/[0.02] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionLabel index="01" label="Услуги" />
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="max-w-xl font-display text-3xl leading-tight font-semibold sm:text-5xl">
            Четыре работы, из которых собирается уход за авто
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-zinc-400 sm:text-base">
            Цены на карточках — для седана. Кроссовер и внедорожник считаются с коэффициентом в калькуляторе.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {services.map((service, index) => {
            const active = selected.includes(service.id)
            return (
              <article
                key={service.id}
                className="flex flex-col rounded-3xl border border-white/10 bg-ink p-5 transition hover:border-accent/50"
              >
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-zinc-500">
                  <span>0{index + 1}</span>
                  <span>{service.time}</span>
                </div>
                <h3 className="mt-6 font-display text-xl leading-snug">{service.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{service.description}</p>
                <p className="mt-6 font-display text-2xl tabular-nums">
                  <span className="mr-1 text-sm font-sans font-medium text-zinc-500">от</span>
                  {formatPrice(service.price)}
                </p>
                <button
                  type="button"
                  onClick={() => onAdd(service.id)}
                  className={`mt-5 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-accent/15 text-accent"
                      : "bg-white text-ink hover:bg-zinc-200"
                  }`}
                >
                  {active ? "В расчёте" : "Добавить в расчёт"}
                </button>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Calculator({ bodyId, onBody, selected, onToggle, lines, total, body }) {
  return (
    <section id="calculator" className="border-t border-white/10 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionLabel index="02" label="Калькулятор" />
        <h2 className="mt-4 max-w-2xl font-display text-3xl leading-tight font-semibold sm:text-5xl">
          Стоимость пересчитывается, пока вы отмечаете услуги
        </h2>
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.75fr)]">
          <div className="space-y-8 rounded-3xl border border-white/10 bg-panel p-5 sm:p-7">
            <fieldset>
              <legend className="text-sm font-semibold text-zinc-300">Тип кузова</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {bodies.map((item) => {
                  const active = item.id === bodyId
                  return (
                    <label
                      key={item.id}
                      className={`cursor-pointer rounded-2xl border px-4 py-4 transition ${
                        active
                          ? "border-accent bg-accent/10"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="body"
                        value={item.id}
                        checked={active}
                        onChange={() => onBody(item.id)}
                        className="sr-only"
                      />
                      <span className="block font-semibold">{item.title}</span>
                      <span className={`mt-1 block text-sm ${active ? "text-accent" : "text-zinc-500"}`}>
                        {item.hint}
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold text-zinc-300">Услуги</legend>
              <div className="mt-3 space-y-3">
                {services.map((service) => {
                  const active = selected.includes(service.id)
                  const amount = lineAmount(service.price, body.coef)
                  return (
                    <label
                      key={service.id}
                      className={`flex cursor-pointer items-center gap-4 rounded-2xl border px-4 py-4 transition ${
                        active
                          ? "border-accent bg-accent/10"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => onToggle(service.id)}
                        className="h-5 w-5 shrink-0 accent-orange-500"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{service.title}</span>
                        <span className="mt-0.5 block text-sm text-zinc-500">{service.time}</span>
                      </span>
                      <span className="font-display text-base tabular-nums sm:text-lg">
                        {formatPrice(amount)}
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          </div>
          <aside className="rounded-3xl border border-white/10 bg-zinc-950 p-5 sm:p-7 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Итого</p>
            <p className="mt-2 text-sm text-zinc-400">{body.title}</p>
            <p
              className="mt-3 font-display text-4xl tracking-tight text-accent tabular-nums sm:text-5xl"
              aria-live="polite"
            >
              {formatPrice(total)}
            </p>
            <ul className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
              {lines.length === 0 && (
                <li className="text-zinc-500">Отметьте хотя бы одну услугу — сумма появится здесь.</li>
              )}
              {lines.map((line) => (
                <li key={line.id} className="flex items-start justify-between gap-4">
                  <span className="text-zinc-300">{line.title}</span>
                  <span className="shrink-0 tabular-nums">{formatPrice(line.amount)}</span>
                </li>
              ))}
            </ul>
            <a
              href="#booking"
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-ink transition hover:bg-orange-400"
            >
              Записаться с этим расчётом
            </a>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              Ориентир до осмотра. Точную смету подтвердим, когда увидим состояние лака и салона.
            </p>
          </aside>
        </div>
      </div>
    </section>
  )
}

function Why() {
  return (
    <section id="why" className="border-t border-white/10 bg-white/[0.02] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionLabel index="03" label="Почему мы" />
        <h2 className="mt-4 max-w-xl font-display text-3xl leading-tight font-semibold sm:text-5xl">
          Мастерская, в которую отдают машину без сюрпризов
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {advantages.map((item, index) => (
            <article key={item.title} className="rounded-3xl border border-white/10 bg-ink p-5">
              <span className="font-display text-sm text-accent">0{index + 1}</span>
              <h3 className="mt-6 font-display text-xl leading-snug">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Booking({ name, phone, onName, onPhone, lines, total, bodyTitle, errors, sending, onSubmit }) {
  const nameId = useId()
  const phoneId = useId()

  return (
    <section id="booking" className="border-t border-white/10 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-2 lg:items-start">
        <div>
          <SectionLabel index="04" label="Запись" />
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold sm:text-5xl">
            Оставьте номер — перезвоним и поставим авто в бокс
          </h2>
          <p className="mt-5 max-w-md text-zinc-400">
            В заявку попадёт то, что сейчас отмечено в калькуляторе: тип кузова, услуги и сумма.
            Обычно перезваниваем в течение 15 минут в рабочее время.
          </p>
          <p className="mt-8 text-sm text-zinc-500">Ежедневно с 9:00 до 21:00 · Москва</p>
        </div>
        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-3xl border border-white/10 bg-panel p-5 sm:p-7"
        >
          <div>
            <label htmlFor={nameId} className="text-sm font-medium text-zinc-300">
              Имя
            </label>
            <input
              id={nameId}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => onName(event.target.value)}
              placeholder="Матвей"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-ink px-4 py-3.5 text-white outline-none transition placeholder:text-zinc-600 focus:border-accent"
            />
            {errors.name && <p className="mt-2 text-sm text-accent">{errors.name}</p>}
          </div>
          <div className="mt-4">
            <label htmlFor={phoneId} className="text-sm font-medium text-zinc-300">
              Телефон
            </label>
            <input
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => onPhone(event.target.value)}
              placeholder="+7 900 000-00-00"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-ink px-4 py-3.5 text-white outline-none transition placeholder:text-zinc-600 focus:border-accent"
            />
            {errors.phone && <p className="mt-2 text-sm text-accent">{errors.phone}</p>}
          </div>
          <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-300">Услуги из калькулятора</p>
              <p className="text-sm text-zinc-500">{bodyTitle}</p>
            </div>
            {lines.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">
                Пока пусто.{" "}
                <a href="#calculator" className="text-accent underline-offset-2 hover:underline">
                  Выберите услуги
                </a>
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {lines.map((line) => (
                  <li key={line.id} className="flex justify-between gap-4">
                    <span>{line.title}</span>
                    <span className="tabular-nums text-zinc-400">{formatPrice(line.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-semibold">
              <span>Сумма</span>
              <span className="font-display text-accent tabular-nums">{formatPrice(total)}</span>
            </p>
            {errors.services && <p className="mt-3 text-sm text-accent">{errors.services}</p>}
          </div>
          <button
            type="submit"
            disabled={sending}
            aria-busy={sending}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-base font-semibold text-ink transition hover:bg-orange-400 disabled:cursor-wait disabled:opacity-70"
          >
            {sending && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink"
                aria-hidden="true"
              />
            )}
            {sending ? "Отправляем…" : "Отправить заявку"}
          </button>
          {errors.submit && (
            <p role="alert" className="mt-3 text-center text-sm text-accent">
              {errors.submit}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}

function SuccessModal({ receipt, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-title"
        className="modal-in w-full max-w-md rounded-3xl border border-white/10 bg-panel p-6 shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="grid h-12 w-12 place-items-center rounded-full bg-accent text-ink">
          <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
            <path
              d="M5 12.5 L10 17.5 L19 7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h3 id="success-title" className="mt-5 font-display text-2xl">
          Заявка отправлена
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          {receipt.name}, мы перезвоним на {receipt.phone} и подтвердим запись. В заявке — {receipt.bodyTitle.toLowerCase()} и услуги ниже.
        </p>
        <ul className="mt-5 space-y-2 rounded-2xl bg-ink px-4 py-4 text-sm">
          {receipt.lines.map((line) => (
            <li key={line.title} className="flex justify-between gap-4">
              <span>{line.title}</span>
              <span className="tabular-nums text-zinc-400">{formatPrice(line.amount)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 border-t border-white/10 pt-2 font-semibold">
            <span>Итого</span>
            <span className="text-accent tabular-nums">{formatPrice(receipt.total)}</span>
          </li>
        </ul>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="mt-5 w-full rounded-full bg-white py-3 text-sm font-semibold text-ink transition hover:bg-zinc-200"
        >
          Отлично
        </button>
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t border-white/10 py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-zinc-300">APEX Detail</p>
        <p>Полировка · керамика · химчистка · плёнка</p>
        <p>© {year}</p>
      </div>
    </footer>
  )
}

function SectionLabel({ index, label }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-accent">
      {index} / {label}
    </p>
  )
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M4 19 L12 4 L20 19" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M8 14 H16" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}

function pluralServices(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return "услуга"
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "услуги"
  return "услуг"
}
