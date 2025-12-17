import sqlite3
import random
import string

# Configuration
DB_FILE = 'vitala.db' # Assurez-vous que ce fichier existe ou sera créé
NUM_CODES = 5000 # Nombre de QR codes à générer
PREFIX = "OP-"

def generate_unique_code():
    """Génère un code unique au format OP-XXXXXXXX"""
    # Génère 8 chiffres aléatoires
    suffix = ''.join(random.choices(string.digits, k=8))
    return f"{PREFIX}{suffix}"

def main():
    try:
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()

        # Création de la table si elle n'existe pas (pour test autonome)
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS qrcode (
            idqrcode INTEGER PRIMARY KEY AUTOINCREMENT,
            qrcode TEXT UNIQUE NOT NULL,
            statut TEXT DEFAULT 'inactif'
        )
        ''')
        
        print(f"Connexion à la base de données {DB_FILE} réussie.")
        
        generated_count = 0
        while generated_count < NUM_CODES:
            code = generate_unique_code()
            
            try:
                # Statut par défaut est 'inactif' (défini dans la création de table ou défaut)
                # On force 'inactif' ici pour être sûr
                cursor.execute("INSERT INTO qrcode (qrcode, statut) VALUES (?, ?)", (code, 'inactif'))
                generated_count += 1
                if generated_count % 10 == 0:
                    print(f"{generated_count} codes générés...")
            except sqlite3.IntegrityError:
                # Si le code existe déjà (très improbable mais possible), on ignore et on réessaie
                continue

        conn.commit()
        print(f"✅ Succès ! {generated_count} QR codes inactifs ont été ajoutés à la table 'qrcode'.")
        
        # Vérification
        cursor.execute("SELECT COUNT(*) FROM qrcode WHERE statut='inactif'")
        count = cursor.fetchone()[0]
        print(f"Total QR codes inactifs en base : {count}")

        conn.close()

    except Exception as e:
        print(f"❌ Une erreur est survenue : {e}")

if __name__ == "__main__":
    main()
