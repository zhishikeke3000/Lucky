
import React, { useMemo, useState } from "react";

const BET_TYPES = [
  { id: "innings", name: "整局总分", desc: "下注某队整局总分不会落在某区间" },
  { id: "phase", name: "阶段得分", desc: "下注指定回合阶段得分不会落在某区间" },
  { id: "batsman", name: "击球手个人得分", desc: "下注某击球手个人得分不会落在某区间" },
  { id: "bowler", name: "投球手三柱门数", desc: "下注某投球手三柱门数不会落在某区间" },
  { id: "dismissal", name: "出局方式", desc: "下注整局不会出现某种出局方式" },
  { id: "result", name: "比赛结果", desc: "下注不会以某种结果结束（主胜/客胜/平局）" },
];

const RANGE_BANK = {
  innings: [
    [180, 190],
    [200, 210],
    [250, 260],
    [300, 310],
  ],
  phase: [
    [40, 50],
    [50, 60],
    [70, 80],
    [90, 100],
  ],
  batsman: [
    [20, 30],
    [30, 40],
    [40, 50],
    [50, 60],
  ],
  bowler: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
  ],
};

const DISMISSAL_TYPES = [
  { id: "lbw", label: "LBW（腿前门）" },
  { id: "caught", label: "Caught（接杀）" },
  { id: "bowled", label: "Bowled（投杀）" },
  { id: "runout", label: "Run Out（跑杀）" },
];

const RESULT_TYPES = [
  { id: "home", label: "不会主队胜" },
  { id: "away", label: "不会客队胜" },
  { id: "tie", label: "不会平局 / Super Over" },
];

const MATCHES = [
  { id: "m1", home: "主队 Tigers", away: "客队 Kings", format: "T20", overs: 20 },
  { id: "m2", home: "主队 Falcons", away: "客队 Knights", format: "ODI", overs: 50 },
];

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-6 w-1 rounded bg-emerald-500" />
      <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
    </div>
  );
}

function Chip({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-sm border transition md:hover:shadow-sm
      ${active ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-gray-800 border-gray-200"}`}
    >
      {children}
    </button>
  );
}

function RangeSelect({ items, value, onChange, unit = "分" }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((r, idx) => {
        const key = `${r[0]}-${r[1]}`;
        const isActive = value?.key === key;
        return (
          <Chip key={idx} active={isActive} onClick={() => onChange({ key, from: r[0], to: r[1] })}>
            {r[0]}–{r[1]} {unit}
          </Chip>
        );
      })}
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>
  );
}

function Divider() { return <div className="h-px w-full bg-gray-100" />; }

