import sys
import torch
from transformers import BioGptTokenizer, BioGptForCausalLM

model_path = "assets/ia/model/biogpt"

print(f"Chargement du modèle depuis {model_path}...")

try:
    tokenizer = BioGptTokenizer.from_pretrained(model_path)
    model = BioGptForCausalLM.from_pretrained(model_path)
    
    print("\n" + "="*50)
    print("🤖 BioGPT Interactive Mode")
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
        with torch.no_grad():
            outputs = model.generate(
                **inputs, 
                max_length=200, 
                num_return_sequences=1,
                do_sample=True,
                top_k=50,
                top_p=0.95,
                temperature=0.7,
                repetition_penalty=1.2
            )
        
        text = tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        # Nettoyage basique pour ne pas répéter le prompt si le modèle le fait
        response = text
        if response.startswith(user_input):
            response = response[len(user_input):].strip()
            
        print(f"BioGPT: {response}")

except Exception as e:
    print(f"❌ Erreur : {e}")

