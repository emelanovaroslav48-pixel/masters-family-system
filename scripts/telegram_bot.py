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
        # Telegram may reject an old callback query (HTTP 400). The action
        # itself can still be processed; an expired toast must not block saving.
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

def handle_message(message, update_id):
    chat_id = message["chat"]["id"]
    text = (message.get("text") or "").strip()
    if text.startswith("/start") or text.startswith("/apply"):
        send(chat_id, PROMPT)
        return
    reply = message.get("reply_to_message") or {}
    if reply.get("text") != PROMPT:
        if text:
            send(chat_id, "Для подачи заявки сначала отправьте /apply, затем ответьте на сообщение бота по предложенному шаблону.")
        return

    fields = parse_fields(text)
    nickname = fields.get("никнейм", "")
    if not nickname:
        send(chat_id, "Не вижу игровой ник. Отправьте заявку повторно и заполните строку «Никнейм:».")
        return
    user = message.get("from", {})
    telegram = fields.get("telegram") or (f"@{user['username']}" if user.get("username") else "Не указан")
    rank = fields.get("ранг", "Не указан")
    position = fields.get("должность", "Нет")
    request_text = (
        "Новая заявка на личную карточку\n"
        f"Никнейм: {nickname}\n"
        f"Ранг: {rank}\n"
        f"Должность: {position}\n"
        f"Telegram: {telegram}\n"
        f"Заявитель ID: {chat_id}\n"
        f"Заявка ID: {update_id}"
    )
    keyboard = {"inline_keyboard": [[
        {"text": "Одобрить", "callback_data": f"approve|{chat_id}|{update_id}"},
        {"text": "Отклонить", "callback_data": f"reject|{chat_id}|{update_id}"}
    ]]}
    send(ADMIN_ID, request_text, keyboard)
    send(chat_id, "Заявка отправлена руководству семьи «Мастера». Когда её рассмотрят, бот сообщит результат.")

def handle_callback(callback):
    user_id = callback.get("from", {}).get("id")
    if user_id != ADMIN_ID:
        answer_callback(callback["id"], "У вас нет прав на рассмотрение заявок.")
        return
    try:
        action, applicant_id, request_id = callback["data"].split("|")
        applicant_id = int(applicant_id)
    except Exception:
        answer_callback(callback["id"], "Не удалось прочитать заявку.")
        return

    message = callback.get("message", {})
    fields = parse_fields(message.get("text", ""))
    nickname = fields.get("никнейм", "")
    if not nickname:
        answer_callback(callback["id"], "В заявке не найден никнейм.")
        return

    data = load_json(DATA_PATH, {})
    family = data.setdefault("familyMembers", [])
    if action == "approve":
        if not any(str(m.get("requestId")) == request_id for m in family):
            family.append({
                "requestId": request_id,
                "nickname": nickname,
                "rank": fields.get("ранг", "Не указан"),
                "position": fields.get("должность", "Нет"),
                "telegram": fields.get("telegram", "Не указан"),
                "status": "Действующий"
            })
            save_json(DATA_PATH, data)
        answer_callback(callback["id"], "Карточка одобрена.")
        send(applicant_id, f"Ваша карточка одобрена руководством семьи «Мастера». Добро пожаловать, {nickname}!")
        final_text = message.get("text", "") + "\n\nСтатус: ОДОБРЕНО"
    elif action == "reject":
        answer_callback(callback["id"], "Заявка отклонена.")
        send(applicant_id, "К сожалению, заявка на создание карточки отклонена. При необходимости свяжитесь с руководством.")
        final_text = message.get("text", "") + "\n\nСтатус: ОТКЛОНЕНО"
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

    # Process one batch per workflow run. Do not make another getUpdates
    # request until this batch and its new offset have been pushed to GitHub.
    # The next scheduled run acknowledges these updates using the saved offset.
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
        # Keep the old persisted offset if processing fails. Telegram will
        # return the unacknowledged updates again on the next workflow run.
        print(f"Polling/processing error: {type(error).__name__}: {error}")
        raise


if __name__ == "__main__":
    main()
