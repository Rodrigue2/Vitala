import os

def generate_tree(dir_path, prefix="", exclude_dirs=None):
    if exclude_dirs is None:
        exclude_dirs = {'.git', 'node_modules', '.expo', '__pycache__', '.next', 'dist', 'build', '.gemini'}
    
    entries = sorted(os.listdir(dir_path))
    tree_str = ""
    
    for i, entry in enumerate(entries):
        if entry in exclude_dirs:
            continue
            
        full_path = os.path.join(dir_path, entry)
        is_last = i == len(entries) - 1
        connector = "└── " if is_last else "├── "
        
        tree_str += f"{prefix}{connector}{entry}\n"
        
        if os.path.isdir(full_path):
            new_prefix = prefix + ("    " if is_last else "│   ")
            tree_str += generate_tree(full_path, new_prefix, exclude_dirs)
            
    return tree_str

if __name__ == "__main__":
    root_dir = r"c:\Users\HP G6\Desktop\vitala"
    desktop = r"c:\Users\HP G6\Desktop"
    output_file = os.path.join(desktop, "code_structure.md")
    
    structure = generate_tree(root_dir)
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write("# Structure du projet Vitala\n\n")
        f.write("```text\n")
        f.write("vitala/\n")
        f.write(structure)
        f.write("```\n")
        
    print(f"Structure du code générée avec succès : {output_file}")
