#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Test simple de l'API Hugging Face avec la bibliothèque officielle
"""

from huggingface_hub import InferenceClient

# Votre clé API
API_KEY = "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"

def test_biogpt():
    """
    Teste BioGPT avec la bibliothèque officielle Hugging Face
    """
    print("\n" + "="*70)
    print("🧪 TEST BIOGPT AVEC HUGGING FACE HUB")
    print("="*70)
    
    try:
        # Créer le client avec la clé API
        client = InferenceClient(token=API_KEY)
        
        # Test 1: Question médicale simple
        print("\n🔬 TEST 1: Question médicale")
        print("-"*70)
        prompt = "Patient: I have a headache and fever.\nDoctor:"
        print(f"📤 PROMPT: {prompt}")
        print("-"*70)
        
        print("⏳ Génération en cours...")
        response = client.text_generation(
            prompt,
            model="microsoft/BioGPT",
            max_new_tokens=100,
            temperature=0.7,
            do_sample=True,
            return_full_text=False
        )
        
        print(f"\n✅ RÉPONSE REÇUE:")
        print("-"*70)
        print(response)
        print("-"*70)
        
        # Test 2: Symptômes
        print("\n🔬 TEST 2: Analyse de symptômes")
        print("-"*70)
        prompt2 = "Symptoms: headache, fever, cough.\nDiagnosis:"
        print(f"📤 PROMPT: {prompt2}")
        print("-"*70)
        
        print("⏳ Génération en cours...")
        response2 = client.text_generation(
            prompt2,
            model="microsoft/BioGPT",
            max_new_tokens=100,
            temperature=0.7,
            do_sample=True,
            return_full_text=False
        )
        
        print(f"\n✅ RÉPONSE REÇUE:")
        print("-"*70)
        print(response2)
        print("-"*70)
        
        print("\n" + "="*70)
        print("✅ TESTS RÉUSSIS !")
        print("="*70)
        print("\n💡 CONCLUSION:")
        print("- BioGPT fonctionne avec votre clé API")
        print("- Les réponses sont en ANGLAIS")
        print("- Pour l'utiliser en français, il faudra ajouter une traduction")
        print("="*70 + "\n")
        
    except Exception as e:
        print(f"\n❌ ERREUR: {e}")
        print("\n💡 SOLUTIONS POSSIBLES:")
        print("1. Vérifiez que vous avez installé: pip install huggingface_hub")
        print("2. Vérifiez que votre clé API est valide")
        print("3. Vérifiez votre connexion internet")
        print("="*70 + "\n")

if __name__ == "__main__":
    test_biogpt()
