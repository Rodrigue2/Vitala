export interface PharmacyData {
    code_pharmacie: string;
    designation: string;
    ville: string;
    commune: string;
    quartier: string;
    contacts?: string;
    localisation?: string;
    lat?: number;
    lon?: number;
    is_vitalia_active?: boolean;
}

export const PHARMACIES_SEED_DATA: PharmacyData[] = [
    // Abidjan - Cocody
    { code_pharmacie: "PH001", designation: "Pharmacie Saint Jean", ville: "Abidjan", commune: "Cocody", quartier: "Saint Jean", contacts: "0101010101", lat: 5.3600, lon: -3.9784, is_vitalia_active: true },
    { code_pharmacie: "PH002", designation: "Pharmacie des 2 Plateaux", ville: "Abidjan", commune: "Cocody", quartier: "Vallons", contacts: "0202020202", lat: 5.3720, lon: -3.9650 },
    { code_pharmacie: "PH003", designation: "Pharmacie Mermoz", ville: "Abidjan", commune: "Cocody", quartier: "Mermoz", contacts: "0303030303", lat: 5.3580, lon: -3.9820, is_vitalia_active: true },
    { code_pharmacie: "PH004", designation: "Pharmacie Riviera 3", ville: "Abidjan", commune: "Cocody", quartier: "Riviera 3", contacts: "0404040404", lat: 5.3800, lon: -3.9500 },
    { code_pharmacie: "PH020", designation: "Pharmacie Palmeraie", ville: "Abidjan", commune: "Cocody", quartier: "Palmeraie", contacts: "2020202020", lat: 5.3700, lon: -3.9600, is_vitalia_active: true },

    // Abidjan - Yopougon
    { code_pharmacie: "PH005", designation: "Pharmacie Bel Air", ville: "Abidjan", commune: "Yopougon", quartier: "Bel Air", contacts: "0505050505", lat: 5.3450, lon: -4.0700 },
    { code_pharmacie: "PH006", designation: "Pharmacie Keneya", ville: "Abidjan", commune: "Yopougon", quartier: "Selmer", contacts: "0606060606", lat: 5.3500, lon: -4.0600, is_vitalia_active: true },
    { code_pharmacie: "PH007", designation: "Pharmacie Siporex", ville: "Abidjan", commune: "Yopougon", quartier: "Siporex", contacts: "0707070707", lat: 5.3480, lon: -4.0800 },

    // Abidjan - Marcory
    { code_pharmacie: "PH008", designation: "Pharmacie de la Paix", ville: "Abidjan", commune: "Marcory", quartier: "Residentiel", contacts: "0808080808", lat: 5.3040, lon: -3.9900 },
    { code_pharmacie: "PH009", designation: "Pharmacie Zone 4", ville: "Abidjan", commune: "Marcory", quartier: "Zone 4", contacts: "0909090909", lat: 5.3000, lon: -3.9850, is_vitalia_active: true },

    // Abidjan - Koumassi
    { code_pharmacie: "PH010", designation: "Pharmacie du Kahira", ville: "Abidjan", commune: "Koumassi", quartier: "Remblais", contacts: "1010101010", lat: 5.3100, lon: -3.9700 },

    // Abidjan - Plateau
    { code_pharmacie: "PH011", designation: "Pharmacie du Commerce", ville: "Abidjan", commune: "Plateau", quartier: "Plateau Centre", contacts: "1111111111", lat: 5.3200, lon: -4.0200, is_vitalia_active: true },

    // Abidjan - Adjamé
    { code_pharmacie: "PH017", designation: "Pharmacie Indenie", ville: "Abidjan", commune: "Adjamé", quartier: "Indenié", contacts: "1717171717", lat: 5.3600, lon: -4.0300 },

    // Abidjan - Abobo
    { code_pharmacie: "PH018", designation: "Pharmacie Abobo Baoulé", ville: "Abidjan", commune: "Abobo", quartier: "Baoulé", contacts: "1818181818", lat: 5.4130, lon: -4.0100, is_vitalia_active: true },
    { code_pharmacie: "PH019", designation: "Pharmacie Dokui", ville: "Abidjan", commune: "Abobo", quartier: "Dokui", contacts: "1919191919", lat: 5.4000, lon: -4.0050 },

    // Intérieur
    { code_pharmacie: "PH012", designation: "Pharmacie de la Paix Bouaké", ville: "Bouaké", commune: "Bouaké", quartier: "Commerce", contacts: "1212121212", lat: 7.6900, lon: -5.0330, is_vitalia_active: true },
    { code_pharmacie: "PH013", designation: "Pharmacie du Château", ville: "Yamoussoukro", commune: "Yamoussoukro", quartier: "Château", contacts: "1313131313", lat: 6.8200, lon: -5.2794 },
    { code_pharmacie: "PH016", designation: "Pharmacie des Lacs", ville: "Yamoussoukro", commune: "Yamoussoukro", quartier: "Fondation", contacts: "1616161616", lat: 6.8270, lon: -5.2810, is_vitalia_active: true },
    { code_pharmacie: "PH014", designation: "Pharmacie Principale", ville: "San Pedro", commune: "San Pedro", quartier: "Cité", contacts: "1414141414", lat: 4.7485, lon: -6.6363 },
    { code_pharmacie: "PH015", designation: "Pharmacie de Man", ville: "Man", commune: "Man", quartier: "Centre ville", contacts: "1515151515", lat: 7.4120, lon: -7.5540, is_vitalia_active: true },
    { code_pharmacie: "PH999", designation: "Pharmacie du Bonheur", ville: "Abidjan", commune: "Cocody", quartier: "Angré", contacts: "0000000000", lat: 5.3900, lon: -3.9800, is_vitalia_active: true },
];
