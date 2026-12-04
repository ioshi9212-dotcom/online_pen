import SubmitButton from "@/app/SubmitButton";
import { registerClient } from "@/app/actions";

export default async function RegisterPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ phone?: string; rejected?: string; error?: string }> }) {
  const searchParams = (await searchParamsPromise) || {};

  const rejected = searchParams.rejected === "1";
  const fieldErrors: Record<string, string> = {
    firstName: "Укажите имя. Поле не должно быть пустым.",
    lastName: "Укажите фамилию. Поле не должно быть пустым.",
    phone: "Проверьте телефон: нужно минимум 10 цифр. Пример: +7 999 123-45-67.",
    birthDate: "Проверьте дату рождения: выберите дату в календаре. Будущие и несуществующие даты не принимаются.",
  };
  const registrationError = searchParams.error
    ? fieldErrors[searchParams.error] || "Проверьте данные регистрации и попробуйте снова."
    : "";

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="muted">Новая заявка</p>
        <h1>Регистрация</h1>
        <p>Заполните форму. Мастер подтвердит заявку и откроет доступ к записи.</p>

        <div className="notice test-version-note">
          <b>Сайт в тестовом режиме</b>
          <p>После записи напишите мастеру для проверки.</p>
        </div>

        {rejected ? (
          <div className="notice danger-notice">
            Если предыдущую заявку отклонили, можно подать её повторно. Укажите прежние телефон и дату рождения — карточка сохранится, а заявка снова появится у мастера. Если дата рождения в старой карточке указана неверно, обратитесь к мастеру.
          </div>
        ) : (
          <div className="notice">
            Уже оставляли заявку? Нажмите «Войти», чтобы проверить статус.
          </div>
        )}
        {registrationError ? <div className="notice danger-notice" role="alert">{registrationError}</div> : null}
        <form action={registerClient} className="grid">
          <div className="grid-2">
            <label>Имя<input name="firstName" autoComplete="given-name" required /></label>
            <label>Фамилия<input name="lastName" autoComplete="family-name" required /></label>
          </div>
          <div className="grid-2">
            <label>Телефон<input name="phone" type="tel" autoComplete="tel" inputMode="tel" required placeholder="+7 999 123-45-67" defaultValue={searchParams.phone || ""} /><small className="muted">Не менее 10 цифр.</small></label>
            <label>Дата рождения<input name="birthDate" required type="date" /><small className="muted">Выберите день, месяц и год.</small></label>
          </div>
          <label>Комментарий — необязательно<textarea name="comment" /></label>
          <div className="actions">
            <SubmitButton pendingText="Отправляю…">Отправить заявку</SubmitButton>
            <a className="button secondary" href="/login">Войти</a>
          </div>
        </form>
      </section>
    </main>
  );
}
