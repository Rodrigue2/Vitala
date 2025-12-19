// src/services/trading/TradingRiskManager.ts
import OllamaService from '../ai/OllamaService';
import TradeLogger, { TradeDecisionLog } from './TradeLogger';

export type Side = 'long' | 'short';

export interface PositionSnapshot {
  symbol: string;
  side: Side;
  entryPrice: number;
  currentPrice: number;
  stopLoss?: number | null;
  takeProfit?: number | null;
  atr?: number | null; // Average True Range (optionnel)
  volatility?: number | null; // % annualisée ou intraday (optionnel)
  positionSize?: number | null;
  maxRiskPercent?: number | null; // % du capital risqué max
  timeframe?: string; // ex: M5, M15, H1
}

export interface DecisionResult {
  newStopLoss?: number | null;
  newTakeProfit?: number | null;
  confidence?: number | null; // 0..1
  rationale?: string;
}

export interface TradeExecutor {
  updateStops: (symbol: string, side: Side, sl?: number | null, tp?: number | null) => Promise<void>;
}

export class TradingRiskManager {
  private svc: OllamaService;

  constructor(opts?: { baseUrl?: string; model?: string }) {
    this.svc = new OllamaService({ baseUrl: opts?.baseUrl, model: opts?.model });
  }

  async init() {
    await this.svc.init();
    this.svc.startConversation(false);
  }

  /**
   * Demande au modèle une nouvelle proposition de SL/TP et applique avec journalisation.
   */
  async decideAndApply(position: PositionSnapshot, executor: TradeExecutor): Promise<DecisionResult> {
    const prompt = this.buildPrompt(position);
    const raw = await this.svc.sendMessage(prompt);
    const decision = this.safeParseDecision(raw, position);

    // Garde-fous élémentaires
    this.applySafetyGuards(decision, position);

    // Appliquer via l'exécuteur (broker/bridge)
    await executor.updateStops(position.symbol, position.side, decision.newStopLoss ?? null, decision.newTakeProfit ?? null);

    // Loguer
    const log: TradeDecisionLog = {
      id: `${position.symbol}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      symbol: position.symbol,
      side: position.side,
      input: position,
      output: { raw, decision }
    };
    await TradeLogger.append(log);

    return decision;
  }

  private buildPrompt(p: PositionSnapshot): string {
    const constraints = {
      rules: [
        'Réponds UNIQUEMENT en JSON valide, pas de texte hors JSON.',
        'Respecte les contraintes de cohérence: pour une position long, SL < currentPrice; pour short, SL > currentPrice.',
        'Évite des ajustements extrêmes (> 3 * ATR si ATR fourni).',
        'Le TP n\'est pas obligatoire: si la stratégie maximise le profit avec un trailing SL ou une gestion dynamique, renvoie newTakeProfit=null.',
        'Si tu fournis un TP, calibre-le selon le ratio gain/risque (>= 1.5 idéalement).'
      ],
      output_schema: {
        newStopLoss: 'number|null',
        newTakeProfit: 'number|null',
        confidence: 'number 0..1',
        rationale: 'string courte'
      }
    };

    return [
      'Tu es un risk manager de trading. Objectif: proposer des ajustements SL/TP prudents et rationnels.',
      'Contexte de position JSON ci-dessous.',
      'Contraintes et schéma de sortie ci-dessous. Réponds UNIQUEMENT par un objet JSON.',
      '',
      `POSITION=${JSON.stringify(p)}`,
      `CONTRAINTES=${JSON.stringify(constraints)}`,
      'ATTENDU={"newStopLoss": number|null, "newTakeProfit": number|null, "confidence": number, "rationale": string}'
    ].join('\n');
  }

  private safeParseDecision(raw: string, p: PositionSnapshot): DecisionResult {
    // Tente d'extraire du JSON depuis la sortie libre
    try {
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      const json = start >= 0 && end > start ? raw.slice(start, end + 1) : raw;
      const obj = JSON.parse(json);
      const res: DecisionResult = {
        newStopLoss: typeof obj.newStopLoss === 'number' ? obj.newStopLoss : null,
        newTakeProfit: typeof obj.newTakeProfit === 'number' ? obj.newTakeProfit : null,
        confidence: typeof obj.confidence === 'number' ? obj.confidence : null,
        rationale: typeof obj.rationale === 'string' ? obj.rationale : undefined
      };
      return res;
    } catch {
      // si échec, ne pas appliquer de changement brutal
      return { newStopLoss: p.stopLoss ?? null, newTakeProfit: p.takeProfit ?? null, confidence: 0, rationale: 'parse_error' };
    }
  }

  private applySafetyGuards(d: DecisionResult, p: PositionSnapshot) {
    if (!d) return;
    const atr = p.atr && p.atr > 0 ? p.atr : null;

    if (p.side === 'long') {
      if (typeof d.newStopLoss === 'number') {
        if (d.newStopLoss >= p.currentPrice) d.newStopLoss = Math.min(p.currentPrice * 0.999, p.currentPrice - 1e-6);
        if (atr && Math.abs((d.newStopLoss - (p.stopLoss ?? p.entryPrice)) / atr) > 3) {
          d.newStopLoss = (p.stopLoss ?? p.entryPrice) - Math.sign((p.stopLoss ?? p.entryPrice) - p.currentPrice) * atr; // ajuste modérément
        }
      }
      if (typeof d.newTakeProfit === 'number') {
        if (d.newTakeProfit <= p.currentPrice) d.newTakeProfit = Math.max(p.currentPrice * 1.001, p.currentPrice + 1e-6);
      }
    } else { // short
      if (typeof d.newStopLoss === 'number') {
        if (d.newStopLoss <= p.currentPrice) d.newStopLoss = Math.max(p.currentPrice * 1.001, p.currentPrice + 1e-6);
        if (atr && Math.abs((d.newStopLoss - (p.stopLoss ?? p.entryPrice)) / atr) > 3) {
          d.newStopLoss = (p.stopLoss ?? p.entryPrice) + Math.sign(p.currentPrice - (p.stopLoss ?? p.entryPrice)) * atr;
        }
      }
      if (typeof d.newTakeProfit === 'number') {
        if (d.newTakeProfit >= p.currentPrice) d.newTakeProfit = Math.min(p.currentPrice * 0.999, p.currentPrice - 1e-6);
      }
    }
  }
}

export default TradingRiskManager;
