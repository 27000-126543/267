import { db } from '../models/Database'
import { v4 as uuidv4 } from 'uuid'
import type { Recommendation, Simulation } from '../types'

interface HistoricalSimData {
  simulationId: string
  sedimentYield: number
  predictionAccuracy: number
  gateSettings: Record<string, number>
  avgErosionRate: number
  maxChannelShift: number
}

interface ScheduleOption {
  name: string
  gateSchedule: Record<string, number>
  score: number
  expectedReduction: number
  supportingSims: string[]
}

interface SectionConfig {
  gates: string[]
  defaultFlow: number
  baselineSedimentYield: number
  typicalD50: number
}

export class RecommendationEngine {
  private sectionConfigs: Record<string, SectionConfig> = {
    '黄河-三门峡库区': {
      gates: ['泄洪洞1', '泄洪洞2', '排沙洞1', '排沙洞2'],
      defaultFlow: 1500,
      baselineSedimentYield: 1200,
      typicalD50: 0.08,
    },
    '长江-三峡库区': {
      gates: ['深孔1-5', '表孔1-8'],
      defaultFlow: 8000,
      baselineSedimentYield: 450,
      typicalD50: 0.05,
    },
    '黄河-小浪底库区': {
      gates: ['泄洪洞', '排沙洞', '发电洞'],
      defaultFlow: 2500,
      baselineSedimentYield: 900,
      typicalD50: 0.06,
    },
    '长江-荆江河段': {
      gates: ['主闸门', '副闸门'],
      defaultFlow: 5000,
      baselineSedimentYield: 350,
      typicalD50: 0.12,
    },
    '长江下游-南京至江阴段': {
      gates: ['天生港闸', '江阴闸'],
      defaultFlow: 10000,
      baselineSedimentYield: 280,
      typicalD50: 0.15,
    },
    '珠江-三角洲网河区': {
      gates: ['东江北干流闸', '西江南海闸'],
      defaultFlow: 6000,
      baselineSedimentYield: 200,
      typicalD50: 0.1,
    },
    '淮河-蚌埠段': {
      gates: ['蚌埠闸', '临淮岗闸'],
      defaultFlow: 2000,
      baselineSedimentYield: 180,
      typicalD50: 0.07,
    },
    '松花江-哈尔滨段': {
      gates: ['大顶子山闸'],
      defaultFlow: 1500,
      baselineSedimentYield: 120,
      typicalD50: 0.2,
    },
  }

  private extractHistoricalData(riverSection: string): HistoricalSimData[] {
    const completedSims = db.simulations.filter(
      (s) => s.riverSection === riverSection && s.status === 'completed'
    )

    const historicalData: HistoricalSimData[] = completedSims.map((sim) => {
      const monitorData = db.getMonitorData(sim.id)
      let avgSediment = 0
      let avgErosionRate = 0
      let maxChannelShift = 0

      if (monitorData.length > 0) {
        const sedimentSums = monitorData.map((d) =>
          d.sedimentConcentration.reduce((a, b) => a + b, 0) / d.sedimentConcentration.length
        )
        avgSediment = sedimentSums.reduce((a, b) => a + b, 0) / sedimentSums.length

        const erosionSums = monitorData.map((d) =>
          d.erosionRate.reduce((a, b) => a + Math.abs(b), 0) / d.erosionRate.length
        )
        avgErosionRate = erosionSums.reduce((a, b) => a + b, 0) / erosionSums.length

        maxChannelShift = Math.max(...monitorData.map((d) => d.channelShift))
      }

      return {
        simulationId: sim.id,
        sedimentYield: avgSediment * 100,
        predictionAccuracy: sim.predictionAccuracy || 70 + Math.random() * 20,
        gateSettings: this.extractGateSettings(sim),
        avgErosionRate,
        maxChannelShift,
      }
    })

    return historicalData
  }

  private extractGateSettings(sim: Simulation): Record<string, number> {
    const config = this.getSectionConfig(sim.riverSection)
    const settings: Record<string, number> = {}
    const parsedFiles = db.parsedFiles.get(sim.id)

    let flowFactor = 1
    if (parsedFiles?.flow && parsedFiles.flow.discharge.length > 0) {
      const avgDischarge =
        parsedFiles.flow.discharge.reduce((a: number, b: number) => a + b, 0) / parsedFiles.flow.discharge.length
      flowFactor = avgDischarge / config.defaultFlow
    }

    config.gates.forEach((gate, index) => {
      const baseFlow = config.defaultFlow / config.gates.length
      const variation = 0.7 + (index * 0.15)
      settings[gate] = Math.round(baseFlow * flowFactor * variation)
    })

    return settings
  }

  private getSectionConfig(riverSection: string): SectionConfig {
    if (this.sectionConfigs[riverSection]) {
      return this.sectionConfigs[riverSection]
    }

    const keys = Object.keys(this.sectionConfigs)
    const matchKey = keys.find((k) => riverSection.includes(k.split('-')[0]))
    if (matchKey) {
      return this.sectionConfigs[matchKey]
    }

    return {
      gates: ['主闸门', '副闸门'],
      defaultFlow: 2000,
      baselineSedimentYield: 300,
      typicalD50: 0.1,
    }
  }

