# 订单系统前端（test2）

订单系统的用户端前端，与后端仓库 `test`（订单系统 · 后端服务，通用后端交付 LOOP）配套。

技术栈：**Vue 3 + Vite + TypeScript + Pinia + Vue Router + Element Plus**

## 功能

- 商品商城：列表、关键词搜索、详情页（库存实时展示）
- 购物车：本地持久化（localStorage）、勾选/改数量/移除
- 确认订单：收货地址、优惠券（满减门槛校验）、金额试算（服务端计算，前端只展示）
- 支付：渠道选择、幂等发起、轮询支付结果（模拟渠道异步回调）
- 我的订单：按状态筛选；去支付 / 取消 / 确认收货 / 申请退款
- 订单详情：状态机步骤条、金额明细、售后记录、状态流转审计时间线
- 内置 Mock API 层：防超卖校验、30 分钟超时关单、模拟支付回调/出库/退款到账

## 快速开始

```bash
npm install
npm run dev      # 开发：http://localhost:5173
npm run build    # 类型检查（vue-tsc）+ 构建静态产物 dist/
npm run preview  # 预览构建产物
```

## Mock / 真实后端切换

| 环境变量 | 默认 | 说明 |
|---|---|---|
| `VITE_USE_MOCK` | `true` | 设为 `false` 时全部请求走真实后端 |
| `VITE_API_BASE` | `/api` | 后端接口前缀；dev server 已把 `/api` 代理到 `http://localhost:8080` |

## 与后端的 API 契约

统一响应包裹：`{ "code": 0, "message": "ok", "data": T }`；金额一律为**分**（整数），由服务端计算。

| 方法 | 路径 | 说明 | 备注 |
|---|---|---|---|
| GET | `/api/goods?keyword=` | 商品列表 | 返回 `Goods[]` |
| GET | `/api/goods/{skuId}` | 商品详情 | |
| GET | `/api/addresses` | 收货地址 | |
| GET | `/api/coupons` | 可用优惠券 | `threshold`/`discount` 单位为分 |
| POST | `/api/orders/preview` | 金额试算 | `{ lines, couponId }` |
| POST | `/api/orders` | 创建订单 | `{ requestId, lines, addressId, couponId }`，requestId 幂等 |
| GET | `/api/orders` | 我的订单列表 | |
| GET | `/api/orders/{orderNo}` | 订单详情 | 含 `logs` 状态流转审计 |
| POST | `/api/orders/{orderNo}/cancel` | 取消（释放库存） | 仅 CREATED |
| POST | `/api/orders/{orderNo}/confirm-receipt` | 确认收货 | 仅 SHIPPED |
| POST | `/api/payments` | 发起支付 | `{ orderNo, channel, requestId }` |
| GET | `/api/payments/{payNo}` | 查询支付单 | |
| POST | `/api/aftersales` | 申请退款 | `{ orderNo, type, reason }` |
| GET | `/api/aftersales?orderNo=` | 售后记录 | |

## 订单状态机（与后端一致）

```
CREATED（待付款）──支付──▶ PAID（待发货）──发货──▶ SHIPPED（待收货）──确认──▶ COMPLETED
   │取消/超时▶ CLOSED                          │
   PAID / SHIPPED / COMPLETED ──申请退款──▶ REFUNDING ──退款到账──▶ REFUNDED
```

## 目录结构

```
src/
├── api/            # 接口层：mock 与真实后端双实现（USE_MOCK 开关）
│   └── mock/db.ts  # 内存+localStorage 模拟数据源（含状态推进逻辑）
├── components/     # OrderStatusTag、RefundDialog
├── router/         # 路由（hash 模式，便于静态托管）
├── stores/         # Pinia：cart（localStorage 持久化）
├── types/          # 领域类型：Goods/Order/Payment/AfterSale...
├── utils/          # 金额/时间格式化、状态文案
└── views/          # 商城、详情、购物车、结算、支付、订单列表/详情
```

## 说明

- 本仓库当前由对话直接实现（未走 LOOP）；Mock 保证后端未就绪时可独立演示与联调。
- 后端订单系统需求见项目「项目2」需求 #1（`test` 仓库，generic-backend-delivery）。
