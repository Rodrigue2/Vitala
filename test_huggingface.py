#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script de test pour Hugging Face Inference API
Teste microsoft/BioGPT avec la clé API
"""

import requests
import json

# Votre clé API Hugging Face
API_KEY = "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"

# Modèles à tester
MODELS = {
    "BioGPT": "microsoft/BioGPT",
    "DialoGPT": "microsoft/DialoGPT-large",
    "GPT2-French": "dbmdz/german-gpt2"  # Pas de bon GPT-2 français médical
}

def test_huggingface_model(model_name, model_id, prompt):
    """
    Teste un modèle Hugging Face avec un prompt donné
    """
    print(f"\n{'='*70}")
    print(f"🧪 TEST: {model_name} ({model_id})")
    print(f"{'='*70}")
    print(f"📤 PROMPT: {prompt}")
    print(f"{'-'*70}")
    
    url = f"https://api-inference.huggingface.co/models/{model_id}"
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": 100,
            "temperature": 0.7,
            "do_sample": True,
            "top_p": 0.9,
            "return_full_text": False
        },
        "options": {
            "wait_for_model": True
        }
    }
    
    try:
        print("⏳ Envoi de la requête...")
        response = requests.post(url, headers=headers, json=payload, timeout=60)
        
        print(f"📊 STATUS CODE: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n✅ RÉPONSE REÇUE:")
            print(f"{'-'*70}")
            print(json.dumps(data, indent=2, ensure_ascii=False))
            print(f"{'-'*70}")
            
            # Extraire le texte généré
            if isinstance(data, list) and len(data) > 0:
                if 'generated_text' in data[0]:
                    print(f"\n📝 TEXTE GÉNÉRÉ:")
                    print(f"{'-'*70}")
                    print(data[0]['generated_text'])
                    print(f"{'-'*70}")
                    return True
            
            return True
            
        elif response.status_code == 503:
            print(f"\n⚠️ MODÈLE EN COURS DE CHARGEMENT")
            print("Le modèle est 'cold' et doit être chargé. Cela peut prendre 20-30 secondes.")
            print("Réessayez dans quelques instants.")
            return False
            
        elif response.status_code == 401:
            print(f"\n❌ ERREUR D'AUTHENTIFICATION")
            print("La clé API est invalide ou expirée.")
            return False
            
        elif response.status_code == 429:
            print(f"\n❌ RATE LIMIT DÉPASSÉ")
            print("Trop de requêtes. Attendez quelques minutes.")
            return False
            
        else:
            print(f"\n❌ ERREUR {response.status_code}")
            print(f"Réponse: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print("\n❌ TIMEOUT: Le serveur a mis trop de temps à répondre")
        return False
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR DE CONNEXION: Vérifiez votre connexion internet")
        return False
    except Exception as e:
        print(f"\n❌ ERREUR INATTENDUE: {e}")
        return False

if __name__ == "__main__":
    print("\n" + "="*70)
    print("🧪 TEST HUGGING FACE INFERENCE API")
    print("="*70)
    
    # Test 1: BioGPT avec prompt médical en anglais
    print("\n🔬 TEST 1: BioGPT - Question médicale en anglais")
    test_huggingface_model(
        "BioGPT",
        MODELS["BioGPT"],
        "Patient: I have a headache and fever.\nDoctor:"
    )
    
    # Test 2: BioGPT avec prompt plus court
    print("\n🔬 TEST 2: BioGPT - Symptôme simple")
    test_huggingface_model(
        "BioGPT",
        MODELS["BioGPT"],
        "Symptoms: headache, fever, cough.\nDiagnosis:"
    )
    
    # Test 3: DialoGPT pour conversation
    print("\n🔬 TEST 3: DialoGPT - Conversation")
    test_huggingface_model(
        "DialoGPT",
        MODELS["DialoGPT"],
        "Hello, I need medical advice."
    )
    
    print("\n" + "="*70)
    print("✅ TESTS TERMINÉS")
    print("="*70)
    print("\n💡 NOTES:")
    print("- Si le modèle est 'cold' (503), attendez 20-30 secondes et relancez")
    print("- BioGPT génère en ANGLAIS uniquement")
    print("- Pour du français, il faudra ajouter une traduction")
    print("="*70 + "\n")
