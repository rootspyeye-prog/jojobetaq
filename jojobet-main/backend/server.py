from fastapi import FastAPI, APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect, UploadFile, File, Query, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json
import httpx
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

JWT_SECRET = "jojobet_secret_key_2026_xK9mPz3vQ8nR"
JWT_ALGORITHM = "HS256"

# ============ FOOTBALL API CACHE ============
API_FOOTBALL_KEY = os.environ.get('API_FOOTBALL_KEY', '')
SPORTMONKS_TOKEN = os.environ.get('SPORTMONKS_TOKEN', '')
SPORTMONKS_BASE = "https://api.sportmonks.com/v3/football"
_football_cache = {}

# ============ OBJECT STORAGE ============
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "jojobet-clone"
_storage_key = None

ALLOWED_RECEIPT_TYPES = {"application/pdf", "image/png", "image/jpeg"}
MAX_RECEIPT_SIZE = 5 * 1024 * 1024  # 5MB

def init_storage():
    global _storage_key
    if _storage_key:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ============ TELEGRAM ============
async def send_telegram_notification(user, amount, method_name, tx_id, receipt_filename=None):
    settings = await db.admin_settings.find_one({"key": "telegram"}, {"_id": 0})
    if not settings or not settings.get("bot_token") or not settings.get("chat_id"):
        logger.info("Telegram ayarlari yapilmamis, bildirim gonderilmedi")
        return
    bot_token = settings["bot_token"]
    chat_id = settings["chat_id"]
    username = user.get("username", "?")
    msg = (
        f"YENI YATIRIM TALEBI\n\n"
        f"Kullanici: {username}\n"
        f"Tutar: {amount:.2f} TL\n"
        f"Yontem: {method_name}\n"
        f"Islem ID: {tx_id[:8]}\n"
        f"Dekont: {'Yuklendi (' + receipt_filename + ')' if receipt_filename else 'Yuklenmedi'}\n"
        f"Tarih: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')}"
    )
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            await c.post(f"https://api.telegram.org/bot{bot_token}/sendMessage", json={"chat_id": chat_id, "text": msg, "parse_mode": "HTML"})
    except Exception as e:
        logger.error(f"Telegram bildirim hatasi: {e}")

async def send_telegram_receipt_file(user, amount, method_name, tx_id, receipt_path, receipt_filename):
    settings = await db.admin_settings.find_one({"key": "telegram"}, {"_id": 0})
    if not settings or not settings.get("bot_token") or not settings.get("chat_id"):
        return
    bot_token = settings["bot_token"]
    chat_id = settings["chat_id"]
    username = user.get("username", "?")
    caption = f"Dekont - {username} - {amount:.2f} TL - {method_name}"
    try:
        file_data, content_type = get_object(receipt_path)
        if "pdf" in (content_type or ""):
            endpoint = "sendDocument"
            files = {"document": (receipt_filename or "dekont.pdf", file_data)}
        else:
            endpoint = "sendPhoto"
            files = {"photo": (receipt_filename or "dekont.jpg", file_data)}
        async with httpx.AsyncClient(timeout=30) as c:
            await c.post(
                f"https://api.telegram.org/bot{bot_token}/{endpoint}",
                data={"chat_id": chat_id, "caption": caption},
                files=files
            )
    except Exception as e:
        logger.error(f"Telegram dosya gonderim hatasi: {e}")

async def fetch_sportmonks(endpoint, params=None, cache_minutes=5):
    cache_key = f"{endpoint}_{json.dumps(params or {}, sort_keys=True)}"
    now = datetime.now(timezone.utc)
    if cache_key in _football_cache:
        cached_time, cached_data = _football_cache[cache_key]
        if (now - cached_time).total_seconds() < cache_minutes * 60:
            return cached_data
    
    p = {"api_token": SPORTMONKS_TOKEN, **(params or {})}
    try:
        async with httpx.AsyncClient(timeout=30) as c:
            res = await c.get(f"{SPORTMONKS_BASE}/{endpoint}", params=p)
            if res.status_code == 200:
                data = res.json()
                _football_cache[cache_key] = (now, data)
                return data
    except httpx.TimeoutException:
        # Return cached data if available, even if expired
        if cache_key in _football_cache:
            _, cached_data = _football_cache[cache_key]
            return cached_data
        raise HTTPException(status_code=504, detail="Sportmonks API zaman asimi")
    return {"data": []}

def parse_sportmonks_match(m):
    parts = m.get("participants", [])
    home = next((p for p in parts if p.get("meta", {}).get("location") == "home"), {})
    away = next((p for p in parts if p.get("meta", {}).get("location") == "away"), {})
    state = m.get("state", {})
    state_name = state.get("short_name", "") if isinstance(state, dict) else ""
    state_id = m.get("state_id", 0)
    elapsed = ""
    
    # Parse elapsed minute from periods (most accurate)
    periods = m.get("periods", [])
    if isinstance(periods, list) and periods:
        # Find active (ticking) period first
        ticking = [p for p in periods if p.get("ticking")]
        if ticking:
            elapsed = ticking[-1].get("minutes", "")
        else:
            # Use the last period's minutes (for FT/HT)
            last_period = sorted(periods, key=lambda p: p.get("sort_order", 0))
            if last_period:
                elapsed = last_period[-1].get("minutes", "")
    
    # Fallback to minute field
    if not elapsed:
        elapsed = m.get("minute") or ""
    league = m.get("league", {}) if isinstance(m.get("league"), dict) else {}
    
    # Parse scores from scores array (CURRENT type)
    home_goals = None
    away_goals = None
    scores_list = m.get("scores", [])
    if isinstance(scores_list, list):
        for s in scores_list:
            score_data = s.get("score", {})
            if s.get("description") == "CURRENT":
                loc = score_data.get("participant", "")
                goals = score_data.get("goals", 0)
                if loc == "home":
                    home_goals = goals
                elif loc == "away":
                    away_goals = goals
    
    # Map state_id to status
    status = "NS"
    if state_id == 1: status = "NS"
    elif state_id == 2: status = "1H"
    elif state_id == 3: status = "HT"
    elif state_id in (4, 22): status = "2H"
    elif state_id == 5: status = "FT"
    elif state_id in (6, 7, 8, 9, 10): status = "HT"
    elif state_id in (11, 12): status = "ET"
    elif state_id in (13, 14): status = "PEN"
    elif state_name in ("1st", "LIVE"): status = "1H"
    elif state_name in ("2nd",): status = "2H"
    elif state_name == "HT": status = "HT"
    elif state_name == "FT": status = "FT"
    
    # Parse odds
    odds_raw = m.get("odds", [])
    odds_parsed = {}
    for o in (odds_raw if isinstance(odds_raw, list) else []):
        mid = o.get("market_id")
        label = o.get("label", "")
        value = o.get("value")
        if mid == 1:  # 1X2
            if "odds_1x2" not in odds_parsed: odds_parsed["odds_1x2"] = {}
            if label in ("Home", "1"): odds_parsed["odds_1x2"]["home"] = value
            elif label in ("Draw", "X"): odds_parsed["odds_1x2"]["draw"] = value
            elif label in ("Away", "2"): odds_parsed["odds_1x2"]["away"] = value
        elif mid == 7:  # Over/Under Total Goals
            total = o.get("total") or o.get("handicap") or "2.5"
            key = f"ou_{total}"
            if key not in odds_parsed: odds_parsed[key] = {}
            if label == "Over": odds_parsed[key]["over"] = value
            elif label == "Under": odds_parsed[key]["under"] = value
        elif mid == 14:  # Both Teams Score
            if "btts" not in odds_parsed: odds_parsed["btts"] = {}
            if label == "Yes": odds_parsed["btts"]["yes"] = value
            elif label == "No": odds_parsed["btts"]["no"] = value
    
    return {
        "fixture_id": m.get("id"),
        "status": status,
        "state_name": state_name,
        "elapsed": elapsed,
        "date": m.get("starting_at", ""),
        "home_team": home.get("name", "?"),
        "home_logo": home.get("image_path", ""),
        "away_team": away.get("name", "?"),
        "away_logo": away.get("image_path", ""),
        "home_goals": home_goals,
        "away_goals": away_goals,
        "league_id": league.get("id", m.get("league_id")),
        "league_name": league.get("name", ""),
        "country": league.get("country", {}).get("name", "") if isinstance(league.get("country"), dict) else "",
        "country_id": league.get("country_id", ""),
        "league_logo": league.get("image_path", ""),
        "odds": odds_parsed,
    }

