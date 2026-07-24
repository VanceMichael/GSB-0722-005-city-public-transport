# transport.js Store 代码解读与风险分析

> 分析对象：[transport.js](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js)
> 关联文件：[TransferQuery.vue](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/views/TransferQuery.vue)

---

## 一、favorites 和 history 的完整生命周期

### 1. 数据从哪里来

两个状态都在 store 初始化时（Pinia `defineStore` 的 setup 函数执行时，即首次被组件 import/use 时）从 `localStorage` 读取：

```js
// transport.js 第 5-6 行
const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))
const history = ref(JSON.parse(localStorage.getItem('history') || '[]'))
```

- **favorites**：读 `localStorage['favorites']`，如果 key 不存在则取 `'[]'`，反序列化为数组。
- **history**：读 `localStorage['history']`，同理。

也就是说，它们的"初始数据源"完全来自浏览器的 localStorage；运行时新增的数据则由各业务组件调用 `addFavorite` / `addHistory` 等 action 写入。

### 2. 怎样去重

**favorites 去重逻辑**（[addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L8-L16)）：

- 去重键：**`f.id === item.id && f.type === item.type`**（id 与 type 两个字段同时相等）。
- 如果已存在，直接返回 `false`，不做任何写入。
- 如果不存在，才执行 `unshift`。
- `removeFavorite` 和 `isFavorite` 也使用完全相同的键（id + type），保证一致性。

**history 去重逻辑**（[addHistory](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L30-L40)）：

- 去重键：**`h.query === item.query && h.type === item.type`**（注意这里用的是 `query` 字段，不是 `id`）。
- 如果已存在（`findIndex > -1`），先 `splice` 删除旧条目，再 `unshift` 新条目到数组头部。
- 这意味着：同一条换乘查询再次执行时，旧记录会被"顶上去"，时间戳（`time` 字段）也随之更新为最新的一次。

> ⚠️ 两个集合使用了**不同的去重键**：favorites 用 `id+type`，history 用 `query+type`。这是有意为之（收藏按实体 id 去重，历史按查询字符串去重），但也意味着调用方必须清楚 item 里需要带哪些字段。

### 3. 怎样排序

两者都使用 `unshift` 插入到数组头部，因此数组顺序就是**按插入/访问时间倒序排列**（最新的在前）。

- favorites：新收藏排在最前面；旧收藏相对顺序不变。重复收藏（同 id+type）被拒绝，不会刷新顺序。
- history：新查询排在最前面；重复查询会先移除旧位置、再插入到头部，实现"最近访问置顶"。

代码中没有任何显式排序（如 `sort`），顺序完全由插入/删除操作维持。

### 4. 最多留多少条

| 集合 | 容量上限 | 代码位置 |
|------|---------|---------|
| **history** | **硬上限 20 条** | [第 36-38 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L36-L38)：`if (history.value.length > 20) { history.value = history.value.slice(0, 20) }` |
| **favorites** | **没有上限** | `addFavorite` 中没有任何长度检查，可以无限增长 |

history 的裁剪发生在 `unshift` 之后、写 localStorage 之前，先删旧项再去头，保留最新的 20 条。

### 5. 什么时候同步到 localStorage

| 操作 | localStorage 行为 | 代码行 |
|------|------------------|-------|
| 初始化 | 读取 | 5-6 |
| `addFavorite` 成功 | `setItem('favorites', ...)` | [12](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L12) |
| `removeFavorite` 成功 | `setItem('favorites', ...)` | [22](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L22) |
| `addHistory`（含去重/裁剪） | `setItem('history', ...)` | [39](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L39) |
| `clearHistory` | `removeItem('history')` | [44](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L44) |

关键特点：
- **写操作是同步的、即时的**，每次修改内存数组后立刻写 localStorage，没有 debounce、没有批量提交。
- `addFavorite` 在已经存在时返回 `false`，不写 localStorage。
- `removeFavorite` 在找不到目标时不做任何操作（不写 localStorage）。
- **所有 localStorage 操作都没有 try/catch 包裹**。

---

## 二、3 个可复现的边界风险

### 风险 1：localStorage 中损坏的 JSON 会导致 store 初始化直接崩溃

- **触发输入**：在浏览器控制台执行 `localStorage.setItem('favorites', '{bad json')` 或 `localStorage.setItem('history', 'undefined')`，然后刷新页面。
- **落在哪个函数**：store 的**模块初始化代码**，即 [transport.js 第 5-6 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L5-L6)。`JSON.parse` 在遇到非法 JSON 时会**同步抛出 SyntaxError**。
- **用户影响**：由于错误发生在 `defineStore` 的 setup 函数执行期间，Pinia store 无法完成注册。任何 `useTransportStore()` 的调用都会拿到一个损坏的 store，依赖该 store 的组件（如 TransferQuery、以及任何收藏/历史相关页面）渲染报错，**整个应用在加载阶段就白屏/崩溃**，用户连重置按钮都点不到。这是"坏数据 → 永久无法打开"的恶性故障。
- **为什么容易出现**：localStorage 可被用户手动清空、被浏览器扩展篡改、被旧版本代码写入不兼容格式，一旦出现脏数据就没有任何降级路径。

