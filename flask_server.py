import os
import sys
import subprocess
import json
from pathlib import Path
from flask import Flask, request, jsonify
try:
    from flask_cors import CORS
except Exception:
    CORS = None


app = Flask(__name__)
if CORS:
    CORS(app)


SCRIPT_PATH = str(Path(__file__).resolve().parent / 'gpt2_local_generate.py')


def _run_generator(prompt: str, timeout: int = 60) -> (int, str, str):
    """Run the local python generator script and return (returncode, stdout, stderr)."""
    # Use the same Python interpreter running this process
    cmd = [sys.executable, SCRIPT_PATH, prompt]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return proc.returncode, proc.stdout, proc.stderr
    except subprocess.TimeoutExpired as e:
        return -1, '', f'TimeoutExpired: {e}'
    except Exception as e:
        return -2, '', f'Exception: {e}'


def _extract_last_nonempty_line(text: str) -> str:
    # Keep only the last non-empty line to avoid model logs/pipelines
    if not text:
        return ''
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return lines[-1] if lines else ''


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'ok': True, 'script': os.path.basename(SCRIPT_PATH)})


@app.route('/generate', methods=['POST'])
def generate():
    payload = request.get_json(silent=True) or {}
    prompt = payload.get('prompt') or payload.get('text') or ''
    if not isinstance(prompt, str) or prompt.strip() == '':
        return jsonify({'error': 'Missing prompt'}), 400

    # Optionally accept max_length or other args in future
    returncode, stdout, stderr = _run_generator(prompt)
    if returncode != 0:
        return jsonify({'error': 'generator error', 'code': returncode, 'stderr': stderr}), 500

    text = _extract_last_nonempty_line(stdout)
    if not text:
        # Fallback to whole stdout if parsing failed
        text = stdout.strip() or ''

    return jsonify({'text': text})


if __name__ == '__main__':
    print(f'Starting Flask wrapper for local GPT-2 generator. Script: {SCRIPT_PATH}')
    app.run(host='0.0.0.0', port=3000)