  private generateCandidateSchedules(riverSection: string): Record<string, number>[] {
    const config = this.getSectionConfig(riverSection)
    const candidates: Record<string, number>[] = []

    candidates.push(this.createBalancedSchedule(config))

    candidates.push(this.createHighFlowSchedule(config))

    candidates.push(this.createSedimentReleaseSchedule(config))

    candidates.push(this.createLowFlowSchedule(config))

    for (let i = 0; i < 4; i++) {
      candidates.push(this.createHybridSchedule(config, i))
    }

    return candidates
  }

  private createBalancedSchedule(config: SectionConfig): Record<string, number> {
    const settings: Record<string, number> = {}
    config.gates.forEach((gate) => {
      settings[gate] = Math.round(config.defaultFlow / config.gates.length)
    })
    return settings
  }

  private createHighFlowSchedule(config: SectionConfig): Record<string, number> {
    const settings: Record<string, number> = {}
    config.gates.forEach((gate, index) => {
      const factor = index === 0 ? 1.4 : 0.8
      settings[gate] = Math.round((config.defaultFlow / config.gates.length) * factor)
    })
    return settings
  }

  private createSedimentReleaseSchedule(config: SectionConfig): Record<string, number> {
    const settings: Record<string, number> = {}
    config.gates.forEach((gate, index) => {
      const factor = gate.includes('排沙') || gate.includes('泄洪') ? 1.5 : 0.6
      settings[gate] = Math.round((config.defaultFlow / config.gates.length) * factor)
    })
    return settings
  }

  private createLowFlowSchedule(config: SectionConfig): Record<string, number> {
    const settings: Record<string, number> = {}
    config.gates.forEach((gate, index) => {
      const factor = index < Math.ceil(config.gates.length / 2) ? 0.5 : 1.2
      settings[gate] = Math.round((config.defaultFlow / config.gates.length) * factor)
    })
    return settings
  }

  private createHybridSchedule(config: SectionConfig, variant: number): Record<string, number> {
    const settings: Record<string, number> = {}
    config.gates.forEach((gate, index) => {
      const baseFactor = 0.6 + variant * 0.15
      const indexFactor = 1 + (index - config.gates.length / 2) * 0.1
      settings[gate] = Math.round((config.defaultFlow / config.gates.length) * baseFactor * indexFactor)
    })
    return settings
  }

