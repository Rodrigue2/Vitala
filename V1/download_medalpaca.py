import os
from transformers import AutoTokenizer, AutoModelForCausalLM

# Définir le chemin de sauvegarde
save_directory = "assets/ia/model/medalpaca-7b"

# Créer le dossier s'il n'existe pas
if not os.path.exists(save_directory):
    os.makedirs(save_directory)

print(f"Téléchargement du modèle 'medalpaca/medalpaca-7b' vers {save_directory}...")
print("⚠️ Attention : Ce modèle est volumineux (environ 13-15 Go). Le téléchargement peut prendre du temps.")

try:
    # Télécharger le tokenizer et le modèle
    # Utilisation de AutoTokenizer et AutoModelForCausalLM pour plus de flexibilité
    tokenizer = AutoTokenizer.from_pretrained("medalpaca/medalpaca-7b")
    model = AutoModelForCausalLM.from_pretrained("medalpaca/medalpaca-7b")

    # Sauvegarder localement
    tokenizer.save_pretrained(save_directory)
    model.save_pretrained(save_directory)

    print("✅ Téléchargement et sauvegarde terminés avec succès !")
except Exception as e:
    print(f"❌ Erreur lors du téléchargement : {e}")