### 风险 2：localStorage 写入未做异常捕获，隐私模式或配额耗尽时抛未捕获异常

- **触发输入**：
  - (a) 用户在 **Safari 隐私浏览模式**下使用应用，Safari 隐私模式下 `localStorage.setItem` 会抛 `QuotaExceededError`；
  - (b) 用户收藏了大量线路/站点（favorites 无上限，见风险 3），导致 localStorage 被写满（浏览器一般给 5MB 左右）。
- **落在哪个函数**：
  - [addFavorite 第 12 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L12) `localStorage.setItem('favorites', ...)`
  - [removeFavorite 第 22 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L22) `localStorage.setItem('favorites', ...)`
  - [addHistory 第 39 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L39) `localStorage.setItem('history', ...)`
- **用户影响**：
  - **内存状态与持久化状态不一致**。以 `addFavorite` 为例：`unshift(item)` 已成功修改了 `favorites.value`（第 11 行），但第 12 行抛出异常后函数中断、不会走到 `return true`。调用方（如收藏按钮的点击事件）会收到一个未捕获的 Promise rejection / 异常，可能触发全局错误提示；当前页面看收藏"似乎加进去了"，但刷新页面后就消失——用户无法理解为什么"我明明点了收藏，下次打开就没了"。
  - `removeFavorite` 的情况更隐蔽：内存中条目已被 splice 删除，但 localStorage 没更新，用户刷新页面后被删除的收藏又"复活"了。
  - `addHistory` 同理：内存中已加入最新记录并裁剪到 20 条，但持久化失败，刷新后丢失。

### 风险 3：favorites 没有容量上限，可无限增长导致性能劣化与配额爆炸

- **触发输入**：用户长期使用"收藏"功能，或者任何代码路径在循环/批量操作中调用 `addFavorite`（比如未来接入"批量导入收藏"）。因为 [addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L8-L16) 没有类似 history 第 36-38 行那样的长度检查，数组长度只增不减（除非用户手动 `removeFavorite`）。
- **落在哪个函数**：[addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/store/transport.js#L8-L16)（以及间接触发风险 2 的第 12 行 setItem）。
- **用户影响**：
  - **性能问题**：每次 `addFavorite` 都是 `find` 做 O(n) 遍历；每次写 localStorage 都要 `JSON.stringify` 整个数组。当 favorites 积累到上千条时，每次收藏/取消收藏都会有明显卡顿。
  - **最终触发风险 2**：数组持续增长 → JSON 字符串越来越大 → 超过 localStorage 配额 → `setItem` 抛出 `QuotaExceededError`，进入风险 2 描述的"内存与持久化不一致"状态。
  - 而 history 已经有 20 条上限做保护，两个集合在容量策略上明显不对称，favorites 的"无限增长"属于一个设计遗漏。

---

## 三、TransferQuery.vue 如何使用 store

[TransferQuery.vue](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/views/TransferQuery.vue) 中对 store 的使用极其克制，只做了一件事：**写入换乘查询历史**。

### 具体调用点

在 [search 函数第 216-220 行](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Charmander/src/views/TransferQuery.vue#L216-L220)：

```js
store.addHistory({
  type: 'transfer',
  query: `${queryForm.value.startStation} → ${queryForm.value.endStation}`,
  time: new Date().toLocaleString()
})
```

触发时机：用户点击"查询换乘"按钮 → 模拟 1 秒异步延迟（setTimeout）→ 查询结果写入本地 `results` → 之后把本次查询记录写入 store。无论查询是否找到方案（`results.length` 是否为 0），都会写入 history。

传参结构：
- `type`: 固定字符串 `'transfer'`（用于 history 去重键的类型匹配）
- `query`: 起点 → 终点的格式化字符串（用于 history 去重键的查询匹配）
- `time`: 本地格式的当前时间字符串（仅用于展示，不参与逻辑）

### 它没有去改动 store 里的哪些状态

TransferQuery.vue **完全没有碰**以下内容：

| 状态 / 方法 | 是否使用 |
|------------|---------|
| `store.favorites`（读取/监听） | ❌ 未使用 |
| `store.history`（读取/展示） | ❌ 未使用 —— 页面上没有任何历史记录列表 UI |
| `store.addFavorite` | ❌ 未使用 |
| `store.removeFavorite` | ❌ 未使用 |
| `store.isFavorite` | ❌ 未使用 —— 查询结果卡片上没有收藏按钮 |
| `store.clearHistory` | ❌ 未使用 —— 页面上没有"清空历史"按钮 |

也就是说，TransferQuery.vue 对 store 是**只写不读**：它只在查询成功（实际是 setTimeout 结束）后"推"一条历史进去，既不消费 favorites 也不消费 history，也不提供收藏/清历史等交互。所有收藏相关的能力和历史展示/清空能力都要靠其他页面来使用——如果其他页面还没实现，那这些 action 在当前页面里就是"写了但没人看"的状态。