  private calculateCosineSimilarity(a: Record<string, number>, b: Record<string, number>): number {
    const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]))
    if (keys.length === 0) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (const key of keys) {
      const valA = a[key] || 0
      const valB = b[key] || 0
      dotProduct += valA * valB
      normA += valA * valA
      normB += valB * valB
    }

    if (normA === 0 || normB === 0) return 0
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  private evaluateSchedule(
    schedule: Record<string, number>,
    historicalData: HistoricalSimData[],
    config: SectionConfig
  ): { score: number; expectedReduction: number; supportingSims: string[] } {
    const supportingSims: string[] = []
    let weightedSedimentYield = 0
    let weightedAccuracy = 0
    let totalWeight = 0

    for (const hist of historicalData) {
      const similarity = this.calculateCosineSimilarity(schedule, hist.gateSettings)

      if (similarity > 0.7) {
        supportingSims.push(hist.simulationId)
      }

      const weight = similarity * similarity * (hist.predictionAccuracy / 100)
      weightedSedimentYield += weight * hist.sedimentYield
      weightedAccuracy += weight * hist.predictionAccuracy
      totalWeight += weight
    }

    let expectedSedimentYield: number
    let score: number

    if (totalWeight > 0 && historicalData.length >= 2) {
      expectedSedimentYield = weightedSedimentYield / totalWeight
      const avgAccuracy = weightedAccuracy / totalWeight

      const yieldScore = Math.max(0, 1 - expectedSedimentYield / (config.baselineSedimentYield * 2)) * 60

      const accuracyScore = (avgAccuracy / 100) * 25

      const diversityScore = Math.min(15, historicalData.length * 2)

      score = yieldScore + accuracyScore + diversityScore
    } else {
      const totalFlow = Object.values(schedule).reduce((a, b) => a + b, 0)
      const sedimentReleaseEfficiency = this.estimateSedimentReleaseEfficiency(schedule, config)

      expectedSedimentYield = config.baselineSedimentYield * (1 - sedimentReleaseEfficiency * 0.5)

      const flowBalanceScore = this.calculateFlowBalanceScore(schedule) * 40
      const efficiencyScore = sedimentReleaseEfficiency * 45
      score = flowBalanceScore + efficiencyScore + 10
    }

    const baselineYield = config.baselineSedimentYield
    const expectedReduction = Math.max(
      0,
      Math.round(((baselineYield - expectedSedimentYield) / baselineYield) * 100 * 10) / 10
    )

    score = Math.min(100, Math.max(0, score))

    return {
      score: Math.round(score * 10) / 10,
      expectedReduction,
      supportingSims: supportingSims.slice(0, 5),
    }
  }

  private estimateSedimentReleaseEfficiency(
    schedule: Record<string, number>,
    config: SectionConfig
  ): number {
    const totalFlow = Object.values(schedule).reduce((a, b) => a + b, 0)
    const flowRatio = totalFlow / config.defaultFlow

    let sedimentGateRatio = 0
    let totalGateFlow = 0
    Object.entries(schedule).forEach(([name, flow]) => {
      totalGateFlow += flow
      if (name.includes('排沙') || name.includes('泄洪')) {
        sedimentGateRatio += flow
      }
    })
    sedimentGateRatio = totalGateFlow > 0 ? sedimentGateRatio / totalGateFlow : 0.5

    const flowFactor = Math.min(1.5, flowRatio)
    const gateFactor = 0.5 + sedimentGateRatio * 0.5

    return Math.min(1, flowFactor * gateFactor)
  }

  private calculateFlowBalanceScore(schedule: Record<string, number>): number {
    const flows = Object.values(schedule)
    if (flows.length === 0) return 0.5

    const avgFlow = flows.reduce((a, b) => a + b, 0) / flows.length
    if (avgFlow === 0) return 0.5

    const variance = flows.reduce((sum, f) => sum + Math.pow(f - avgFlow, 2), 0) / flows.length
    const stdDev = Math.sqrt(variance)
    const cv = stdDev / avgFlow

    return Math.max(0, 1 - cv * 2)
  }

  private calculateConfidence(
    option: { score: number; supportingSims: string[] },
    historicalDataCount: number
  ): number {
    const baseConfidence = 65

    const dataSufficiencyBonus = Math.min(15, historicalDataCount * 2)

    const supportingSimBonus = Math.min(10, option.supportingSims.length * 3)

    const scoreBonus = option.score > 85 ? 10 : option.score > 70 ? 5 : option.score > 55 ? 0 : -5

    const confidence = baseConfidence + dataSufficiencyBonus + supportingSimBonus + scoreBonus

    return Math.min(98, Math.max(50, Math.round(confidence * 10) / 10))
  }

  private generateRecommendationName(riverSection: string, rank: number): string {
    const riverName = riverSection.includes('-') ? riverSection.split('-')[0] : riverSection
    const suffixes = ['综合优化调度方案', '排沙减淤专项方案', '生态流量兼顾方案']
    return `${riverName}${suffixes[rank] || `方案${rank + 1}`}`
  }

  public generateRecommendations(riverSection: string): Recommendation[] {
    console.log(`[RecEngine] 为河段生成推荐方案: ${riverSection}`)

    const config = this.getSectionConfig(riverSection)
    const historicalData = this.extractHistoricalData(riverSection)

    console.log(
      `[RecEngine] 找到 ${historicalData.length} 条历史模拟数据, 河段配置: ${config.gates.length}个闸门, 基准输沙量: ${config.baselineSedimentYield}万吨`
    )

    const candidateSchedules = this.generateCandidateSchedules(riverSection)

    const evaluatedOptions: ScheduleOption[] = candidateSchedules.map((schedule, index) => {
      const evaluation = this.evaluateSchedule(schedule, historicalData, config)
      return {
        name: `方案${String.fromCharCode(65 + index)}`,
        gateSchedule: schedule,
        score: evaluation.score,
        expectedReduction: evaluation.expectedReduction,
        supportingSims: evaluation.supportingSims,
      }
    })

    evaluatedOptions.sort((a, b) => b.score - a.score)

    const topOptions = evaluatedOptions.slice(0, 3)

    const recommendations: Recommendation[] = topOptions.map((opt, index) => {
      const confidence = this.calculateConfidence(opt, historicalData.length)
      return {
        id: uuidv4(),
        name: this.generateRecommendationName(riverSection, index),
        riverSection,
        gateSchedule: opt.gateSchedule,
        expectedSedimentReduction: opt.expectedReduction,
        confidence,
        historicalSimulations: opt.supportingSims,
      }
    })

    console.log(
      `[RecEngine] 生成推荐完成: 最高置信度=${recommendations[0]?.confidence || 0}%, 预期减淤=${recommendations[0]?.expectedSedimentReduction || 0}%`
    )

    return recommendations
  }

  public getRecommendations(): Recommendation[] {
    const uniqueSections = Array.from(new Set(db.simulations.map((s) => s.riverSection)))
    const allRecommendations: Recommendation[] = []

    for (const section of uniqueSections) {
      const recs = this.generateRecommendations(section)
      allRecommendations.push(...recs)
    }

    allRecommendations.sort((a, b) => b.confidence - a.confidence)

    return allRecommendations.slice(0, 5)
  }

  public updateRecommendation(id: string, updates: Partial<Recommendation>): Recommendation | null {
    const index = db.recommendations.findIndex((r) => r.id === id)
    if (index === -1) return null
    db.recommendations[index] = { ...db.recommendations[index], ...updates }
    return db.recommendations[index]
  }
}

export const recommendationEngine = new RecommendationEngine()
