## 发现的问题

### vulnerabilities

一开始 `npm install` 有 7 个 vulnerabilities (6 high, 1 critical), 但是主要解决应用存在一些性能和架构问题, 我就忽略掉这个

### `getBookingStatus` 在声明前被调用，导致运行时崩溃

`RoomRow` 组件中 `getBookingStatus` 以 `const` 箭头函数定义在 `useMemo` 之后，但在 `useMemo` 回调内被调用。`const` 变量在声明之前无法访问，导致 `ReferenceError: Cannot access 'getBookingStatus' before initialization`，页面无法渲染。

### Sidebar 未读数只有访问 Messages 页面后才显示

`unreadCount` 初始值为 0，只有在 `/messages` 页面渲染后，`useEffect` 才通过 SWR 获取 tickets 并调用 `setUnreadCount`。用户在 `/`（Bookings）页面时，Sidebar 的未读 badge 永远不显示。

### `hoveredCell` 在全局 Context 中导致所有 RoomRow 频繁重渲染

`hoveredCell` 状态存放在 `AppContext` 中，每次鼠标移入一个格子都会调用 `setHoveredCell` 更新 context，导致所有订阅了 `useAppContext()` 的 30 个 `RoomRow` 组件全部 re-render。通过组件内的 `console.log("render", rowId)` 可以在控制台观察到这个问题。

### `MessagesProvider` 包裹了所有页面

`MessagesProvider` 在 `_app.tsx` 中包裹所有页面，导致 Bookings 页面也被消息相关的状态和 `useRouter` 监听影响。消息逻辑不应该耦合到无关页面。

### `AppContext` 用 Context 传递静态配置

移除 `hoveredCell` 后，`AppContext` 只剩一个不会变化的 `config` 对象。用 React Context 传递静态数据是不必要的开销，增加了 Provider 嵌套层级。

### 配置常量多处重复定义，且 config 中已有的值被忽略

`COLUMN_WIDTH_PX = 48` 在 `BookingGrid`、`RoomRow`、`useVisibleRange` 三处重复定义。`TOTAL_DAYS = 30` 在 `BookingGrid` 硬编码，与 config 的 `dateRangeEnd`（+30天）重复。`VISIBLE_COLUMNS = 14` 在 `useVisibleRange` 硬编码，config 的 `visibleColumnsBuffer = 2` 从未被使用。`BookingGrid` 还单独计算了 `startDate`，与 config 的 `dateRangeStart` 重复。

### 水平滚动通过 React state 驱动，导致所有 RoomRow 频繁 re-render

`useVisibleRange` 在每次滚动时更新 `scrollLeft` state，计算出 `visibleStartIndex`/`visibleEndIndex` 传给所有 RoomRow。每次滚动事件都触发整个网格 re-render。同时 header 和 body 的滚动不同步 — header 用 `overflow: hidden` 不滚动，根据 visible range 渲染部分日期列，导致日期和格子错位。

### Room 名称列没有固定在左侧

水平滚动时 Room 名称列跟着一起滚走，用户看不到当前行对应哪个房间。

### 打开/关闭 booking drawer 导致所有 RoomRow re-render

点击 booking 更新 `selectedBooking` state，触发 `BookingsPage` re-render，`BookingGrid` 跟着 re-render，所有 30 个 RoomRow 全部重新渲染，即使 booking 数据没有任何变化。

### `/messages` 页面使用 `getServerSideProps` 只为读取 query param

`getServerSideProps` 只从 `context.query` 读取 `ticketId` 传给组件，但客户端的 `router.query` 就能拿到同样的值。强制 SSR 导致每次点击 ticket 都会发起一个 `_next/data/development/messages.json` 的服务端请求，增加了不必要的延迟。

### `BookingGrid` 每次 render 对每个 room 重新 filter bookings，且 `RoomRow` 未 memo

`BookingGrid` 在 body 中对 30 个 room 各自调用 `bookings.filter(b => b.roomUnit.roomId === room.id)`，每次 render 都是 O(rooms × bookings) ≈ 1500 次操作，并且每次都生成 30 个全新的 `roomBookings` 数组引用。`RoomRow` 本身又没有 `React.memo`，即使 props 内容不变也会全部重新渲染。`BookingGrid` 的 memo 只能挡住 drawer 开关这一种场景——一旦 SWR revalidate（focus、重新挂载、数据变化）返回新的 `bookings` 数组，这两个问题会叠加放大 RoomRow 的无效 re-render。

### `fetcher` 函数在 4 个文件重复定义，且没有错误处理

`const fetcher = (url: string) => fetch(url).then(r => r.json())` 在 `pages/index.tsx`、`BookingDrawer`、`Sidebar`、`messages/index.tsx` 各定义一次。并且没有检查 `r.ok`，API 返回非 200 时不会抛错，SWR 会把错误响应当作正常数据使用。

<!-- 列出你识别出的每个问题 -->

## 应用的修复

### 将 `getBookingStatus` 提取为模块级函数

将 `getBookingStatus` 从组件内移到组件外部作为模块级常量。该函数是纯函数，只依赖模块级的 `STATUS_COLORS`，不需要访问组件状态，放在组件外更合理，同时也避免了每次 render 重新创建函数。

### Sidebar 未读数：先移到 Provider，后重构为 Sidebar 自行获取

最初将 SWR 的 `/api/tickets` 请求从 `/messages` 页面移到 `MessagesProvider` 中来解决未读数问题。后来发现 `MessagesProvider` 包裹所有页面本身就是架构问题（见下方），于是重构：Sidebar 自己用 SWR 获取 tickets 计算未读数，`MessagesProvider` 只包裹 `/messages` 页面，从 `_app.tsx` 中移除。SWR 会自动去重 Sidebar 和 messages 页面的相同请求。

