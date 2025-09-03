# 项目目录结构详解

> 本文档旨在帮助开发者快速了解 **热试验自动化管控系统** 的整体目录布局与各模块职责。请结合 `README.md` 的技术栈与功能说明阅读。

---

## 顶层目录
```
thermal_data_processor/                # 工作空间根目录
├── thermal_data_processor_admin/      # 后端 Maven 多模块工程
├── thermal_data_processor_web/        # 前端 Vite + Vue3 工程
└── docs/                              # 项目文档（当前文件）
```

---

## 后端目录（thermal_data_processor_admin）
> 采用 Spring Boot + Spring Cloud Alibaba 架构，按照 **核心服务 / 业务服务 / 公共组件** 分层。

```
thermal_data_processor_admin/
├── pom.xml                    # Maven 父级 POM
├── thermal-auth/              # 认证中心（OAuth2 授权 + 令牌管理）
│   ├── pom.xml
│   └── src/main/java/com/szts/thermal/auth/
│       ├── ThermalAuthApplication.java  # 认证中心启动类
│       ├── config/          # Spring Security & OAuth2 服务器配置
│       ├── endpoint/        # /oauth/token 等公开端点
│       └── support/         # 认证支撑
│           ├── base/        # 通用常量、枚举
│           ├── core/        # 令牌（如验证码校验）
│           ├── handler/     # 认证异增强、授权逻辑
│           ├── filter/      # 自定义过滤器常、登出处理
│           ├── password/    # 密码模式实现
│           └── sms/         # 短信验证码模式实现
│
├── thermal-upms/             # 用户中心（UPMS：User Permission Management System）
│   ├── thermal-upms-api/     # 对外接口层（Feign / gRPC / DTO）
│   │   └── src/main/java/com/szts/thermal/admin/api/
│   │       ├── annotation/   # API 级自定义注解
│   │       ├── dto/          # 数据传输对象
│   │       ├── entity/       # 数据库实体定义
│   │       ├── enums/        # 业务枚举
│   │       ├── feign/        # Feign Client 接口
│   │       ├── grpc/|proto   # gRPC 接口及 proto 文件
│   │       ├── util/         # 工具类
│   │       └── vo/           # 视图对象
│   │
│   └── thermal-upms-biz/     # 业务实现层
│       └── src/main/java/com/szts/thermal/admin/
│           ├── ThermalAdminApplication.java  # 启动类
│           ├── controller/   # REST API 控制器
│           ├── converter/    # MapStruct / 手动转换器
│           ├── graf/         # Grafana 监控相关
│           │   ├── config/
│           │   ├── entity/
│           │   ├── handle/
│           │   └── repository/
│           ├── mapper/       # MyBatis-Plus Mapper 接口
│           ├── repository/   # DDD 仓储实现
│           ├── scheduler/    # XXL-Job / Spring Scheduler 定时任务
│           ├── service/      # 业务接口 & impl/
│           ├── util/         # 工具类
│           └── ws/           # WebSocket 服务
│
├── thermal-common/           # 公共依赖（每个子工程都是一个 starter）
│   ├── thermal-common-bom/           # 版本统一管理 BOM
│   ├── thermal-common-core/          # 核心工具包（异常、枚举、Jackson 配置）
│   ├── thermal-common-datasource/    # 多数据源 + 动态数据源
│   ├── thermal-common-feign/         # Feign 扩展（拦截器 / Sentinel 限流）
│   ├── thermal-common-log/           # 日志统一处理（AOP + 事件）
│   ├── thermal-common-mybatis/       # MyBatis-Plus 插件 & 全局处理器
│   ├── thermal-common-oss/           # 对象存储（本地 / Minio / Aliyun 等）
│   ├── thermal-common-security/      # Spring Security 扩展（权限解析 / 数据权限）
│   ├── thermal-common-swagger/       # Knife4j & SpringDoc 接入
│   └── thermal-common-xss/           # 全局 XSS 过滤方案
│
└── thermal-boot/             # 统一启动器（聚合 Spring Boot Starter）
    └── src/main/java/com/szts/thermal/bootstrap/
        └── ThermalBootApplication.java
```

