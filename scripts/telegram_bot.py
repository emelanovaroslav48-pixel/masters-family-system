import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

TOKEN = os.environ["BOT_TOKEN"]
ADMIN_ID = int(os.environ["ADMIN_TELEGRAM_ID"])
API = f"https://api.telegram.org/bot{TOKEN}"
ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "public" / "data.json"
STATE_PATH = ROOT / "bot-state.json"

PROMPT = (
    "Чтобы подать заявку на личную карточку, ответьте именно на это сообщение "
    "и заполните шаблон одним сообщением:\n\n"
    "Никнейм: ваш игровой ник\n"
    "Ранг: ваш текущий ранг\n"
    "Должность: если есть, иначе — нет\n"
    "Telegram: ваш @username\n\n"
    "Указывайте достоверные данные. Ранг и должность будут проверены руководством."
)
LINK_PROMPT = (
    "Для привязки существующей карточки ответьте на это сообщение и укажите "
    "свой игровой ник одним сообщением. Запрос будет проверен руководством."
)
PROMOTION_PROMPT = (
    "Чтобы подать заявку на повышение или перевод, ответьте именно на это сообщение "
    "и заполните шаблон одним сообщением:\n\n"
    "Никнейм: ваш игровой ник\n"
    "Текущий ранг: ваш ранг сейчас\n"
    "Желаемый ранг: на какой ранг претендуете\n"
    "Желаемая должность: должность или «без изменения»\n"
    "Обоснование: почему вы заслуживаете повышения/перевода"
)

def api(method, payload=None):
    body = urllib.parse.urlencode(payload or {}).encode()
    safe_to_retry = method in {"deleteWebhook", "getUpdates"}
    attempts = 5 if safe_to_retry else 1
    for attempt in range(1, attempts + 1):
        req = urllib.request.Request(f"{API}/{method}", data=body)
        try:
            with urllib.request.urlopen(req, timeout=60) as response:
                result = json.loads(response.read().decode())
            if not result.get("ok"):
                raise RuntimeError(f"Telegram API error: {result}")
            return result.get("result")
        except urllib.error.HTTPError as error:
            retryable = error.code == 429 or error.code >= 500
            if not retryable or attempt == attempts:
                raise
            delay = min(2 ** attempt, 30)
            print(f"Telegram {method} returned HTTP {error.code}; retrying in {delay}s ({attempt}/{attempts}).")
            time.sleep(delay)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            if not safe_to_retry or attempt == attempts:
                raise
            delay = min(2 ** attempt, 30)
            print(f"Telegram {method} connection failed: {error}; retrying in {delay}s ({attempt}/{attempts}).")
            time.sleep(delay)

def send(chat_id, text, markup=None):
    payload = {"chat_id": chat_id, "text": text}
    if markup:
        payload["reply_markup"] = json.dumps(markup, ensure_ascii=False)
    return api("sendMessage", payload)

def answer_callback(callback_id, text):
    try:
        api("answerCallbackQuery", {"callback_query_id": callback_id, "text": text})
    except urllib.error.HTTPError as error:
        if error.code == 400:
            print(f"Callback query could not be acknowledged (possibly expired): {error}")
            return
        raise

def parse_fields(text):
    fields = {}
    for line in text.splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            fields[key.strip().lower()] = value.strip()
    return fields

def load_json(path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))

def save_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def clean_username(value):
    return (value or "").strip().lstrip("@").lower()

def find_member(data, user_id, username=None):
    for member in data.get("familyMembers", []):
        if str(member.get("telegramId", "")) == str(user_id):
            return member
        saved = clean_username(member.get("telegram"))
        if username and saved and saved == clean_username(username):
            return member
    return None

def send_profile(chat_id, user):
    data = load_json(DATA_PATH, {})
    username = user.get("username", "")
    member = find_member(data, user.get("id"), username)
    if not member:
        send(chat_id, "Не удалось найти привязанную карточку. Если вы уже состоите в семье, отправьте /link для привязки. Если ещё не подавали заявку — /apply.")
        return
    history = member.get("positionHistory") or []
    changes = member.get("promotionsTransfers") or []
    if isinstance(changes, list):
        changes_text = "\n".join("• " + str(x) for x in changes) or "Пока нет записей"
    else:
        changes_text = str(changes) or "Пока нет записей"
    history_text = "\n".join("• " + str(x) for x in history) or "Пока нет записей"
    send(chat_id,
        "ВАША ЛИЧНАЯ КАРТОЧКА · СЕМЬЯ «МАСТЕРА»\n\n"
        f"Никнейм: {member.get('nickname', 'Не указан')}\n"
        f"Ранг: {member.get('rank', 'Не указан')}\n"
        f"Должность: {member.get('position', 'Не указана')}\n"
        f"Статус: {member.get('status', 'Действующий')}\n"
        f"Telegram: {member.get('telegram', 'Не указан')}\n\n"
        f"История должностей:\n{history_text}\n\n"
        f"Повышения и переводы:\n{changes_text}\n\n"
        "Изменения в карточке вносит руководство после принятия решения."
    )