### 用 CSS `:hover` 替代 `hoveredCell` React state

行高亮和格子高亮是纯视觉效果，不需要通过 React state 管理。改用 CSS class（`.room-row:hover`、`.day-cell:hover`）实现，从 `RoomRow` 中移除 `hoveredCell`/`setHoveredCell` 的使用，并从 `AppContext` 中彻底移除 `hoveredCell` 状态。鼠标移动不再触发任何 re-render。

### 移除 `AppContext`，改为模块级常量

`config` 是静态数据，不需要 Context。移除 `AppProvider`，将配置导出为 `APP_CONFIG` 常量（`lib/config.ts`），组件直接 import 使用。`_app.tsx` 不再有任何 Provider 包裹。

### 统一配置常量到 `lib/config.ts`

将 `columnWidthPx`、`totalDays`、`visibleColumns` 统一在 `APP_CONFIG` 中管理，移除各组件的本地重复定义。`BookingGrid` 的 `startDate` 改为使用 `dateRangeStart`。将无用的 `visibleColumnsBuffer` 替换为实际使用的 `visibleColumns: 14`。`getDayLabels` 函数移到模块级，输入都是静态常量，只计算一次，避免每次 render 重复生成。

### 移除虚拟列渲染，改用原生滚动 + sticky 定位

移除 `useVisibleRange` hook，不再通过 React state 驱动滚动。改为渲染所有 30 天的列，用浏览器原生滚动。Header 和 body 放在同一个滚动容器内，header 用 `position: sticky; top: 0` 固定在顶部，Room 名称列用 `position: sticky; left: 0` 固定在左侧。滚动不再触发任何 re-render，同时修复了 header 日期与 body 格子错位的 bug。RoomRow 移除 `visibleStartIndex`/`visibleEndIndex`/`totalDays` props，渲染所有 bookings 并 clamp 负数 `startDay` 防止 bar 超出左边界。

### `BookingGrid` 加 `React.memo` 避免 drawer 开关时的无效 re-render

`BookingGrid` 的三个 props（`bookings` 来自 SWR 引用稳定、`roomUnits` 是模块常量、`onBookingClick` 是 `setSelectedBooking` 引用稳定）在 drawer 开关时都不变，`React.memo` 的浅比较即可跳过整个 grid 的 re-render。

### 移除 `getServerSideProps`，改为纯客户端路由

移除 `getServerSideProps` 和 `initialTicketId` prop，`currentTicketId` 直接从 `router.query.ticketId` 读取。页面不再强制 SSR，点击 ticket 切换时走客户端路由，不再触发 `_next/data/.../messages.json` 的服务端请求。

### `BookingGrid` 预计算 `bookingsByRoom` Map + `RoomRow` 加 `React.memo`

在 `BookingGrid` 中用 `useMemo` 按 `roomId` 一次性构建 `Map<string, Booking[]>`，依赖仅 `bookings`。渲染 body 时从 map 中 `get(room.id) ?? EMPTY_BOOKINGS`（模块级空数组常量，保证空房间的 `bookings` prop 引用也稳定）。`RoomRow` 用 `React.memo` 包裹。三者配合后：SWR revalidate 返回相同数据时，map 命中缓存，每个 room 拿到的数组引用不变，RoomRow memo 全部 bail；真的有数据变化时，只有对应 room 的数组引用变化，只重渲染那一行。过滤开销从每次 render 的 O(rooms × bookings) 降到数据变化时的 O(bookings)。保留 `BookingGrid` 的 `React.memo` 作为额外保护层——虽然 RoomRow 的 memo 已能吸收多数情况，但它能让上层 state 变化时连 header 和 30 个 RoomRow 的元素创建都省掉，成本低、收益小但稳。

### 提取共享 `fetcher` 到 `lib/fetcher.ts`，加错误处理

将 4 个文件中重复的 `fetcher` 函数提取到 `lib/fetcher.ts`，统一 import。新的 fetcher 检查 `r.ok`，非 200 响应时抛出错误，SWR 能正确进入 error 状态而不是把错误响应当作正常数据。

<!-- 对于每个修复：你改变了什么，为什么，以及你选择了什么方法 -->

## 权衡取舍

### Sidebar 在所有页面都请求 `/api/tickets`

Sidebar 需要在所有页面显示未读数，所以 `/api/tickets` 在 Bookings 页面也会被请求。数据量小，影响有限。

### 没有关闭 SWR 的 `revalidateOnFocus`

打开/关闭 booking drawer 时焦点变化会触发 SWR 重新请求所有活跃的 API。可以通过 `revalidateOnFocus: false` 关闭，但这是 SWR 的默认行为，设计目的是用户切换 tab 回来时自动刷新数据保持新鲜。对于真实的多人协作场景这个功能有价值，所以保留默认设置。

<!-- 你有意识地没有做什么，为什么？ -->

## 如果有更多时间

### 模拟 API 错误场景

给 mock API 加随机错误（500、超时等），验证前端在 SWR 的 error 状态下是否正确显示错误提示、重试按钮等。目前 fetcher 已加了错误处理，但前端组件还没有对 SWR 的 `error` 状态做 UI 反馈。

### 统一数据来源

`ROOM_UNITS` 直接从 `mockData` import，而 bookings 通过 API 获取，数据来源方式不一致。应该也通过 API 提供 room units 数据。

### SWR error 状态缺少 UI 反馈

所有组件只处理了 loading 状态，没有对 SWR 的 `error` 做 UI 展示（如错误提示、重试按钮）。

### inline styles 迁移到 CSS Modules

全部组件使用 inline styles，难以复用和维护。可以迁移到 CSS Modules，提升可维护性。

<!-- 你会进一步改进或调查什么？ -->
