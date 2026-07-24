# `src/store/transport.js` 代码讲解

这是一个基于 Pinia 的 store（`setup` 写法），只管理两块数据：**收藏（favorites）** 和 **查询历史（history）**。下面像跟接手同事口头过一遍代码那样讲清楚。

---

## 一、favorites 和 history 从哪里来

两者都在 store 初始化时，从 `localStorage` 里读出来做初始值：

```js
const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))
const history   = ref(JSON.parse(localStorage.getItem('history')   || '[]'))
```

- `localStorage.getItem(...)` 拿不到时返回 `null`，`|| '[]'` 兜底成空数组字符串，再 `JSON.parse` 成数组。
- 所以「数据来源」= 浏览器本地存储；第一次进来没存过就是空数组。
- 运行期间：`favorites` 由 `addFavorite` / `removeFavorite` 改动；`history` 由 `addHistory` / `clearHistory` 改动。

---

## 二、怎样去重

**favorites（`addFavorite`，第 8–16 行）**
- 用 `id` + `type` **两个字段联合判断**是否已存在：
  ```js
  const exists = favorites.value.find(f => f.id === item.id && f.type === item.type)
  ```
- 已存在就直接 `return false`，不重复添加；不存在才 `unshift` 到数组头部并返回 `true`。
- 判等用的是 `===` 严格相等。

**history（`addHistory`，第 30–40 行）**
- 用 `query` + `type` 两个字段联合判断：
  ```js
  const exists = history.value.findIndex(h => h.query === item.query && h.type === item.type)
  ```
- 注意这里语义不同：**不是「重复就丢弃」，而是「先删旧的、再把新的放到最前面」**。也就是把重复项「提到最前 + 刷新为最新一条」。

---

## 三、怎样排序

两者都是**「最近的在最前」**，靠 `unshift`（插入数组头部）实现：

- `addFavorite`：新收藏 `unshift` 到最前，所以收藏列表是「后收藏的排在上面」。
- `addHistory`：命中重复先 `splice` 删除旧项，再 `unshift` 新项到最前，等价于「最近查询永远置顶，且不产生重复」。

没有额外的时间戳排序，纯粹靠插入顺序维持。

---

## 四、最多会留多少条

- **favorites：没有上限。** 只要不重复就一直往里加，能无限增长。
- **history：最多 20 条。**
  ```js
  if (history.value.length > 20) {
    history.value = history.value.slice(0, 20)
  }
  ```
  每次 `addHistory` 都在 `unshift` 之后裁剪，保留最前面（最新）的 20 条。

---

## 五、什么时候同步到 localStorage

| 函数 | 是否写 localStorage | 备注 |
|------|--------------------|------|
| `addFavorite` | ✅ 仅在**新增成功**时 `setItem('favorites', ...)` | 重复未添加时不写 |
| `removeFavorite` | ✅ 仅在**找到并删除**时 `setItem('favorites', ...)` | 没找到不写 |
| `addHistory` | ✅ 每次调用末尾都 `setItem('history', ...)` | 无条件写 |
| `clearHistory` | ✅ `localStorage.removeItem('history')` | 连同 key 一起删除 |

要点：**favorites 没有独立的 `clearFavorite` 全清方法**；而且初始读取之后，除以上函数外没有其他地方回写，多个标签页之间不会自动同步。

---

## 六、3 个能确实复现的边界风险

### 风险 1：localStorage 里是非法 JSON 时，store 初始化直接抛异常
- **触发输入**：`localStorage` 中 `favorites` 或 `history` 的值不是合法 JSON（例如被手动改成 `abc`、被其他代码写坏、或存了半截字符串）。
- **落在哪**：第 5–6 行的 `JSON.parse(...)`。`|| '[]'` 只能兜住 `null`，兜不住「非法字符串」——非空的坏字符串会进入 `JSON.parse` 并抛 `SyntaxError`。
- **用户影响**：`useTransportStore()` 初始化就报错，**整个依赖该 store 的页面（含 TransferQuery.vue）白屏或崩溃**，且用户自己无法在页面上恢复。

### 风险 2：写入的历史项没有 `type`/`query` 字段时，去重逻辑失效
- **触发输入**：调用 `addHistory({ query: 'A → B' })`（漏传 `type`），或两条历史都缺字段。
- **落在哪**：第 31 行的 `findIndex(h => h.query === item.query && h.type === item.type)`。当双方 `type` 都是 `undefined` 时 `undefined === undefined` 为真，可能误判成「同一条」把不相关的历史删掉；反过来若字段拼写/大小写不一致（`'transfer'` vs `'Transfer'`）又会判为不同，产生**看起来重复的两条记录**。
- **用户影响**：历史列表出现「莫名少一条」或「明明一样却重复」的情况，20 条上限被无意义的重复项挤占，真正有用的历史被更快挤出。

### 风险 3：localStorage 写入失败（配额满 / 隐私模式）时异常未捕获
- **触发输入**：收藏项非常多导致超出 localStorage 配额，或浏览器处于隐私/无痕模式禁止写入，此时执行任意一次 `addFavorite` / `addHistory`。
- **落在哪**：`setItem('favorites', ...)`（第 12、22 行）或 `setItem('history', ...)`（第 39 行）。`setItem` 会抛 `QuotaExceededError`，代码没有 `try/catch`。
- **用户影响**：以 `addHistory` 为例，异常发生在函数末尾——此时 `history.value` 内存里**已经 `unshift` 了新项，但没能持久化**，导致「界面显示已保存，刷新后却丢失」的不一致；异常还可能冒泡打断调用方（`search` 的 `setTimeout` 回调），使后续的成功提示不弹出。

---

## 七、TransferQuery.vue 是怎样使用这个 store 的

在 [TransferQuery.vue](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Bulbasaur/src/views/TransferQuery.vue) 里：

```js
import { useTransportStore } from '@/store/transport'
const store = useTransportStore()
```

它**只用到了一个能力**：在查询成功后写入历史。见 `search`（第 198–228 行）：

```js
store.addHistory({
  type: 'transfer',
  query: `${queryForm.value.startStation} → ${queryForm.value.endStation}`,
  time: new Date().toLocaleString()
})
```

- 时机：点击「查询换乘」→ 通过校验（起终点非空、且不相同）→ `setTimeout` 模拟 1 秒请求 → 拿到 `findTransferRoutes` 结果后，**无论是否查到方案都会写一条历史**（`addHistory` 在结果判断之前调用）。
- 传入字段：`type: 'transfer'`、`query: '起点 → 终点'`、`time`（本地时间字符串）。注意 `time` 字段 store 并不参与去重，只是随记录一起存下来。

## 八、它没有去改动 store 里的哪些状态

TransferQuery.vue **只调用了 `addHistory`**，以下 store 暴露的状态/方法它一概没碰：

- `favorites`（收藏数组）——只读都没读。
- `history`（历史数组）——只写入、**不读取也不展示**（页面没有历史记录列表）。
- `addFavorite` / `removeFavorite` / `isFavorite`——完全没用到，换乘查询页没有「收藏该方案/线路」的入口。
- `clearHistory`——没用到，本页面不提供清空历史的操作。

也就是说，这个页面对 store 是**纯写入、单向**的使用：把一次换乘查询记进历史，其余收藏相关能力和历史的读取/清理都留给别的页面去做。
