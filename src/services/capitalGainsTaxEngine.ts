import type { CapitalGainsTaxEstimate, SimulationConstants } from '../types/simulation'

// ══════════ 해외주식 양도소득세 추정 ══════════
//
// [대상]       일반 계좌의 미국 상장 종목(JEPQ)을 팔아 생긴 매매차익. ISA 는 세율 0 으로 들어와 항상 0 원이다.
// [취득가]     평균단가 기준 — 판 주식 수만큼 그동안 쌓인 매수원가를 비례로 떼어 낸다.
// [손익 상계]  같은 해 안의 차익과 손실은 합산한다. 해를 넘겨 이월되지는 않는다.
// [공제·세율]  사람(시트)마다 연 250만원 공제 후 22%.
// [납부 시점]  이듬해 5월 한 번 — 종소세처럼 계좌 밖에서 내는 돈이라 매수·인출 계산에는 반영하지 않는다.
// [빠진 것]    환차익·매매수수료는 따로 계산하지 않는다 (원화 환산 주가 기준 차익만 본다).

/**
 * 한 사람의 한 해분 양도소득세 추정
 *
 * 1) 그 해 손익을 상계한 차익에서 기본공제를 뺀다
 * 2) 남은 과세표준이 0 이하이면 낼 세금이 없다
 * 3) 남으면 세율을 곱한다
 *
 * @param realizedGain 그 해 실현 매매차익 합계 (원) — 손실이면 음수
 * @param constants 세율·공제 정책 상수
 */
export function estimateCapitalGainsTax(realizedGain: number, constants: SimulationConstants): CapitalGainsTaxEstimate {
    const ratePercent = constants.capitalGainsRatePercent
    const deduction = constants.capitalGainsDeductionKrw

    // 1) 공제 후 과세표준 — 손실이 난 해는 0 에서 막는다
    const taxableGain = Math.max(0, realizedGain - deduction)
    const totalDue = Math.floor(taxableGain * (ratePercent / 100))

    return {
        applies: totalDue > 0,
        realizedGain,
        deduction,
        taxableGain,
        ratePercent,
        totalDue,
    }
}
