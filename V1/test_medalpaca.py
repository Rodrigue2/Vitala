import sys
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

model_path = "assets/ia/model/medalpaca-7b"

print(f"Chargement du modèle depuis {model_path}...")
print("⚠️ Ce modèle est lourd, le chargement peut prendre plusieurs minutes...")

try:
    # Chargement avec torch_dtype=torch.float16 pour économiser la mémoire si possible
    # Si pas de GPU, cela tournera sur CPU (lent mais fonctionnel si assez de RAM)
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForCausalLM.from_pretrained(model_path, torch_dtype=torch.float32) 
    
    print("\n" + "="*50)
    print("🦙 MedAlpaca 7B Interactive Mode")
    print("Tapez 'quit' ou 'exit' pour quitter.")
    print("="*50 + "\n")

    while True:
        user_input = input("\nVous: ")
        
        if user_input.lower() in ['quit', 'exit']:
            print("Au revoir! 👋")
            break
            
        if not user_input.strip():
            continue

        # Encodage
        inputs = tokenizer(user_input, return_tensors="pt")
        
        # Génération
        print("Génération en cours... (cela peut être lent)")
        with torch.no_grad():
            outputs = model.generate(
                **inputs, 
                max_length=200, 
                num_return_sequences=1,
                do_sample=True,
                top_k=50,
                top_p=0.95,
                temperature=0.7
            )
        
        text = tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        # Nettoyage basique
        response = text
        if response.startswith(user_input):
            response = response[len(user_input):].strip()
            
        print(f"MedAlpaca: {response}")

except Exception as e:
    print(f"❌ Erreur : {e}")
