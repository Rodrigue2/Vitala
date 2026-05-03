import asyncio
import random
import time
from typing import List, Dict, Any
import socketio

# Configuration du serveur Socket.io
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
app_sio = socketio.ASGIApp(sio)

class MatchingEngine:
    """
    Moteur d'intelligence qui calcule le meilleur médecin pour un patient donné.
    """
    
    @staticmethod
    def compute_final_score(patient_req: Dict[str, Any], doctor: Dict[str, Any]) -> float:
        # 1. ClinicalMatch 
        clinical_match = 1.0 if doctor['specialite'] == patient_req.get('specialite') else 0.5
        
        # 2. AvailabilityFit
        availability_fit = 1.0 
        
        # 3. ResponsePerformance
        resp_time_score = max(0, 1 - (doctor.get('response_time_avg', 30) / 120))
        resp_perf = (resp_time_score * 0.5) + (doctor.get('acceptance_rate', 0.8) * 0.5)
        
        # 4. TrustScore
        trust_score = (doctor.get('note', 4.5) / 5.0)
        
        # 5. OutcomeQuality
        outcome_quality = (doctor.get('outcome_quality', 4.8) / 5.0)
        
        # 6. ContextFit
        context_fit = 1.0 
        
        # Pondération finale selon l'algorithme fourni
        final_score = (
            0.35 * clinical_match +
            0.20 * availability_fit +
            0.15 * resp_perf +
            0.15 * trust_score +
            0.10 * outcome_quality +
            0.05 * context_fit
        )
        
        return round(final_score, 3)

    @classmethod
    def rank_doctors(cls, patient_req: Dict[str, Any], doctor_pool: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        for doc in doctor_pool:
            doc['final_score'] = cls.compute_final_score(patient_req, doc)
        
        ranked = sorted(doctor_pool, key=lambda x: x['final_score'], reverse=True)
        return ranked

class DispatchEngine:
    """
    Moteur d'exécution en temps réel qui gère l'envoi des requêtes et l'assignation.
    """
    
    active_requests = {} 

    @classmethod
    async def start_dispatch(cls, request_id: str, pool: List[Dict[str, Any]], patient_sid: str):
        print(f"[DISPATCH] Début du dispatch pour {request_id} (Pool size: {len(pool)})")
        cls.active_requests[request_id] = "SEARCHING"
        
        # 1. Notification simultanée
        notified_ids = [doc['id'] for doc in pool]
        await sio.emit('dispatch_status', {
            'status': 'NOTIFIED',
            'count': len(notified_ids),
            'message': f"{len(notified_ids)} médecins notifiés. En attente d'acceptation..."
        }, room=patient_sid)
        
        # 2. Simulation de la compétition entre médecins
        try:
            # DÉLAI TRÈS COURT POUR LE TEST (2 secondes)
            delay = 2.0
            await asyncio.sleep(delay)
            
            if cls.active_requests.get(request_id) == "SEARCHING":
                # On choisit le gagnant
                winner = pool[0] 
                cls.active_requests[request_id] = "ASSIGNED"
                
                print(f"[DISPATCH] Assigné au Dr. {winner['nom']} ({winner['id']})")
                
                await sio.emit('consultation_assigned', {
                    'assigned_doctor': winner,
                    'response_time': round(delay, 2),
                    'status': 'ASSIGNED'
                }, room=patient_sid)
                
        except Exception as e:
            print(f"[ERROR] Dispatch failed: {e}")
            await sio.emit('error', {'message': 'Échec de la mise en relation.'}, room=patient_sid)

# Events Socket.io
@sio.event
async def connect(sid, environ):
    print(f"Client connecté : {sid}")

@sio.event
async def start_consultation_search(sid, data):
    print(f"[EVENT] start_consultation_search reçu de {sid}")
    request_id = f"REQ-{int(time.time())}"
    patient_req = data
    
    # Simulation du pool
    mock_pool = [
        {'id': 1, 'nom': 'Koné', 'prenom': 'Amadou', 'specialite': patient_req.get('specialite'), 'note': 4.8, 'outcome_quality': 4.9, 'response_time_avg': 40, 'acceptance_rate': 0.98, 'clinique': 'Farandole'},
        {'id': 2, 'nom': 'Touré', 'prenom': 'Brahima', 'specialite': patient_req.get('specialite'), 'note': 4.5, 'outcome_quality': 4.6, 'response_time_avg': 55, 'acceptance_rate': 0.92, 'clinique': 'PISAM'},
        {'id': 3, 'nom': 'Camara', 'prenom': 'Sarah', 'specialite': patient_req.get('specialite'), 'note': 4.9, 'outcome_quality': 4.7, 'response_time_avg': 35, 'acceptance_rate': 0.95, 'clinique': 'CHU Cocody'},
    ]
    
    ranked_pool = MatchingEngine.rank_doctors(patient_req, mock_pool)
    asyncio.create_task(DispatchEngine.start_dispatch(request_id, ranked_pool, sid))

if __name__ == "__main__":
    import uvicorn
    print("🚀 Lancement du Dispatch Engine sur le port 8001...")
    uvicorn.run(app_sio, host="0.0.0.0", port=8001)
