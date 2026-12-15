"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import SubmitButton from "@/app/SubmitButton";
import { createBooking } from "@/app/actions";
import { businessDateKey, businessMonthKey, formatInBusinessTime } from "@/lib/timezone";

type WindowItem = {
  id: string;
  startAt: string;
  busy: boolean;
  busyLabel: string;
  availableServiceIds: string[];
};

type ServiceItem = {
  id: string;
  title: string;
  description?: string | null;
  durationMinutes: number;
  price: number;
};

type ClientInfo = {
  firstName: string;
  lastName: string;
  phone: string;
};

type Props = {
  rescheduleId?: string;
  todayDate: string;
  client: ClientInfo;
  windows: WindowItem[];
  services: ServiceItem[];
  initialDate: string;
  initialTime?: string;
};

function upperFirst(text: string) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function dayKey(value: string | Date) {
  return businessDateKey(value);
}

function monthKey(value: string | Date) {
  return businessMonthKey(value);
}

function fmtDate(value: string | Date) {
  return upperFirst(formatInBusinessTime(value, { day: "numeric", month: "long", weekday: "long" }));
}

function fmtMonth(value: string | Date) {
  return upperFirst(formatInBusinessTime(value, { month: "long", year: "numeric" }));
}

function fmtTime(value: string | Date) {
  return formatInBusinessTime(value, { hour: "2-digit", minute: "2-digit" });
}

function rub(value: number) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value);
}

function daysInMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
}

function monthOffset(date: Date) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  return (first.getUTCDay() + 6) % 7;
}

function monthStart(key: string) {
  return new Date(`${key}-01T12:00:00.000Z`);
}

