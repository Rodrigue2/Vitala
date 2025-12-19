import os
from transformers import BioGptTokenizer, BioGptForCausalLM

# Définir le chemin de sauvegarde
save_directory = "assets/ia/model/biogpt"

# Créer le dossier s'il n'existe pas
if not os.path.exists(save_directory):
    os.makedirs(save_directory)

print(f"Téléchargement du modèle 'microsoft/biogpt' vers {save_directory}...")

try:
    # Télécharger le tokenizer et le modèle
    tokenizer = BioGptTokenizer.from_pretrained("microsoft/biogpt")
    model = BioGptForCausalLM.from_pretrained("microsoft/biogpt")

    # Sauvegarder localement
    tokenizer.save_pretrained(save_directory)
    model.save_pretrained(save_directory)

    print("✅ Téléchargement et sauvegarde terminés avec succès !")
except Exception as e:
    print(f"❌ Erreur lors du téléchargement : {e}")
