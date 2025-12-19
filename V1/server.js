const express = require('express');
const bodyParser = require('body-parser');
const { spawn } = require('child_process');
const path = require('path');

const app = express();
app.use(bodyParser.json());

app.post('/generate', (req, res) => {
  const prompt = req.body.prompt || '';
  const scriptPath = path.resolve(__dirname, 'gpt2_local_generate.py');
  const py = spawn('python', [scriptPath, prompt]);

  let stdout = '';
  let stderr = '';

  py.stdout.on('data', (data) => {
    stdout += data.toString();
  });
  py.stderr.on('data', (data) => {
    stderr += data.toString();
  });

  py.on('close', (code) => {
    if (code === 0) {
      // Keep only last non-empty line as generated text
      const lines = stdout.trim().split(/\r?\n/).filter(l => l.trim().length > 0);
      const generated = lines.length ? lines[lines.length - 1] : stdout.trim();
      res.json({ text: generated });
    } else {
      res.status(500).json({ error: stderr || 'Erreur génération GPT-2' });
    }
  });
});

const port = 3000;
app.listen(port, () => console.log(`Local GPT-2 server listening on http://localhost:${port}`));
