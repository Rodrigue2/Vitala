from fastapi import FastAPI, Request, HTTPException
from pydantic import BaseModel
import aiohttp
import asyncio
import uvicorn
import os
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

# --- CONFIGURATION DES MODÈLES ---
HUGGING_FACE_TOKEN = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_API_KEY") # Supporte les deux noms

CRITICAL_MODELS = [
    {"name": "Llama-3.2-3B", "url": "https://api-inference.huggingface.co/models/meta-llama/Llama-3.2-3B-Instruct"},
    {"name": "Llama-3.1-8B", "url": "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3.1-8B-Instruct"},
    {"name": "Mistral-v0.2", "url": "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2"}
]

LIGHT_MODEL_URL = "https://api-inference.huggingface.co/models/HuggingFaceH4/zephyr-7b-beta"
# Fallbacks supplémentaires
FALLBACK_MODELS = [
    {"name": "Phi-3.5", "url": "https://api-inference.huggingface.co/models/microsoft/Phi-3.5-mini-instruct"},
    {"name": "Gemma-2", "url": "https://api-inference.huggingface.co/models/google/gemma-2-2b-it"}
]

HEADERS = {"Authorization": f"Bearer {HUGGING_FACE_TOKEN}"}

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

@app.post("/dr-esdras")
async def dr_esdras_endpoint(request: UserRequest):
    response = await ask_dr_esdras(request.question, request.context)
    return {"response": response}

# --- LANCEMENT ---
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
