import AsyncStorage from '@react-native-async-storage/async-storage';

export interface MaintenanceAction {
    id: string;
    text: string;
    type: 'tension' | 'breathing' | 'activity' | 'dash' | 'general';
}

export interface MaintenanceDayData {
    dayInCycle: number;
    title: string;
    actions: string[];
    motivation: string;
}

export class HTAMaintenanceService {
    static readonly ACTIVE_KEY = '@hta_maintenance_active';
    static readonly CURRENT_DAY_KEY = '@hta_maintenance_current_day';
    static readonly CYCLE_COUNT_KEY = '@hta_maintenance_cycle_count';

    static async isMaintenanceActive(): Promise<boolean> {
        try {
            const active = await AsyncStorage.getItem(this.ACTIVE_KEY);
            return active === 'true';
        } catch (e) {
            return false;
        }
    }

    static async getCycleCount(): Promise<number> {
        try {
            const count = await AsyncStorage.getItem(this.CYCLE_COUNT_KEY);
            return count ? parseInt(count, 10) : 0;
        } catch (e) {
            return 0;
        }
    }

    static async activate(): Promise<void> {
        try {
            await AsyncStorage.setItem(this.ACTIVE_KEY, 'true');
            await AsyncStorage.setItem(this.CURRENT_DAY_KEY, '1');
            // Don't reset cycle count on activation, it's a lifetime stat
        } catch (e) {
            console.error('Error activating HTA maintenance', e);
        }
    }

    static async deactivate(): Promise<void> {
        try {
            await AsyncStorage.removeItem(this.ACTIVE_KEY);
            await AsyncStorage.removeItem(this.CURRENT_DAY_KEY);
            // We keep cycle count for rewards/badges
        } catch (e) {
            console.error('Error deactivating HTA maintenance', e);
        }
    }

    static async getMaintenanceDay(): Promise<number> {
        try {
            const dayStr = await AsyncStorage.getItem(this.CURRENT_DAY_KEY);
            if (dayStr) {
                return parseInt(dayStr, 10);
            }
            return 1;
        } catch (e) {
            return 1;
        }
    }

    static async completeDay(currentDay: number): Promise<number> {
        try {
            let nextDay = currentDay + 1;
            if (nextDay > 30) {
                nextDay = 1;
                // Increment cycle count
                const currentCycle = await this.getCycleCount();
                await AsyncStorage.setItem(this.CYCLE_COUNT_KEY, (currentCycle + 1).toString());
            }
            await AsyncStorage.setItem(this.CURRENT_DAY_KEY, nextDay.toString());
            return nextDay;
        } catch (e) {
            console.error('Error completing HTA maintenance day', e);
            return currentDay;
        }
    }

    static getDayContent(dayInCycle: number): MaintenanceDayData {
        const d = ((dayInCycle - 1) % 30) + 1;
        
        // Strategy: 
        // Tension: Mon, Wed, Fri
        // Breathing: Tue, Thu, Sat
        // Activity: Wed, Sat
        // DASH: Daily
        
        const dayOfWeek = d % 7; // 1=Mon, ..., 0=Sun (roughly)
        
        const actions: string[] = ["Règle DASH : - de sel, + de potassium (banane, avocat, patate douce, épinards, haricots blancs), réduire les boissons sucrées"];
        
        if (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5) {
            actions.push("Mesure de la tension.");
        }
        
        if (dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 6) {
            actions.push("3 min de respiration ventrale.");
        }
        
        if (dayOfWeek === 3 || dayOfWeek === 6) {
            actions.push("15 min de marche légère.");
        }

        // Daily micro-actions (random choice or based on day)
        const microActions = [
            "Boire un grand verre d'eau avant le repas.",
            "Étirement rapide.",
            "Visualisation apaisante (3 min).",
            "Réduire les aliments cachés en sel (cubes, sauces industrielles, conserves, snacks, plats transformés, pain blanc).",
            "Réduire les boissons sucrées.",
            "Prendre tant que possible les escaliers."
        ];
        
        actions.push(microActions[d % microActions.length]);

        return {
            dayInCycle: d,
            title: "Routine de Maintenance",
            actions,
            motivation: "Ton objectif n’est plus de progresser, mais de maintenir ton cœur en bonne santé.",
        };
    }

    static getStabilityBadge(months: number): string {
        if (months >= 6) return "Maître du Cœur (Or)";
        if (months >= 3) return "Badge Stabilité Niv. 2 (Argent)";
        if (months >= 1) return "Badge Stabilité Niv. 1 (Bronze)";
        return "Guerrier de l'HTA";
    }
}
