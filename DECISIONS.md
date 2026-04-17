## 发现的问题

### vulnerabilities

一开始 `npm install` 有 7 个 vulnerabilities (6 high, 1 critical), 但是主要解决应用存在一些性能和架构问题, 我就忽略掉这个

### `getBookingStatus` 在声明前被调用，导致运行时崩溃

`RoomRow` 组件中 `getBookingStatus` 以 `const` 箭头函数定义在 `useMemo` 之后，但在 `useMemo` 回调内被调用。`const` 变量在声明之前无法访问，导致 `ReferenceError: Cannot access 'getBookingStatus' before initialization`，页面无法渲染。

<!-- 列出你识别出的每个问题 -->

## 应用的修复

### 将 `getBookingStatus` 提取为模块级函数

将 `getBookingStatus` 从组件内移到组件外部作为模块级常量。该函数是纯函数，只依赖模块级的 `STATUS_COLORS`，不需要访问组件状态，放在组件外更合理，同时也避免了每次 render 重新创建函数。

<!-- 对于每个修复：你改变了什么，为什么，以及你选择了什么方法 -->

## 权衡取舍

<!-- 你有意识地没有做什么，为什么？ -->

## 如果有更多时间

<!-- 你会进一步改进或调查什么？ -->
