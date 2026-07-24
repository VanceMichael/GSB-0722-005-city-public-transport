# `src/store/transport.js` 代码走读笔记

> 面向接手同事的讲解，配套文件：[transport.js](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js) 、 [TransferQuery.vue](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue)

这个 store 是用 Pinia 的 **setup 写法**（`defineStore('transport', () => {...})`）写的，内部用两个 `ref` 维护收藏与历史，并把同步写 localStorage 的逻辑直接揉进了每个修改函数里。下面按你问的几个点拆解。

---

## 一、favorites / history 从哪里来

两个数组都是在 store 初始化时**直接从 localStorage 反序列化**来的，没有任何兜底校验：

```js
const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))
const history   = ref(JSON.parse(localStorage.getItem('history')   || '[]'))
```

位置：[transport.js#L5-L6](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L5-L6)

- `localStorage.getItem(key)` 拿到的是字符串，key 不存在时返回 `null`，此时用 `|| '[]'` 兜底成空数组。
- 反序列化后**不再做任何类型/形态校验**：是数组就用，不是数组也照样塞进 ref（见后文风险 3）。
- 运行期往数组里塞内容的只有两个入口：
  - `addFavorite(item)`：被 [LineQuery.vue#L188-L194](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/LineQuery.vue#L188-L194)、[StationQuery.vue#L221-L227](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/StationQuery.vue#L221-L227)、[Home.vue#L259-L265](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/Home.vue#L259-L265) 调用，item 形状是 `{ id, type:'line'|'station', name, detail, time }`。
  - `addHistory(item)`：被 [TransferQuery.vue#L216-L220](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L216-L220)、[LineQuery.vue#L158-L162](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/LineQuery.vue#L158-L162)、[StationQuery.vue#L179](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/StationQuery.vue#L179)、[Home.vue#L225-L238](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/Home.vue#L225-L238) 调用，item 形状是 `{ type:'line'|'station'|'transfer', query, time }`。

也就是说：**store 自己不生产数据，它只负责存取，数据形状完全由调用方约定。**

---

## 二、去重怎么做

### favorites —— 按 `(id, type)` 全等匹配

[addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L8-L16)：

```js
const exists = favorites.value.find(f => f.id === item.id && f.type === item.type)
if (!exists) {
  favorites.value.unshift(item)
  ...
  return true
}
return false
```

- 用的是严格相等 `===`，所以 `id: 1`（数字）和 `id: '1'`（字符串）**算两条**。
- 判定为重复时**直接拒绝**（不会更新原有那一条的 name/detail/time，也不会把它顶到最前面）；这是和 history 行为不同的地方。
- `removeFavorite(id, type)` 和 `isFavorite(id, type)` 用的是同一把尺子（`findIndex` / `some`）。

### history —— 按 `(query, type)` 全等匹配，且"刷新置顶"

[addHistory](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L30-L40)：

```js
const exists = history.value.findIndex(h => h.query === item.query && h.type === item.type)
if (exists > -1) {
  history.value.splice(exists, 1)   // 把旧的删掉
}
history.value.unshift(item)         // 新的插到最前面
```

- 同样是严格相等，但**比较的是展示字符串 `query`**，不是 id。
- 命中重复时不是拒绝，而是**把旧的那条删掉再把新的插到队首**，等于"刷新一下时间戳并置顶"。
- 注意：`time` 字段**不参与去重**，所以每次查询拿到的都是新的 `new Date().toLocaleString()`。

> 一个需要你知道的副作用：transfer 的 query 是 `` `${start} → ${end}` ``（见 [TransferQuery.vue#L218](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L218)），`A → B` 和 `B → A` 是两个不同字符串，会同时留在历史里。这对换乘场景通常是合理的（方向不同），但如果以后要做"同站点对去重"就得改这里。

---

## 三、排序怎么做

**整个 store 没有任何显式的 sort。** 顺序完全由"插入位置"决定：

- **favorites**：新项通过 `unshift` 插到数组头部，即**最近收藏排在最前**。已存在的项再点一次"收藏"会被拒绝，所以它们的位置永远停留在第一次被收藏时的位置，不会被刷新。
- **history**：新项 `unshift` 到头部；重复项先 `splice` 再 `unshift`，也就是"**最近使用（MRU）**"顺序。

所以这两个数组的"排序"本质上就是**数组自身的插入顺序**，没有按 `time` 字段做任何排序，也没有反向排序的能力。`time` 只是一个显示用的字符串（而且是 `toLocaleString()` 的本地化串，不要指望它能按字典序排时间）。

---

## 四、最多留多少条

| 数组 | 上限 | 在哪里裁 |
|------|------|----------|
| `favorites` | **没有上限** | 整个 [addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L8-L16) 里没有任何长度判断 |
| `history`   | **20 条** | [transport.js#L36-L38](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L36-L38)：`if (history.value.length > 20) history.value = history.value.slice(0, 20)` |

注意两个细节：

1. history 的裁剪是在 `unshift` 之后判断 `> 20` 再 `slice(0, 20)`，保留**最新的 20 条**（因为新的在头部），超出的旧记录被丢掉。
2. 初始化（lines 5–6）从 localStorage 读出来后**并不会主动裁剪**。如果 localStorage 里因为旧版本 bug 或人为写入塞了 1000 条历史，首次加载会全部留在内存里，直到下一次 `addHistory` 触发才会被 `slice` 回 20 条；而 favorites 永远不会自愈。

---

## 五、什么时候同步到 localStorage

完全是**"写穿透"（write-through）**策略，每个修改函数在改完内存之后立即同步写 localStorage：

| 触发动作 | 写 localStorage 的位置 |
|----------|------------------------|
| 新增收藏 | [transport.js#L12](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L12) `setItem('favorites', JSON.stringify(favorites.value))` |
| 取消收藏 | [transport.js#L22](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L22) 同上 |
| 新增历史 | [transport.js#L39](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L39) `setItem('history', JSON.stringify(history.value))` |
| 清空历史 | [transport.js#L44](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L44) `removeItem('history')` |

读只在**store 初始化时发生一次**（lines 5–6），之后运行期完全靠内存里的 `ref`，不再回读 localStorage。这也意味着**多个标签页之间不会自动同步**——一个标签页里改了收藏，另一个标签页要刷新才看得到。

此外 [History.vue#L217-L218](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/History.vue#L217-L218) 在删除单条历史时是**绕过 store 直接 `store.history.splice(...)` + `localStorage.setItem`** 的，破坏了封装性，改动时要记得一起改。

---

## 六、3 个确实能复现的边界风险

> 复现步骤都假设你已经在浏览器里跑着项目，打开 DevTools Console 即可。

### 风险 1：localStorage 被写坏，store 初始化直接抛错，应用白屏

- **触发输入**：在 Console 里执行
  ```js
  localStorage.setItem('favorites', '{not-json')
  location.reload()
  ```
  （对 `history` 同样有效）
- **落点函数**：[transport.js#L5-L6](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L5-L6) 的 `JSON.parse(...)`。
- **现象**：`defineStore` 的 setup 函数抛 `SyntaxError: Unexpected token ...`，Pinia 拿不到 store 实例。任何调用 `useTransportStore()` 的页面——Home、LineQuery、StationQuery、TransferQuery、Favorites、History——在 `setup` 阶段就崩，渲染区一片空白，只剩导航壳子。
- **为什么会发生**：代码里对 `JSON.parse` 没有 `try/catch`，也没有 schema 校验。只要有任何渠道（旧版本 bug、用户在 Console 里手贱、同一域名下的其它脚本、隐私模式下浏览器抛错）把坏字符串塞进去，应用就再也起不来，直到用户手动清 localStorage。

### 风险 2：favorites 没有上限，localStorage 配额被打爆后出现"内存已改、磁盘没写"的不一致

- **触发输入**：在 Console 里循环加收藏直到超过 localStorage 配额（同源一般 ~5 MB）：
  ```js
  const s = useTransportStore()
  for (let i = 0; i < 5000; i++) {
    s.addFavorite({ id: 'fav_' + i, type: 'line', name: 'x', detail: 'y', time: 't' })
  }
  ```
  或者更接近日常：另一个标签页把 localStorage 用满，再回到本站点一颗星。
- **落点函数**：[addFavorite](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L8-L16) 的第 12 行 `localStorage.setItem(...)`；同样的隐患还在 [addHistory#L39](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L39)、[removeFavorite#L22](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L22)。
- **现象**：
  1. 第 11 行 `favorites.value.unshift(item)` **已经执行**，当前内存里这条收藏确实存在，页面上星星也亮了、Favorites 列表里也能看到；
  2. 第 12 行 `setItem` 抛 `QuotaExceededError`（Safari 隐私模式下可能抛普通 `Error`），函数提前中断，走不到第 13 行 `return true`；
  3. 调用方（[LineQuery.vue#L195-L199](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/LineQuery.vue#L195-L199) / StationQuery / Home）拿到的返回值是 `undefined`（falsy），于是走到 `else` 分支弹出 **`"该线路已收藏"` / `"该站点已收藏"`** 的黄色警告——但这次其实是用户**第一次**收藏这条，提示是错的；
  4. 数据**没写进 localStorage**，用户刷新页面后这条收藏消失，属于**静默数据丢失**。
- **为什么会发生**：`addFavorite` 假设 `setItem` 永远成功；favorites 没有像 history 那样的 20 条上限，理论上可以无限增长；错误信息也没区分"真重复"和"持久化失败"。

### 风险 3：localStorage 里是"合法但不是数组"的 JSON，store 能建起来但第一次用就 TypeError

- **触发输入**：
  ```js
  localStorage.setItem('favorites', 'null')   // 或 '{}'、'"abc"'、'123'
  location.reload()
  ```
- **落点函数**：初始化在 [transport.js#L5](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L5)；真正抛错发生在第一次调用数组方法时——比如 [addFavorite#L9](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L9) 的 `.find`、[isFavorite#L27](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L27) 的 `.some`、[removeFavorite#L19](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L19) 的 `.findIndex`、[addHistory#L31-L37](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/store/transport.js#L31-L37) 的 `.findIndex/.splice/.unshift/.slice`。
- **现象**：和风险 1 不同，这次 `JSON.parse('null')` 是合法的，不报错；`|| '[]'` 兜底只在 `getItem` 返回 `null`（key 不存在）时生效，而这里拿到的是字符串 `'null'`（truthy），兜底不会触发。于是 `favorites.value` 变成 `null`。页面照常加载，但：
  - 用户点"收藏"按钮 → `favorites.value.find is not a function`，控制台 TypeError，不弹任何 toast；
  - Home/LineQuery 顶部的收藏星标通过 `store.isFavorite(...)` 计算 → `null.some is not a function`，相关组件渲染报错；
  - Favorites 页面 `v-for` 遇到 null 在 Vue 3 里被当成空（不报错但也什么都不显示），用户看到的是"你还没有任何收藏"的空态，实际上数据文件被自己写坏了。
- **为什么会发生**：初始化时反序列化的结果没做 `Array.isArray(...)` 归一化，也没有缺省字段补齐。一旦被写入非数组值，整个 store 进入"半残"状态。

---

## 七、TransferQuery.vue 是怎么用这个 store 的

[TransferQuery.vue](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue) 对 store 的使用非常克制——**只写不读、只用历史不碰收藏**。

### 真正用到的地方

- 引入与实例化：[L176](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L176) `import { useTransportStore }`，[L178](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L178) `const store = useTransportStore()`。
- **整个文件里唯一一次调用 store** 发生在 `search()` 里，查询成功/失败都写一条历史（[L216-L220](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L216-L220)）：
  ```js
  store.addHistory({
    type: 'transfer',
    query: `${queryForm.value.startStation} → ${queryForm.value.endStation}`,
    time: new Date().toLocaleString()
  })
  ```
  注意：即使 `findTransferRoutes` 返回空数组（未找到方案），这条历史照样会被写入——也就是说"无方案的换乘查询"也会占用一个历史名额。如果以后想让"无结果查询不入历史"，要改的就是这一行的位置（把它移到 `results.value.length > 0` 分支里）。

### 它**没有**改动的 store 状态

1. **完全没碰 `favorites`**：
   - 没有调用 `addFavorite` / `removeFavorite` / `isFavorite`；
   - 模板里没有任何收藏按钮（换乘方案卡片 [L76-L166](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L76-L166) 里只有标签、展开详情按钮，没有星标）；
   - 换乘方案本身不能被收藏——收藏体系目前只覆盖 `'line'` 和 `'station'` 两种 type，没有 `'transfer'`。
2. **`history` 是只写不读**：
   - 没有读取 `store.history` 渲染"最近换乘查询"之类的列表；
   - 没有调用 `clearHistory`；
   - 也没有直接改 `store.history` 数组（没有 `store.history.push/splice` 之类的越权操作），全部通过 `addHistory` 走正规入口。
3. 页面里的 `loading / hasSearched / results / expandedLines / queryForm` 全部是组件**本地 `ref`**（[L182-L190](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/TransferQuery.vue#L182-L190)），重置按钮 `reset()` 也只清本地状态，不会去动 store。

一句话总结：**TransferQuery 是 store.history 的一个只写生产者，对 favorites 完全无感，对 history 内容也完全无读无删。**

---

## 附：建议给接手同事的小清单

如果后面要动这块，建议顺手把以下几件事做了，都是改动量小、收益明确的：

1. 初始化加防御：
   ```js
   const read = (key) => {
     try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : [] }
     catch { return [] }
   }
   ```
2. 给 `favorites` 也加一个上限（或者干脆移到 IndexedDB），并把 `setItem` 包进 `try/catch`，配额打满时给用户一个明确提示而不是误报"已收藏"。
3. `addFavorite` 命中已存在项时，考虑是更新原项的 `name/detail/time` 并置顶（行为对齐 history），还是保持现状拒绝；目前两种语义各说各话，容易让调用方踩坑。
4. 让 [History.vue#L217-L218](file:///Users/vance/project/mineProject/gsb0722/source/GSB-0722-005-city-public-transport/Squirtle/src/views/History.vue#L217-L218) 改成调用 store 暴露的方法（例如新增 `removeHistoryByIndex` 或 `removeHistory(item)`），不要让 view 层直接写 localStorage。
5. `time` 字段建议存时间戳（`Date.now()`），展示时再格式化，别用 `toLocaleString()` 当持久化值，否则跨区域/跨语言设置时字符串不可排序。
