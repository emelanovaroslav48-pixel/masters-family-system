import json
import os
import time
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
    req = urllib.request.Request(f"{API}/{method}", data=body)
    with urllib.request.urlopen(req, timeout=60) as response:
        result = json.loads(response.read().decode())
    if not result.get("ok"):
        raise RuntimeError(f"Telegram API error: {result}")
    return result.get("result")

def send(chat_id, text, markup=None):
    payload = {"chat_id": chat_id, "text": text}
    if markup:
        payload["reply_markup"] = json.dumps(markup, ensure_ascii=False)
    return api("sendMessage", payload)

def answer_callback(callback_id, text):
    api("answerCallbackQuery", {"callback_query_id": callback_id, "text": text})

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
    deadline = time.monotonic() + 210
    processed = 0

    # This workflow stays available for most of the five-minute schedule interval.
    # Telegram long polling waits for updates instead of checking only once.
    api("deleteWebhook", {"drop_pending_updates": "false"})
    print(f"Bot polling started. Current offset: {offset}")

    while time.monotonic() < deadline:
        try:
            updates = api("getUpdates", {
                "offset": offset,
                "timeout": 45,
                "allowed_updates": json.dumps(["message", "callback_query"])
            })
            if not updates:
                continue

            print(f"Received {len(updates)} update(s).")
            for update in updates:
                update_id = update["update_id"]
                if "message" in update:
                    handle_message(update["message"], update_id)
                elif "callback_query" in update:
                    handle_callback(update["callback_query"])

                offset = update_id + 1
                save_json(STATE_PATH, {"offset": offset})
                processed += 1
                print(f"Processed update {update_id}; next offset: {offset}")

        except Exception as error:
            print(f"Polling/processing error: {type(error).__name__}: {error}")
            time.sleep(5)

    save_json(STATE_PATH, {"offset": offset})
    print(f"Polling finished. Processed {processed} update(s). Final offset: {offset}")

if __name__ == "__main__":
    main()
