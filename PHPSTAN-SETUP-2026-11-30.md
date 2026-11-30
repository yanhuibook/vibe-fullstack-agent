# PHPStan 接入复盘与维护说明（2026-11-30）

## 一、结论

- `D:\software\yun_cang` 已可通过 `composer stan`：`[OK] No errors`。
- 业务代码零修改；通过加载 ThinkPHP helper + 生成 baseline 处理框架型误报。
- 本记录用于以后升级/排障时参考，避免重复踩「ThinkPHP PHPStan 扩展」的坑。

## 二、必须记住的更正

| 说法 | 结论 |
|---|---|
| `thinkphp/phpstan-thinkphp` | Packagist 不存在该包；不要安装、不要 `composer show` 它 |
| `topthink/think-ide-helper` | IDE 辅助包，不是 PHPStan 扩展 |
| `phpstan/extension-installer` | 非必需；当前项目里仍有，留着无害，没有扩展时可不装 |
| Laravel 生态的 PHPStan 扩展命名规则 | 不能套到 ThinkPHP 上 |

## 三、涉及文件

| 文件 | 作用 |
|---|---|
| `composer.json` | `scripts.stan = phpstan analyse`；`require-dev` 当前含 `phpstan/phpstan` 与 `phpstan/extension-installer` |
| `phpstan.neon` | PHPStan 主配置：加载 helper、引入 baseline、level 7、扫描 `app` / `config` / `route` |
| `phpstan-baseline.neon` | 生成于 2026-11-30，包含 71 条忽略项 |

## 四、最终配置要点

```neon
includes:
    - phpstan-baseline.neon

parameters:
    bootstrapFiles:
        - vendor/topthink/framework/src/helper.php
    level: 7
    phpVersion: 80100
    paths:
        - app
        - config
        - route
```

说明：

- `bootstrapFiles` 加载 ThinkPHP 助手函数，消除 `json` / `request` / `env` / `app` not found。
- `includes` 引入 baseline，消除剩余框架动态方法 / level 7 类型误报。

## 五、执行过程与数据

| 阶段 | 命令 / 动作 | 错误数 |
|---|---|---:|
| 初始 | `composer stan` | 98 |
| 加载 helper | 在 `phpstan.neon` 加 `bootstrapFiles` 后重跑 | 71 |
| 生成 baseline | `vendor\bin\phpstan analyse --generate-baseline --no-progress` | baseline 71 条 |
| 引入 baseline | `phpstan.neon` 加 `includes` 后重跑 | 0 |

初始 98 条主要是：

- `Function json/request/env/app not found`
- `BaseQuery::leftJoin()` / `Db::execute()` 未定义
- level 7 的 `missingType.*`、`argument.type`

## 六、日常使用

```powershell
cd D:\software\yun_cang
composer stan
```

验收标准：`[OK] No errors`。

## 七、维护原则

1. 先跑 `composer stan`，不要先生成 baseline。
2. 新增错误先判断：
   - 真实业务代码问题：改代码，不进 baseline。
   - ThinkPHP 框架动态 API / facade 误报：才可加入 baseline。
3. baseline 不是垃圾桶：每次引入新忽略项应能在 review 中解释。
4. 升级 PHPStan、框架或提高 level 后，先删除旧 baseline 重跑，再决定是否需要重新生成。
5. 生成 baseline 的完整命令：

   ```powershell
   vendor\bin\phpstan analyse --generate-baseline --no-progress
   ```

   生成后确认 `phpstan.neon` 顶部有 `includes: phpstan-baseline.neon`。

## 八、可选清理（未做）

`composer.json` 目前仍保留 `phpstan/extension-installer` 和 `config.allow-plugins`。没有任何 PHPStan 扩展时它不是必需项，留着不影响运行。若要清理，需要同步删除 `require-dev` 与 `allow-plugins` 两项，并更新 lock 文件。

## 九、验收证据

最终输出：

```text
Note: Using configuration file D:\software\yun_cang\phpstan.neon.
[OK] No errors
```

## 十、生成器骨架的已知待同步项

`yun_cang` 的实际 `phpstan.neon` 已按本文配置并通过验收，但工具仓库 `src/skeleton.public.js` 中的 `phpstan.neon` 常量仍是旧版本：注释里还写着“尚未安装”和不存在的 `thinkphp/phpstan-thinkphp`。因此新项目生成时会先得到旧配置。

下一轮生成器维护应把 `src/skeleton.public.js` 的 `phpstan.neon` 常量同步为：

- 加载 `vendor/topthink/framework/src/helper.php`
- 引入 `phpstan-baseline.neon`
- 不再提 `thinkphp/phpstan-thinkphp`
- 同步 `yun_cang/phpstan-baseline.neon` 或接受新项目首跑 baseline 不一致

该项不在 S5 本次改动范围内。
