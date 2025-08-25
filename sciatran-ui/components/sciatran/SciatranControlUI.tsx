"use client";
import React, { useMemo, useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info, Download, Upload, RotateCcw, CheckCircle2, XCircle, PackageCheck, Wrench, TriangleAlert, FileArchive, Wand2, Sparkles } from "lucide-react";

const SectionTitle = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="mb-3">
    <h3 className="text-xl font-semibold leading-tight flex items-center gap-2">
      <Sparkles className="size-5" /> {title}
    </h3>
    {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
  </div>
);

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="grid md:grid-cols-2 gap-4 mb-4">{children}</div>
);

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <div className="space-y-2">
    <Label className="flex items-center gap-2">
      <span>{label}</span>
      {hint ? (
        <span className="inline-flex items-center text-muted-foreground text-xs gap-1">
          <Info className="size-3" />
          {hint}
        </span>
      ) : null}
    </Label>
    {children}
  </div>
);

const defaultState = {
  rtmMode: "int",
  rtmType: "pp_scat",
  rtmCore: "DOM",
  polarized: false,
  spectralSegments: [{ start: 400, end: 500, step: 0.05 }],
  solarFlux: "Pi",
  solarFluxFile: "",
  solarFluxDim: { wl: "nm", medium: "air", power: "W", area: "m2", interval: "nm" },
  instrumentPosition: "TOA",
  solarZeniths: "30 50 70",
  losAngles: "0 30 60",
  azimuths: "0 90",
  outputAltitudes: "0",
  levelGridKm: "0 1 2 3 4 5 6 7 8 9 10 12 15 20 30 40 50 60",
  lineAbsorberTreatment: "lbl",
  hitranPath: "",
  esftPath: "",
  lineWingCutoff: 25,
  lineAbsWindowsOn: false,
  lineAbsWindows: "",
  aerParamType: "SCIA",
  aerDBPath: "",
  aerLayersTopKm: "2 10",
  aerLayersRH: "70 70",
  aerProfileType: "exti",
  aerRefWl: 500,
  cloudsPresent: false,
  thermoState: "water",
  cloudLayers: 1,
  cloudTopKm: 3,
  cloudBottomKm: 2,
  cloudIntegralType: "TAU",
  cloudTau: 10,
  surfaceType: "lambert",
  lambertAlbedo: 0.05,
  brdfModel: "ross-li",
  ocean: { wind: 5, whitecap: true, waterLeaving: false },
  doConvolution: true,
  convForLineOnly: true,
  slitType: "gaussian",
  slitHwhm: 0.3,
  slitWingCutoff: 3,
  slitFileMap: "",
  internalWlStep: 0.001,
  advancedAccuracy: false,
  scatteringMode: "ms",
  ssMsBoundaryNm: 800,
  wfStokesIQU: false,
  wfAbsRel: "relative",
  wfGases: "O3 NO2",
  wfAerosol: "",
  wfCloud: "",
  wfOther: "temp press albedo",
  wfAltRangeKm: [0, 60] as [number, number],
  retrievalMode: "none",
  galahadInstalled: false,
  outputWlLayout: "wl_in_colm",
  outputFormat: "default",
  pathLineDB: "",
  pathEsftDB: "",
  pathAerosolDB: "",
  pathCloudDB: "",
};

type NumberInputProps = {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
};
function NumberInput({ value, onChange, min, max, step = 1, disabled }: NumberInputProps) {
  return (
    <Input
      type="number"
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
    />
  );
}

type TextListProps = { value: string; onChange: (v: string) => void; placeholder?: string };
function TextList({ value, onChange, placeholder = "以空格分隔" }: TextListProps) {
  return (
    <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  );
}