export default function App() {
  const [matchId, setMatchId] = useState("m1");
  const match = useMemo(() => MATCHES.find((m) => m.id === matchId), [matchId]);

  const [betType, setBetType] = useState("innings");
  const [targetTeam, setTargetTeam] = useState("home"); // home/away
  const [phaseOvers, setPhaseOvers] = useState(10); // 用于阶段玩法
  const [selectedRange, setSelectedRange] = useState(null);
  const [selectedDismissal, setSelectedDismissal] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);

  // 投注单：{ id, label, check(resultObj), odds }
  const [betSlip, setBetSlip] = useState([]);

  // 下注金额与佣金（占位）
  const [stake, setStake] = useState(100); // 总下注金额
  const [tiers] = useState({ L1: 0.06, L2: 0.05, L3: 0.04, L4: 0.03, L5: 0.02, L6: 0.01 });

  // 模拟赛果（可编辑）
  const [sim, setSim] = useState({
    inningsHome: 278,
    inningsAway: 241,
    phase10: 72,
    batsmanA: 33,
    bowlerB: 4,
    dismissals: ["caught", "bowled"],
    result: "home", // home / away / tie
  });

  function addToSlip() {
    let label = "";
    let check = () => false;
    let defaultOdds = 1.05; // 示例赔率

    if (betType === "innings") {
      if (!selectedRange) return;
      const teamLabel = targetTeam === "home" ? match.home : match.away;
      label = `${teamLabel} 整局不会在 ${selectedRange.from}–${selectedRange.to} 分`;
      check = (r) => {
        const val = targetTeam === "home" ? r.inningsHome : r.inningsAway;
        return !(val >= selectedRange.from && val <= selectedRange.to);
      };
    }

    if (betType === "phase") {
      if (!selectedRange) return;
      label = `前 ${phaseOvers} 回合不会在 ${selectedRange.from}–${selectedRange.to} 分`;
      check = (r) => {
        const key = "phase10"; // 简化：示例仅10回合
        const val = r[key];
        return !(val >= selectedRange.from && val <= selectedRange.to);
      };
    }

    if (betType === "batsman") {
      if (!selectedRange) return;
      label = `击球手 A 不会在 ${selectedRange.from}–${selectedRange.to} 分`;
      check = (r) => !(r.batsmanA >= selectedRange.from && r.batsmanA <= selectedRange.to);
    }

    if (betType === "bowler") {
      if (!selectedRange) return;
      label = `投手 B 不会拿 ${selectedRange.from}–${selectedRange.to} 个三柱门`;
      check = (r) => !(r.bowlerB >= selectedRange.from && r.bowlerB <= selectedRange.to);
    }

    if (betType === "dismissal") {
      if (!selectedDismissal) return;
      label = `整局不会出现 ${DISMISSAL_TYPES.find((d) => d.id === selectedDismissal)?.label}`;
      check = (r) => !r.dismissals.includes(selectedDismissal);
    }

    if (betType === "result") {
      if (!selectedResult) return;
      label = `比赛结果 ${RESULT_TYPES.find((d) => d.id === selectedResult)?.label}`;
      check = (r) => r.result !== selectedResult;
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setBetSlip((s) => [...s, { id, label, check, odds: defaultOdds }]);
  }

  const allWin = betSlip.every((b) => b.check(sim));
  const combinedOdds = betSlip.reduce((acc, b) => acc * (b.odds || 1), 1);
  const potentialReturn = Number((stake * combinedOdds).toFixed(2));

  const commissionPreview = {
    L1: Number((potentialReturn * tiers.L1).toFixed(2)),
    L2: Number((potentialReturn * tiers.L2).toFixed(2)),
    L3: Number((potentialReturn * tiers.L3).toFixed(2)),
    L4: Number((potentialReturn * tiers.L4).toFixed(2)),
    L5: Number((potentialReturn * tiers.L5).toFixed(2)),
    L6: Number((potentialReturn * tiers.L6).toFixed(2)),
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 pb-24 md:pb-6 px-4 md:px-5 py-5">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 md:mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold">AC</div>
            <div>
              <h1 className="text-base md:text-xl font-semibold leading-tight">反波板球 · Anti‑Cricket</h1>
              <p className="text-xs md:text-sm text-gray-500">选择“不会发生”的结果区间，未出现即获胜</p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <select
              className="rounded-xl border border-gray-200 bg-white px-2 md:px-3 py-2 text-sm"
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
            >
              {MATCHES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.home} vs {m.away} · {m.format}
                </option>
              ))}
            </select>
            <div className="hidden md:block rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
              赛制：{match.format} · 回合：{match.overs}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <Card>
              <SectionTitle>选择玩法</SectionTitle>
              <div className="mt-3 flex flex-wrap gap-2">
                {BET_TYPES.map((t) => (
                  <Chip key={t.id} active={betType === t.id} onClick={() => setBetType(t.id)}>
                    {t.name}
                  </Chip>
                ))}
              </div>
              <p className="mt-2 text-xs md:text-sm text-gray-500">{BET_TYPES.find((x) => x.id === betType)?.desc}</p>
            </Card>

            <Card>
              <SectionTitle>设置参数</SectionTitle>
              <div className="mt-4 space-y-4">
                {betType === "innings" && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-gray-600">目标球队</span>
                      <div className="flex gap-2">
                        <Chip active={targetTeam === "home"} onClick={() => setTargetTeam("home")}>主队</Chip>
                        <Chip active={targetTeam === "away"} onClick={() => setTargetTeam("away")}>客队</Chip>
                      </div>
                    </div>
                    <RangeSelect items={RANGE_BANK.innings} value={selectedRange} onChange={setSelectedRange} />
                  </>
                )}

                {betType === "phase" && (
                  <>
                    <div className="flex flex-wrap items-center gap-2 md:gap-3">
                      <span className="text-sm text-gray-600">阶段（回合数）</span>
                      <div className="flex gap-2">
                        {[6, 10, 15, 20].map((o) => (
                          <Chip key={o} active={phaseOvers === o} onClick={() => setPhaseOvers(o)}>
                            前 {o} 回合
                          </Chip>
                        ))}
                      </div>
                    </div>
                    <RangeSelect items={RANGE_BANK.phase} value={selectedRange} onChange={setSelectedRange} />
                  </>
                )}

                {betType === "batsman" && (
                  <>
                    <div className="text-sm text-gray-600">目标：击球手 A</div>
                    <RangeSelect items={RANGE_BANK.batsman} value={selectedRange} onChange={setSelectedRange} />
                  </>
                )}

                {betType === "bowler" && (
                  <>
                    <div className="text-sm text-gray-600">目标：投手 B（三柱门数）</div>
                    <RangeSelect items={RANGE_BANK.bowler} value={selectedRange} onChange={setSelectedRange} unit="个" />
                  </>
                )}

                {betType === "dismissal" && (
                  <div className="flex flex-wrap gap-2">
                    {DISMISSAL_TYPES.map((d) => (
                      <Chip key={d.id} active={selectedDismissal === d.id} onClick={() => setSelectedDismissal(d.id)}>
                        {d.label}
                      </Chip>
                    ))}
                  </div>
                )}

                {betType === "result" && (
                  <div className="flex flex-wrap gap-2">
                    {RESULT_TYPES.map((d) => (
                      <Chip key={d.id} active={selectedResult === d.id} onClick={() => setSelectedResult(d.id)}>
                        {d.label}
                      </Chip>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <button
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-white shadow md:hover:bg-emerald-700"
                  onClick={addToSlip}
                >
                  添加到投注单
                </button>
                <p className="text-xs text-gray-500">* 反区间：只要实际结果不落入所选区间，即判定获胜</p>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <Card>
              <SectionTitle>下注示例</SectionTitle>
              <div className="mt-3 grid grid-cols-1 gap-3">
                <ExampleBox title="例 1 · 整局总分" bet="主队不会在 250–260 分" actual="主队 278 分" ok />
                <ExampleBox title="例 2 · 阶段得分（前10回合）" bet="不会在 50–60 分" actual="72 分" ok />
              </div>
            </Card>

            <Card>
              <SectionTitle>模拟赛果校验</SectionTitle>
              <p className="mt-1 text-sm text-gray-500">修改下方数值，自动校验当前投注单是否获胜</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                {[
                  ["inningsHome", "主队整局分"],
                  ["inningsAway", "客队整局分"],
                  ["phase10", "前10回合分"],
                  ["batsmanA", "击球手A分"],
                  ["bowlerB", "投手B三柱门"],
                ].map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                    <span className="text-gray-600">{label}</span>
                    <input
                      type="number"
                      value={sim[key]}
                      onChange={(e) => setSim({ ...sim, [key]: Number(e.target.value) })}
                      className="w-24 rounded border border-gray-200 bg-white px-2 py-1 text-right"
                    />
                  </div>
                ))}

                <div className="col-span-2 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="text-gray-600 text-sm">出局类型（多选）</span>
                  {DISMISSAL_TYPES.map((d) => (
                    <Chip
                      key={d.id}
                      active={sim.dismissals.includes(d.id)}
                      onClick={() => {
                        const set = new Set(sim.dismissals);
                        set.has(d.id) ? set.delete(d.id) : set.add(d.id);
                        setSim({ ...sim, dismissals: Array.from(set) });
                      }}
                    >
                      {d.label}
                    </Chip>
                  ))}
                </div>

                <div className="col-span-2 flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="text-gray-600">比赛结果</span>
                  <div className="flex gap-2">
                    {RESULT_TYPES.map((r) => (
                      <Chip key={r.id} active={sim.result === r.id} onClick={() => setSim({ ...sim, result: r.id })}>
                        {r.label.replace("不会", "实际：")}
                      </Chip>
                    ))}
                  </div>
                </div>
              </div>

              <Divider />
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ResultBadge ok={allWin} />
                  <span className="text-sm text-gray-700">当前投注单整体结果</span>
                </div>
                <button
                  onClick={() => setSim({ inningsHome: 278, inningsAway: 241, phase10: 72, batsmanA: 33, bowlerB: 4, dismissals: ["caught", "bowled"], result: "home" })}
                  className="rounded-xl border border-emerald-600 px-3 py-1.5 text-emerald-700 md:hover:bg-emerald-50"
                >
                  重置示例数值
                </button>
              </div>
            </Card>

            <Card>
              <SectionTitle>投注单（可编辑赔率）</SectionTitle>
              <p className="mt-1 text-sm text-gray-500">可编辑每个项目的 <span className="font-medium">十进制赔率</span>（占位示例）。</p>
              <div className="mt-3 space-y-2">
                {betSlip.length === 0 && (
                  <div className="rounded-xl border border-dashed border-gray-300 p-4 text-center text-sm text-gray-500">
                    暂无项目，先在左侧选择玩法并“添加到投注单”
                  </div>
                )}
                {betSlip.map((b) => (
                  <div key={b.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 text-sm">
                    <div className="flex items-center gap-2 md:flex-1">
                      <Dot />
                      <span className="text-gray-800">{b.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-500">赔率</label>
                      <input
                        type="number"
                        step="0.01"
                        value={b.odds}
                        onChange={(e) => {
                          const val = Math.max(1.01, Number(e.target.value) || 1.01);
                          setBetSlip((s) => s.map((x) => (x.id === b.id ? { ...x, odds: val } : x)));
                        }}
                        className="w-20 rounded border border-gray-200 bg-white px-2 py-1 text-right"
                      />
                      <span className={`text-xs ${b.check(sim) ? "text-emerald-700" : "text-rose-700"}`}>
                        {b.check(sim) ? "当前：满足" : "当前：不满足"}
                      </span>
                      <button
                        className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600 md:hover:bg-gray-50"
                        onClick={() => setBetSlip((s) => s.filter((x) => x.id !== b.id))}
                      >
                        移除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <SectionTitle>赔率与返佣预估</SectionTitle>
              <div className="mt-3 grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="text-gray-600">组合赔率（乘积）</span>
                  <span className="font-medium">× {combinedOdds.toFixed(3)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="text-gray-600">下注金额</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      className="w-28 rounded border border-gray-200 bg-white px-2 py-1 text-right"
                      value={stake}
                      onChange={(e) => setStake(Math.max(1, Number(e.target.value) || 1))}
                    />
                    <span className="text-gray-500">单位</span>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="text-gray-600">潜在返还（示意）</span>
                  <span className="font-semibold text-emerald-700">{potentialReturn}</span>
                </div>

                <Divider />
                <div className="rounded-xl border border-gray-200 p-3">
                  <div className="mb-2 text-sm font-medium">多级返佣（示意）</div>
                  <div className="grid grid-cols-2 gap-2 text-xs md:text-sm">
                    {Object.entries(commissionPreview).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between rounded-lg bg-gray-50 px-2 py-1">
                        <span className="text-gray-600">{k}（{(tiers[k] * 100).toFixed(0)}%）</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-500">* 上述为演示口径；真实产品应以“平台净收益 × 比例”核算。</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
      <MobileBar betCount={betSlip.length} combinedOdds={combinedOdds} stake={stake} potentialReturn={potentialReturn} allWin={allWin} />
    </div>
  );
}

function ResultBadge({ ok = false }) {
  return (
    <div className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        {ok ? (
          <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
      {ok ? "获胜" : "未获胜"}
    </div>
  );
}

function Dot() { return <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />; }

function ExampleBox({ title, bet, actual, ok }) {
  return (
    <div className="rounded-xl border border-gray-100 p-3 text-sm">
      <div className="font-medium">{title}</div>
      <div className="text-gray-700">下单：{bet}</div>
      <div className="text-gray-700">实际：{actual}</div>
      <ResultBadge ok={ok} />
    </div>
  );
}

function MobileBar({ betCount, combinedOdds, stake, potentialReturn, allWin }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 backdrop-blur px-3 py-2 shadow md:hidden">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-gray-600">投注项：<b>{betCount}</b> · 组合赔率：×{combinedOdds.toFixed(2)}</span>
            <span className="text-gray-600">潜在返还：<b className="text-emerald-700">{potentialReturn}</b>（示意）</span>
          </div>
          <div className="flex items-center gap-2">
            <ResultBadge ok={allWin} />
            <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white">提交</button>
          </div>
        </div>
      </div>
    </div>
  );
}
