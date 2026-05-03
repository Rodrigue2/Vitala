
import re

def check_tags(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find all tags
    # This is a simple regex for JSX tags
    tags = re.findall(r'<(/?[\w.]+)', content)
    
    stack = []
    for tag in tags:
        if tag.startswith('/'):
            name = tag[1:]
            if not stack:
                print(f"Error: Closer </{name}> found but stack is empty")
                continue
            last = stack.pop()
            if last != name:
                print(f"Error: Mismatched tag. Closer </{name}> but expected </{last}>")
        else:
            # Check for self-closing in the original content
            # This is tricky because we need the context.
            # Let's just find the tag in the content from its position.
            pass # We'll use a better approach below

def check_balance(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    stack = []
    for i, line in enumerate(lines):
        # Find all openers and closers on this line
        # Simple heuristic: ignore comments and strings for now
        clean_line = re.sub(r'\{/\*.*?\*/\}', '', line) # Remove JSX comments
        
        # Openers (not self-closing)
        openers = re.finditer(r'<([\w.]+)(?![^>]*/>)[^>]*>', clean_line)
        for m in openers:
            name = m.group(1)
            # Ignore some common non-JSX tags if any
            if name not in ['br', 'img', 'hr', 'input']:
                stack.append((name, i + 1))
        
        # Closers
        closers = re.finditer(r'</([\w.]+)>', clean_line)
        for m in closers:
            name = m.group(1)
            if not stack:
                print(f"Error: Unexpected closer </{name}> at line {i+1}")
                continue
            last_name, last_line = stack.pop()
            if last_name != name:
                print(f"Error: Mismatched tag. Closer </{name}> at line {i+1} but expected </{last_name}> (opened at line {last_line})")

    if stack:
        for name, line in stack:
            print(f"Error: Unclosed tag <{name}> opened at line {line}")

check_balance('src/screens/Home1Screen.tsx')