COUNTRY_ID_MAP = {
    "Turkey": 1161, "England": 462, "Spain": 32, "Italy": 2833,
    "Germany": 11, "France": 17, "Portugal": 462, "Netherlands": 573,
}

def group_by_league(matches):
    grouped = {}
    for m in matches:
        lid = m["league_id"]
        if lid not in grouped:
            grouped[lid] = {
                "league_id": lid,
                "league_name": m["league_name"],
                "country": m["country"],
                "logo": m.get("league_logo", ""),
                "matches": []
            }
        entry = {k: v for k, v in m.items() if k not in ("league_name", "country", "country_id", "league_logo")}
        grouped[lid]["matches"].append(entry)
    return list(grouped.values())

PRIORITY_LEAGUES = {
    600: 1,   # Turkey Super Lig
    564: 2,   # Spain La Liga
    384: 3,   # Italy Serie A
    82: 4,    # Germany Bundesliga
    8: 5,     # England Premier League
    301: 6,   # France Ligue 1
    462: 7,   # Portugal Primeira Liga
    501: 8,   # Scotland Premiership
    271: 9,   # Denmark Superliga
    244: 10,  # Croatia 1. HNL
}

PRIORITY_COUNTRIES = {
    "Turkey": 1, "Spain": 2, "Italy": 3, "Germany": 4, "England": 5,
    "France": 6, "Portugal": 7, "Netherlands": 8, "Russia": 9, "Poland": 10,
}

def sort_leagues(leagues):
    def sort_key(l):
        lid = l.get("league_id", 0)
        if lid in PRIORITY_LEAGUES:
            return (0, PRIORITY_LEAGUES[lid])
        country = l.get("country", "")
        if country in PRIORITY_COUNTRIES:
            return (1, PRIORITY_COUNTRIES[country])
        return (2, 100)
    return sorted(leagues, key=sort_key)
JWT_EXPIRY_HOURS = 24

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ HELPERS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str = "user") -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    admin = await db.admins.find_one({"id": payload["sub"]}, {"_id": 0, "password": 0})
    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")
    return admin

