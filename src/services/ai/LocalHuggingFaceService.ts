// LocalHuggingFaceService.ts
// Service pour générer du texte avec GPT-2 local (Hugging Face, sans API)
// Nécessite Python, transformers et torch installés localement

import { spawn } from 'child_process';

export class LocalHuggingFaceService {
  /**
   * Génère du texte avec GPT-2 local via un script Python
   * @param prompt Texte d'entrée
   */
  async generateText(prompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
      // Correction : chemin absolu du script Python
      const path = require('path');
      const scriptPath = path.resolve(__dirname, '../../../gpt2_local_generate.py');
      const py = spawn('python', [
        scriptPath,
        prompt
      ]);
      let result = '';
      let error = '';
      py.stdout.on('data', (data) => {
        result += data.toString();
      });
      py.stderr.on('data', (data) => {
        error += data.toString();
      });
      py.on('close', (code) => {
        console.log('🟢 Résultat brut GPT-2:', result);
        // On ne garde que la dernière ligne (texte généré)
        const lines = result.trim().split(/\r?\n/);
        const generated = lines[lines.length - 1];
        if (code === 0 && generated) {
          resolve(generated.trim());
        } else {
          console.error('❌ Erreur GPT-2 local:', error);
          reject(error || 'Erreur génération GPT-2');
        }
      });
    });
  }
}

// Instructions d'installation :
// 1. Installer Python 3.x
// 2. Installer transformers et torch :
//    pip install transformers torch
// 3. Créer le script Python gpt2_local_generate.py :
//
// import sys
// from transformers import pipeline
// generator = pipeline('text-generation', model='gpt2')
// prompt = sys.argv[1]
// result = generator(prompt, max_length=100, num_return_sequences=1)
// print(result[0]['generated_text'])
//
// Utilisation :
//   const service = new LocalHuggingFaceService();
//   const texte = await service.generateText('Bonjour docteur, j’ai mal à la tête');
