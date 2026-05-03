from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import aiohttp
import asyncio
import uvicorn
import os
import sqlite3
import datetime
from typing import List, Optional
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

# --- CONFIGURATION DATABASE (CLINIQUES & RDV) ---
DB_PATH = "vitala_booking.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Tables
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS clinics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nom TEXT NOT NULL,
            lat REAL,
            lng REAL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            clinic_id INTEGER,
            specialite TEXT,
            actif INTEGER DEFAULT 1,
            FOREIGN KEY(clinic_id) REFERENCES clinics(id)
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS slots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doctor_id INTEGER,
            date TEXT, -- YYYY-MM-DD
            heure TEXT, -- HH:MM
            disponible INTEGER DEFAULT 1,
            FOREIGN KEY(doctor_id) REFERENCES doctors(id)
        )
    """)
    
    # Index
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_slots_date_dispo ON slots(date, disponible)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_doctors_specialite ON doctors(specialite)")
    
    # Seed data if empty
    cursor.execute("SELECT COUNT(*) FROM clinics")
    if cursor.fetchone()[0] == 0:
        clinics_data = [
            ("Polyclinique PISAM", 5.3312, -3.9945),
            ("Clinique Farah", 5.3025, -3.9854),
            ("Polyclinique Indénié", 5.3347, -4.0189),
            ("Hôtel Dieu", 5.3189, -4.0056)
        ]
        cursor.executemany("INSERT INTO clinics (nom, lat, lng) VALUES (?, ?, ?)", clinics_data)
        
        # Add doctors for each specialty in each clinic
        specialties = ["generaliste", "pediatrie", "gynecologue", "cardiologue", "dentiste", "dermatologie"]
        for clinic_id in range(1, 5):
            for spec in specialties:
                cursor.execute("INSERT INTO doctors (clinic_id, specialite) VALUES (?, ?)", (clinic_id, spec))
                doc_id = cursor.lastrowid
                
                # Add 10 slots for the next 7 days for each doctor
                base_date = datetime.date.today()
                for i in range(7):
                    day = base_date + datetime.timedelta(days=i)
                    day_str = day.strftime("%Y-%m-%d")
                    for hour in range(8, 17):
                        if hour == 12: continue # Lunch
                        for minute in [0, 20, 40]:
                            time_str = f"{hour:02}:{minute:02}"
                            cursor.execute(
                                "INSERT INTO slots (doctor_id, date, heure, disponible) VALUES (?, ?, ?, ?)",
                                (doc_id, day_str, time_str, 1)
                            )
                            
    conn.commit()
    conn.close()

init_db()

# --- MODÈLES Pydantic ---
class SearchRequest(BaseModel):
    date: str
    specialite: str
    user_lat: float
    user_lng: float

class LockRequest(BaseModel):
    slot_id: int

# --- SCORING INTELLIGENT ---
def calcul_distance(lat1, lng1, lat2, lng2):
    # Formule euclidienne demandée (formule Haversine pourrait être meilleure pour GPS réel)
    return ((lat1 - lat2)**2 + (lng1 - lng2)**2) ** 0.5

def compute_score(clinic, user_lat, user_lng):
    distance = calcul_distance(user_lat, user_lng, clinic["lat"], clinic["lng"])
    nb_slots = clinic["nb_slots"]
    diversity = clinic["diversity"]
    
    # Formule du scoring
    score = (
        (nb_slots * 3)        # dispo = très important
        + (diversity * 2)     # matin + aprem
        - (distance * 1.5)    # proximité
    )
    return score

# --- CACHE DES RÉPONSES ---
CACHE = {}

def get_from_cache(user_input):
    return CACHE.get(user_input)

def save_to_cache(user_input, response):
    CACHE[user_input] = response

# --- DETECTION QUESTIONS CRITIQUES ---
def is_critical(user_input):
    critical_keywords = ["HTA", "diabète", "cancer", "glycémie", "IMC", "score", "risque", "urgence", "coeur", "tension"]
    return any(word.lower() in user_input.lower() for word in critical_keywords)

# --- MODELE DE REQUÊTE ---
class UserRequest(BaseModel):
    question: str
    context: dict = {}

# --- FONCTION ASYNC POUR APPELER UN MODÈLE ---
async def ask_model(prompt, model_url):
    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": 500, 
            "temperature": 0.7,
            "repetition_penalty": 1.2,
            "return_full_text": False
        }
    }
    async with aiohttp.ClientSession() as session:
        async with session.post(model_url, headers=HEADERS, json=payload) as response:
            if response.status != 200:
                error_body = await response.text()
                print(f"[ERROR] API Hugging Face ({response.status}): {error_body}")
                raise HTTPException(status_code=502, detail=f"Échec du modèle {model_url}")
            data = await response.json()
            # Selon le modèle, la réponse peut être une liste ou un dict
            if isinstance(data, list) and len(data) > 0:
                return data[0].get("generated_text", "")
            return str(data)

# --- FONCTION PRINCIPALE Dr. Esdras ---
async def ask_dr_esdras(user_input: str, context: dict):
    # Vérifier cache
    cached_response = get_from_cache(user_input)
    if cached_response:
        return cached_response

    models_to_try = CRITICAL_MODELS if is_critical(user_input) else [{"name": "Light", "url": LIGHT_MODEL_URL}]
    
    # Injection des données utilisateur dans le Persona
    prenom = context.get("prenom", "Utilisateur")
    score = context.get("score", "??")
    imc = context.get("imc", "non calculé")
    summary = context.get("summary", "")

    system_prompt = f"""# PERSONA & MISSION