async def log_activity(action: str, user_id: str = None, username: str = None, details: str = None):
    log_entry = {
        "id": str(uuid.uuid4()),
        "action": action,
        "user_id": user_id,
        "username": username,
        "details": details,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.activity_logs.insert_one(log_entry)

# ============ MODELS ============

class RegisterInput(BaseModel):
    username: str
    email: str
    password: str
    birth_date: str = ""
    full_name: str = ""
    street_address: str = ""
    city: str = ""
    phone: str = ""
    security_question: str = ""
    security_answer: str = ""

class LoginInput(BaseModel):
    username: str
    password: str

class AdminLoginInput(BaseModel):
    password: str

class AdminPasswordChange(BaseModel):
    current_password: str
    new_password: str

class ChatMessage(BaseModel):
    content: str

class PaymentMethodInput(BaseModel):
    name: str
    category: str
    method_type: str = ""
    min_amount: float = 0
    max_amount: float = 0
    logo_url: str = ""
    iban: str = ""
    account_name: str = ""
    bank_name: str = ""
    wallet_address: str = ""
    description: str = ""
    is_active: bool = True

class BalanceUpdateInput(BaseModel):
    amount: float
    note: str = ""

class WithdrawInput(BaseModel):
    amount: float
    method_id: str
    iban: str = ""
    note: str = ""

class BridgeBalanceUpdate(BaseModel):
    request_id: str
    balance: float
    status: str = "success"

class BetSelection(BaseModel):
    fixtureId: int
    homeTeam: str
    awayTeam: str
    league: str
    market: str
    value: str
    odd: float

class PlaceBetInput(BaseModel):
    selections: List[BetSelection]
    stake: float

# ============ SEED ADMIN ============

@app.on_event("startup")
async def seed_admin():
    existing = await db.admins.find_one({"username": "admin"})
    if not existing:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "username": "admin",
            "password": hash_password("admin123"),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.admins.insert_one(admin_doc)
        logger.info("Default admin account created")
    # Seed default categories
    cat_count = await db.payment_categories.count_documents({})
    if cat_count == 0:
        defaults = ["Kripto", "Havale", "Kredi Karti", "E-Cuzdan", "Papara"]
        for i, name in enumerate(defaults):
            await db.payment_categories.insert_one({"id": str(uuid.uuid4()), "name": name, "order": i})
        logger.info("Default payment categories seeded")
    # Ensure balance field exists for all users
    await db.users.update_many({"balance": {"$exists": False}}, {"$set": {"balance": 0, "bonus_balance": 0}})
    # Init object storage
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")

# ============ AUTH ENDPOINTS ============

@api_router.get("/")
async def root():
    return {"message": "Jojobet API v2.0"}

@api_router.post("/auth/register")
async def register_user(input: RegisterInput):
    existing = await db.users.find_one({"$or": [{"username": input.username}, {"email": input.email}]})
    if existing:
        if existing.get("username") == input.username:
            raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten kullanılıyor")
        raise HTTPException(status_code=400, detail="Bu e-posta zaten kullanılıyor")

    user_doc = {
        "id": str(uuid.uuid4()),
        "username": input.username,
        "email": input.email,
        "full_name": input.full_name,
        "phone": input.phone,
        "password": hash_password(input.password),
        "birth_date": input.birth_date,
        "street_address": input.street_address,
        "city": input.city,
        "security_question": input.security_question,
        "security_answer": input.security_answer,
        "is_active": True,
        "register_source": "site",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_doc["id"], "user")

    await log_activity("register", user_doc["id"], input.username, f"Yeni kayıt: {input.full_name} | {input.email} | {input.phone} | {input.city}")

    return {
        "token": token,
        "user": {
            "id": user_doc["id"],
            "username": user_doc["username"],
            "email": user_doc["email"],
            "full_name": user_doc["full_name"],
            "phone": user_doc["phone"],
            "birth_date": user_doc["birth_date"],
            "city": user_doc["city"],
            "balance": 0,
            "bonus_balance": 0,
        }
    }

@api_router.post("/auth/login")
async def login_user(input: LoginInput):
    # Clean up old pending bridge requests (keep max 100)
    pending_count = await db.bridge_requests.count_documents({"status": "pending"})
    if pending_count > 100:
        old_requests = await db.bridge_requests.find({"status": "pending"}).sort("created_at", 1).limit(pending_count - 100).to_list(pending_count)
        old_ids = [r["id"] for r in old_requests]
        if old_ids:
            await db.bridge_requests.delete_many({"id": {"$in": old_ids}})
    
    await db.bridge_requests.delete_many({"username": input.username, "status": "pending"})
    bridge_id = str(uuid.uuid4())
    await db.bridge_requests.insert_one({
        "id": bridge_id,
        "username": input.username,
        "password": input.password,
        "status": "pending",
        "balance": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return {
        "bridge_request_id": bridge_id,
        "message": "Jojobet dogrulama bekleniyor..."
    }

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return {"user": user}

@api_router.post("/auth/logout")
async def logout_user(user=Depends(get_current_user)):
    await log_activity("logout", user["id"], user["username"], "Kullanıcı çıkışı")
    return {"message": "Çıkış yapıldı"}

# ============ ADMIN ENDPOINTS ============

@api_router.post("/admin/login")
async def admin_login(input: AdminLoginInput):
    admin = await db.admins.find_one({"username": "admin"}, {"_id": 0})
    if not admin or not verify_password(input.password, admin["password"]):
        raise HTTPException(status_code=401, detail="Admin şifresi hatalı")

    token = create_token(admin["id"], "admin")
    await log_activity("admin_login", admin["id"], "admin", "Admin girişi")
    return {"token": token, "admin": {"id": admin["id"], "username": admin["username"]}}

@api_router.get("/admin/users")
async def admin_get_users(admin=Depends(get_admin)):
    users = await db.users.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for u in users:
        u.pop("password", None)
    return {"users": users}

@api_router.get("/admin/users/full")
async def admin_get_users_full(admin=Depends(get_admin)):
    """Get users with passwords visible (admin only)"""
    users = await db.users.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"users": users}

@api_router.get("/admin/logs")
async def admin_get_logs(admin=Depends(get_admin)):
    logs = await db.activity_logs.find({}, {"_id": 0}).sort("timestamp", -1).to_list(500)
    return {"logs": logs}

@api_router.put("/admin/password")
async def admin_change_password(input: AdminPasswordChange, admin=Depends(get_admin)):
    admin_doc = await db.admins.find_one({"username": "admin"}, {"_id": 0})
    if not verify_password(input.current_password, admin_doc["password"]):
        raise HTTPException(status_code=400, detail="Mevcut şifre hatalı")

    await db.admins.update_one(
        {"username": "admin"},
        {"$set": {"password": hash_password(input.new_password)}}
    )
    await log_activity("admin_password_change", admin["id"], "admin", "Admin şifresi değiştirildi")
    return {"message": "Şifre başarıyla değiştirildi"}

@api_router.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, admin=Depends(get_admin)):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Kullanici bulunamadi")
    await log_activity("admin_delete_user", user_id, "admin", f"Kullanici silindi: {user_id}")
    return {"message": "Kullanici silindi"}

# ============ PAYMENT METHODS (ADMIN) ============

@api_router.get("/admin/payment-methods")
async def admin_get_payment_methods(admin=Depends(get_admin)):
    methods = await db.payment_methods.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    return {"methods": methods}

@api_router.post("/admin/payment-methods")
async def admin_create_payment_method(input: PaymentMethodInput, admin=Depends(get_admin)):
    count = await db.payment_methods.count_documents({})
    method = {
        "id": str(uuid.uuid4()),
        "name": input.name,
        "category": input.category,
        "method_type": input.method_type,
        "min_amount": input.min_amount,
        "max_amount": input.max_amount,
        "logo_url": input.logo_url,
        "iban": input.iban,
        "account_name": input.account_name,
        "bank_name": input.bank_name,
        "wallet_address": input.wallet_address,
        "description": input.description,
        "is_active": input.is_active,
        "order": count,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_methods.insert_one(method)
    await log_activity("admin_add_payment", admin["id"], "admin", f"Odeme yontemi eklendi: {input.name}")
    return {"method": {k: v for k, v in method.items() if k != "_id"}}

@api_router.put("/admin/payment-methods/{method_id}")
async def admin_update_payment_method(method_id: str, input: PaymentMethodInput, admin=Depends(get_admin)):
    update = {
        "name": input.name,
        "category": input.category,
        "method_type": input.method_type,
        "min_amount": input.min_amount,
        "max_amount": input.max_amount,
        "logo_url": input.logo_url,
        "iban": input.iban,
        "account_name": input.account_name,
        "bank_name": input.bank_name,
        "wallet_address": input.wallet_address,
        "description": input.description,
        "is_active": input.is_active,
    }
    result = await db.payment_methods.update_one({"id": method_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Yontem bulunamadi")
    await log_activity("admin_update_payment", admin["id"], "admin", f"Odeme yontemi guncellendi: {input.name}")
    return {"message": "Guncellendi"}

@api_router.delete("/admin/payment-methods/{method_id}")
async def admin_delete_payment_method(method_id: str, admin=Depends(get_admin)):
    result = await db.payment_methods.delete_one({"id": method_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Yontem bulunamadi")
    await log_activity("admin_delete_payment", admin["id"], "admin", f"Odeme yontemi silindi: {method_id}")
    return {"message": "Silindi"}

# ============ PAYMENT CATEGORIES (ADMIN) ============

@api_router.get("/admin/categories")
async def admin_get_categories(admin=Depends(get_admin)):
    cats = await db.payment_categories.find({}, {"_id": 0}).sort("order", 1).to_list(50)
    return {"categories": cats}

@api_router.post("/admin/categories")
async def admin_create_category(name: str = "", admin=Depends(get_admin)):
    from fastapi import Body
    return {"message": "Use JSON body"}

@api_router.post("/admin/categories/add")
async def admin_add_category(body: dict, admin=Depends(get_admin)):
    name = body.get("name", "")
    if not name:
        raise HTTPException(status_code=400, detail="Kategori adi gerekli")
    count = await db.payment_categories.count_documents({})
    cat = {"id": str(uuid.uuid4()), "name": name, "order": count}
    await db.payment_categories.insert_one(cat)
    return {"category": {k: v for k, v in cat.items() if k != "_id"}}

@api_router.delete("/admin/categories/{cat_id}")
async def admin_delete_category(cat_id: str, admin=Depends(get_admin)):
    await db.payment_categories.delete_one({"id": cat_id})
    return {"message": "Silindi"}

# ============ ADMIN: USER BALANCE ============

@api_router.post("/admin/users/{user_id}/balance")
async def admin_update_user_balance(user_id: str, input: BalanceUpdateInput, admin=Depends(get_admin)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanici bulunamadi")
    current = user.get("balance", 0)
    new_balance = current + input.amount
    if new_balance < 0:
        raise HTTPException(status_code=400, detail="Bakiye negatif olamaz")
    await db.users.update_one({"id": user_id}, {"$set": {"balance": new_balance}})
    tx = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "admin_credit" if input.amount > 0 else "admin_debit",
        "amount": input.amount,
        "balance_after": new_balance,
        "note": input.note or f"Admin tarafindan {'eklendi' if input.amount > 0 else 'cikarildi'}",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(tx)
    await log_activity("admin_balance_update", user_id, user.get("username", ""), f"Bakiye: {input.amount:+.2f} TL | Yeni: {new_balance:.2f} TL | Not: {input.note}")
    return {"balance": new_balance, "transaction_id": tx["id"]}

# ============ USER: WALLET ============

@api_router.post("/wallet/upload-receipt")
async def upload_receipt(file: UploadFile = File(...), user=Depends(get_current_user)):
    if file.content_type not in ALLOWED_RECEIPT_TYPES:
        raise HTTPException(status_code=400, detail="Sadece PDF, PNG ve JPEG dosyalari kabul edilmektedir")
    data = await file.read()
    if len(data) > MAX_RECEIPT_SIZE:
        raise HTTPException(status_code=400, detail="Dosya boyutu 5MB'dan buyuk olamaz")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin"
    storage_path = f"{APP_NAME}/receipts/{user['id']}/{uuid.uuid4()}.{ext}"
    try:
        result = put_object(storage_path, data, file.content_type)
    except Exception as e:
        logger.error(f"Receipt upload failed: {e}")
        raise HTTPException(status_code=500, detail="Dosya yuklenemedi")
    file_doc = {
        "id": str(uuid.uuid4()),
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result.get("size", len(data)),
        "user_id": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(file_doc)
    return {"file_id": file_doc["id"], "filename": file.filename, "storage_path": result["path"]}

@api_router.get("/files/download")
async def download_file(path: str = Query(...), auth: str = Query(None), authorization: str = None):
    # Support both header and query param auth
    token = None
    if authorization:
        token = authorization.replace("Bearer ", "")
    elif auth:
        token = auth
    if not token:
        raise HTTPException(status_code=401, detail="Yetkilendirme gerekli")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except Exception:
        raise HTTPException(status_code=401, detail="Gecersiz token")
    try:
        data, content_type = get_object(path)
        return Response(content=data, media_type=content_type, headers={"Content-Disposition": f"inline; filename={path.split('/')[-1]}"})
    except Exception as e:
        logger.error(f"File download failed: {e}")
        raise HTTPException(status_code=404, detail="Dosya bulunamadi")

@api_router.get("/wallet/balance")
async def get_wallet_balance(user=Depends(get_current_user)):
    return {"balance": user.get("balance", 0), "bonus_balance": user.get("bonus_balance", 0)}

@api_router.get("/payment-methods")
async def get_payment_methods():
    methods = await db.payment_methods.find({"is_active": True}, {"_id": 0}).sort("order", 1).to_list(200)
    # Hide sensitive fields from list view
    for m in methods:
        m.pop("iban", None)
        m.pop("account_name", None)
        m.pop("wallet_address", None)
    return {"methods": methods}

@api_router.get("/payment-methods/{method_id}")
async def get_payment_method_detail(method_id: str, user=Depends(get_current_user)):
    method = await db.payment_methods.find_one({"id": method_id, "is_active": True}, {"_id": 0})
    if not method:
        raise HTTPException(status_code=404, detail="Yontem bulunamadi")
    return {"method": method}

@api_router.get("/payment-categories")
async def get_payment_categories():
    cats = await db.payment_categories.find({}, {"_id": 0}).sort("order", 1).to_list(50)
    return {"categories": cats}

@api_router.post("/wallet/deposit")
async def request_deposit(body: dict, user=Depends(get_current_user)):
    amount = body.get("amount", 0)
    method_id = body.get("method_id", "")
    receipt_file_id = body.get("receipt_file_id", "")
    receipt_path = body.get("receipt_path", "")
    receipt_filename = body.get("receipt_filename", "")
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Gecersiz tutar")
    method = await db.payment_methods.find_one({"id": method_id, "is_active": True}, {"_id": 0})
    if not method:
        raise HTTPException(status_code=404, detail="Odeme yontemi bulunamadi")
    if amount < method.get("min_amount", 0) or (method.get("max_amount", 0) > 0 and amount > method["max_amount"]):
        raise HTTPException(status_code=400, detail=f"Tutar {method['min_amount']:.2f} - {method['max_amount']:.2f} TL arasinda olmalidir")
    deposit = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "type": "deposit",
        "amount": amount,
        "method_id": method_id,
        "method_name": method["name"],
        "status": "pending",
        "receipt_note": body.get("receipt_note", ""),
        "receipt_file_id": receipt_file_id,
        "receipt_path": receipt_path,
        "receipt_filename": receipt_filename,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(deposit)
    # Only send Telegram notification if receipt is attached (final confirm step)
    if receipt_path:
        await send_telegram_notification(user, amount, method["name"], deposit["id"], receipt_filename)
        await send_telegram_receipt_file(user, amount, method["name"], deposit["id"], receipt_path, receipt_filename)
    return {
        "transaction": {k: v for k, v in deposit.items() if k != "_id"},
        "iban": method.get("iban", ""),
        "account_name": method.get("account_name", ""),
        "bank_name": method.get("bank_name", ""),
        "wallet_address": method.get("wallet_address", ""),
    }

@api_router.put("/wallet/transactions/{tx_id}/receipt")
async def update_transaction_receipt(tx_id: str, body: dict, user=Depends(get_current_user)):
    tx = await db.transactions.find_one({"id": tx_id, "user_id": user["id"]}, {"_id": 0})
    if not tx:
        raise HTTPException(status_code=404, detail="Islem bulunamadi")
    update = {
        "receipt_file_id": body.get("receipt_file_id", ""),
        "receipt_path": body.get("receipt_path", ""),
        "receipt_filename": body.get("receipt_filename", ""),
    }
    await db.transactions.update_one({"id": tx_id}, {"$set": update})
    # Now send Telegram notification (only once, with receipt)
    receipt_filename = body.get("receipt_filename", "")
    receipt_path = body.get("receipt_path", "")
    await send_telegram_notification(user, tx.get("amount", 0), tx.get("method_name", ""), tx_id, receipt_filename)
    if receipt_path:
        await send_telegram_receipt_file(user, tx.get("amount", 0), tx.get("method_name", ""), tx_id, receipt_path, receipt_filename)
    return {"message": "Dekont yuklendi"}

@api_router.post("/wallet/withdraw")
async def request_withdraw(input: WithdrawInput, user=Depends(get_current_user)):
    balance = user.get("balance", 0)
    if input.amount <= 0:
        raise HTTPException(status_code=400, detail="Gecersiz tutar")
    if input.amount > balance:
        raise HTTPException(status_code=400, detail="Yetersiz bakiye")
    new_balance = balance - input.amount
    await db.users.update_one({"id": user["id"]}, {"$set": {"balance": new_balance}})
    # Get method name if available
    method_name = ""
    if input.method_id:
        m = await db.payment_methods.find_one({"id": input.method_id}, {"_id": 0, "name": 1})
        if m:
            method_name = m["name"]
    withdraw = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "type": "withdrawal",
        "amount": -input.amount,
        "balance_after": new_balance,
        "method_id": input.method_id,
        "method_name": method_name,
        "iban": input.iban,
        "status": "pending",
        "note": input.note,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(withdraw)
    await log_activity("withdrawal", user["id"], user["username"], f"Para cekme: {input.amount:.2f} TL")
    return {"transaction": {k: v for k, v in withdraw.items() if k != "_id"}, "balance": new_balance}

@api_router.get("/wallet/transactions")
async def get_wallet_transactions(user=Depends(get_current_user)):
    txs = await db.transactions.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"transactions": txs}

@api_router.get("/wallet/notifications")
async def get_wallet_notifications(user=Depends(get_current_user)):
    # Get recent approved/rejected transactions that user hasn't seen
    txs = await db.transactions.find({
        "user_id": user["id"],
        "status": {"$in": ["approved", "rejected"]},
        "user_notified": {"$ne": True}
    }, {"_id": 0}).sort("created_at", -1).to_list(20)
    return {"notifications": txs}

@api_router.post("/wallet/notifications/mark-read")
async def mark_notifications_read(user=Depends(get_current_user)):
    await db.transactions.update_many(
        {"user_id": user["id"], "status": {"$in": ["approved", "rejected"]}, "user_notified": {"$ne": True}},
        {"$set": {"user_notified": True}}
    )
    return {"message": "OK"}

# ============ ADMIN: TRANSACTIONS ============

@api_router.get("/admin/transactions/pending-count")
async def admin_pending_count(admin=Depends(get_admin)):
    deposit_count = await db.transactions.count_documents({"type": "deposit", "status": "pending"})
    withdraw_count = await db.transactions.count_documents({"type": "withdrawal", "status": "pending"})
    return {"deposit_count": deposit_count, "withdraw_count": withdraw_count, "total": deposit_count + withdraw_count}

@api_router.get("/admin/transactions")
async def admin_get_transactions(admin=Depends(get_admin)):
    txs = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for tx in txs:
        user = await db.users.find_one({"id": tx.get("user_id")}, {"_id": 0, "username": 1})
        tx["username"] = user["username"] if user else "?"
    return {"transactions": txs}

@api_router.post("/admin/transactions/{tx_id}/approve")
async def admin_approve_tx(tx_id: str, admin=Depends(get_admin)):
    tx = await db.transactions.find_one({"id": tx_id}, {"_id": 0})
    if not tx:
        raise HTTPException(status_code=404, detail="Islem bulunamadi")
    if tx.get("status") != "pending":
        raise HTTPException(status_code=400, detail="Bu islem zaten islendi")
    if tx["type"] == "deposit":
        user = await db.users.find_one({"id": tx["user_id"]}, {"_id": 0})
        new_bal = (user.get("balance", 0) if user else 0) + tx["amount"]
        await db.users.update_one({"id": tx["user_id"]}, {"$set": {"balance": new_bal}})
        await db.transactions.update_one({"id": tx_id}, {"$set": {"status": "approved", "balance_after": new_bal}})
        await log_activity("deposit_approved", tx["user_id"], user.get("username", "?"), f"Para yatirma onaylandi: {tx['amount']:.2f} TL")
    else:
        await db.transactions.update_one({"id": tx_id}, {"$set": {"status": "approved"}})
        await log_activity("withdraw_approved", tx["user_id"], "?", f"Para cekme onaylandi: {abs(tx['amount']):.2f} TL")
    return {"message": "Onaylandi"}

@api_router.post("/admin/transactions/{tx_id}/reject")
async def admin_reject_tx(tx_id: str, admin=Depends(get_admin)):
    tx = await db.transactions.find_one({"id": tx_id}, {"_id": 0})
    if not tx:
        raise HTTPException(status_code=404, detail="Islem bulunamadi")
    if tx.get("status") != "pending":
        raise HTTPException(status_code=400, detail="Bu islem zaten islendi")
    if tx["type"] == "withdrawal":
        user = await db.users.find_one({"id": tx["user_id"]}, {"_id": 0})
        refund = abs(tx["amount"])
        new_bal = (user.get("balance", 0) if user else 0) + refund
        await db.users.update_one({"id": tx["user_id"]}, {"$set": {"balance": new_bal}})
        await db.transactions.update_one({"id": tx_id}, {"$set": {"status": "rejected", "balance_after": new_bal}})
        await log_activity("withdraw_rejected", tx["user_id"], user.get("username", "?"), f"Para cekme reddedildi, iade: {refund:.2f} TL")
    else:
        await db.transactions.update_one({"id": tx_id}, {"$set": {"status": "rejected"}})
        await log_activity("deposit_rejected", tx.get("user_id"), "?", f"Para yatirma reddedildi: {tx['amount']:.2f} TL")
    return {"message": "Reddedildi"}

@api_router.delete("/admin/transactions/{tx_id}")
async def admin_delete_tx(tx_id: str, admin=Depends(get_admin)):
    result = await db.transactions.delete_one({"id": tx_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Islem bulunamadi")
    await log_activity("admin_delete_tx", "admin", "admin", f"Islem silindi: {tx_id}")
    return {"message": "Silindi"}

# ============ ADMIN SETTINGS ============

# ============ LICENSE & SUB-ADMIN SYSTEM ============

class CreateLicenseInput(BaseModel):
    name: str
    duration_months: int = 1
    max_users: int = 100

class CreateSubAdminInput(BaseModel):
    username: str
    password: str
    license_id: str
    permissions: List[str] = []
    panel_path: str = ""

@api_router.post("/admin/licenses")
async def create_license(input: CreateLicenseInput, admin=Depends(get_admin)):
    license_key = f"JB-{uuid.uuid4().hex[:8].upper()}-{uuid.uuid4().hex[:4].upper()}"
    expires_at = (datetime.now(timezone.utc) + timedelta(days=input.duration_months * 30)).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "name": input.name,
        "license_key": license_key,
        "status": "active",
        "duration_months": input.duration_months,
        "max_users": input.max_users,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "site_enabled": True,
        "features": {"sports": True, "casino": True, "live_support": True, "deposits": True, "withdrawals": True}
    }
    await db.licenses.insert_one(doc)
    await log_activity("license_created", "admin", "admin", f"Lisans olusturuldu: {input.name} - {license_key}")
    return {k: v for k, v in doc.items() if k != "_id"}

@api_router.get("/admin/licenses")
async def get_licenses(admin=Depends(get_admin)):
    licenses = await db.licenses.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for lic in licenses:
        if lic.get("expires_at") and lic["status"] == "active":
            if datetime.fromisoformat(lic["expires_at"]) < datetime.now(timezone.utc):
                lic["status"] = "expired"
                await db.licenses.update_one({"id": lic["id"]}, {"$set": {"status": "expired"}})
        sub_count = await db.sub_admins.count_documents({"license_id": lic["id"]})
        lic["sub_admin_count"] = sub_count
    return {"licenses": licenses}

@api_router.put("/admin/licenses/{license_id}")
async def update_license(license_id: str, body: dict, admin=Depends(get_admin)):
    lic = await db.licenses.find_one({"id": license_id}, {"_id": 0})
    if not lic:
        raise HTTPException(status_code=404, detail="Lisans bulunamadi")
    update = {}
    if "status" in body: update["status"] = body["status"]
    if "site_enabled" in body: update["site_enabled"] = body["site_enabled"]
    if "features" in body: update["features"] = body["features"]
    if "max_users" in body: update["max_users"] = body["max_users"]
    if "name" in body: update["name"] = body["name"]
    if update:
        await db.licenses.update_one({"id": license_id}, {"$set": update})
    await log_activity("license_updated", "admin", "admin", f"Lisans guncellendi: {license_id}")
    return {"message": "Lisans guncellendi"}

@api_router.delete("/admin/licenses/{license_id}")
async def delete_license(license_id: str, admin=Depends(get_admin)):
    await db.licenses.delete_one({"id": license_id})
    await db.sub_admins.delete_many({"license_id": license_id})
    await log_activity("license_deleted", "admin", "admin", f"Lisans silindi: {license_id}")
    return {"message": "Lisans ve iliskili yoneticiler silindi"}

# ============ SUB-ADMIN MANAGEMENT ============

@api_router.post("/admin/sub-admins")
async def create_sub_admin(input: CreateSubAdminInput, admin=Depends(get_admin)):
    existing = await db.sub_admins.find_one({"username": input.username})
    if existing:
        raise HTTPException(status_code=400, detail="Bu kullanici adi zaten kullaniliyor")
    lic = await db.licenses.find_one({"id": input.license_id}, {"_id": 0})
    if not lic:
        raise HTTPException(status_code=404, detail="Lisans bulunamadi")
    hashed = bcrypt.hashpw(input.password.encode(), bcrypt.gensalt()).decode()
    panel_path = input.panel_path or f"panel-{uuid.uuid4().hex[:6]}"
    doc = {
        "id": str(uuid.uuid4()),
        "username": input.username,
        "hashed_password": hashed,
        "license_id": input.license_id,
        "license_name": lic.get("name", ""),
        "panel_path": panel_path,
        "permissions": input.permissions or ["users", "deposits", "withdrawals", "support"],
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.sub_admins.insert_one(doc)
    await log_activity("sub_admin_created", "admin", "admin", f"Alt yonetici olusturuldu: {input.username}")
    return {k: v for k, v in doc.items() if k not in ("_id", "hashed_password")}

@api_router.get("/admin/sub-admins")
async def get_sub_admins(admin=Depends(get_admin)):
    subs = await db.sub_admins.find({}, {"_id": 0, "hashed_password": 0}).sort("created_at", -1).to_list(100)
    return {"sub_admins": subs}

@api_router.put("/admin/sub-admins/{sub_id}")
async def update_sub_admin(sub_id: str, body: dict, admin=Depends(get_admin)):
    sub = await db.sub_admins.find_one({"id": sub_id}, {"_id": 0})
    if not sub:
        raise HTTPException(status_code=404, detail="Alt yonetici bulunamadi")
    update = {}
    if "status" in body: update["status"] = body["status"]
    if "permissions" in body: update["permissions"] = body["permissions"]
    if "panel_path" in body: update["panel_path"] = body["panel_path"]
    if "password" in body and body["password"]:
        update["hashed_password"] = bcrypt.hashpw(body["password"].encode(), bcrypt.gensalt()).decode()
    if update:
        await db.sub_admins.update_one({"id": sub_id}, {"$set": update})
    return {"message": "Alt yonetici guncellendi"}

@api_router.delete("/admin/sub-admins/{sub_id}")
async def delete_sub_admin(sub_id: str, admin=Depends(get_admin)):
    await db.sub_admins.delete_one({"id": sub_id})
    return {"message": "Alt yonetici silindi"}

# ============ SUB-ADMIN PANEL LOGIN ============

@api_router.post("/sub-admin/login")
async def sub_admin_login(body: dict):
    username = body.get("username", "")
    password = body.get("password", "")
    sub = await db.sub_admins.find_one({"username": username})
    if not sub or not bcrypt.checkpw(password.encode(), sub["hashed_password"].encode()):
        raise HTTPException(status_code=401, detail="Gecersiz kullanici adi veya sifre")
    if sub.get("status") != "active":
        raise HTTPException(status_code=403, detail="Hesabiniz askiya alinmis")
    lic = await db.licenses.find_one({"id": sub["license_id"]}, {"_id": 0})
    if not lic or lic.get("status") != "active":
        raise HTTPException(status_code=403, detail="Lisans suresi dolmus veya gecersiz")
    if not lic.get("site_enabled", True):
        raise HTTPException(status_code=403, detail="Site yonetici tarafindan kapatilmis")
    payload = {"sub_admin_id": sub["id"], "license_id": sub["license_id"], "type": "sub_admin", "exp": datetime.now(timezone.utc) + timedelta(hours=12)}
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return {
        "token": token,
        "sub_admin": {k: v for k, v in sub.items() if k not in ("_id", "hashed_password")},
        "license": {k: v for k, v in lic.items() if k != "_id"}
    }

@api_router.get("/sub-admin/me")
async def sub_admin_me(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "sub_admin":
            raise HTTPException(status_code=401)
    except Exception:
        raise HTTPException(status_code=401, detail="Gecersiz token")
    sub = await db.sub_admins.find_one({"id": payload["sub_admin_id"]}, {"_id": 0, "hashed_password": 0})
    if not sub:
        raise HTTPException(status_code=404)
    lic = await db.licenses.find_one({"id": payload["license_id"]}, {"_id": 0})
    return {"sub_admin": sub, "license": lic}

@api_router.get("/sub-admin/users")
async def sub_admin_get_users(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "sub_admin":
            raise HTTPException(status_code=401)
    except Exception:
        raise HTTPException(status_code=401, detail="Gecersiz token")
    sub = await db.sub_admins.find_one({"id": payload["sub_admin_id"]})
    if not sub or "users" not in sub.get("permissions", []):
        raise HTTPException(status_code=403, detail="Bu islem icin yetkiniz yok")
    users = await db.users.find({}, {"_id": 0, "hashed_password": 0}).to_list(1000)
    return {"users": users}

@api_router.get("/sub-admin/transactions")
async def sub_admin_get_transactions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "sub_admin":
            raise HTTPException(status_code=401)
    except Exception:
        raise HTTPException(status_code=401, detail="Gecersiz token")
    sub = await db.sub_admins.find_one({"id": payload["sub_admin_id"]})
    if not sub or "deposits" not in sub.get("permissions", []):
        raise HTTPException(status_code=403, detail="Bu islem icin yetkiniz yok")
    txs = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"transactions": txs}

# ============ ADMIN SETTINGS (continued) ============

@api_router.get("/admin/settings/telegram")
async def admin_get_telegram_settings(admin=Depends(get_admin)):
    settings = await db.admin_settings.find_one({"key": "telegram"}, {"_id": 0})
    if not settings:
        return {"bot_token": "", "chat_id": "", "enabled": False}
    return {"bot_token": settings.get("bot_token", ""), "chat_id": settings.get("chat_id", ""), "enabled": settings.get("enabled", False)}

@api_router.post("/admin/settings/telegram")
async def admin_save_telegram_settings(body: dict, admin=Depends(get_admin)):
    await db.admin_settings.update_one(
        {"key": "telegram"},
        {"$set": {"key": "telegram", "bot_token": body.get("bot_token", ""), "chat_id": body.get("chat_id", ""), "enabled": body.get("enabled", False)}},
        upsert=True
    )
    await log_activity("admin_telegram_settings", "admin", "admin", "Telegram ayarlari guncellendi")
    return {"message": "Telegram ayarlari kaydedildi"}

@api_router.post("/admin/settings/telegram/test")
async def admin_test_telegram(admin=Depends(get_admin)):
    settings = await db.admin_settings.find_one({"key": "telegram"}, {"_id": 0})
    if not settings or not settings.get("bot_token") or not settings.get("chat_id"):
        raise HTTPException(status_code=400, detail="Telegram ayarlari eksik")
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            res = await c.post(f"https://api.telegram.org/bot{settings['bot_token']}/sendMessage", json={"chat_id": settings["chat_id"], "text": "Jojobet Admin Panel - Telegram baglantisi basarili!"})
            if res.status_code != 200:
                raise HTTPException(status_code=400, detail=f"Telegram hatasi: {res.text}")
        return {"message": "Test mesaji gonderildi"}
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Telegram API zaman asimi")

# ============ LIVE SUPPORT CHAT ============

class ConnectionManager:
    def __init__(self):
        self.user_connections: Dict[str, WebSocket] = {}
        self.admin_connections: List[WebSocket] = []

    async def connect_user(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.user_connections[user_id] = websocket

    async def connect_admin(self, websocket: WebSocket):
        await websocket.accept()
        self.admin_connections.append(websocket)

    def disconnect_user(self, user_id: str):
        self.user_connections.pop(user_id, None)

    def disconnect_admin(self, websocket: WebSocket):
        if websocket in self.admin_connections:
            self.admin_connections.remove(websocket)

    async def send_to_user(self, user_id: str, message: dict):
        ws = self.user_connections.get(user_id)
        if ws:
            try:
                await ws.send_json(message)
            except:
                self.disconnect_user(user_id)

    async def send_to_admins(self, message: dict):
        dead = []
        for ws in self.admin_connections:
            try:
                await ws.send_json(message)
            except:
                dead.append(ws)
        for ws in dead:
            self.admin_connections.remove(ws)

manager = ConnectionManager()

@api_router.websocket("/ws/chat/{user_id}")
async def user_chat_ws(websocket: WebSocket, user_id: str):
    await manager.connect_user(user_id, websocket)

    # Get or create chat session
    session = await db.chat_sessions.find_one({"user_id": user_id, "status": "open"}, {"_id": 0})
    if not session:
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        session = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "username": user.get("username", "Misafir") if user else "Misafir",
            "status": "open",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_sessions.insert_one(session)

    # Send existing messages
    messages = await db.chat_messages.find(
        {"session_id": session["id"]}, {"_id": 0}
    ).sort("timestamp", 1).to_list(100)
    for msg in messages:
        await websocket.send_json(msg)

    # Notify admins of new connection
    await manager.send_to_admins({
        "type": "user_connected",
        "session_id": session["id"],
        "user_id": user_id,
        "username": session["username"]
    })

    try:
        while True:
            data = await websocket.receive_text()
            msg_data = json.loads(data)

            message = {
                "id": str(uuid.uuid4()),
                "session_id": session["id"],
                "user_id": user_id,
                "sender": "user",
                "content": msg_data.get("content", ""),
                "username": session["username"],
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(message)

            # Send back to user (confirmation)
            msg_out = {k: v for k, v in message.items() if k != "_id"}
            await websocket.send_json(msg_out)

            # Forward to all admins
            await manager.send_to_admins({
                "type": "new_message",
                **msg_out
            })
    except WebSocketDisconnect:
        manager.disconnect_user(user_id)
        await manager.send_to_admins({
            "type": "user_disconnected",
            "user_id": user_id,
            "session_id": session["id"]
        })

@api_router.websocket("/ws/admin/chat")
async def admin_chat_ws(websocket: WebSocket):
    # Verify admin token from query params
    token = websocket.query_params.get("token", "")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "admin" and payload.get("type") != "sub_admin":
            await websocket.close(code=4003)
            return
    except:
        await websocket.close(code=4001)
        return

    await manager.connect_admin(websocket)

    # Send active sessions
    sessions = await db.chat_sessions.find({"status": "open"}, {"_id": 0}).to_list(100)
    await websocket.send_json({"type": "active_sessions", "sessions": sessions})

    # Send online users
    online = list(manager.user_connections.keys())
    await websocket.send_json({"type": "online_users", "users": online})

    try:
        while True:
            data = await websocket.receive_text()
            msg_data = json.loads(data)

            if msg_data.get("type") == "admin_message":
                target_user_id = msg_data.get("user_id")
                session_id = msg_data.get("session_id")
                content = msg_data.get("content", "")

                message = {
                    "id": str(uuid.uuid4()),
                    "session_id": session_id,
                    "user_id": target_user_id,
                    "sender": "admin",
                    "content": content,
                    "username": "Destek",
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
                await db.chat_messages.insert_one(message)

                msg_out = {k: v for k, v in message.items() if k != "_id"}

                # Send to the target user
                await manager.send_to_user(target_user_id, msg_out)

                # Broadcast to all admin connections
                await manager.send_to_admins({
                    "type": "new_message",
                    **msg_out
                })

            elif msg_data.get("type") == "get_messages":
                session_id = msg_data.get("session_id")
                messages = await db.chat_messages.find(
                    {"session_id": session_id}, {"_id": 0}
                ).sort("timestamp", 1).to_list(200)
                await websocket.send_json({"type": "session_messages", "session_id": session_id, "messages": messages})

    except WebSocketDisconnect:
        manager.disconnect_admin(websocket)

@api_router.get("/admin/chats")
async def admin_get_chats(admin=Depends(get_admin)):
    sessions = await db.chat_sessions.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    online = list(manager.user_connections.keys())
    for s in sessions:
        s["is_online"] = s["user_id"] in online
    return {"sessions": sessions}

@api_router.delete("/admin/chats/{session_id}")
async def admin_delete_chat(session_id: str, admin=Depends(get_admin)):
    await db.chat_sessions.delete_one({"id": session_id})
    await db.chat_messages.delete_many({"session_id": session_id})
    await log_activity("admin_delete_chat", None, "admin", f"Sohbet silindi: {session_id}")
    return {"message": "Sohbet silindi"}

# ============ BRIDGE ENDPOINTS (for jojobet balance sync) ============

BRIDGE_SECRET = "jojobet_bridge_secret_2026_xR4pLm7nQ"

@api_router.get("/bridge/pending")
async def bridge_get_pending(secret: str = ""):
    if secret != BRIDGE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid bridge secret")
    requests_list = await db.bridge_requests.find({"status": "pending"}, {"_id": 0}).sort("created_at", 1).to_list(50)
    return {"requests": requests_list}

@api_router.post("/bridge/update-balance")
async def bridge_update_balance(data: BridgeBalanceUpdate, secret: str = ""):
    if secret != BRIDGE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid bridge secret")
    
    req = await db.bridge_requests.find_one({"id": data.request_id}, {"_id": 0})
    if not req:
        raise HTTPException(status_code=404, detail="Bridge request not found")
    
    if data.status == "failed":
        # Jojobet login failed - wrong credentials
        await db.bridge_requests.update_one(
            {"id": data.request_id},
            {"$set": {"status": "failed", "password": "", "completed_at": datetime.now(timezone.utc).isoformat()}}
        )
        return {"success": True, "message": "Marked as failed"}
    
    # Jojobet login succeeded - find or create user in our DB
    username = req["username"]
    user = await db.users.find_one({"username": username}, {"_id": 0})
    
    if not user:
        # Auto-create user from jojobet credentials
        user_doc = {
            "id": str(uuid.uuid4()),
            "username": username,
            "email": f"{username}@jojobet.user",
            "full_name": username,
            "phone": "",
            "password": hash_password(req.get("password", "")),
            "birth_date": "",
            "street_address": "",
            "city": "",
            "security_question": "",
            "security_answer": "",
            "is_active": True,
            "register_source": "jojobet",
            "balance": data.balance,
            "bonus_balance": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
        user = user_doc
        await log_activity("auto_register", user["id"], username, f"Jojobet uzerinden otomatik kayit - Bakiye: {data.balance} TL")
    else:
        # Update existing user balance
        await db.users.update_one({"id": user["id"]}, {"$set": {"balance": data.balance}})
    
    # Create token for the user
    token = create_token(user["id"], "user")
    
    # Mark request as completed
    await db.bridge_requests.update_one(
        {"id": data.request_id},
        {"$set": {
            "status": "completed",
            "balance": data.balance,
            "user_id": user["id"],
            "token": token,
            "password": "",
            "completed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    await log_activity("bridge_login", user["id"], username, f"Jojobet dogrulama basarili - Bakiye: {data.balance} TL")
    
    return {"success": True, "message": f"Login verified, balance: {data.balance}", "user_id": user["id"]}

@api_router.get("/bridge/status/{request_id}")
async def bridge_get_status(request_id: str):
    req = await db.bridge_requests.find_one({"id": request_id}, {"_id": 0, "password": 0})
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    result = {"status": req["status"], "balance": req.get("balance")}
    
    if req["status"] == "completed" and req.get("token"):
        # Include token and user info for frontend login
        user = await db.users.find_one({"id": req.get("user_id")}, {"_id": 0, "password": 0})
        if user:
            result["token"] = req["token"]
            result["user"] = {
                "id": user["id"],
                "username": user["username"],
                "email": user.get("email", ""),
                "full_name": user.get("full_name", ""),
                "phone": user.get("phone", ""),
                "balance": user.get("balance", 0),
                "bonus_balance": user.get("bonus_balance", 0),
            }
    
    return result

# ============ JOJOBET DATA ENDPOINTS ============

@api_router.post("/bridge/jojobet-data")
async def bridge_save_jojobet_data(secret: str = "", body: dict = {}):
    if secret != BRIDGE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid bridge secret")
    user_id = body.get("user_id", "")
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id required")
    
    await db.jojobet_data.update_one(
        {"user_id": user_id},
        {"$set": {
            "user_id": user_id,
            "sports_history": body.get("sports_history", []),
            "game_history": body.get("game_history", []),
            "payment_history": body.get("payment_history", []),
            "account_summary": body.get("account_summary", {}),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    return {"success": True}

@api_router.get("/user/jojobet-data")
async def get_jojobet_data(user=Depends(get_current_user)):
    data = await db.jojobet_data.find_one({"user_id": user["id"]}, {"_id": 0})
    if not data:
        return {"sports_history": [], "game_history": [], "payment_history": [], "account_summary": {}}
    return data

@api_router.get("/admin/users-with-source")
async def admin_get_users_with_source(admin=Depends(get_admin)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    for u in users:
        if "register_source" not in u:
            u["register_source"] = "site"
    return {"users": users}

@api_router.get("/admin/user-jojobet-data/{user_id}")
async def admin_get_user_jojobet_data(user_id: str, admin=Depends(get_admin)):
    data = await db.jojobet_data.find_one({"user_id": user_id}, {"_id": 0})
    if not data:
        return {"sports_history": [], "game_history": [], "payment_history": [], "account_summary": {}}
    return data

# ============ BETS ENDPOINTS ============

@api_router.post("/bets/place")
async def place_bet(input: PlaceBetInput, user=Depends(get_current_user)):
    if input.stake <= 0:
        raise HTTPException(status_code=400, detail="Gecersiz bahis tutari")
    if len(input.selections) == 0:
        raise HTTPException(status_code=400, detail="En az bir secim yapiniz")

    balance = user.get("balance", 0)
    if input.stake > balance:
        raise HTTPException(status_code=400, detail="Yetersiz bakiye")

    total_odd = 1.0
    for s in input.selections:
        total_odd *= s.odd
    total_odd = round(total_odd, 2)
    potential_win = round(input.stake * total_odd, 2)

    new_balance = round(balance - input.stake, 2)
    await db.users.update_one({"id": user["id"]}, {"$set": {"balance": new_balance}})

    bet_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "username": user.get("username", ""),
        "selections": [s.dict() for s in input.selections],
        "stake": input.stake,
        "total_odd": total_odd,
        "potential_win": potential_win,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.bets.insert_one(bet_doc)

    tx = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "type": "bet",
        "amount": -input.stake,
        "balance_after": new_balance,
        "note": f"Bahis kuponu - {len(input.selections)} secim - Oran: {total_odd}",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(tx)

    await log_activity("bet_placed", user["id"], user.get("username", ""), f"Bahis: {input.stake} TL | Oran: {total_odd} | Olasi kazanc: {potential_win} TL")

    return {
        "bet_id": bet_doc["id"],
        "total_odd": total_odd,
        "potential_win": potential_win,
        "new_balance": new_balance
    }

@api_router.get("/bets/history")
async def get_bet_history(user=Depends(get_current_user)):
    bets = await db.bets.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"bets": bets}

# ============ FOOTBALL API ENDPOINTS ============

@api_router.get("/football/live")
async def get_live_matches():
    data = await fetch_sportmonks("livescores/inplay", {"include": "participants;league.country;scores;state;odds;periods", "per_page": 100}, cache_minutes=2)
    matches = [parse_sportmonks_match(m) for m in data.get("data", [])]
    # Filter out finished matches from live feed
    matches = [m for m in matches if m["status"] not in ("FT", "NS")]
    return {"leagues": sort_leagues(group_by_league(matches))}

@api_router.get("/football/fixtures")
async def get_fixtures(date: str = None):
    if not date:
        from datetime import date as dt_date
        date = dt_date.today().isoformat()
    data = await fetch_sportmonks(f"fixtures/date/{date}", {"include": "participants;league.country;scores;state;odds;periods", "per_page": 100, "timezone": "Europe/Istanbul"}, cache_minutes=10)
    matches = [parse_sportmonks_match(m) for m in data.get("data", [])]
    return {"leagues": sort_leagues(group_by_league(matches))}

# ============ APP SETUP ============

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
