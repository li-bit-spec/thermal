# UPMS WebSocket服务学习文档

## 1. WebSocket服务作用与典型场景
- WebSocket实现前后端全双工通信，UPMS模块用于实时推送告警、通知、在线状态等。
- 典型场景：告警推送、在线用户管理、实时监控。

## 2. 主要包结构与类说明
- 位置：`thermal-upms-biz/src/main/java/com/szts/thermal/admin/ws/`
- 主要类：如`UserWebSocketServer`、`AlarmWebSocketServer`等

## 3. 典型WebSocket服务端点与消息协议
- 服务端点如`/ws/user`、`/ws/alarm`
- 消息协议：JSON结构，包含type、payload等字段

## 4. 服务注册与客户端连接流程
- 服务端注册@ServerEndpoint
- 客户端通过ws://host:port/ws/xxx连接

## 5. 消息推送、订阅、广播实现
- 支持点对点推送、群发、主题订阅
- 服务端主动推送消息

## 6. 实战开发与调试技巧
- 本地测试：可用WebSocket调试工具
- 消息格式：建议统一JSON结构
- 断线重连：前端实现自动重连

## 7. 常见问题与排查
| 问题类型         | 排查建议 |
|------------------|----------|
| 连接失败         | 检查端口、防火墙、服务端是否启动 |
| 消息丢失         | 检查消息队列、推送逻辑 |
| 权限校验失败     | 检查token、用户认证 |

## 8. 进阶用法
- 权限校验：连接时校验token
- 分布式推送：结合Redis、消息队列实现多实例广播
- 消息持久化：重要消息入库

## 9. 参考文档
- [Spring WebSocket官方文档](https://docs.spring.io/spring-framework/docs/current/reference/html/web.html#websocket)
- [UPMS模块源码 ws目录] 