// src/services/trading/TradeLogger.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TradeDecisionLog {
  id: string;
  timestamp: string;
  symbol: string;
  side: 'long' | 'short';
  input: any;
  output: any;
}

const LOG_KEY = 'trading_decisions_log';

export const TradeLogger = {
  async append(entry: TradeDecisionLog) {
    try {
      const raw = await AsyncStorage.getItem(LOG_KEY);
      const arr: TradeDecisionLog[] = raw ? JSON.parse(raw) : [];
      arr.push(entry);
      await AsyncStorage.setItem(LOG_KEY, JSON.stringify(arr));
    } catch (e) {
      // best-effort: ne bloque pas si le log échoue
      // eslint-disable-next-line no-console
      console.warn('TradeLogger.append error', e);
    }
  },
  async getAll(): Promise<TradeDecisionLog[]> {
    try {
      const raw = await AsyncStorage.getItem(LOG_KEY);
      return raw ? (JSON.parse(raw) as TradeDecisionLog[]) : [];
    } catch {
      return [];
    }
  },
  async clear() {
    try {
      await AsyncStorage.removeItem(LOG_KEY);
    } catch {}
  }
};

export default TradeLogger;