def admin_request(text, action, applicant_id, update_id):
    keyboard = {"inline_keyboard": [[
        {"text": "Одобрить", "callback_data": f"{action}|{applicant_id}|{update_id}"},
        {"text": "Отклонить", "callback_data": f"reject|{applicant_id}|{update_id}"}
    ]]}
    send(ADMIN_ID, text, keyboard)

def handle_message(message, update_id):
    chat_id = message["chat"]["id"]
    user = message.get("from", {})
    text = (message.get("text") or "").strip()

    if text.startswith("/start") or text.startswith("/help"):
        send(chat_id,
            "Бот семьи «Мастера»\n\n"
            "/apply — заявка на вступление и создание карточки\n"
            "/profile — посмотреть свою карточку\n"
            "/link — привязать уже существующую карточку\n"
            "/promote — заявка на повышение или перевод"
        )
        return
    if text.startswith("/apply"):
        send(chat_id, PROMPT)
        return
    if text.startswith("/profile"):
        send_profile(chat_id, user)
        return
    if text.startswith("/link"):
        send(chat_id, LINK_PROMPT)
        return
    if text.startswith("/promote"):
        send(chat_id, PROMOTION_PROMPT)
        return

    reply = message.get("reply_to_message") or {}
    reply_text = reply.get("text", "")

    if reply_text == PROMPT:
        fields = parse_fields(text)
        nickname = fields.get("никнейм", "")
        if not nickname:
            send(chat_id, "Не вижу игровой ник. Отправьте заявку повторно и заполните строку «Никнейм:».")
            return
        telegram = f"@{user['username']}" if user.get("username") else fields.get("telegram", "Не указан")
        request_text = (
            "Новая заявка на личную карточку\n"
            f"Никнейм: {nickname}\n"
            f"Ранг: {fields.get('ранг', 'Не указан')}\n"
            f"Должность: {fields.get('должность', 'Нет')}\n"
            f"Telegram: {telegram}\n"
            f"Заявитель ID: {chat_id}\n"
            f"Заявка ID: {update_id}"
        )
        admin_request(request_text, "approve", chat_id, update_id)
        send(chat_id, "Заявка отправлена руководству семьи «Мастера». Когда её рассмотрят, бот сообщит результат.")
        return

    if reply_text == LINK_PROMPT:
        nickname = text.strip()
        if not nickname:
            send(chat_id, "Укажите игровой ник ответом на сообщение бота.")
            return
        username = f"@{user['username']}" if user.get("username") else "Не указан"
        request_text = (
            "Запрос на привязку существующей карточки\n"
            f"Никнейм: {nickname}\nTelegram: {username}\n"
            f"Заявитель ID: {chat_id}\nЗаявка ID: {update_id}"
        )
        admin_request(request_text, "link", chat_id, update_id)
        send(chat_id, "Запрос на привязку отправлен руководству. После подтверждения команда /profile станет доступна.")
        return

    if reply_text == PROMOTION_PROMPT:
        fields = parse_fields(text)
        required = ["никнейм", "текущий ранг", "желаемый ранг", "обоснование"]
        missing = [key for key in required if not fields.get(key)]
        if missing:
            send(chat_id, "Не заполнены обязательные поля: " + ", ".join(missing) + ". Отправьте заявку повторно по шаблону.")
            return
        username = f"@{user['username']}" if user.get("username") else "Не указан"
        request_text = (
            "ЗАЯВКА НА ПОВЫШЕНИЕ / ПЕРЕВОД\n"
            f"Никнейм: {fields['никнейм']}\n"
            f"Текущий ранг: {fields['текущий ранг']}\n"
            f"Желаемый ранг: {fields['желаемый ранг']}\n"
            f"Желаемая должность: {fields.get('желаемая должность', 'Без изменения')}\n"
            f"Обоснование: {fields['обоснование']}\n"
            f"Telegram: {username}\nЗаявитель ID: {chat_id}\nЗаявка ID: {update_id}"
        )
        admin_request(request_text, "promotion", chat_id, update_id)
        send(chat_id, "Заявка на повышение/перевод отправлена руководству семьи «Мастера». Решение придёт сюда.")
        return

    if text and not text.startswith("/"):
        send(chat_id, "Выберите команду: /apply, /profile, /link или /promote. Для просмотра подсказки отправьте /help.")

