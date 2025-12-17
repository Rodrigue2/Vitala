# Flask wrapper for local GPT-2 generator

This file explains how to install dependencies and run the small Flask wrapper that calls the local `gpt2_local_generate.py` script and exposes an HTTP endpoint.

Prerequisites
- Python 3.8+
- A working local copy of the GPT-2 model files in `assets/ia/model/gpt2` (already in the repo)

Install Python dependencies (recommended in a venv)

```powershell
cd C:\Users\ANGE DALLY\Desktop\Dev\MobileApp
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements-flask.txt
```

Run the server

```powershell
# from the MobileApp folder (where this README and gpt2 script live)
python flask_server.py
```

The server listens on `http://0.0.0.0:3000`.

Example request (PowerShell)

```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/generate' -Body (@{prompt='Bonjour docteur'} | ConvertTo-Json) -ContentType 'application/json'
```

Notes
- The wrapper calls `gpt2_local_generate.py` via the same Python interpreter (`sys.executable`). Ensure that the dependencies for the model (`transformers`, `torch`, etc.) are installed in the environment used to start the server.
- On Android emulator, use `http://10.0.2.2:3000/generate` from the Flutter app (already set in `conversation_screen.dart`).