export default function SciatranControlUI() {
  const [state, setState] = useState(defaultState);
  const [testLog, setTestLog] = useState<{ name: string; ok: boolean; msg?: string }[]>([]);
  const [showTests, setShowTests] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [previewText, setPreviewText] = useState<string>("");

  const update = (patch: Partial<typeof defaultState>) => setState((s) => ({ ...s, ...patch }));

  const canWF = state.rtmMode === "wf" || state.rtmMode === "ret";
  const canRet = state.rtmMode === "ret";
  const isLBL = state.lineAbsorberTreatment === "lbl";
  const isESFT = state.lineAbsorberTreatment === "esft";
  const isOcean = state.surfaceType === "ocean";
  const isUserSlit = state.slitType === "user";

  const spectralText = useMemo(
    () =>
      state.spectralSegments
        .map((seg, i) => `#${i + 1}: ${seg.start}\u2013${seg.end} nm (\u0394=${seg.step} nm)`) 
        .join("; "),
    [state.spectralSegments]
  );

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sciatran_config_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result));
        setState((s) => ({ ...s, ...obj }));
      } catch {
        alert("导入失败：JSON 无法解析");
      }
    };
    reader.readAsText(file);
  };

  const reset = () => setState(defaultState);

  useEffect(() => {
    const errs: string[] = [];
    for (const [i, seg] of state.spectralSegments.entries()) {
      if (!(seg.end > seg.start)) errs.push(`光谱段 #${i + 1}: end 必须大于 start`);
      if (!(seg.step > 0)) errs.push(`光谱段 #${i + 1}: step 必须为正`);
    }
    if (state.cloudsPresent && !(state.cloudTopKm >= state.cloudBottomKm)) {
      errs.push("云顶高度需≥云底高度");
    }
    if (state.instrumentPosition === "within" && String(state.outputAltitudes).trim().length === 0) {
      errs.push("仪器在大气层内时需指定输出高度");
    }
    if (state.lineAbsorberTreatment === "lbl" && !(state.pathLineDB || state.hitranPath)) {
      errs.push("LBL 逐线需提供 Path to line parameter DB / HITRAN 路径");
    }
    if (state.lineAbsorberTreatment === "esft" && !(state.pathEsftDB || state.esftPath)) {
      errs.push("ESFT 需提供 Path to ESFT DB");
    }
    if (isUserSlit && String(state.slitFileMap).trim().length === 0) {
      errs.push("用户自定义狭缝需提供每段的文件映射");
    }
    setIssues(errs);
  }, [state, isUserSlit]);

  const preview = (which: "control" | "geom" | "cloud" | "aer" | "brdf" | "ret" | "out") => {
    const map = {
      control: buildControlInpFromUI,
      geom: buildControlGeomFromUI,
      cloud: buildCloudInpFromUI,
      aer: buildAerosolInpFromUI,
      brdf: buildBrdfInpFromUI,
      ret: buildRetInpFromUI,
      out: buildOutInpFromUI,
    } as const;
    const fn = map[which];
    const txt = fn(state);
    setPreviewText(txt || "(当前设置不会生成该文件)");
    setShowPreview(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Wand2 className="size-6" /> SCIATRAN 参数控制界面 · 完整优化版
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            围绕主控 control.inp 与几何/光谱/大气/地表/卷积/权重函数/检索/输出等进行编排，并可导出 ZIP。
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={reset}>
            <RotateCcw className="mr-2 size-4" /> 恢复默认
          </Button>
          <Button variant="outline" onClick={exportJson}>
            <Download className="mr-2 size-4" /> 导出 JSON
          </Button>
          <Button asChild>
            <label className="cursor-pointer">
              <Upload className="mr-2 size-4" /> 导入 JSON
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importJson(f);
                }}
              />
            </label>
          </Button>
        </div>
      </div>

      {issues.length > 0 && (
        <Alert variant="destructive" className="border-destructive/50">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>配置存在 {issues.length} 个问题</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 space-y-1 text-sm">
              {issues.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>总览</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Row>
            <Field label="RTM Mode (要计算什么)">
              <Select value={state.rtmMode} onValueChange={(v) => update({ rtmMode: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="int">int：辐亮度/斯托克斯向量</SelectItem>
                  <SelectItem value="flux">flux：通量</SelectItem>
                  <SelectItem value="spher_alb">spher_alb：球反照率/漫透射</SelectItem>
                  <SelectItem value="amf">amf：气团因子</SelectItem>
                  <SelectItem value="slant_col">slant_col：斜柱浓度</SelectItem>
                  <SelectItem value="block_amf">block_amf：分层 AMF</SelectItem>
                  <SelectItem value="vod">vod：垂直光学厚度</SelectItem>
                  <SelectItem value="wf">wf：权重函数</SelectItem>
                  <SelectItem value="raman">raman：转动拉曼</SelectItem>
                  <SelectItem value="num_pert">num_pert：数值扰动 WF</SelectItem>
                  <SelectItem value="ret">ret：反演</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="RTM Type (几何/散射模式)">
              <Select value={state.rtmType} onValueChange={(v) => update({ rtmType: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pp_scat">pp_scat：平行平面</SelectItem>
                  <SelectItem value="ps_scat">ps_scat：拟球</SelectItem>
                  <SelectItem value="spher_scat">spher_scat：球</SelectItem>
                  <SelectItem value="transmission">transmission：日/月掩星</SelectItem>
                  <SelectItem value="underwater">underwater：水下</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Row>
          <Row>
            <Field label="RTM Core (数值内核)">
              <Select value={state.rtmCore} onValueChange={(v) => update({ rtmCore: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DOM">DOM：离散坐标</SelectItem>
                  <SelectItem value="ADJ">ADJ：伴随</SelectItem>
                  <SelectItem value="CDI">CDI：差分-积分</SelectItem>
                  <SelectItem value="ASYMP">ASYMP：云层渐近近似</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="极化 (Stokes)">
              <div className="flex items-center gap-3">
                <Switch checked={state.polarized} onCheckedChange={(v) => update({ polarized: v })} />
                <span className="text-sm text-muted-foreground">向量模式</span>
              </div>
            </Field>
          </Row>
          <div className="text-sm text-muted-foreground">光谱段：{spectralText}</div>
        </CardContent>
      </Card>

      <PresetBar onApply={(patch) => update(patch)} />

      <Tabs defaultValue="spectral" className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-6 lg:grid-cols-9 gap-2">
          <TabsTrigger value="spectral">光谱</TabsTrigger>
          <TabsTrigger value="geometry">几何</TabsTrigger>
          <TabsTrigger value="gases">大气/气体</TabsTrigger>
          <TabsTrigger value="aerosol">气溶胶</TabsTrigger>
          <TabsTrigger value="cloud">云</TabsTrigger>
          <TabsTrigger value="surface">地表/BRDF</TabsTrigger>
          <TabsTrigger value="instrument">卷积/仪器</TabsTrigger>
          <TabsTrigger value="accuracy">准确度</TabsTrigger>
          <TabsTrigger value="wf">权重函数</TabsTrigger>
          <TabsTrigger value="ret">反演</TabsTrigger>
          <TabsTrigger value="output">输出</TabsTrigger>
          <TabsTrigger value="paths">路径/数据库</TabsTrigger>
        </TabsList>

        <TabsContent value="spectral">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>光谱设置</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SectionTitle title="Spectral segments" subtitle="多个 (start, end, step[nm])" />
              <div className="space-y-2">
                {state.spectralSegments.map((seg, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-3">
                      <Label>Start [nm]</Label>
                      <Input
                        type="number"
                        value={seg.start}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          update({ spectralSegments: state.spectralSegments.map((s, idx) => (idx === i ? { ...s, start: v } : s)) });
                        }}
                      />
                    </div>
                    <div className="col-span-3">
                      <Label>End [nm]</Label>
                      <Input
                        type="number"
                        value={seg.end}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          update({ spectralSegments: state.spectralSegments.map((s, idx) => (idx === i ? { ...s, end: v } : s)) });
                        }}
                      />
                    </div>
                    <div className="col-span-3">
                      <Label>Step [nm]</Label>
                      <Input
                        type="number"
                        value={seg.step}
                        step={0.001}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          update({ spectralSegments: state.spectralSegments.map((s, idx) => (idx === i ? { ...s, step: v } : s)) });
                        }}
                      />
                    </div>
                    <div className="col-span-3 flex gap-2 mt-6">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const arr = [...state.spectralSegments];
                          arr.splice(i, 1);
                          update({ spectralSegments: arr.length ? arr : [{ start: 400, end: 500, step: 0.05 }] });
                        }}
                      >
                        删除
                      </Button>
                      {i === state.spectralSegments.length - 1 && (
                        <Button size="sm" onClick={() => update({ spectralSegments: [...state.spectralSegments, { start: seg.end, end: seg.end + 50, step: seg.step }] })}>
                          新增
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <SectionTitle title="太阳辐照" />
              <Row>
                <Field label="来源">
                  <Select value={state.solarFlux} onValueChange={(v) => update({ solarFlux: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="File">文件</SelectItem>
                      <SelectItem value="Pi">Pi</SelectItem>
                      <SelectItem value="Unity">Unity</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="文件 (若选择 File)">
                  <Input value={state.solarFluxFile} onChange={(e) => update({ solarFluxFile: e.target.value })} placeholder="/path/to/solar_spectrum.dat" />
                </Field>
              </Row>
              <Row>
                <Field label="维度设置">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    <Select value={state.solarFluxDim.wl} onValueChange={(wl) => update({ solarFluxDim: { ...state.solarFluxDim, wl } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="波长" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nm">nm</SelectItem>
                        <SelectItem value="micron">micron</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={state.solarFluxDim.medium} onValueChange={(medium) => update({ solarFluxDim: { ...state.solarFluxDim, medium } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="介质" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="air">air</SelectItem>
                        <SelectItem value="vac">vac</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={state.solarFluxDim.power} onValueChange={(power) => update({ solarFluxDim: { ...state.solarFluxDim, power } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="功率" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="W">W</SelectItem>
                        <SelectItem value="phot/s">phot/s</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={state.solarFluxDim.area} onValueChange={(area) => update({ solarFluxDim: { ...state.solarFluxDim, area } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="面积" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="m2">m2</SelectItem>
                        <SelectItem value="cm2">cm2</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={state.solarFluxDim.interval} onValueChange={(interval) => update({ solarFluxDim: { ...state.solarFluxDim, interval } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="区间维度" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nm">nm</SelectItem>
                        <SelectItem value="micron">micron</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </Field>
              </Row>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="geometry">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>观测/照明几何</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="仪器位置">
                  <Select value={state.instrumentPosition} onValueChange={(v) => update({ instrumentPosition: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TOA">TOA（大气顶）</SelectItem>
                      <SelectItem value="BOA">BOA（地表）</SelectItem>
                      <SelectItem value="within">大气层内</SelectItem>
                      <SelectItem value="ocean">水下</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="输出高度 (km)">
                  <Input value={state.outputAltitudes} onChange={(e) => update({ outputAltitudes: e.target.value })} />
                </Field>
              </Row>
              <Row>
                <Field label="太阳天顶角 SZA 序列">
                  <TextList value={state.solarZeniths} onChange={(v) => update({ solarZeniths: v })} />
                </Field>
                <Field label="视线角 LOS 序列">
                  <TextList value={state.losAngles} onChange={(v) => update({ losAngles: v })} />
                </Field>
              </Row>
              <Row>
                <Field label="方位角 AZI 序列">
                  <TextList value={state.azimuths} onChange={(v) => update({ azimuths: v })} />
                </Field>
                <Field label="自定义层高网格 [km]" hint="将用于部分检索/插值">
                  <Input value={state.levelGridKm} onChange={(e) => update({ levelGridKm: e.target.value })} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("geom")}>预览 control_geom.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gases">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>气体 & 温压/线</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="线吸收处理">
                  <Select value={state.lineAbsorberTreatment} onValueChange={(v) => update({ lineAbsorberTreatment: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lbl">LBL（逐线）</SelectItem>
                      <SelectItem value="esft">ESFT（相关-k 数据库）</SelectItem>
                      <SelectItem value="none">关闭</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="线翼截断 (cm⁻¹)">
                  <NumberInput value={state.lineWingCutoff} onChange={(v: number) => update({ lineWingCutoff: v })} min={0} max={200} step={1} />
                </Field>
              </Row>
              <Row>
                <Field label="HITRAN 路径 (LBL)">
                  <Input value={state.hitranPath} onChange={(e) => update({ hitranPath: e.target.value })} disabled={!isLBL} />
                </Field>
                <Field label="ESFT 数据库路径 (ESFT)">
                  <Input value={state.esftPath} onChange={(e) => update({ esftPath: e.target.value })} disabled={!isESFT} />
                </Field>
              </Row>
              <Row>
                <Field label="仅在窗口考虑线吸收">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.lineAbsWindowsOn} onCheckedChange={(v) => update({ lineAbsWindowsOn: v })} />
                    <span className="text-sm text-muted-foreground">需配合卷积与窗口定义</span>
                  </div>
                </Field>
                <Field label="线吸收窗口 [nm]">
                  <Textarea value={state.lineAbsWindows} onChange={(e) => update({ lineAbsWindows: e.target.value })} placeholder={`示例:\n2\n300 315\n430 450`} disabled={!state.lineAbsWindowsOn} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("control")}>预览 control.inp（气体相关）</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="aerosol">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>气溶胶</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="参数化类型">
                  <Select value={state.aerParamType} onValueChange={(v) => update({ aerParamType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOWTRAN">LOWTRAN</SelectItem>
                      <SelectItem value="WMO">WMO</SelectItem>
                      <SelectItem value="OPAC">OPAC</SelectItem>
                      <SelectItem value="SCIA">SCIA（分层/成分表）</SelectItem>
                      <SelectItem value="MERRA">MERRA（情景文件）</SelectItem>
                      <SelectItem value="ST">自定义 (st)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="数据库路径">
                  <Input value={state.aerDBPath} onChange={(e) => update({ aerDBPath: e.target.value })} />
                </Field>
              </Row>
              <Row>
                <Field label="顶高序列 [km]">
                  <Input value={state.aerLayersTopKm} onChange={(e) => update({ aerLayersTopKm: e.target.value })} />
                </Field>
                <Field label="相对湿度序列 [%]">
                  <Input value={state.aerLayersRH} onChange={(e) => update({ aerLayersRH: e.target.value })} />
                </Field>
              </Row>
              <Row>
                <Field label="廓线类型">
                  <Select value={state.aerProfileType} onValueChange={(v) => update({ aerProfileType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exti">消光系数 (exti)</SelectItem>
                      <SelectItem value="part">粒子数密度 (part)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="参考波长 [nm]">
                  <NumberInput value={state.aerRefWl} onChange={(v: number) => update({ aerRefWl: v })} min={200} max={2500} step={1} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("aer")}>预览 control_aer.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cloud">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>云参数</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="开启云参与">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.cloudsPresent} onCheckedChange={(v) => update({ cloudsPresent: v })} />
                    <span className="text-sm text-muted-foreground">开启后 cloud.inp 生效</span>
                  </div>
                </Field>
                <Field label="热力学相态">
                  <Select value={state.thermoState} onValueChange={(v) => update({ thermoState: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="water">水云</SelectItem>
                      <SelectItem value="ice">冰云</SelectItem>
                      <SelectItem value="mixed">混合</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>
              <Row>
                <Field label="云层数量">
                  <NumberInput value={state.cloudLayers} onChange={(v: number) => update({ cloudLayers: v })} min={1} max={5} step={1} />
                </Field>
                <Field label="顶/底高度 [km]">
                  <div className="grid grid-cols-2 gap-2">
                    <NumberInput value={state.cloudTopKm} onChange={(v: number) => update({ cloudTopKm: v })} min={0} max={60} step={0.1} />
                    <NumberInput value={state.cloudBottomKm} onChange={(v: number) => update({ cloudBottomKm: v })} min={0} max={60} step={0.1} />
                  </div>
                </Field>
              </Row>
              <Row>
                <Field label="积分量输入类型">
                  <Select value={state.cloudIntegralType} onValueChange={(v) => update({ cloudIntegralType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TAU">TAU（500 nm 光学厚度）</SelectItem>
                      <SelectItem value="LWP">LWP（液态水路径）</SelectItem>
                      <SelectItem value="IWP">IWP（冰水路径）</SelectItem>
                      <SelectItem value="LWC_PROFILE">LWC PROFILE</SelectItem>
                      <SelectItem value="DENS_PROFILE">DENS PROFILE</SelectItem>
                      <SelectItem value="IWC_PROFILE">IWC PROFILE</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="光学厚度/路径数值">
                  <NumberInput value={state.cloudTau} onChange={(v: number) => update({ cloudTau: v })} min={0} max={200} step={0.5} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("cloud")}>预览 cloud.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="surface">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>地表反射</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="类型">
                  <Select value={state.surfaceType} onValueChange={(v) => update({ surfaceType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lambert">Lambert</SelectItem>
                      <SelectItem value="brdf">BRDF（陆地/雪/冰/植被）</SelectItem>
                      <SelectItem value="ocean">Ocean（海洋参数化）</SelectItem>
                      <SelectItem value="user">User（自定义 BRDF）</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                {state.surfaceType === "lambert" && (
                  <Field label="Lambert 反照率">
                    <Slider value={[state.lambertAlbedo]} onValueChange={([v]) => update({ lambertAlbedo: v })} min={0} max={1} step={0.01} />
                  </Field>
                )}
              </Row>

              {state.surfaceType === "brdf" && (
                <Row>
                  <Field label="BRDF 模型">
                    <Input value={state.brdfModel} onChange={(e) => update({ brdfModel: e.target.value })} placeholder="例如：Ross-Li / PROSAIL" />
                  </Field>
                  <div />
                </Row>
              )}

              {isOcean && (
                <>
                  <SectionTitle title="海洋专用" />
                  <Row>
                    <Field label="10 m 风速 [m/s]">
                      <NumberInput value={state.ocean.wind} onChange={(v: number) => update({ ocean: { ...state.ocean, wind: v } })} min={0} max={40} step={0.5} />
                    </Field>
                    <Field label="白浪 (whitecap)">
                      <div className="flex items-center gap-3">
                        <Switch checked={state.ocean.whitecap} onCheckedChange={(v) => update({ ocean: { ...state.ocean, whitecap: v } })} />
                        <span className="text-sm text-muted-foreground">开启</span>
                      </div>
                    </Field>
                  </Row>
                  <Row>
                    <Field label="水体上行辐射 (water-leaving)">
                      <div className="flex items-center gap-3">
                        <Switch checked={state.ocean.waterLeaving} onCheckedChange={(v) => update({ ocean: { ...state.ocean, waterLeaving: v } })} />
                        <span className="text-sm text-muted-foreground">开启</span>
                      </div>
                    </Field>
                    <div />
                  </Row>
                </>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("brdf")}>预览 control_brdf.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instrument">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>卷积与仪器响应</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="执行卷积">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.doConvolution} onCheckedChange={(v) => update({ doConvolution: v })} />
                    <span className="text-sm text-muted-foreground">关闭时直接输出原始光谱</span>
                  </div>
                </Field>
                <Field label="仅对线吸收卷积">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.convForLineOnly} onCheckedChange={(v) => update({ convForLineOnly: v })} />
                  </div>
                </Field>
              </Row>
              <Row>
                <Field label="狭缝类型">
                  <Select value={state.slitType} onValueChange={(v) => update({ slitType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gaussian">Gaussian</SelectItem>
                      <SelectItem value="boxcar">Boxcar</SelectItem>
                      <SelectItem value="user">User-defined</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="HWHM [nm]">
                  <NumberInput value={state.slitHwhm} onChange={(v: number) => update({ slitHwhm: v })} min={0} max={10} step={0.01} disabled={isUserSlit} />
                </Field>
              </Row>
              <Row>
                <Field label="翼截断 (×HWHM)">
                  <NumberInput value={state.slitWingCutoff} onChange={(v: number) => update({ slitWingCutoff: v })} min={0} max={20} step={0.5} disabled={isUserSlit} />
                </Field>
                <Field label="用户狭缝文件映射 (每段)">
                  <Textarea value={state.slitFileMap} onChange={(e) => update({ slitFileMap: e.target.value })} placeholder={`示例：\nauto slit_A.txt\n760.0 slit_O2A.txt`} disabled={!isUserSlit} />
                </Field>
              </Row>
              <Row>
                <Field label="内部波长步长 [nm]">
                  <NumberInput value={state.internalWlStep} onChange={(v: number) => update({ internalWlStep: v })} min={0.0001} max={1} step={0.0001} />
                </Field>
                <div />
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("control")}>预览 control.inp（仪器相关）</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accuracy">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>准确度 & 加速选项</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="高级精度控制">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.advancedAccuracy} onCheckedChange={(v) => update({ advancedAccuracy: v })} />
                    <span className="text-sm text-muted-foreground">关闭时采用默认参数</span>
                  </div>
                </Field>
                <Field label="散射模式">
                  <Select value={state.scatteringMode} onValueChange={(v) => update({ scatteringMode: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ms">MS：多次散射</SelectItem>
                      <SelectItem value="dir_ref">DIR_REF：仅直射反射</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>
              <Row>
                <Field label="SS/MS 波长分界 [nm]">
                  <NumberInput value={state.ssMsBoundaryNm} onChange={(v: number) => update({ ssMsBoundaryNm: v })} min={200} max={2500} step={1} />
                </Field>
                <div />
              </Row>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="wf">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>权重函数 (WF)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="计算 I/Q/U 的 WF">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.wfStokesIQU} onCheckedChange={(v) => update({ wfStokesIQU: v })} />
                  </div>
                </Field>
                <Field label="绝对/相对">
                  <Select value={state.wfAbsRel} onValueChange={(v) => update({ wfAbsRel: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="relative">相对</SelectItem>
                      <SelectItem value="absolute">绝对</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>
              <Row>
                <Field label="气体列表 (名称/ all / none)">
                  <Input value={state.wfGases} onChange={(e) => update({ wfGases: e.target.value })} placeholder="如：O3 NO2 或 all" />
                </Field>
                <Field label="气溶胶参数 (aer-*)">
                  <Input value={state.wfAerosol} onChange={(e) => update({ wfAerosol: e.target.value })} placeholder="如：aer-ext aer-sca ..." />
                </Field>
              </Row>
              <Row>
                <Field label="云参数 (cld-*)">
                  <Input value={state.wfCloud} onChange={(e) => update({ wfCloud: e.target.value })} placeholder="如：cld-tau_nomix cld-cth ..." />
                </Field>
                <Field label="其它 (temp/press/albedo/TH...)">
                  <Input value={state.wfOther} onChange={(e) => update({ wfOther: e.target.value })} />
                </Field>
              </Row>
              <Row>
                <Field label="WF 高度范围 [km]">
                  <div className="flex items-center gap-3">
                    <NumberInput value={state.wfAltRangeKm[0]} onChange={(v: number) => update({ wfAltRangeKm: [v, state.wfAltRangeKm[1]] })} min={-2} max={120} step={1} />
                    <span>—</span>
                    <NumberInput value={state.wfAltRangeKm[1]} onChange={(v: number) => update({ wfAltRangeKm: [state.wfAltRangeKm[0], v] })} min={-2} max={120} step={1} />
                  </div>
                </Field>
                <div />
              </Row>
              {!canWF && <p className="text-xs text-muted-foreground">提示：当前 RTM Mode 非 wf/ret，WF 设置不生效。</p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("control")}>预览 control.inp（WF 相关）</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ret">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>反演（仅 RTM Mode = ret 时）</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="反演模式">
                  <Select value={state.retrievalMode} onValueChange={(v) => update({ retrievalMode: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择反演类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">未选择</SelectItem>
                      <SelectItem value="cth">云顶高 (CTH)</SelectItem>
                      <SelectItem value="trace_gas">痕量气体剖面/总量</SelectItem>
                      <SelectItem value="albedo">地表反照率</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="GALAHAD 已安装？">
                  <div className="flex items-center gap-3">
                    <Switch checked={state.galahadInstalled} onCheckedChange={(v) => update({ galahadInstalled: v })} />
                    <span className="text-sm text-muted-foreground">部分检索模式需要</span>
                  </div>
                </Field>
              </Row>
              {!canRet && <p className="text-xs text-muted-foreground">提示：当前 RTM Mode 非 ret，反演设置不生效。</p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("ret")}>预览 control_ret.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="output">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>输出</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="多波长输出排布">
                  <Select value={state.outputWlLayout} onValueChange={(v) => update({ outputWlLayout: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wl_in_colm">wl in colm（默认）</SelectItem>
                      <SelectItem value="wl_in_line">wl in line</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="强度/斯托克斯输出格式 (Fortran)">
                  <Input value={state.outputFormat} onChange={(e) => update({ outputFormat: e.target.value })} placeholder="default 或 '(1X,F12.7,*(2X,E15.7))'" />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => preview("out")}>预览 control_out.inp</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="paths">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>路径 / 数据库</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Row>
                <Field label="Path to line parameter DB">
                  <Input value={state.pathLineDB} onChange={(e) => update({ pathLineDB: e.target.value })} />
                </Field>
                <Field label="Path to ESFT DB">
                  <Input value={state.pathEsftDB} onChange={(e) => update({ pathEsftDB: e.target.value })} />
                </Field>
              </Row>
              <Row>
                <Field label="Path to Aerosol DB">
                  <Input value={state.pathAerosolDB} onChange={(e) => update({ pathAerosolDB: e.target.value })} />
                </Field>
                <Field label="Path to Cloud DB">
                  <Input value={state.pathCloudDB} onChange={(e) => update({ pathCloudDB: e.target.value })} />
                </Field>
              </Row>
              <p className="text-xs text-muted-foreground">注：上方路径将同步用于 control.inp 中的对应字段。</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>方案 JSON 预览</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="text-xs bg-muted p-4 rounded-xl overflow-x-auto">{JSON.stringify(state, null, 2)}</pre>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>自检 / 测试</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                const results: { name: string; ok: boolean; msg?: string }[] = [];
                const add = (name: string, ok: boolean, msg?: string) => results.push({ name, ok, msg });
                try {
                  const t1 = buildControlInpFromUI(defaultState);
                  add("control.inp 关键字段", /RTM Mode/.test(t1) && /Spectral segment info/.test(t1) && /Do convolution/.test(t1), "应包含关键标题");

                  const t2 = buildControlGeomFromUI(defaultState);
                  add("control_geom.inp 角度字段", /Solar zenith angles/.test(t2) && /Viewing angles/.test(t2), "应包含 SZA/Viewing");

                  const t3 = buildOutInpFromUI(defaultState);
                  add("control_out.inp 输出布局", /wl in colm/.test(t3), "应包含 wl in colm");

                  const saveAsFn = await resolveSaveAs();
                  add("resolveSaveAs 返回函数", typeof saveAsFn === "function");

                  const JSZip = (await import("jszip")).default;
                  const zip = new JSZip();
                  zip.file("a.txt", "hello");
                  const blob = await zip.generateAsync({ type: "blob" });
                  add("JSZip 生成 Blob", typeof Blob !== "undefined" && blob instanceof Blob);
                } catch (e) {
                  const message = e instanceof Error ? e.message : String(e);
                  add("异常", false, message);
                }
                setTestLog(results);
                setShowTests(true);
              }}
            >
              运行自检
            </Button>
            <Button onClick={() => setShowTests((v) => !v)} variant="ghost">
              {showTests ? "隐藏结果" : "显示结果"}
            </Button>
          </div>
          {showTests && (
            <div className="space-y-1">
              {testLog.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  {r.ok ? <CheckCircle2 className="text-green-600 w-4 h-4" /> : <XCircle className="text-red-600 w-4 h-4" />}
                  <span className="font-medium">{r.name}</span>
                  {r.msg && <span className="text-muted-foreground">— {r.msg}</span>}
                </div>
              ))}
              {!testLog.length && <div className="text-xs text-muted-foreground">点击“运行自检”以执行内置测试。</div>}
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        注：该界面贴合操作指南常用关键字块；实际数值限制/依赖以您的 SCIATRAN 版本手册为准。
      </p>

      <ExportSciatranFAB state={state} issues={issues} onPreview={preview} />

      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>文件内容预览</DialogTitle>
          </DialogHeader>
          <pre className="text-xs bg-muted p-4 rounded-xl overflow-x-auto max-h-[60vh]">{previewText}</pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function tf(v?: boolean) {
  return v ? "t" : "f";
}
function joinLine(arr: (string | number)[], sep = ", ") {
  return arr
    .filter((x) => x !== undefined && x !== null && String(x).length > 0)
    .join(sep);
}
function lines(s: string): string[] {
  return s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}
function splitNums(s: string): number[] {
  return (s || "")
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map(Number)
    .filter((v) => Number.isFinite(v));
}

function mapRTMType(t: string) {
  const m: Record<string, string> = {
    pp_scat: "pp scat",
    ps_scat: "ps scat",
    spher_scat: "spher scat",
    transmission: "transmission",
    underwater: "underwater",
  };
  return m[t] || t;
}
function mapScatMode(m: string) {
  const mm: Record<string, string> = { ms: "ms", dir_ref: "dir ref" };
  return mm[m] || m;
}
function mapSurface(t: string) {
  const m: Record<string, string> = { lambert: "Lambertian", brdf: "BRDF", ocean: "Ocean", user: "User" };
  return m[t] || t;
}
function mapSlitType(t: string) {
  const m: Record<string, number> = { gaussian: 1, boxcar: 2, user: 3 };
  return m[t] ?? 1;
}
function mapInstrumentPosition(p: string) {
  const m: Record<string, string> = { TOA: "TOA", BOA: "BOA", within: "within atmosphere", ocean: "underwater" };
  return m[p] || p;
}

function makePusher() {
  const out: string[] = [];
  const push = (title: string, body?: string | string[]) => {
    out.push(title);
    if (Array.isArray(body)) out.push(...body);
    else if (body) out.push(body);
    out.push("");
  };
  return { out, push };
}

async function resolveSaveAs() {
  try {
    const mod = (await import("file-saver")) as { default?: (blob: Blob, name?: string) => void; saveAs?: (blob: Blob, name?: string) => void };
    const fn = mod.saveAs || mod.default;
    if (typeof fn === "function") return (blob: Blob, filename: string) => fn(blob, filename);
  } catch {}
  return (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
}

type UIState = typeof defaultState;

function buildControlInpFromUI(state: UIState) {
  const { out, push } = makePusher();
  out.push(`# Auto-generated by SCIATRAN UI — ${new Date().toISOString()}`);
  out.push("");
  if (state.rtmMode) push("RTM Mode", state.rtmMode);
  if (state.rtmType) push("RTM TYPE", mapRTMType(state.rtmType));
  if (state.rtmCore) push("RTM-CORE", state.rtmCore);
  if (state.scatteringMode) push("Scattering mode", mapScatMode(state.scatteringMode));
  if (state.scatteringMode?.includes("ms") && Number.isFinite(state.ssMsBoundaryNm))
    push("SS/MS wavelength boundary", String(state.ssMsBoundaryNm));
  push("Vector mode (polarization)", tf(state.polarized));
  if (state.instrumentPosition) push("Position of the instrument", mapInstrumentPosition(state.instrumentPosition));
  const outAlts = splitNums(state.outputAltitudes);
  if (outAlts.length) push("User-defined output altitude", joinLine(outAlts, " "));
  if (String(state.levelGridKm || "").trim().length) push("User-defined vertical grid [km]", state.levelGridKm);
  if (Array.isArray(state.spectralSegments) && state.spectralSegments.length) {
    const segs = state.spectralSegments;
    push("Spectral segment info", [`${segs.length}, nm`, ...segs.map((seg) => joinLine([2, seg.start, seg.end, seg.step]))]);
  }
  if (state.solarFlux) push("Solar irradiance source", state.solarFlux);
  if (state.solarFlux === "File" && state.solarFluxFile) push("Solar irradiance file", state.solarFluxFile);
  if (state.solarFluxDim) {
    const d = state.solarFluxDim;
    push("Solar irradiance units", `${d.wl} ${d.medium} ${d.power}/${d.area}/${d.interval}`);
  }
  if (state.lineAbsorberTreatment) push("Line absorber treatment", state.lineAbsorberTreatment);
  if (state.lineWingCutoff !== undefined) push("Line wing cut-off", String(state.lineWingCutoff));
  if (state.pathLineDB || state.hitranPath) push("Path to line parameter DB", state.pathLineDB || state.hitranPath);
  if (state.pathEsftDB || state.esftPath) push("Path to ESFT DB", state.pathEsftDB || state.esftPath);
  if (state.lineAbsWindowsOn) {
    push("Consider line absorption only in windows", tf(true));
    const winLines = lines(state.lineAbsWindows || "");
    if (winLines.length) {
      push("Line absorption windows", winLines);
    }
  } else {
    push("Consider line absorption only in windows", tf(false));
  }
  push("Do convolution", tf(state.doConvolution));
  if (state.doConvolution) {
    push("Convolution for line absorber only", tf(state.convForLineOnly));
    const st = mapSlitType(state.slitType || "gaussian");
    push("Slit function type", String(st));
    if (st === 1 || st === 2) {
      const nSeg = (state.spectralSegments || []).length;
      const h = Array(nSeg)
        .fill(state.slitHwhm ?? 0.2)
        .map((v: number) => String(v));
      const wc = Array(nSeg)
        .fill(state.slitWingCutoff ?? 3)
        .map((v: number) => String(v));
      push("Slit function HWHM", h);
      push("Slit function wing cut-off", wc);
    }
    if (st === 3) {
      const mapping = new Map<number, string>();
      const autoFiles: string[] = [];
      for (const L of lines(state.slitFileMap || "")) {
        const parts = L.split(/\s+/);
        if (!parts.length) continue;
        const center = parts[0].toLowerCase();
        const fname = parts.slice(1).join(" ") || "slit_user.dat";
        if (center === "auto") autoFiles.push(fname);
        const cNum = Number(center);
        if (Number.isFinite(cNum)) mapping.set(cNum, fname);
      }
      const segs = state.spectralSegments || [];
      const filenames = segs.map((seg, i: number) => {
        const center = (seg.start + seg.end) / 2;
        let fname = "";
        let best = Infinity;
        mapping.forEach((v, k) => {
          const d = Math.abs(k - center);
          if (d < best) {
            best = d;
            fname = v;
          }
        });
        if (!fname) fname = autoFiles[i] || `slit_seg${i + 1}.dat`;
        return joinLine(["auto", fname]);
      });
      push("Slit function filename", filenames);
    }
    if (Number.isFinite(state.internalWlStep)) push("Internal wavelength step", String(state.internalWlStep));
  }
  if (state.surfaceType) push("Surface reflection type", mapSurface(state.surfaceType));
  if (state.surfaceType === "lambert" && typeof state.lambertAlbedo === "number")
    push("Lambertian surface albedo", String(state.lambertAlbedo));
  if (state.aerParamType) push("Aerosol parameterization type", state.aerParamType);
  if (state.pathAerosolDB) push("Path to Aerosol DB", state.pathAerosolDB);
  push("Clouds present?", tf(state.cloudsPresent));
  if (state.pathCloudDB) push("Path to Cloud DB", state.pathCloudDB);
  if (state.outputWlLayout) push("wl in colm", tf(state.outputWlLayout === "wl_in_colm"));
  if (state.outputFormat && state.outputFormat !== "default") push("Output file format", state.outputFormat);
  return out.join("\n");
}

function buildControlGeomFromUI(state: UIState) {
  const { out, push } = makePusher();
  const sza = splitNums(state.solarZeniths);
  if (sza.length) push("Solar zenith angles", joinLine(sza, " "));
  const los = splitNums(state.losAngles);
  if (los.length) {
    push("Type of LOS definition", "va");
    push("Viewing angles", joinLine(los, " "));
  }
  const azi = splitNums(state.azimuths);
  if (azi.length) push("Azimuth angles", joinLine(azi, " "));
  return out.join("\n");
}

function buildCloudInpFromUI(state: UIState) {
  if (!state.cloudsPresent) return "";
  const { out, push } = makePusher();
  out.push("# cloud.inp generated from UI");
  out.push("");
  push("Thermodynamic state", state.thermoState || "water");
  push("Number of cloud layers", String(state.cloudLayers ?? 1));
  push("Cloud top height [km]", String(state.cloudTopKm ?? 3));
  push("Cloud bottom height [km]", String(state.cloudBottomKm ?? 2));
  push("Cloud integral type", state.cloudIntegralType || "TAU");
  if (Number.isFinite(state.cloudTau)) push("Cloud integral value", String(state.cloudTau));
  return out.join("\n");
}

function buildAerosolInpFromUI(state: UIState) {
  if (!state.aerParamType) return "";
  const { out, push } = makePusher();
  out.push("# control_aer.inp generated from UI");
  out.push("");
  push("Aerosol parameterization type", state.aerParamType);
  if (state.aerDBPath) push("Aerosol database path", state.aerDBPath);
  if (state.aerLayersTopKm) push("Aerosol layer top altitude [km]", state.aerLayersTopKm);
  if (state.aerLayersRH) push("Aerosol layer relative humidity [%]", state.aerLayersRH);
  if (Number.isFinite(state.aerRefWl)) push("Reference wavelength [nm]", String(state.aerRefWl));
  push("Aerosol profile type", state.aerProfileType || "exti");
  return out.join("\n");
}

function buildBrdfInpFromUI(state: UIState) {
  if (state.surfaceType !== "brdf") return "";
  const { out, push } = makePusher();
  out.push("# control_brdf.inp generated from UI");
  out.push("");
  push("BRDF model", state.brdfModel || "Ross-Li");
  return out.join("\n");
}

function buildRetInpFromUI(state: UIState) {
  if (state.rtmMode !== "ret" || !state.retrievalMode || state.retrievalMode === "none") return "";
  const { out, push } = makePusher();
  out.push("# control_ret.inp generated from UI");
  out.push("");
  push("Retrieval mode", state.retrievalMode);
  push("GALAHAD installed", tf(state.galahadInstalled));
  return out.join("\n");
}

function buildOutInpFromUI(state: UIState) {
  const { out, push } = makePusher();
  if (state.outputWlLayout) push("wl in colm", tf(state.outputWlLayout === "wl_in_colm"));
  if (state.outputFormat && state.outputFormat !== "default") push("Output file format", state.outputFormat);
  return out.join("\n");
}

async function exportSciatranZipFromUI(state: UIState) {
  const JSZip = (await import("jszip")).default;
  const saveAs = await resolveSaveAs();
  const zip = new JSZip();
  const files: Record<string, string> = {};
  files["control.inp"] = buildControlInpFromUI(state);
  files["control_geom.inp"] = buildControlGeomFromUI(state);
  const cloud = buildCloudInpFromUI(state);
  if (cloud) files["cloud.inp"] = cloud;
  const aer = buildAerosolInpFromUI(state);
  if (aer) files["control_aer.inp"] = aer;
  const brdf = buildBrdfInpFromUI(state);
  if (brdf) files["control_brdf.inp"] = brdf;
  const ret = buildRetInpFromUI(state);
  if (ret) files["control_ret.inp"] = ret;
  const out = buildOutInpFromUI(state);
  if (out) files["control_out.inp"] = out;
  const readme = [
    "SCIATRAN 输入文件包（由 UI 自动生成）",
    "",
    "包含：",
    "- control.inp",
    "- control_geom.inp",
    cloud ? "- cloud.inp" : undefined,
    aer ? "- control_aer.inp" : undefined,
    brdf ? "- control_brdf.inp" : undefined,
    ret ? "- control_ret.inp" : undefined,
    out ? "- control_out.inp" : undefined,
    "",
    "说明：可将这些文件放到工作目录中，按照 SCIATRAN 操作流程运行主程序。",
  ]
    .filter(Boolean)
    .join("\n");
  files["README.txt"] = readme;
  for (const [name, content] of Object.entries(files)) {
    zip.file(name, content);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, `sciatran_inputs_${new Date().toISOString().slice(0, 10)}.zip`);
}

function ExportSciatranFAB({ state, issues, onPreview }: { state: UIState; issues: string[]; onPreview: (w: "control" | "geom" | "cloud" | "aer" | "brdf" | "ret" | "out") => void }) {
  const [busy, setBusy] = useState(false);
  const severe = issues.length > 0;
  return (
    <div className="fixed bottom-4 right-4 z-40">
      <div className="bg-background/90 backdrop-blur shadow-xl rounded-2xl p-3 flex flex-col gap-2 w-[280px]">
        <div className="flex items-center gap-2">
          <FileArchive className="size-5" />
          <div className="text-sm font-medium">导出 SCIATRAN ZIP</div>
        </div>
        {severe ? (
          <p className="text-xs text-destructive flex items-center gap-1"><TriangleAlert className="w-4 h-4" /> 修复上方校验问题后再导出。</p>
        ) : (
          <p className="text-xs text-muted-foreground">将生成 control*.inp 等文件的压缩包。</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => onPreview("control")}>预览 control.inp</Button>
          <Button size="sm" disabled={busy || severe} onClick={async () => { try { setBusy(true); await exportSciatranZipFromUI(state); } finally { setBusy(false); } }}>
            <PackageCheck className="mr-2 w-4 h-4" /> {busy ? "打包中..." : "导出 ZIP"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function PresetBar({ onApply }: { onApply: (patch: Partial<UIState>) => void }) {
  const apply = (patch: Partial<UIState>) => onApply(patch);
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Wrench className="w-5 h-5"/>快速模板</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() =>
          apply({
            rtmMode: "int",
            rtmType: "pp_scat",
            rtmCore: "DOM",
            polarized: false,
            spectralSegments: [{ start: 350, end: 550, step: 0.05 }],
            doConvolution: true,
            slitType: "gaussian",
            slitHwhm: 0.3,
            convForLineOnly: true,
            instrumentPosition: "TOA",
            solarZeniths: "0 30 60",
            losAngles: "0",
            azimuths: "0 90",
            surfaceType: "lambert",
          })
        }>UV/VIS Nadir LBL</Button>
        <Button variant="outline" size="sm" onClick={() =>
          apply({
            rtmMode: "int",
            rtmType: "ps_scat",
            rtmCore: "DOM",
            polarized: true,
            spectralSegments: [{ start: 735, end: 780, step: 0.01 }],
            doConvolution: true,
            slitType: "gaussian",
            slitHwhm: 0.2,
            convForLineOnly: true,
            instrumentPosition: "TOA",
            solarZeniths: "30",
            losAngles: "0 10 20",
            azimuths: "0",
            surfaceType: "lambert",
            outputWlLayout: "wl_in_colm",
          })
        }>O₂ A-band 多角度</Button>
        <Button variant="outline" size="sm" onClick={() =>
          apply({
            rtmMode: "wf",
            polarized: true,
            wfStokesIQU: true,
            wfAbsRel: "relative",
            wfGases: "O3 NO2",
            wfAltRangeKm: [0, 60],
          })
        }>权重函数（I/Q/U）</Button>
        <Button variant="outline" size="sm" onClick={() =>
          apply({
            rtmMode: "ret",
            retrievalMode: "trace_gas",
            galahadInstalled: false,
          })
        }>检索（痕量气体）</Button>
      </CardContent>
    </Card>
  );
}

