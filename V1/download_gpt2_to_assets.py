from transformers import AutoModelForCausalLM, AutoTokenizer
import os

save_path = "C:/Users/ANGE DALLY/Desktop/Dev/MobileApp/assets/ia/model/gpt2"
os.makedirs(save_path, exist_ok=True)

print("Téléchargement du tokenizer...")
tokenizer = AutoTokenizer.from_pretrained("gpt2")
tokenizer.save_pretrained(save_path)

print("Téléchargement du modèle...")
model = AutoModelForCausalLM.from_pretrained("gpt2")
model.save_pretrained(save_path)

print("✅ Modèle et tokenizer GPT-2 téléchargés dans assets/ia/model/gpt2 !")
