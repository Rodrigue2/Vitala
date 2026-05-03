import os
import zipfile

def zip_directory(source_dir, output_filename, exclude_dirs):
    with zipfile.ZipFile(output_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(source_dir):
            # Modifier dirs en place pour exclure les répertoires non voulus
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            
            for file in files:
                file_path = os.path.join(root, file)
                # Calculer le chemin relatif pour l'archive
                arcname = os.path.relpath(file_path, source_dir)
                zipf.write(file_path, arcname)

if __name__ == "__main__":
    source = r"c:\Users\HP G6\Desktop\vitala"
    desktop = r"c:\Users\HP G6\Desktop"
    output = os.path.join(desktop, "vitala_source.zip")
    
    # Répertoires à exclure
    exclusions = {
        'node_modules', 
        '.git', 
        '.expo', 
        '.next', 
        'dist', 
        'build', 
        '__pycache__',
        '.gemini'
    }
    
    print(f"Zipping {source} to {output}...")
    try:
        zip_directory(source, output, exclusions)
        print(f"Successfully created {output}")
    except Exception as e:
        print(f"Error: {e}")
