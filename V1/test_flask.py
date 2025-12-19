#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script de test pour le serveur Flask GPT-2
Permet de tester le serveur sans passer par l'application mobile
"""

import requests
import json

# URL du serveur Flask
FLASK_URL = "http://localhost:3000/generate"

def test_gpt2(prompt):
    """
    Teste le serveur Flask avec un prompt donné
    """
    print(f"\n{'='*60}")
    print(f"📤 ENVOI DU PROMPT:")
    print(f"{'='*60}")
    print(prompt)
    print(f"{'='*60}\n")
    
    try:
        # Envoi de la requête POST
        response = requests.post(
            FLASK_URL,
            json={"prompt": prompt},
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"📊 STATUS CODE: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n{'='*60}")
            print(f"✅ RÉPONSE REÇUE:")
            print(f"{'='*60}")
            print(json.dumps(data, indent=2, ensure_ascii=False))
            print(f"{'='*60}\n")
            
            if 'text' in data:
                print(f"📝 TEXTE GÉNÉRÉ:")
                print(f"{'-'*60}")
                print(data['text'])
                print(f"{'-'*60}\n")
        else:
            print(f"\n❌ ERREUR {response.status_code}")
            print(f"Réponse: {response.text}\n")
            
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR: Impossible de se connecter au serveur Flask")
        print("Assurez-vous que le serveur est démarré avec: python flask_server.py\n")
    except requests.exceptions.Timeout:
        print("\n❌ ERREUR: Le serveur a mis trop de temps à répondre (timeout)\n")
    except Exception as e:
        print(f"\n❌ ERREUR INATTENDUE: {e}\n")

if __name__ == "__main__":
    print("\n" + "="*60)
    print("🧪 TEST DU SERVEUR FLASK GPT-2")
    print("="*60)
    
    # Test 1: Prompt très court
    print("\n🔬 TEST 1: Prompt ultra-court")
    test_gpt2("Dr Esdras, assistant médical. Réponds en 2-3 phrases courtes.\nPatient: J'ai mal à la tête\nDr Esdras:")
    
    # Test 2: Prompt encore plus court
    print("\n🔬 TEST 2: Prompt minimal")
    test_gpt2("Patient: J'ai de la fièvre\nDocteur:")
    
    # Test 3: Prompt basique
    print("\n🔬 TEST 3: Prompt basique")
    test_gpt2("Bonjour, comment allez-vous?")
    
    print("\n" + "="*60)
    print("✅ TESTS TERMINÉS")
    print("="*60 + "\n")
