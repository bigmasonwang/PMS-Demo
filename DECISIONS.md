## 发现的问题

### vulnerabilities

一开始 `npm install` 有 7 个 vulnerabilities (6 high, 1 critical), 但是主要解决应用存在一些性能和架构问题, 我就忽略掉这个

### `getBookingStatus` 在声明前被调用，导致运行时崩溃

`RoomRow` 组件中 `getBookingStatus` 以 `const` 箭头函数定义在 `useMemo` 之后，但在 `useMemo` 回调内被调用。`const` 变量在声明之前无法访问，导致 `ReferenceError: Cannot access 'getBookingStatus' before initialization`，页面无法渲染。

### Sidebar 未读数只有访问 Messages 页面后才显示

`unreadCount` 初始值为 0，只有在 `/messages` 页面渲染后，`useEffect` 才通过 SWR 获取 tickets 并调用 `setUnreadCount`。用户在 `/`（Bookings）页面时，Sidebar 的未读 badge 永远不显示。

### `hoveredCell` 在全局 Context 中导致所有 RoomRow 频繁重渲染

`hoveredCell` 状态存放在 `AppContext` 中，每次鼠标移入一个格子都会调用 `setHoveredCell` 更新 context，导致所有订阅了 `useAppContext()` 的 30 个 `RoomRow` 组件全部 re-render。通过组件内的 `console.log("render", rowId)` 可以在控制台观察到这个问题。

<!-- 列出你识别出的每个问题 -->

## 应用的修复

### 将 `getBookingStatus` 提取为模块级函数

将 `getBookingStatus` 从组件内移到组件外部作为模块级常量。该函数是纯函数，只依赖模块级的 `STATUS_COLORS`，不需要访问组件状态，放在组件外更合理，同时也避免了每次 render 重新创建函数。

### 将 tickets 数据获取移到 `MessagesProvider`

将 SWR 的 `/api/tickets` 请求从 `/messages` 页面移到 `MessagesProvider` 中，`unreadCount` 直接从 tickets 数据计算得出。这样无论用户在哪个页面，Sidebar 都能正确显示未读数。`/messages` 页面改为从 context 获取 tickets，避免重复请求（SWR 会自动去重相同 key 的请求）。

### 用 CSS `:hover` 替代 `hoveredCell` React state

行高亮和格子高亮是纯视觉效果，不需要通过 React state 管理。改用 CSS class（`.room-row:hover`、`.day-cell:hover`）实现，从 `RoomRow` 中移除 `hoveredCell`/`setHoveredCell` 的使用，并从 `AppContext` 中彻底移除 `hoveredCell` 状态。鼠标移动不再触发任何 re-render。

<!-- 对于每个修复：你改变了什么，为什么，以及你选择了什么方法 -->

## 权衡取舍

### tickets 请求在所有页面都会触发

将 tickets 获取移到 `MessagesProvider` 后，即使在 Bookings 页面也会请求 `/api/tickets`。这是为了让 Sidebar 未读数在所有页面都能显示的必要代价。请求数据量小，影响有限。

<!-- 你有意识地没有做什么，为什么？ -->

## 如果有更多时间

<!-- 你会进一步改进或调查什么？ -->
