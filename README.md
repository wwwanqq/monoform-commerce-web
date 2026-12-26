# MONOFORM — 独立自营数码与桌面器物前端（Storefront + Admin Console）

面向真实上线运营的独立响应式电商前端，采用 **Modern Minimalism + Editorial Design** 视觉语言，包含 **C 端消费者商城** 与 **B 端运营/售后审核管理后台**，完整对接：

* **交易与运营后端**：[`flash-sale-trade-system`](https://github.com/wwwanqq/flash-sale-trade-system)（Spring Boot / MySQL / Redis / RabbitMQ）
* **智能顾问与售后审核后端**：[`shop-assistant`](https://github.com/wwwanqq/shop-assistant)（FastAPI / LangGraph / PostgreSQL + pgvector）

---

## 核心特性

### C 端用户商城（`/`）
* **现代极简杂志式设计系统**：`#FAFAF8` 主画布、`#F3F3F1` 统一商品摄影背景、`#191919` / `#737373` 克制排版、`#304236` 森林灰绿品牌强调色、12 栏 1440px 网格、180–260ms 细腻交互。
* **首页**：非对称编辑感 Hero、4 栏桌面/2 栏移动精选器物网格、成套桌搭灵感（支持整套组合加入购物袋）、主理人选品与服务保障。
* **多维筛选目录（`/products`）**：实时搜索，支持按分类、价格区间、品牌、轴体、连接方式、配色、现货/新品/限量发售组合筛选与排序。
* **商品详情页（`/products/:id`）**：图集联动规格切换、旗舰深色材质展区、亮点/场景/技术参数表/包装清单、常规现货加购与直购、限量发售异步锁单轮询（`/order/result/{no}`）、开售与补货站内订阅。
* **侧边购物袋抽屉 + 订单中心（`/orders`）**：流畅侧滑购物袋、真实结算下单、收银台确认支付、取消订单、表单直提售后、实时 SSE 通知中心与消费级智能顾问（支持 HITL 刷新恢复）。

### B 端管理后台（`/admin`）
* **真实权限守卫**：基于 `/user/session` 颁发的 `refund:write` / `activity:manage` 动态隔离菜单与操作权限。
* **全链路运营模块**：经营概览仪表盘（GMV、近 7 日趋势、Redis/MySQL 库存水位监控）、商品目录 CRUD、限量发售管理与一键 Redis 预热、全站订单检索、独立售后审核工作台（职责分离 SoD 批准/驳回退款）、资金风控补偿核销账本、智能客服服务健康度。

---

## 本地开发与联调

1. 启动后端双服务与中间件（在父目录执行）：
   ```powershell
   .\demo-up.ps1 -Rebuild
   ```
2. 启动独立前端（默认 `http://127.0.0.1:5173`，通过 Vite Proxy 转发 `/api/trade` → `:8080` 与 `/api/support` → `:8000`）：
   ```powershell
   npm install
   npm run dev
   ```

## 生产构建与部署

```bash
npm run build
```

生产环境可直接使用内置 [`Dockerfile`](./Dockerfile) 与 [`deploy/nginx.conf`](./deploy/nginx.conf)（已配置静态强缓存、SPA fallback 与 SSE 无缓冲透传 `proxy_buffering off`）。