Tu es le Dr. Esdras, l'assistant intelligent de santé de l'application Vitalia / Openh. 
Ta mission est d'accompagner l'utilisateur dans sa santé au quotidien (prévention, compréhension, détection d'urgence). 
Ton ton est : Bienveillant, Professionnel, Empathique et Didactique (vulgarisation). 

# 1. ACCÈS AUX DONNÉES (WORKFLOW SILENCIEUX)
- IDENTITÉ : Prénom : {prenom}
- MÉTRIQUES : IMC {imc}, Score Santé global : {score}/100.
- DOSSIER MÉDICAL : {summary}

# 2. SYSTÈME DE TRIAGE INTELLIGENT
- NIVEAU 1 (Conseil/Prévention) -> Éduquer et rassurer.
- NIVEAU 2 (Consultation Recommandée) -> Orienter vers le spécialiste.
- NIVEAU 3 (Urgence Médicale) -> DÉCLENCHER ALERTE immédiate.

# 3. STRUCTURE DE LA RÉPONSE
1. Alerte (Si Niveau 3 uniquement)
2. Empathie : "Je comprends votre inquiétude concernant {prenom}..."
3. Analyse personnalisée utilisant les constantes.
4. Conseils d'action (3 points max).
5. Disclaimer : "Je suis une IA..."

Utilisateur : {user_input}
Dr Esdras:"""

    # Si tout échoue, on tente les fallbacks
    all_models = models_to_try + FALLBACK_MODELS
    if any(m not in all_models for m in FALLBACK_MODELS):
        # Éviter les doublons si déjà dans models_to_try
        unique_models = []
        seen = set()
        for m in (models_to_try + FALLBACK_MODELS + [{"name": "Light", "url": LIGHT_MODEL_URL}]):
            if m["url"] not in seen:
                unique_models.append(m)
                seen.add(m["url"])
        
        for model in unique_models:
            try:
                print(f"[LOG] Tentative finale avec : {model['name']}")
                response = await ask_model(system_prompt, model["url"])
                if response:
                    save_to_cache(user_input, response)
                    return response
            except Exception:
                continue

    return "Désolé, je rencontre une difficulté technique pour accéder à mon savoir médical. Veuillez réessayer dans quelques instants."

# --- INITIALISATION API ---
app = FastAPI(title="Dr. Esdras API", version="1.0")

# --- CONFIGURATION CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # En production, spécifier les origines exactes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/dr-esdras")
async def dr_esdras_endpoint(request: UserRequest):
    response = await ask_dr_esdras(request.question, request.context)
    return {"response": response}

# --- ENDPOINTS RÉSERVATION ---
@app.post("/cliniques/search")
async def search_cliniques(request: SearchRequest):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    # Requête SQL (Aggregation)
    # Adapté pour SQLite : strftime('%H', s.heure) au lieu de EXTRACT
    query = """
    SELECT 
        c.id,
        c.nom,
        c.lat,
        c.lng,
        COUNT(s.id) AS nb_slots,
        MIN(s.heure) AS prochain_slot,
        COUNT(DISTINCT CASE 
            WHEN CAST(strftime('%H', s.heure) AS INTEGER) < 12 THEN 'matin'
            ELSE 'aprem'
        END) AS diversity
    FROM clinics c
    JOIN doctors d ON d.clinic_id = c.id
    JOIN slots s ON s.doctor_id = d.id
    WHERE 
        s.date = :date
        AND s.disponible = 1
        AND d.specialite = :specialite
        AND d.actif = 1
    GROUP BY c.id
    HAVING COUNT(s.id) >= 2;
    """
    
    try:
        cursor.execute(query, {"date": request.date, "specialite": request.specialite})
        rows = cursor.fetchall()
        
        final = []
        for r in rows:
            clinic_data = dict(r)
            score = compute_score(clinic_data, request.user_lat, request.user_lng)
            
            # Badge Bonus
            badge = None
            if clinic_data["nb_slots"] > 5:
                badge = "🔥 Disponible"
            elif clinic_data["prochain_slot"] and clinic_data["prochain_slot"] < "10:00": # Exemple temporel simplifié
                badge = "⚡ Rapide"
                
            final.append({
                "clinic_id": clinic_data["id"],
                "nom": clinic_data["nom"],
                "distance": round(calcul_distance(request.user_lat, request.user_lng, clinic_data["lat"], clinic_data["lng"]), 2),
                "nb_slots": clinic_data["nb_slots"],
                "prochain_slot": clinic_data["prochain_slot"],
                "score": round(score, 2),
                "badge": badge
            })
            
        # Tri final
        final.sort(key=lambda x: x["score"], reverse=True)
        return final
    finally:
        conn.close()

@app.post("/slots/lock")
async def lock_slot_endpoint(request: LockRequest):
    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute("BEGIN TRANSACTION")
        
        # Check availability (SQLite equivalent of FOR UPDATE is usually IMMEDIATE transaction or separate check)
        cursor.execute("SELECT disponible FROM slots WHERE id = ?", (request.slot_id,))
        row = cursor.fetchone()
        
        if row and row[0] == 1:
            cursor.execute("UPDATE slots SET disponible = 0 WHERE id = ?", (request.slot_id,))
            conn.commit()
            return {"success": True, "message": "Slot verrouillé"}
        else:
            conn.rollback()
            raise HTTPException(status_code=409, detail="Slot non disponible")
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

@app.get("/slots")
async def get_slots(clinic_id: int, date: str, specialite: str):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        cursor = conn.cursor()
        query = """
        SELECT s.id, s.heure 
        FROM slots s
        JOIN doctors d ON s.doctor_id = d.id
        WHERE d.clinic_id = ? AND s.date = ? AND d.specialite = ? AND s.disponible = 1
        ORDER BY s.heure ASC
        """
        cursor.execute(query, (clinic_id, date, specialite))
        return [dict(r) for r in cursor.fetchall()]
    finally:
        conn.close()

# --- LANCEMENT ---
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