def handle_callback(callback):
    if callback.get("from", {}).get("id") != ADMIN_ID:
        answer_callback(callback["id"], "У вас нет прав на рассмотрение заявок.")
        return
    try:
        action, applicant_id, request_id = callback["data"].split("|")
        applicant_id = int(applicant_id)
    except Exception:
        answer_callback(callback["id"], "Не удалось прочитать заявку.")
        return

    message = callback.get("message", {})
    message_text = message.get("text", "")
    fields = parse_fields(message_text)
    nickname = fields.get("никнейм", "")
    if not nickname:
        answer_callback(callback["id"], "В заявке не найден никнейм.")
        return

    data = load_json(DATA_PATH, {})
    family = data.setdefault("familyMembers", [])
    applicant = callback.get("from", {})
    applicant_username = ""
    if action == "approve":
        if not any(str(m.get("requestId")) == request_id for m in family):
            family.append({
                "requestId": request_id,
                "nickname": nickname,
                "rank": fields.get("ранг", "Не указан"),
                "position": fields.get("должность", "Нет"),
                "telegram": fields.get("telegram", "Не указан"),
                "telegramId": applicant_id,
                "status": "Действующий",
                "positionHistory": [],
                "promotionsTransfers": []
            })
            save_json(DATA_PATH, data)
        answer_callback(callback["id"], "Карточка одобрена.")
        send(applicant_id, f"Ваша карточка одобрена руководством семьи «Мастера». Добро пожаловать, {nickname}! Теперь доступна команда /profile.")
        final_text = message_text + "\n\nСтатус: ОДОБРЕНО"
    elif action == "link":
        member = next((m for m in family if m.get("nickname", "").casefold() == nickname.casefold()), None)
        if not member:
            answer_callback(callback["id"], "Карточка с таким никнеймом не найдена.")
            return
        member["telegramId"] = applicant_id
        tg_value = fields.get("telegram", "")
        if tg_value and tg_value != "Не указан":
            member["telegram"] = tg_value
        save_json(DATA_PATH, data)
        answer_callback(callback["id"], "Карточка привязана.")
        send(applicant_id, f"Карточка «{nickname}» привязана к вашему Telegram. Команда /profile доступна.")
        final_text = message_text + "\n\nСтатус: ПРИВЯЗКА ПОДТВЕРЖДЕНА"
    elif action == "promotion":
        member = find_member(data, applicant_id)
        if not member or member.get("nickname", "").casefold() != nickname.casefold():
            answer_callback(callback["id"], "Не найдена карточка заявителя. Сначала подтвердите привязку через /link.")
            send(applicant_id, "Не удалось автоматически найти вашу карточку. Отправьте /link и дождитесь подтверждения руководства.")
            return
        old_rank = member.get("rank", "Не указан")
        old_position = member.get("position", "Нет")
        new_rank = fields.get("желаемый ранг", old_rank)
        new_position = fields.get("желаемая должность", "Без изменения")
        if new_position.lower() in {"без изменения", "нет", "-"}:
            new_position = old_position
        change = f"{old_position} {old_rank} → {new_position} {new_rank}"
        history = member.setdefault("positionHistory", [])
        if change not in history:
            history.append(change)
        transfers = member.setdefault("promotionsTransfers", [])
        if isinstance(transfers, str):
            transfers = [transfers] if transfers and transfers != "Отсутствует" else []
            member["promotionsTransfers"] = transfers
        transfers.append(change)
        member["rank"] = new_rank
        member["position"] = new_position
        save_json(DATA_PATH, data)
        answer_callback(callback["id"], "Повышение/перевод одобрено, карточка обновлена.")
        send(applicant_id, f"Ваша заявка одобрена руководством семьи «Мастера».\nНовый ранг: {new_rank}\nДолжность: {new_position}")
        final_text = message_text + "\n\nСтатус: ОДОБРЕНО — КАРТОЧКА ОБНОВЛЕНА"
    elif action == "reject":
        answer_callback(callback["id"], "Заявка отклонена.")
        send(applicant_id, "Ваша заявка отклонена руководством семьи «Мастера». При необходимости свяжитесь с руководством.")
        final_text = message_text + "\n\nСтатус: ОТКЛОНЕНО"
    else:
        answer_callback(callback["id"], "Неизвестное действие.")
        return

    api("editMessageText", {
        "chat_id": message["chat"]["id"],
        "message_id": message["message_id"],
        "text": final_text,
        "reply_markup": json.dumps({"inline_keyboard": []})
    })

def main():
    state = load_json(STATE_PATH, {"offset": 0})
    offset = int(state.get("offset", 0))
    api("deleteWebhook", {"drop_pending_updates": "false"})
    print(f"Bot polling started. Current offset: {offset}")
    try:
        updates = api("getUpdates", {
            "offset": offset,
            "timeout": 45,
            "allowed_updates": json.dumps(["message", "callback_query"])
        })
        print(f"Received {len(updates)} update(s).")
        processed = 0
        for update in updates:
            update_id = update["update_id"]
            if "message" in update:
                handle_message(update["message"], update_id)
            elif "callback_query" in update:
                handle_callback(update["callback_query"])
            offset = update_id + 1
            processed += 1
            print(f"Processed update {update_id}; next offset: {offset}")
        save_json(STATE_PATH, {"offset": offset})
        print(f"Polling finished. Processed {processed} update(s). Final offset: {offset}")
    except Exception as error:
        print(f"Polling/processing error: {type(error).__name__}: {error}")
        raise

if __name__ == "__main__":
    main()
