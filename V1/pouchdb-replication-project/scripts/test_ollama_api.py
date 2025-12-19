#!/usr/bin/env python3
"""Simple script to test the Ollama models endpoint and print the response.

Usage:
  - Run directly: `python scripts/test_ollama_api.py`
  - Optionally set `OLLAMA_API_URL` env var to override the default URL.
"""
import os
import sys
import json
from datetime import datetime, timezone

BASE_URL = os.environ.get("OLLAMA_API_URL_BASE", "http://148.113.8.62:8080/ollama/v1")
MODELS_URL = f"{BASE_URL}/models"
GENERATE_URL = f"{BASE_URL}/generate"
TIMEOUT = 15
DEFAULT_PROMPT = os.environ.get('OLLAMA_TEST_PROMPT', 'Bonjour, donne-moi un court résumé médical sur la fièvre.')
MEMORY_FILE = os.environ.get('OLLAMA_MEMORY_FILE', 'logs/ollama_memory.json')
MEMORY_UPDATE_INTERVAL = int(os.environ.get('OLLAMA_MEMORY_UPDATE_INTERVAL', '5'))

def main():
    print(f"Testing Ollama API base URL: {BASE_URL}")

    try:
        import requests
        use_requests = True
    except Exception:
        use_requests = False

    # quick discovery: try several GET endpoints
    probe_paths = ['/v1/chat/completions']
    discovered = {}
    for p in probe_paths:
        url = BASE_URL.rsplit('/v1',1)[0] + p if p.startswith('/') and BASE_URL.endswith('/v1') else BASE_URL + p if not BASE_URL.endswith('/') else BASE_URL.rstrip('/') + p
        print(f"\nGET {url}")
        try:
            if use_requests:
                r = requests.get(url, timeout=TIMEOUT)
                print('Status:', r.status_code)
                text = None
                try:
                    parsed = r.json()
                    print(json.dumps(parsed, indent=2, ensure_ascii=False))
                    discovered[p] = {'status': r.status_code, 'json': parsed}
                except Exception:
                    text = r.text
                    print(text[:1000])
                    discovered[p] = {'status': r.status_code, 'text': text}
            else:
                from urllib import request, error
                resp = request.urlopen(url, timeout=TIMEOUT)
                body = resp.read()
                print('Status:', resp.getcode())
                try:
                    parsed = json.loads(body)
                    print(json.dumps(parsed, indent=2, ensure_ascii=False))
                    discovered[p] = {'status': resp.getcode(), 'json': parsed}
                except Exception:
                    txt = body.decode('utf-8', errors='replace')
                    print(txt[:1000])
                    discovered[p] = {'status': resp.getcode(), 'text': txt}
        except Exception as e:
            print('ERR:', e)
            discovered[p] = {'error': str(e)}

    # determine a generation endpoint to try
    gen_candidates = ['/v1/chat/completions']
    gen_endpoint = None
    for p in gen_candidates:
        info = discovered.get(p)
        if info and info.get('status') and info['status'] in (200,201,202):
            gen_endpoint = BASE_URL.rstrip('/') + p if not p.startswith('/') else BASE_URL.rsplit('/v1',1)[0] + p if BASE_URL.endswith('/v1') else BASE_URL + p
            break

    # pick model id if available
    model_id = None
    m = discovered.get('/v1/models') or discovered.get('/v1/models')
    try:
        if m and 'json' in m and isinstance(m['json'], dict) and 'data' in m['json'] and len(m['json']['data'])>0:
            model_id = m['json']['data'][0].get('id')
    except Exception:
        model_id = None

    print('\nSelected model:', model_id)

    # if no direct generation endpoint discovered, we'll still attempt common POST endpoints
    post_targets = []
    if gen_endpoint:
        post_targets.append(gen_endpoint)
    # add canonical variants to try
    base_root = BASE_URL.rsplit('/v1',1)[0]
    for p in gen_candidates:
        if p.startswith('/v1'):
            post_targets.append(BASE_URL.rstrip('/') + p[len('/v1'):])
            post_targets.append(base_root + p)
        else:
            post_targets.append(BASE_URL.rstrip('/') + p)
            post_targets.append(base_root + p)

    # dedupe while preserving order
    seen=set(); final_posts=[]
    for u in post_targets:
        if not u: continue
        if u in seen: continue
        seen.add(u); final_posts.append(u)

    payload_chat = {'model': model_id or 'llama3:latest', 'messages':[{'role':'user','content': DEFAULT_PROMPT}]}
    payload_comp = {'model': model_id or 'llama3:latest', 'prompt': DEFAULT_PROMPT, 'max_tokens':64, 'temperature':0.7}

    # attempt POSTs
    # Support interactive conversation: if --demo passed, run a short demo, else enter interactive loop
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--demo', action='store_true', help='Run a short demo conversation automatically')
    parser.add_argument('--show-prompt-paths', action='store_true', help='Print resolved prompt file paths and contents then exit')
    args = parser.parse_args()

    history = []
    # System prompt can come from (in order): env var, prompt file (JSON), or user input.
    system_prompt = os.environ.get('OLLAMA_SYSTEM_PROMPT')
    # Where to look for a dedicated prompt file (plain JSON with key `system_prompt`)
    PROMPT_SIMPLE_FILE = os.environ.get('OLLAMA_PROMPT_SIMPLE_FILE', os.path.join('assets', 'ai', 'prompt_system.json'))
    PROMPT_FILE = os.environ.get('OLLAMA_SYSTEM_PROMPT_FILE', os.path.join('assets', 'ai', 'models', 'medical-models-config.json'))
    # Helper: try to locate a relative file by searching upward from this script's directory
    def locate_file(rel_path):
        if not rel_path:
            return None
        # absolute path -> check directly
        if os.path.isabs(rel_path):
            return rel_path if os.path.exists(rel_path) else None
        # check current working directory
        if os.path.exists(rel_path):
            return os.path.abspath(rel_path)
        here = os.path.dirname(os.path.abspath(__file__))
        # search up to 6 levels of parents
        for up in range(0, 7):
            candidate = os.path.normpath(os.path.join(here, *(['..'] * up), rel_path))
            if os.path.exists(candidate):
                return os.path.abspath(candidate)
        return None

    # resolve possible locations for prompt files so script works regardless of cwd
    resolved_simple = locate_file(PROMPT_SIMPLE_FILE)
    if resolved_simple:
        PROMPT_SIMPLE_FILE = resolved_simple
    resolved_prompt_file = locate_file(PROMPT_FILE)
    if resolved_prompt_file:
        PROMPT_FILE = resolved_prompt_file

    # Debug option: print resolved paths and file contents, then exit
    if args.show_prompt_paths:
        print('\n[DEBUG] Resolved prompt paths:')
        print('  PROMPT_SIMPLE_FILE ->', PROMPT_SIMPLE_FILE, 'exists=', os.path.exists(PROMPT_SIMPLE_FILE) if PROMPT_SIMPLE_FILE else False)
        print('  PROMPT_FILE ->', PROMPT_FILE, 'exists=', os.path.exists(PROMPT_FILE) if PROMPT_FILE else False)
        # print simple file content if exists
        try:
            if PROMPT_SIMPLE_FILE and os.path.exists(PROMPT_SIMPLE_FILE):
                print('\n[DEBUG] Content of PROMPT_SIMPLE_FILE:')
                with open(PROMPT_SIMPLE_FILE, 'r', encoding='utf-8') as f:
                    print(f.read())
        except Exception as e:
            print('  Failed to read PROMPT_SIMPLE_FILE:', e)
        try:
            if PROMPT_FILE and os.path.exists(PROMPT_FILE):
                print('\n[DEBUG] Content of PROMPT_FILE:')
                with open(PROMPT_FILE, 'r', encoding='utf-8') as f:
                    # print only the medical_prompts section if present
                    cfg = json.load(f)
                    mp = cfg.get('medical_prompts') or cfg.get('prompts') or cfg
                    print(json.dumps(mp, ensure_ascii=False, indent=2))
        except Exception as e:
            print('  Failed to read PROMPT_FILE:', e)
        print('\n[DEBUG] Final resolved system_prompt (if any):')
        print(system_prompt)
        sys.exit(0)
    PROMPT_KEY = os.environ.get('OLLAMA_SYSTEM_PROMPT_KEY', 'general_consultation')

    if system_prompt:
        print('\nUsing system prompt from OLLAMA_SYSTEM_PROMPT env var:')
        print(system_prompt)
    else:
        # 1) try a simple dedicated prompt file first (assets/ai/prompt_system.json)
        try:
            if os.path.exists(PROMPT_SIMPLE_FILE):
                with open(PROMPT_SIMPLE_FILE, 'r', encoding='utf-8') as pf:
                    data = json.load(pf)
                    candidate = None
                    if isinstance(data, dict):
                        candidate = data.get('system_prompt') or data.get('prompt')
                    elif isinstance(data, str):
                        candidate = data
                    if candidate:
                        system_prompt = candidate
                        print(f"\nUsing system prompt from simple file {PROMPT_SIMPLE_FILE}:")
                        print(system_prompt)
        except Exception:
            pass

        # 2) fallback to the larger models config file (medical_prompts.general_consultation)
        if not system_prompt:
            try:
                if os.path.exists(PROMPT_FILE):
                    with open(PROMPT_FILE, 'r', encoding='utf-8') as pf:
                        cfg = json.load(pf)
                        prompts = cfg.get('medical_prompts') or cfg.get('prompts') or cfg
                        candidate = None
                        if isinstance(prompts, dict):
                            candidate = prompts.get(PROMPT_KEY)
                        if candidate:
                            system_prompt = candidate
                            print(f"\nUsing system prompt from file {PROMPT_FILE} (key={PROMPT_KEY}):")
                            print(system_prompt)
            except Exception:
                # ignore and fall back to prompt input later
                system_prompt = None

    # Memory: load existing memory if present
    def load_memory():
        try:
            if os.path.exists(MEMORY_FILE):
                with open(MEMORY_FILE, 'r', encoding='utf-8') as f:
                    return json.load(f)
        except Exception:
            pass
        return {'summary': None, 'last_updated': None}

    def save_memory(mem):
        try:
            os.makedirs(os.path.dirname(MEMORY_FILE), exist_ok=True)
            with open(MEMORY_FILE, 'w', encoding='utf-8') as f:
                json.dump(mem, f, ensure_ascii=False, indent=2)
        except Exception:
            pass

    memory = load_memory()

    def send_chat(messages):
        # messages: list of {role, content}
        payload = {'model': model_id or 'llama3:latest', 'messages': messages}
        try:
            if use_requests:
                r = requests.post(BASE_URL.rstrip('/') + '/chat/completions', json=payload, timeout=120)
                return r.status_code, r.json()
            else:
                from urllib import request
                req = request.Request(BASE_URL.rstrip('/') + '/chat/completions', data=json.dumps(payload).encode('utf-8'), headers={'Content-Type':'application/json'})
                resp = request.urlopen(req, timeout=120)
                body = resp.read()
                return resp.getcode(), json.loads(body)
        except Exception as e:
            return None, {'error': str(e)}

    if args.demo:
        print('\nRunning demo conversation...')
        demo_msgs = []
        if system_prompt:
            demo_msgs.append({'role': 'system', 'content': system_prompt})
        # include memory in demo if present
        if memory.get('summary'):
            demo_msgs.append({'role': 'system', 'content': f"Mémoire: {memory.get('summary')}"})
        demo_msgs.append({'role': 'user', 'content': 'Bonjour, peux-tu me donner 2 conseils pour réduire la fièvre ?'})
        status, resp = send_chat(demo_msgs)
        print('Status:', status)
        print(json.dumps(resp, indent=2, ensure_ascii=False))
        # save demo to logs
        try:
            os.makedirs('logs', exist_ok=True)
            with open('logs/ollama_demo_response.json', 'w', encoding='utf-8') as f:
                json.dump({'status': status, 'response': resp}, f, ensure_ascii=False, indent=2)
                print('Saved demo response to logs/ollama_demo_response.json')
        except Exception as e:
            print('Failed to save log:', e)
        return

    # Interactive loop
    print('\nEntering interactive chat mode. Commands: /exit, /quit, /reset, /system')
    print('Additional commands: /memory, /memorize, /forget')
    if not system_prompt:
        sp = input('Provide a system prompt (or leave empty): ').strip()
        if sp:
            system_prompt = sp

    if system_prompt:
        history.append({'role': 'system', 'content': system_prompt})
    # if memory summary exists, include as a system-level context message
    if memory.get('summary'):
        history.append({'role': 'system', 'content': f"Mémoire: {memory.get('summary')}"})

    user_messages_since_memory = 0

    def update_memory_from_history(hist):
        # create a short summarization request to the model to produce a memory summary
        try:
            # collect last 20 messages as text
            lines = []
            for m in hist:
                role = m.get('role')
                content = m.get('content','')
                lines.append(f"[{role}] {content}")
            convo_text = '\n'.join(lines[-80:])
            prompt = (
                "Vous êtes un assistant qui extrait les faits clés et éléments de contexte utiles "
                "pour une mémoire à long terme depuis une conversation. Réduis en 3-6 phrases utiles "
                "les informations suivantes:\n" + convo_text
            )
            payload = {'model': model_id or 'llama3:latest', 'messages': [{'role':'user','content':prompt}]}
            if use_requests:
                r = requests.post(BASE_URL.rstrip('/') + '/chat/completions', json=payload, timeout=120)
                if r.status_code in (200,201,202):
                    jr = r.json()
                    choices = jr.get('choices') or []
                    if choices:
                        txt = choices[0].get('message',{}).get('content') or choices[0].get('text') or ''
                        mem = {'summary': txt.strip(), 'last_updated': datetime.utcnow().isoformat()}
                        save_memory(mem)
                        return mem
            else:
                from urllib import request
                req = request.Request(BASE_URL.rstrip('/') + '/chat/completions', data=json.dumps(payload).encode('utf-8'), headers={'Content-Type':'application/json'})
                resp = request.urlopen(req, timeout=120)
                body = resp.read()
                jr = json.loads(body)
                choices = jr.get('choices') or []
                if choices:
                    txt = choices[0].get('message',{}).get('content') or choices[0].get('text') or ''
                    mem = {'summary': txt.strip(), 'last_updated': datetime.utcnow().isoformat()}
                    save_memory(mem)
                    return mem
        except Exception:
            pass
        return None

    while True:
        try:
            user_in = input('\nYou: ').strip()
        except EOFError:
            print('\nExiting.')
            break
        if not user_in:
            continue
        if user_in.lower() in ('/exit', '/quit'):
            print('Exiting chat.')
            break
        if user_in.lower() == '/memory':
            print('\nMemory summary:')
            print(memory.get('summary') or '<vide>')
            print('Last updated:', memory.get('last_updated'))
            continue
        if user_in.lower() == '/memorize':
            print('Updating memory summary from conversation...')
            mem = update_memory_from_history(history)
            if mem:
                memory.update(mem)
                print('Memory updated.')
            else:
                print('Memory update failed.')
            continue
        if user_in.lower() == '/forget':
            memory = {'summary': None, 'last_updated': None}
            save_memory(memory)
            print('Memory cleared.')
            continue
        if user_in.lower() == '/reset':
            history = []
            if system_prompt:
                history.append({'role': 'system', 'content': system_prompt})
            print('Conversation reset.')
            continue
        if user_in.lower().startswith('/system'):
            # change system prompt
            new = user_in[len('/system'):].strip()
            if not new:
                new = input('Enter new system prompt: ').strip()
            system_prompt = new
            # replace existing system message
            history = [m for m in history if m.get('role')!='system']
            if system_prompt:
                history.insert(0, {'role':'system','content':system_prompt})
            print('System prompt updated.')
            continue

        history.append({'role': 'user', 'content': user_in})
        status, resp = send_chat(history)
        if status is None:
            print('Error sending chat:', resp.get('error'))
            continue
        # extract assistant message
        try:
            choices = resp.get('choices') or []
            if choices and isinstance(choices, list):
                msg = choices[0].get('message') or {'role':'assistant','content': choices[0].get('text','')}
            else:
                msg = {'role':'assistant','content': str(resp)}
            content = msg.get('content') if isinstance(msg, dict) else str(msg)
            print('\nAssistant:', content)
            history.append({'role':'assistant','content': content})
            # append to logs
            try:
                os.makedirs('logs', exist_ok=True)
                with open('logs/ollama_chat_history.json', 'w', encoding='utf-8') as f:
                    json.dump(history, f, ensure_ascii=False, indent=2)
            except Exception:
                pass
            # increment and maybe auto-update memory
            # increment counter of user messages; perform silent memory update after assistant reply
            if user_in:
                user_messages_since_memory += 1
            try:
                if user_messages_since_memory >= MEMORY_UPDATE_INTERVAL:
                    mem = update_memory_from_history(history)
                    if mem:
                        memory.update(mem)
                    user_messages_since_memory = 0
            except Exception:
                pass
        except Exception as e:
            print('Failed to parse response:', e)


if __name__ == '__main__':
    main()
