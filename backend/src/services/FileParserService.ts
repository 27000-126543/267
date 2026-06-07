import * as XLSX from 'xlsx'
import fs from 'fs'
import path from 'path'
import { fromFile } from 'geotiff'
import type { TerrainData, FlowData, SedimentData, ParsedFiles } from '../types'

export class FileParserService {
  private uploadDir: string

  constructor() {
    this.uploadDir = path.join(__dirname, '../../uploads')
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true })
    }
  }

  public async parseTerrainFile(filePath: string): Promise<TerrainData> {
    console.log(`[FileParser] 解析地形文件: ${filePath}`)

    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error('地形文件不存在')
    }

    const ext = path.extname(filePath).toLowerCase()

    if (ext === '.tif' || ext === '.tiff') {
      try {
        const tiff = await fromFile(filePath)
        const image = await tiff.getImage()
        const width = image.getWidth()
        const height = image.getHeight()
        const rasters = await image.readRasters()

        const elevationData = rasters[0] as Float32Array | Uint16Array | number[]
        const elevation: number[][] = []
        let minElevation = Infinity
        let maxElevation = -Infinity

        for (let y = 0; y < height; y++) {
          const row: number[] = []
          for (let x = 0; x < width; x++) {
            const idx = y * width + x
            const val = Number(elevationData[idx]) || 0
            row.push(val)
            minElevation = Math.min(minElevation, val)
            maxElevation = Math.max(maxElevation, val)
          }
          elevation.push(row)
        }

        const resolution = 50

        console.log(`[FileParser] TIFF解析完成: ${width}x${height}, 高程范围: ${minElevation.toFixed(2)} - ${maxElevation.toFixed(2)}m`)

        return {
          width,
          height,
          resolution,
          elevation,
          minElevation: Math.round(minElevation * 100) / 100,
          maxElevation: Math.round(maxElevation * 100) / 100,
        }
      } catch (error) {
        console.error('[FileParser] TIFF文件解析失败:', error)
        throw new Error(`TIFF文件解析失败: ${error instanceof Error ? error.message : '未知错误'}`)
      }
    } else if (ext === '.asc' || ext === '.dem') {
      try {
        const content = fs.readFileSync(filePath, 'utf-8')
        const lines = content.split('\n').filter((line) => line.trim())
        let headerLines = 0
        let ncols = 0, nrows = 0, xllcorner = 0, yllcorner = 0, cellsize = 50, nodata_value = -9999

        for (let i = 0; i < Math.min(6, lines.length); i++) {
          const parts = lines[i].trim().split(/\s+/)
          if (parts.length >= 2) {
            const key = parts[0].toLowerCase()
            const val = Number(parts[1])
            if (key === 'ncols') ncols = val
            else if (key === 'nrows') nrows = val
            else if (key === 'xllcorner' || key === 'xllcenter') xllcorner = val
            else if (key === 'yllcorner' || key === 'yllcenter') yllcorner = val
            else if (key === 'cellsize') cellsize = val
            else if (key === 'nodata_value') nodata_value = val
            headerLines++
          }
        }

        const width = ncols || 100
        const height = nrows || 80
        const resolution = cellsize || 50
        const elevation: number[][] = []
        let minElevation = Infinity
        let maxElevation = -Infinity

        for (let y = 0; y < height && y + headerLines < lines.length; y++) {
          const rowVals = lines[y + headerLines].trim().split(/\s+/).map(Number)
          const row: number[] = []
          for (let x = 0; x < width; x++) {
            const val = rowVals[x] !== undefined ? rowVals[x] : 0
            const actualVal = val === nodata_value ? 0 : val
            row.push(actualVal)
            if (val !== nodata_value) {
              minElevation = Math.min(minElevation, actualVal)
              maxElevation = Math.max(maxElevation, actualVal)
            }
          }
          elevation.push(row)
        }

        if (minElevation === Infinity) minElevation = 0
        if (maxElevation === -Infinity) maxElevation = 50

        console.log(`[FileParser] ASC解析完成: ${width}x${height}, 分辨率: ${resolution}m`)
        return {
          width,
          height,
          resolution,
          elevation,
          minElevation: Math.round(minElevation * 100) / 100,
          maxElevation: Math.round(maxElevation * 100) / 100,
        }
      } catch (error) {
        console.error('[FileParser] ASC/DEM文件解析失败:', error)
        throw new Error(`地形文件解析失败: ${error instanceof Error ? error.message : '未知错误'}`)
      }
    }

    throw new Error(`不支持的地形文件格式: ${ext}`)
  }

  public async parseFlowFile(filePath: string): Promise<FlowData> {
    console.log(`[FileParser] 解析流量文件: ${filePath}`)

    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error('流量文件不存在')
    }

    const ext = path.extname(filePath).toLowerCase()
    const timestamps: string[] = []
    const discharge: number[] = []
    const waterLevel: number[] = []

    try {
      if (ext === '.xlsx' || ext === '.xls') {
        const workbook = XLSX.readFile(filePath)
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][]

        if (jsonData.length > 0) {
          const startRow = jsonData[0].some((cell) => typeof cell === 'string' && /(时间|日期|time|date)/i.test(String(cell))) ? 1 : 0

          for (let i = startRow; i < jsonData.length; i++) {
            const row = jsonData[i]
            if (row && row.length >= 2) {
              const ts = row[0] !== undefined && row[0] !== null ? String(row[0]).trim() : ''
              const dis = Number(row[1])
              const wl = row.length >= 3 ? Number(row[2]) : null

              if (ts && !isNaN(dis) && dis > 0) {
                timestamps.push(ts)
                discharge.push(dis)
                waterLevel.push(!isNaN(wl as number) ? (wl as number) : this.estimateWaterLevel(dis))
              }
            }
          }
        }
      } else if (ext === '.csv') {
        const content = fs.readFileSync(filePath, 'utf-8')
        const lines = content.split('\n').filter((line) => line.trim())
        const startLine = lines[0] && /(时间|日期|time|date)/i.test(lines[0]) ? 1 : 0

        for (let i = startLine; i < lines.length; i++) {
          const parts = lines[i].split(/[,;\t]/).map((p) => p.trim())
          if (parts.length >= 2) {
            const ts = parts[0]
            const dis = Number(parts[1])
            const wl = parts.length >= 3 ? Number(parts[2]) : null

            if (ts && !isNaN(dis) && dis > 0) {
              timestamps.push(ts)
              discharge.push(dis)
              waterLevel.push(!isNaN(wl as number) ? (wl as number) : this.estimateWaterLevel(dis))
            }
          }
        }
      }

      if (timestamps.length === 0) {
        throw new Error('流量文件中未找到有效数据')
      }

      console.log(`[FileParser] 流量文件解析完成: ${timestamps.length}条记录, 流量范围: ${Math.min(...discharge).toFixed(1)} - ${Math.max(...discharge).toFixed(1)} m³/s`)
      return { timestamps, discharge, waterLevel }
    } catch (error) {
      console.error('[FileParser] 流量文件解析失败:', error)
      throw error
    }
  }

  public async parseSedimentFile(filePath: string): Promise<SedimentData> {
    console.log(`[FileParser] 解析泥沙级配文件: ${filePath}`)

    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error('泥沙级配文件不存在')
    }

    const ext = path.extname(filePath).toLowerCase()
    const grainSize: number[] = []
    const percentage: number[] = []

    try {
      if (ext === '.csv' || ext === '.txt') {
        const content = fs.readFileSync(filePath, 'utf-8')
        const lines = content.split('\n').filter((line) => line.trim())
        const startLine = lines[0] && /(粒径|粒组|grain|size)/i.test(lines[0]) ? 1 : 0

        for (let i = startLine; i < lines.length; i++) {
          const parts = lines[i].split(/[,;\t\s]+/).filter((p) => p.trim())
          if (parts.length >= 2) {
            const gs = Number(parts[0])
            const p = Number(parts[1])

            if (!isNaN(gs) && !isNaN(p) && gs > 0 && p >= 0) {
              grainSize.push(gs)
              percentage.push(p)
            }
          }
        }
      } else if (ext === '.xlsx' || ext === '.xls') {
        const workbook = XLSX.readFile(filePath)
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][]

        if (jsonData.length > 0) {
          const startRow = jsonData[0].some((cell) => typeof cell === 'string' && /(粒径|粒组|grain|size)/i.test(String(cell))) ? 1 : 0

          for (let i = startRow; i < jsonData.length; i++) {
            const row = jsonData[i]
            if (row && row.length >= 2) {
              const gs = Number(row[0])
              const p = Number(row[1])

              if (!isNaN(gs) && !isNaN(p) && gs > 0 && p >= 0) {
                grainSize.push(gs)
                percentage.push(p)
              }
            }
          }
        }
      }

      if (grainSize.length === 0) {
        throw new Error('泥沙级配文件中未找到有效数据')
      }

      const totalPercent = percentage.reduce((a, b) => a + b, 0)
      const normalizedPercentage = percentage.map((p) => (p / totalPercent) * 100)

      const sorted = grainSize
        .map((gs, i) => ({ gs, p: normalizedPercentage[i] }))
        .sort((a, b) => a.gs - b.gs)

      const sortedGs = sorted.map((s) => s.gs)
      const sortedP = sorted.map((s) => s.p)

      const d50 = this.calculateDxx(sortedGs, sortedP, 50)
      const d90 = this.calculateDxx(sortedGs, sortedP, 90)

      console.log(`[FileParser] 泥沙级配解析完成: ${grainSize.length}组, d50=${d50.toFixed(3)}mm, d90=${d90.toFixed(3)}mm`)
      return {
        grainSize: sortedGs,
        percentage: sortedP,
        d50,
        d90,
      }
    } catch (error) {
      console.error('[FileParser] 泥沙级配文件解析失败:', error)
      throw error
    }
  }

  private estimateWaterLevel(discharge: number): number {
    const baseLevel = 10
    const factor = 0.008
    return baseLevel + Math.log10(Math.max(discharge, 1)) * factor * 10
  }

  private calculateDxx(grainSize: number[], percentage: number[], target: number): number {
    let cumulative = 0
    for (let i = 0; i < grainSize.length; i++) {
      cumulative += percentage[i]
      if (cumulative >= target) {
        return grainSize[i]
      }
    }
    return grainSize[grainSize.length - 1]
  }

  public async parseFiles(
    terrainPath?: string,
    flowPath?: string,
    sedimentPath?: string
  ): Promise<ParsedFiles> {
    const result: ParsedFiles = {}

    if (terrainPath) {
      result.terrain = await this.parseTerrainFile(terrainPath)
    }
    if (flowPath) {
      result.flow = await this.parseFlowFile(flowPath)
    }
    if (sedimentPath) {
      result.sediment = await this.parseSedimentFile(sedimentPath)
    }

    return result
  }
}

export const fileParserService = new FileParserService()