function addMonths(key: string, offset: number) {
  const date = monthStart(key);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function ClientBookingPicker({ rescheduleId, todayDate, client, windows, services, initialDate, initialTime = "" }: Props) {
  const router = useRouter();
  const [bookingState, submitBooking] = useActionState(createBooking, { error: "" });
  useEffect(() => { if (bookingState.error) router.refresh(); }, [bookingState.error, router]);
  const windowsByDate = useMemo(() => {
    const map = new Map<string, WindowItem[]>();
    for (const item of windows) {
      const key = dayKey(item.startAt);
      map.set(key, [...(map.get(key) || []), item]);
    }
    return map;
  }, [windows]);

  const freeDateKeys = useMemo(() => new Set(windows.filter((item) => !item.busy).map((item) => dayKey(item.startAt))), [windows]);
  const activeDateKeys = useMemo(() => new Set(windows.map((item) => dayKey(item.startAt))), [windows]);
  const firstFreeDate = useMemo(() => Array.from(freeDateKeys).sort()[0] || initialDate || dayKey(new Date()), [freeDateKeys, initialDate]);
  const currentMonthKey = todayDate.slice(0, 7);
  const [visibleMonthKey, setVisibleMonthKey] = useState(monthKey(initialDate || firstFreeDate));
  const [selectedDateKey, setSelectedDateKey] = useState(initialDate || firstFreeDate);
  const [mode, setMode] = useState<"calendar" | "list">("calendar");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedTime, setSelectedTime] = useState(initialTime);

  const availableMonthKeys = useMemo(() => Array.from(new Set(windows.map((item) => monthKey(item.startAt)))).sort(), [windows]);
  const maxMonthKey = availableMonthKeys[availableMonthKeys.length - 1] || currentMonthKey;
  const visibleMonth = monthStart(visibleMonthKey);
  const showPrev = visibleMonthKey > currentMonthKey;
  const showNext = visibleMonthKey < maxMonthKey;

  const monthDays = useMemo(() => Array.from({ length: daysInMonth(visibleMonth) }, (_, index) => index + 1), [visibleMonth]);
  const selectedWindows = useMemo(() => windowsByDate.get(selectedDateKey) || [], [windowsByDate, selectedDateKey]);
  const selectedFreeCount = selectedWindows.filter((item) => !item.busy).length;
  const selectedBusyCount = selectedWindows.length - selectedFreeCount;
  const selectedWindow = selectedWindows.find((item) => item.startAt === selectedTime && !item.busy);
  const eligibleServices = selectedWindow ? services.filter((service) => selectedWindow.availableServiceIds.includes(service.id)) : [];
  const selectedService = eligibleServices.find((service) => service.id === selectedServiceId);
  const groupedFreeWindows = useMemo(() => Array.from(windowsByDate.entries())
    .map(([date, items]) => ({ date, items: items.filter((item) => !item.busy) }))
    .filter((group) => group.items.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date)), [windowsByDate]);

  // Keep step 2 in view after selecting an available time, especially on phones.
  useEffect(() => {
    if (!selectedTime) return;
    document.getElementById("booking-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedTime]);


  function chooseDate(key: string) {
    setSelectedDateKey(key);
    setVisibleMonthKey(monthKey(key));
    setSelectedTime("");
    setSelectedServiceId("");
  }

  function changeMonth(nextKey: string) {
    setVisibleMonthKey(nextKey);
    const firstFreeInMonth = windows.find((item) => monthKey(item.startAt) === nextKey && !item.busy);
    if (firstFreeInMonth) {
      chooseDate(dayKey(firstFreeInMonth.startAt));
      return;
    }
    const firstWindowInMonth = windows.find((item) => monthKey(item.startAt) === nextKey);
    if (firstWindowInMonth) {
      chooseDate(dayKey(firstWindowInMonth.startAt));
      return;
    }
    setSelectedDateKey(`${nextKey}-01`);
    setSelectedTime("");
  }

  function chooseWindow(window: WindowItem) {
    setSelectedDateKey(dayKey(window.startAt));
    setVisibleMonthKey(monthKey(window.startAt));
    setSelectedTime(window.startAt);
    setSelectedServiceId("");
  }

  return (
    <>
      <section className="booking-view-switch" aria-label="Режим выбора времени">
        <div>
          <b>Выберите дату и время</b>
          <p>Календарь по датам или ближайшие окна списком.</p>
        </div>
        <div className="segmented-switch">
          <button type="button" aria-pressed={mode === "calendar"} className={mode === "calendar" ? "active" : ""} onClick={() => setMode("calendar")}>Календарь</button>
          <button type="button" aria-pressed={mode === "list"} className={mode === "list" ? "active" : ""} onClick={() => setMode("list")}>Список</button>
        </div>
      </section>

      {mode === "calendar" ? (
      <section className="calendar-layout" id="windows">
        <article className="calendar-card">
          <h2>Свободные даты</h2>
          <div className="calendar-month-switcher">
            {showPrev ? (
              <button type="button" className="month-arrow" onClick={() => changeMonth(addMonths(visibleMonthKey, -1))} aria-label="Предыдущий месяц">‹</button>
            ) : <span className="month-arrow-placeholder" />}
            <b>{fmtMonth(visibleMonth)}</b>
            {showNext ? (
              <button type="button" className="month-arrow" onClick={() => changeMonth(addMonths(visibleMonthKey, 1))} aria-label="Следующий месяц">›</button>
            ) : <span className="month-arrow-placeholder" />}
          </div>
          <div className="calendar-legend">
            <span><i className="legend-dot blue-dot" /> свободно</span>
            <span><i className="legend-dot gray-dot" /> недоступно</span>
          </div>
          <div className="calendar-head">{["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="calendar-grid">
            {Array.from({ length: monthOffset(visibleMonth) }).map((_, index) => <span className="day-btn muted" key={`empty-${index}`}></span>)}
            {monthDays.map((day) => {
              const key = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayWindows = windowsByDate.get(key) || [];
              const freeCount = dayWindows.filter((item) => !item.busy).length;
              const busyCount = dayWindows.length - freeCount;
              const isWorkDay = activeDateKeys.has(key);
              const active = key === selectedDateKey;
              return isWorkDay ? (
                <button key={key} type="button" className={active ? "day-btn active" : "day-btn"} aria-pressed={active} aria-label={`${day} ${fmtMonth(visibleMonth)}${freeCount ? `, свободных окон: ${freeCount}` : ", свободных окон нет"}`} onClick={() => chooseDate(key)}>
                  <span>{day}</span>
                  <span className="day-dots">
                    {freeCount > 0 ? <i className="dot blue-dot" title="Есть свободное окно" /> : null}
                    {busyCount > 0 ? <i className="dot gray-dot" title="Есть занятое окно" /> : null}
                  </span>
                </button>
              ) : (
                <span key={key} className="day-btn muted" aria-disabled="true"><span>{day}</span></span>
              );
            })}
          </div>
        </article>

        <article className="selected-day-card card booking-step-card" id="selected-day">
          <p className="muted">Выбранная дата</p>
          <h2>{fmtDate(`${selectedDateKey}T00:00:00`)}</h2>
          <p>Свободно: {selectedFreeCount} · Недоступно: {selectedBusyCount}</p>

          <div className="booking-step-panel">
              <div className="flow-step-title"><span>Шаг 1 из 2</span><h3>Выберите время</h3></div>

              <div className="time-grid">
                {selectedWindows.map((window) => {
                  const active = selectedTime === window.startAt;
                  return window.busy ? (
                    <span key={window.id} className="time-btn busy" aria-disabled="true"><b>{fmtTime(window.startAt)}</b><span>{window.busyLabel}</span></span>
                  ) : (
                    <button key={window.id} type="button" className={active ? "time-btn free active" : "time-btn free"} aria-pressed={active} onClick={() => chooseWindow(window)}>
                      <b>{fmtTime(window.startAt)}</b><span>Свободно</span>
                    </button>
                  );
                })}
                {selectedWindows.length === 0 ? <div className="empty-state"><p>На эту дату открытых окон нет.</p></div> : null}
              </div>
          </div>
        </article>
      </section>
      ) : (
        <section className="free-window-list-card card" id="windows">
          <div className="flow-step-title"><span>Шаг 1 из 2</span><h2>Свободные окна</h2></div>
          <div className="free-window-list">
            {groupedFreeWindows.map((group) => (
              <div className={selectedDateKey === group.date ? "free-window-row active" : "free-window-row"} key={group.date}>
                <b>{formatInBusinessTime(`${group.date}T00:00:00`, { day: "2-digit", weekday: "short" }).replace(".", "")}</b>
                <span className="inline-times">
                  {group.items.map((window, index) => (
                    <span key={window.id}>
                      <button type="button" className={selectedTime === window.startAt ? "active" : ""} aria-pressed={selectedTime === window.startAt} onClick={() => chooseWindow(window)}>{fmtTime(window.startAt)}</button>{index < group.items.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </span>
              </div>
            ))}
            {groupedFreeWindows.length === 0 ? <div className="empty-state">Свободных окон пока нет.</div> : null}
          </div>
        </section>
      )}

      {selectedWindow ? (
        <section className="card booking-builder booking-final-card" id="booking-builder">
          {bookingState.error ? <p className="notice danger-notice" role="alert">{bookingState.error}</p> : null}
          {rescheduleId ? <p className="notice">Новая заявка заменит прежнюю запись только после успешной отправки.</p> : null}
          <div className="section-head">
            <div>
              <p className="muted">Шаг 2 из 2</p>
              <h2>Выберите услугу</h2>
            </div>
          </div>

          <div className="compact-service-switch" role="radiogroup" aria-label="Основная услуга">
            {eligibleServices.map((service) => (
              <button key={service.id} type="button" role="radio" aria-checked={selectedServiceId === service.id} className={selectedServiceId === service.id ? "active" : ""} onClick={() => setSelectedServiceId(service.id)}>
                <b>{service.title}</b><small>{service.durationMinutes} мин · {rub(service.price)}</small>
              </button>
            ))}
          </div>
          {eligibleServices.length === 0 ? <div className="notice danger-notice">На это время ни одна услуга не помещается. Выберите другое окно.</div> : null}

          <form action={submitBooking} className="booking-builder-form compact-booking-form">
            <input type="hidden" name="rescheduleId" value={rescheduleId || ""} />
            <input type="hidden" name="startAt" value={selectedWindow.startAt} />
            <input type="hidden" name="returnDate" value={selectedDateKey} />
            <input type="hidden" name="returnTime" value={selectedWindow.startAt} />
            <input type="hidden" name="serviceId" value={selectedService?.id || ""} />

            <div className="selected-summary-panel">
              <div><span>Дата и время</span><b>{fmtDate(selectedWindow.startAt)}, {fmtTime(selectedWindow.startAt)}</b></div>
              <div><span>Услуга</span><b>{selectedService?.title || "Выберите услугу"}</b>{selectedService ? <small>{selectedService.durationMinutes} мин · {rub(selectedService.price)}</small> : null}</div>
              <div><span>Клиент</span><b>{client.firstName} {client.lastName}</b><small>{client.phone}</small></div>
            </div>

            <label className="comment-box">Дополнения и пожелания (необязательно)<textarea name="comment" placeholder="Например, дизайн или ремонт ногтя" /></label>

            <div className="final-confirm-card">
              <div>
                <h3>Проверьте данные</h3>
                <p>После отправки окно будет закреплено за вами до решения мастера.</p>
              </div>
              <SubmitButton disabled={!selectedService} pendingText="Отправляю…">{rescheduleId ? "Подтвердить перенос" : "Отправить заявку"}</SubmitButton>
            </div>
          </form>
        </section>
      ) : null}
    </>
  );
}
