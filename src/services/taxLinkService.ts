import { CALC_ASSET_META, type CalcAsset, findTaxLinkedAssets } from '../constants/assetConstants'
import type { LinkedIncome, SimulationConstants } from '../types/simulation'
import type { Workbook } from '../types/workbook'
import { runWorkbookSimulation } from './simulationEngine'
import type { AssetStateMap } from './storageService'

// ══════════ 일반 계좌 세금 연동 ══════════
//
// 종합과세 · 건보료의 2,000만원 문턱은 사람 기준이라, 일반 계좌에 담은 종목(JEPQ · QQQ)의 배당은 합산해 판정한다.
// 종목 탭마다 파일 목록이 따로 있으므로 "이 파일과 짝이 되는 상대 탭 파일"을 골라 그 소득을 끌어온다.
//   1) 상대 탭에 같은 이름의 파일이 있으면 그 파일과 짝을 짓는다
//   2) 없으면 같은 순번(왼쪽에서 N번째)의 파일과 짝을 짓는다
//   3) 그것도 없으면 짝이 없다 — 이 파일 단독으로 판정한다
// ISA 종목은 합산 대상이 아니라 짝을 찾지 않는다 (findTaxLinkedAssets 가 빈 배열을 돌려준다).
//
// 상대 파일은 연동 없이 단독으로 돌려 소득만 뽑는다. 종소세·건보료는 계좌 밖에서 내는 돈이라
// 매수·재투자 흐름을 바꾸지 않으므로, 서로의 판정 결과가 소득에 되먹임되는 일이 없다.

/**
 * 상대 탭에서 짝이 되는 파일 찾기
 * @param workbook 기준 파일
 * @param ownWorkbooks 기준 파일이 속한 탭의 파일 목록 (순번 판정용)
 * @param partnerWorkbooks 상대 탭의 파일 목록
 * @returns 짝 파일 — 없으면 null
 */
export function findLinkedWorkbook(
    workbook: Workbook,
    ownWorkbooks: Workbook[],
    partnerWorkbooks: Workbook[],
): Workbook | null {
    // 1) 같은 이름 우선 — 파일 순서를 바꿔도 짝이 흔들리지 않는다
    const sameName = partnerWorkbooks.find((partner) => partner.name === workbook.name)
    if (sameName) return sameName

    // 2) 같은 순번
    const index = ownWorkbooks.findIndex((own) => own.id === workbook.id)
    return index >= 0 ? (partnerWorkbooks[index] ?? null) : null
}

/**
 * 기준 파일의 세금 연동 상대 소득 목록 조립
 * @param workbook 기준 파일
 * @param asset 기준 파일이 속한 종목 탭
 * @param assets 전 종목 워크북 상태
 * @param constantsByAsset 종목별 시세 상수 — 상대 파일은 상대 종목의 시세로 돌려야 한다
 */
export function buildLinkedIncomes(
    workbook: Workbook,
    asset: CalcAsset,
    assets: AssetStateMap,
    constantsByAsset: Record<CalcAsset, SimulationConstants>,
): LinkedIncome[] {
    const linked: LinkedIncome[] = []

    for (const partnerAsset of findTaxLinkedAssets(asset)) {
        // 1) 짝 파일 탐색 — 없으면 이 종목은 건너뛴다
        const partner = findLinkedWorkbook(workbook, assets[asset].workbooks, assets[partnerAsset].workbooks)
        if (partner === null) continue

        // 2) 상대 파일 단독 시뮬레이션 — 주가 변동률·물가상승률은 상대 파일 자기 가정을 쓴다
        const partnerResult = runWorkbookSimulation(
            partner.tabs,
            {
                ...constantsByAsset[partnerAsset],
                sharePriceDriftPercent: partner.sharePriceDriftPercent,
                inflationRatePercent: partner.inflationRatePercent,
            },
            partner.startYear,
            partner.endYear,
        )

        // 3) 연도별 세전 금융소득만 추린다
        const byYear: Record<number, number> = {}
        Object.values(partnerResult.byYear).forEach((summary) => {
            byYear[summary.year] = summary.financialIncome
        })

        linked.push({
            assetLabel: CALC_ASSET_META[partnerAsset].label,
            workbookName: partner.name,
            byYear,
        })
    }

    return linked
}
