import {
    getPatientProfile,
    getHTALogs,
    getGlucoseLogs,
    getAntecedents,
    getVaccines,
    getWeightHistory,
    getHTAProfil
} from '../database';
import { TreatmentService } from '../TreatmentService';

export class PatientSummaryService {
    /**
     * Récupère toutes les données du patient et les formate pour l'IA
     */
    static async getFullPatientSummary(): Promise<string> {
        try {
            const profile = await getPatientProfile();
            if (!profile) return "Aucun dossier médical trouvé.";

            const [htaLogs, glucoseLogs, antecedents, vaccines, treatments, htaProfil] = await Promise.all([
                getHTALogs(),
                getGlucoseLogs(),
                getAntecedents(),
                getVaccines(),
                TreatmentService.getAllTraitements(),
                getHTAProfil()
            ]);

            let summary = `DOSSIER MÉDICAL DE ${profile.prenom.toUpperCase()} ${profile.nom.toUpperCase()}\n`;
            summary += `-------------------------------------------\n`;

            // Profil de base
            summary += `IDENTITÉ & BIOMÉTRIE:\n`;
            summary += `- Prénom/Nom: ${profile.prenom} ${profile.nom}\n`;
            summary += `- Sexe: ${profile.sexe || 'Non spécifié'}\n`;
            summary += `- Date de naissance: ${profile.date_de_naissance || 'Non renseignée'}\n`;
            summary += `- Taille: ${profile.taille || '?'} cm\n`;
            summary += `- Poids actuel: ${profile.poids || '?'} kg\n`;
            summary += `- Groupe Sanguin: ${profile.groupeSanguin || 'Inconnu'}\n`;
            summary += `- Électrophorèse HB: ${profile.electrophorese_hb || 'Inconnue'}\n`;
            summary += `- Score Vitalia: ${profile.healthScore || 0}/100\n`;

            if (profile.contact_ice_nom) {
                summary += `- Contact d'Urgence: ${profile.contact_ice_nom} (${profile.contact_ice_tel})\n`;
            }

            // Antécédents
            if (antecedents && antecedents.length > 0) {
                summary += `\nPATHOLOGIES & ANTÉCÉDENTS:\n`;
                antecedents.forEach(a => {
                    summary += `- [${a.categorie}] ${a.nom}${a.detail ? ': ' + a.detail : ''} (Suivi: ${a.suivi})\n`;
                });
            }

            // Traitements
            const activeTreatments = treatments.filter(t => t.statut === 'actif');
            if (activeTreatments.length > 0) {
                summary += `\nTRAITEMENTS EN COURS:\n`;
                activeTreatments.forEach(t => {
                    const horraires = Array.isArray(t.rappels) ? t.rappels.join(', ') : 'Non précisés';
                    summary += `- ${t.nom_medicament} (${t.dosage}): ${t.frequence_journaliere}x/jour. Horaires: ${horraires}\n`;
                });
            }

            // Constantes Vitales (Dernières mesures)
            if (htaLogs && htaLogs.length > 0) {
                summary += `\nDERNIÈRES MESURES DE TENSION (HTA):\n`;
                htaLogs.slice(0, 3).forEach(l => {
                    summary += `- ${l.date_heure}: ${l.systolique / 10}/${l.diastolique / 10} cmHg (Pouls: ${l.pouls || '?'})\n`;
                });
            }

            if (glucoseLogs && glucoseLogs.length > 0) {
                summary += `\nDERNIÈRES MESURES DE GLYCÉMIE:\n`;
                glucoseLogs.slice(0, 3).forEach(l => {
                    summary += `- ${l.date_heure}: ${l.value} g/L (${l.moment})\n`;
                });
            }

            // Vaccinations
            if (vaccines && vaccines.length > 0) {
                summary += `\nSTATUT VACCINAL:\n`;
                vaccines.forEach(v => {
                    const completed = v.doses?.filter(d => d.is_completed).length || 0;
                    summary += `- ${v.nom}: ${completed} dose(s) enregistrée(s).\n`;
                });
            }

            return summary;
        } catch (error) {
            console.error('❌ PatientSummaryService Error:', error);
            return "Erreur lors de la récupération des données médicales approfondies.";
        }
    }
}