---

## 前端目录（thermal_data_processor_web）
> 使用 Vue3 + Vite + Element Plus 方案，遵循 **业务 / 组件 / 核心库** 分层原则。

```
thermal_data_processor_web/
├── index.html                     # 入口页面
├── vite.config.ts                 # Vite 构建配置
├── tailwind.config.cjs            # Tailwind CSS 配置
├── tsconfig.json                  # TypeScript 编译配置
├── public/                        # 公共静态资源（favicon、logo 等）
├── docker/                        # 前端产物镜像打包脚本
└── src/
    ├── main.ts                    # 应用入口（挂载 App）
    ├── App.vue                    # 根组件
    │
    ├── api/                       # 与后端交互的 API 封装
    │   ├── admin/                 # 系统管理相关接口
    │   ├── before/                # 前置流程接口
    │   ├── daemon/                # 调度中心接口
    │   ├── gen/                   # 代码生成器接口
    │   ├── history/               # 历史记录接口
    │   └── ...
    │
    ├── assets/                    # 图片 / 字体 / 全局样式等静态资源
    │   ├── icons/
    │   ├── login/
    │   └── styles/
    │
    ├── components/                # 通用业务无关组件
    │   ├── CodeEditor/
    │   ├── PopoverInput/
    │   ├── QueryTree/
    │   ├── SvgIcon/
    │   └── ...
    │
    ├── directive/                 # 自定义指令（v-auth、v-debounce 等）
    │
    ├── hooks/                     # 常用 Hooks (useRequest、useEventBus ...)
    │
    ├── i18n/                      # 国际化资源
    │   ├── lang/                  # 全局语言包
    │   └── pages/                 # 页面级多语言
    │
    ├── layout/                    # 全局布局组件
    │   ├── component/
    │   ├── navBars/
    │   │   ├── breadcrumb/
    │   │   └── tagsView/
    │   ├── navMenu/
    │   └── ...
    │
    ├── router/                    # Vue Router 配置 & 路由守卫
    │
    ├── stores/                    # Pinia 持久化状态管理
    │
    ├── theme/                     # Tailwind + SCSS 主题色 & 响应式
    │
    ├── types/                     # 全局类型定义（env.d.ts 等）
    │
    ├── utils/                     # 通用工具函数（crypto、validate 等）
    │
    └── views/                     # 业务页面视图
        ├── admin/                 # 系统管理
        │   ├── user/
        │   ├── role/
        │   ├── dept/
        │   ├── menu/
        │   ├── dict/
        │   ├── log/
        │   └── ...
        │
        ├── daemon/                # XXL-Job 管理
        │   └── job-manage/
        │
        ├── gen/                   # 代码生成器
        │   ├── datasource/
        │   ├── design/
        │   ├── field-type/
        │   ├── group/
        │   └── table/
        │
        ├── rule/                  # 规则引擎
        ├── history/               # 历史数据查询
        ├── home/                  # 首页仪表盘 / 概览
        ├── login/                 # 登录、找回密码等
        └── error/                 # 403 / 404 / 500 页面
```

---

## 如何阅读源码
1. **先从启动模块入手**：后端 `thermal-boot` 与前端 `src/main.ts` 均为系统入口。
2. **跟随业务流程**：例如「用户登录」
   - 前端 `src/views/login` -> `src/api/login` 触发请求
   - 后端 `thermal-auth` 处理 OAuth2 授权，通过 `thermal-common-security` 下的扩展权限解析，然后将用户信息交由 `thermal-upms-biz` 完成查询。
3. **公共组件复用**：如文件上传统一走 `thermal-common-oss`；接口统一错误码在 `thermal-common-core/constant/enums` 下定义。

> 建议利用 IDE 的导航 / 搜索功能，结合本文档快速定位到对应业务模块，大幅提升代码阅读效率。

---

## 贡献指南
如需调整项目结构，请务必：
1. 更新本文档对应章节。
2. 更新 `README.md` 中的核心描述。
3. 通过 Pull Request 说明设计思路与迁移方案。

---

> 文档版本：2024-06-17 