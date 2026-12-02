import { useEffect, useRef, useState } from 'react'
import { CALC_ASSET_META, CALC_ASSET_ORDER, type CalcAsset } from '../constants/assetConstants'

interface CalcAssetTabBarProps {
    /** 지금 보고 있는 종목 탭 */
    asset: CalcAsset
    /** 탭 선택 — @param asset 이동할 종목 탭 */
    onSelect: (asset: CalcAsset) => void
}

/**
 * 계산기 종목 탭 바 — 1번 TIGER 나스닥100커버드콜(ISA) / 2번 JEPQ · 3번 QQQ(일반 계좌)
 * 세 탭은 화면 구성과 기능이 완전히 같고, 굴리는 종목과 계좌 세제만 다르다.
 * 파일·시트·이벤트도 탭마다 따로 보관되므로 탭을 옮겨도 서로의 계획이 섞이지 않는다.
 * 단, 일반 계좌 탭(JEPQ · QQQ)끼리는 종합과세·건보료 판정에 서로의 배당을 합산한다 (taxLinkService 참고).
 *
 * 그리드를 보다 스크롤을 내리면 이 바가 화면 밖으로 사라진다. 그때는 화면 왼쪽에 작은 세로 탭을 띄워
 * 맨 위로 돌아가지 않고도 종목을 바꿀 수 있게 한다.
 */
function CalcAssetTabBar(props: CalcAssetTabBarProps) {
    // ┣━━━━━━━━━━━━━━━━ States ━━━━━━━━━━━━━━━━━━━━━┫
    const [docked, setDocked] = useState<boolean>(false) // 원래 바가 화면 밖으로 나가 왼쪽 플로팅 탭을 띄운 상태

    // ┣━━━━━━━━━━━━━━━━ Refs ━━━━━━━━━━━━━━━━━━━━━━━┫
    const barRef = useRef<HTMLDivElement>(null)

    // ┣━━━━━━━━━━━━━━━━ Effects ━━━━━━━━━━━━━━━━━━━━┫
    // 1) 원래 바가 뷰포트에서 완전히 벗어났는지 감시 — 조금이라도 보이면 플로팅 탭은 숨긴다
    useEffect(() => {
        const target = barRef.current
        if (target === null) return

        const observer = new IntersectionObserver(([entry]) => setDocked(!entry.isIntersecting))
        observer.observe(target)
        return () => observer.disconnect()
    }, [])

    return (
        <>
            <div ref={barRef} className={'calc_asset_tab_bar'} role={'tablist'} aria-label={'계산기 종목 전환'}>
                {CALC_ASSET_ORDER.map((value) => {
                    // 1) 탭 표기 정보 — 번호 / 아이콘 / 종목명 / 계좌
                    const meta = CALC_ASSET_META[value]
                    const selected = value === props.asset

                    return (
                        <button
                            key={value}
                            type={'button'}
                            role={'tab'}
                            aria-selected={selected}
                            className={selected ? 'calc_asset_tab calc_asset_tab_selected' : 'calc_asset_tab'}
                            onClick={() => props.onSelect(value)}
                            title={meta.description}
                        >
                            <span className={'calc_asset_tab_order'}>{meta.order}</span>
                            <span className={'calc_asset_tab_icon'}>{meta.icon}</span>

                            {/* 2) 종목명 + 계좌 — 계좌가 곧 세금 규칙이라 이름과 같은 비중으로 붙여 둔다 */}
                            <span className={'calc_asset_tab_text'}>
                                <span className={'calc_asset_tab_label'}>{meta.shortLabel}</span>
                                <span className={'calc_asset_tab_account'}>{meta.accountLabel}</span>
                            </span>

                            <span className={'calc_asset_tab_ticker'}>{meta.ticker}</span>
                        </button>
                    )
                })}
            </div>

            {/* 3) 왼쪽 플로팅 탭 — 원래 바가 스크롤로 사라졌을 때만. 번호 + 티커만 남긴 작은 세로 목록이다 */}
            {docked && (
                <div className={'calc_asset_dock'} role={'tablist'} aria-label={'계산기 종목 전환 (고정)'}>
                    {CALC_ASSET_ORDER.map((value) => {
                        const meta = CALC_ASSET_META[value]
                        const selected = value === props.asset

                        return (
                            <button
                                key={value}
                                type={'button'}
                                role={'tab'}
                                aria-selected={selected}
                                className={
                                    selected
                                        ? 'calc_asset_dock_tab calc_asset_dock_tab_selected'
                                        : 'calc_asset_dock_tab'
                                }
                                onClick={() => props.onSelect(value)}
                                title={`${meta.order}. ${meta.label} · ${meta.accountLabel}`}
                            >
                                <span className={'calc_asset_tab_order'}>{meta.order}</span>
                                <span className={'calc_asset_dock_text'}>
                                    <span className={'calc_asset_dock_ticker'}>{meta.ticker}</span>
                                    <span className={'calc_asset_dock_account'}>{meta.accountLabel}</span>
                                </span>
                            </button>
                        )
                    })}
                </div>
            )}
        </>
    )
}

export default CalcAssetTabBar
