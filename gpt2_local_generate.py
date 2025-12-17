from transformers import pipeline
import sys

local_model_path = "C:/Users/ANGE DALLY/Desktop/Dev/MobileApp/assets/ia/model/gpt2"
generator = pipeline('text-generation', model=local_model_path)
prompt = sys.argv[1]
result = generator(prompt, max_length=100, num_return_sequences=1)
print(result[0]['generated_text'])
