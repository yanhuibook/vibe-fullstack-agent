# 本地小模型（MiniCPM5-1B）评估 · 决策 D5

**日期**：2026-11-28
**问题**：1B 稠密模型（Q4_K_M ≈ 688MB，无显卡可跑）对 `vibe-fullstack-agent` + `yun_cang` 有什么实际帮助？
**结论**：**不能替代生成主链路**（输出 40K token、上下文 8K，双超）。它的真实价值有两条：
① S5 模板化之后，生成器的"需求 → spec"这一环可以降级到 **1B + 8K + 完全离线**；
② `yun_cang` 侧可以加**内网可用的本地文案/摘要能力**（数据不出内网、零调用成本）。
**状态**：决策已定，**未实施**（本轮只评估；模型文件尚未获取，见附录 A）。

---

## 一、核实到的模型事实

| 项 | 事实 | 来源 |
|---|---|---|
| 形态 | 稠密 1B Transformer，面向端侧 / 资源受限场景，号称 1B 同级 SOTA | [openbmb/MiniCPM5-1B-GGUF](https://huggingface.co/openbmb/MiniCPM5-1B-GGUF/blob/075694439cc4b49f0fdf565c7e99e72d8ef29379/README.md) |
| 体积 | Q4_K_M **657MB**（官方仓）/ **688MB**（ollama 标签，参数 1.08B） | 同上；[ollama 标签](https://ollama.com/openbmb/minicpm5:q4_K_M) |
| 官方擅长 | agentic tool use、代码生成、难题推理；带 `<think>` 混合推理，可 `enable_thinking` 开关 | 同上 |
| 上下文 | 官方 llama-cli 示例为 `-c 8192`（**8K 窗口**） | 同上 |
| 许可 | GGUF 镜像元数据标 `apache-2.0` —— **商用前必须核对官方 model card**，不要拿第三方微调仓的许可下结论 | [GGUF 镜像](https://huggingface.co/DhruvalLabs/MiniCPM5-1B-GGUF/raw/c7a39704c8848113bd6e1600de0103d53f797971/README.md) |
| 服务形态 | `llama-server` 直接提供 **OpenAI 兼容** `/v1/chat/completions`，无需改协议 | [OpenAI 兼容接入说明](https://raw.githubusercontent.com/ccl-123/RK3588-NPU/refs/heads/yolov8n-face/C%2B%2B/face_recognition_cap/docs/%E5%BC%80%E5%8F%91%E6%96%87%E6%A1%A3/OpenAI%E5%85%BC%E5%AE%B9%E6%8E%A5%E5%8F%A3%E6%8E%A5%E5%85%A5%E8%AF%B4%E6%98%8E.md) |

> ⚠️ 网上还有一个 `MiniCPM5-1B-Agentic-Tooluse-Nemotron-DPO` 的**第三方微调** GGUF（688MB 口径常见于此类仓）。做合规与复现判断时，只认 `openbmb/` 官方仓。

---

## 二、核心洞察：它和 S5 是同一件事的两半

[决策 D4](MCP-评估-2026-11-28.md) 测算过：当前一次全量生成要模型输出 **~40K token**（74 文件 / 140,305 字节）。S5 模板化后只剩 spec（~1.5K）+ 少量项目特有文件（~2.4K）。

把这件事和 8K 窗口放在一起看，结论就变了：

| | 现在（整文件生成） | S5 之后（spec 生成） |
|---|---|---|
| 模型输出 | 43 个文件正文 ≈ **40K token** | 一张模块 spec ≈ **1.5K token** |
| 输入体积 | `system.md` 2.8KB + `init-prompt.md` 9.3KB + `profiles/warehouse-mysql84.json` 14.7KB = **26.8KB** | 精简 system + 需求描述 + profile schema 片段 ≈ **5KB** |
| 折算 token（英文为主，3.5 字符/token） | **≈ 7.7K input**（中文口径会更高） | ≈ 1.4K input |
| 塞进 8K 窗口？ | ❌ 输入就顶满，输出无处安放；且 40K 输出无论如何超限 | ✅ 输入 1.4K + 输出 1.5K ≈ 3K，余量充足 |
| 谁能干 | 必须大模型 + 长上下文 + 联网 | **1B 有可能胜任，且完全离线** |

**所以 S5 的收益被低估了**：它不只是省 90% token，还顺带把"这个工具对模型的要求"从「大模型 + 长上下文 + 云」降到「1B + 8K + 本地」。这是本模型对本项目最实在的启发——不是"用 1B 生成项目"，而是"**模板化之后，生成器可以有一个不依赖云的档位**"。

> 口径修正：前一条消息里我按中文 1.5–2 字符/token 估过"13–18K"，偏高。`system.md` 与 `init-prompt.md` 实际以英文为主，按 3.5 字符/token 约 **7.7K**；但结论不变——**输入已经顶满 8K，输出 40K 无论怎么算都超限**。本机若加中文需求文本，只会更糟。

### 为什么这条对现在特别重要

本机两次实测（2026-11-27、2026-11-28）都**出不了网**：`registry.npmjs.org`、`repo.packagist.org`、`context7.com` 全部 TLS 握手失败，只有 DSH 自带 web 工具有通道。后果是：

- 生成器（依赖 `VIBE_BASE_URL` 调 DeepSeek）→ **完全不可用**
- S2 / P9 的 PHPStan → 装不上，闸门空着
- D4 里的远端 MCP → 连不上（**2026-12-01 更新：外网已恢复，两个 MCP 已本地安装成功；但这条"断网时生成器完全瘫痪"的历史论证仍成立——MCP 不解决生成器主链路的可用性，离线档 T0 的定位不变**）

本地 1B 是目前唯一能在这个状态下继续工作的生成路径。这不是"省钱"，是**可用性**。

---

## 三、能力边界（按本项目真实任务分）

| 任务 | 可行性 | 理由 |
|---|---|---|
| 需求文本 → profile spec JSON | **中**（配 schema 约束 + 校验器可救） | 输出短、结构固定，正好是 S5 的形态 |
| 8 类历史故障 / 运行日志归因打标 | **高** | 短文本分类，RUNBOOK 里有标准答案可对照 |
| 中文错误文案、README 段落、种子数据 | **高** | 中文是 MiniCPM 系强项 |
| 单文件小改动（加字段、加校验） | **中低** | 需要精确上下文，8K 容易挤爆 |
| **整项目生成（43 文件）** | **不能** | 40K 输出 + 长上下文，双超 |
| 长文档理解（读 100KB 归档再改代码） | **不能** | S1/S2 的会话就是这种，8K 撑不住 |
| 多步工具编排（≥3 步） | **不要** | 1B 的 agentic 能力够 1–2 步，别指望链路 |

一句话：**它适合"被校验器包围的窄任务"，不适合"自由发挥的长输出"。**
本项目恰好有现成三层护栏——`src/skeleton.js` 骨架注入、`validateGeneratedStructure` 结构校验、两套冒烟（`route-smoke` 25 项 / `s1-smoke` 15 项）——这是小模型能安全上场的前提，也是它与"直接换个模型试试"的本质区别。

---

## 四、接入方案

### 4.1 起服务（本地、离线）

```powershell
# 拿到 gguf 后（见附录 A）
llama-server -m MiniCPM5-1B-Q4_K_M.gguf --host 127.0.0.1 --port 8080 -c 8192 -t 8
# 或：ollama run openbmb/minicpm5:q4_K_M （默认 11434 端口）
```

`src/provider.js` 打的就是 OpenAI 兼容 `/chat/completions`，所以协议层零改动。

### 4.2 配置（只改 `.env`）

```ini
# 现有远端档（保持不变）
VIBE_BASE_URL=https://api.deepseek.com
VIBE_MODEL=deepseek-chat
VIBE_API_KEY=...

# 新增本地档（D5）
VIBE_LOCAL_BASE_URL=http://127.0.0.1:8080/v1
VIBE_LOCAL_MODEL=minicpm5-q4_k_m
VIBE_LOCAL_MAX_OUTPUT_TOKENS=2048
VIBE_LOCAL_TIMEOUT_MS=180000
VIBE_MODEL_MODE=auto          # auto | remote | local
```

### 4.3 需要动的代码（三处，约 40 行）

1. **`src/config.js`**：`getModelConfig()` 目前把 `VIBE_API_KEY` 当必填。本地 server 不需要 key → 增加"`baseUrl` 指向 127.0.0.1/localhost 时允许 key 为空"的判断；再新增 `getLocalModelConfig()`（读上面 4 个 `VIBE_LOCAL_*`）。
2. **`src/provider.js`**：`requestPlan()` 增加可选参数 `timeoutMs`（当前写死 `AbortSignal.timeout(90_000)`，本地 CPU 推理需要放宽到 180s）；返回体已带 `usage`，再加一个 `source: 'local' | 'remote'` 字段，便于 `usage.js` 统计。
3. **新增 `src/modelRouter.js`**：任务分级 + 回退。

```js
// src/modelRouter.js（草案，未实现）
const LOCAL_TASKS = new Set(['spec', 'triage', 'copywriting']);

export function selectModel({ task, inputChars }) {
  const mode = (process.env.VIBE_MODEL_MODE || 'auto').trim();
  if (mode === 'remote') return 'remote';
  if (mode === 'local') return 'local';
  // auto：短输入 + 窄任务才走本地；超 6K 字符一律远端（8K 窗口留余量）
  return LOCAL_TASKS.has(task) && inputChars <= 6000 ? 'local' : 'remote';
}

// 回退条件：本地输出为空 / profile 校验不过 / 超时 → 升到远端重跑一次
```

### 4.4 三档降级设计

| 档 | 模型 | 承担任务 | 触发条件 | 失败后 |
|---|---|---|---|---|
| **T0 本地** | MiniCPM5-1B Q4（离线） | spec 生成、日志归因、中文文案 | `task ∈ {spec,triage,copy}` 且输入 ≤ 6K 字符 | 升 T2 |
| **T1 小模型**（可选） | 远端便宜模型 | 单文件补丁、小改 | 单文件、输入 ≤ 20K | 升 T2 |
| **T2 主模型** | DeepSeek（现用） | 整项目生成、跨文件重构、长文档 | 默认 | 人工介入 |

**硬规则**：T0 的输出**必须**过 `validateGeneratedStructure` / profile schema 校验；不过就回退，不允许"小模型直接落盘"。

---

## 五、对 `yun_cang`（产品侧）的价值，可能比工具侧更大

库存管理系统常见要求是**内网 / 无外网部署**，而这套系统的数据（商品、库存、管理员、操作日志）本来就不该外发。一个 1B 本地模型能补的能力：

| 现状 | 加本地模型后 |
|---|---|
| `low-stock:email` 只是拼表格 | 邮件摘要与措辞本地生成，零调用成本 |
| 操作日志 `detail` 是 JSON，人看不懂 | 本地转成一句中文摘要（`operation_logs.detail` 已有 JSON 摘要，可再润一句人话） |
| 设置页字段说明、错误提示是硬编码文案 | 本地润色 / 按角色调整措辞 |

共同点：不需要"聪明"，只需要"中文通顺 + 数据不出内网 + 调用不花钱"。

---

## 六、风险与前提（都是硬条件）

| # | 风险 | 应对 |
|---|---|---|
| 1 | **8K 窗口是硬墙**，不是参数量问题 | S5 完成前不启用 T0；spec 输入严格控在 6K 字符内 |
| 2 | 许可 | 商用前核对 `openbmb/MiniCPM5-1B` 官方 model card；不要引用第三方微调仓的许可 |
| 3 | CPU 速度未知（估 15–40 tok/s） | 先跑附录 B 的基准，拿到实数再定超时与交互预期 |
| 4 | 输出质量波动 | 必须被校验器/冒烟包围；失败回退，不落盘 |
| 5 | 内存占用（约 1.5–2GB） | 与 MySQL + PHP 共存通常没问题，低配机需留意 |
| 6 | 破坏"离线可复现" | T0 只做**降级档**，不写进产品链路；生成结果仍以模板渲染为准 |
| 7 | 模型文件获取依赖网络 | 见附录 A；本机当前无法下载 |

---

## 七、实验设计（E1–E4，含判定阈值）

| # | 实验 | 方法 | 判定阈值 | 需联网 |
|---|---|---|---|---|
| **E1** | spec 生成能力 | 用 `profiles/warehouse-mysql84.json` 的 schema 当约束，让 T0 生成"模块 spec"（商品/分类/设置/日志），跑 schema 校验 | 10 次里 **≥7 次**通过，且人工只做字段级纠错 → 可用；**<5 次** → 放弃 T0 档 | 仅下载模型 |
| **E2** | 故障归因 | 拿 S1/S2 归档里的 8 类故障日志片段 → 输出标签，对照 RUNBOOK 人工结论 | **≥6/8** 命中 → 可用于"日志预分类" | 否 |
| **E3** | 中文文案 | 16 条错误文案 / 4 段 README → 人评（通顺、无技术错误） | 二选一比当前硬编码文案不差 → 可用 | 否 |
| **E4** | 边界反例（重要） | 直接让 T0 生成 `app/controller/api/Product.php` | **预期失败**；记录下来防止以后误用 | 否 |
| **E5** | 速度基准 | 附录 B 脚本，测 512 / 2048 token 输出的实际耗时 | 2048 token ≤ 3 分钟 → 可接受 | 否 |

E2–E5 只需要模型文件；E1 需要 profile 与校验器（已有）。

---

## 八、决策 D5（记录）

| 项 | 内容 |
|---|---|
| 决策 | **生成主链路仍用 DeepSeek**；新增**离线降级档 T0**：S5 完成后，"需求 → spec"可在远端/本地间切换（`VIBE_MODEL_MODE=auto`），本地用 MiniCPM5-1B Q4_K_M；spec 校验不过或超时**自动回退**远端 |
| 不做 | 不用 1B 做整文件生成、长文档理解、多步工具编排；不把本地推理写进 `yun_cang` 的生产依赖 |
| 理由 | ① 40K 输出 + 8K 窗口，双超，物理上不可能；② S5 后 spec 形态正好落在 1B 能力与窗口内；③ 本机多次断网，离线档是可用性问题不是省钱问题；④ 已有校验器使"小模型 + 强校验"可行 |
| 前置 | S5 模板化完成；GGUF 已落盘（附录 A） |
| 判定 | E1 ≥7/10 且 E5 速度可接受 → 保留 T0；否则只保留 E2/E3 的离线辅助能力 |
| 复查条件 | 出现下列任一即重估：官方上下文显著变大（≥32K）；网络稳定且 S5 完成；出现质量明显更高的同尺寸模型；`yun_cang` 有内网部署客户需求 |
| 生效范围 | 仅工具仓库 `vibe-fullstack-agent`；`yun_cang` 侧若要接，另立决策 |

---

## 附录 A：GGUF 获取路径（本机当前不可用，需先解决）

| 路径 | 步骤 | 备注 |
|---|---|---|
| A1. 修网络后直接拉 | `ollama pull openbmb/minicpm5:q4_K_M`（约 688MB） | 需要 registry 可达；本机两次实测均 TLS 失败 |
| A2. 另一台机器下载后拷贝 | 在有网的机器下载 `MiniCPM5-1B-Q4_K_M.gguf` → U 盘/内网拷到本机 | llama.cpp 只认文件，不需要联网 |
| A3. 国内镜像 | 用 HF 镜像站（如 hf-mirror）下载同名 `.gguf`，校验 sha256 | 需确认镜像未被污染；优先官方仓 |

拿到文件后先校验：`certutil -hashfile MiniCPM5-1B-Q4_K_M.gguf SHA256`，与官方仓公布的摘要对比。

---

## 附录 B：实验脚本草案（**未运行**，仅供 E2–E5 使用）

```js
// scripts/bench-local.js —— 草案，未执行过（本机还没有模型文件）
// 用途：E5 速度基准 + E2 故障归因抽样
import { loadEnv } from '../src/config.js';

loadEnv();

const baseUrl = process.env.VIBE_LOCAL_BASE_URL || 'http://127.0.0.1:8080/v1';
const model = process.env.VIBE_LOCAL_MODEL || 'minicpm5-q4_k_m';

const cases = [
  {
    name: 'E2-故障归因-缺配置文件',
    prompt: '以下报错属于哪类问题？只回一个标签。\n报错：Unable to resolve NULL driver\n候选：配置文件缺失 / 路由 / 模板 / 权限 / 其它'
  },
  {
    name: 'E5-速度-512',
    prompt: '用 200 字中文说明什么是库存预警阈值。'
  }
];

for (const c of cases) {
  const started = Date.now();
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 2048,
      messages: [{ role: 'user', content: c.prompt }]
    }),
    signal: AbortSignal.timeout(180_000)
  });
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? '';
  console.log(`[${c.name}] ${((Date.now() - started) / 1000).toFixed(1)}s | usage=${JSON.stringify(data?.usage ?? {})}`);
  console.log(`  输出：${text.trim().slice(0, 200)}`);
}
```

运行：`node scripts/bench-local.js`（**前提**：`llama-server` 已起在 8080）。

---

## 附录 C：口径说明

- token 估算统一 **字节 / 3.5**（代码与英文为主，中文注释偏多时实际更高，属保守估计）。
- 窗口对比用的是**官方示例的 `-c 8192`**；若实际可设更大上下文，结论中"输入顶满"一项需要重测——但"40K 输出超限"不受影响。
- 速度与质量的结论**必须来自附录 B 的实测**，本文的 15–40 tok/s 只是量级估计。

**关联文档**：[ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md)（S5 模板化 / 决策 D1–D5）· [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md)（D4：为什么省 token 靠模板化而非 MCP）· [HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md)（S5 要并入骨架的文件清单）· [project_steps.md](project_steps.md)（P5 骨架化任务）
