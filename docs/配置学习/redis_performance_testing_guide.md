# Redis 性能测试指南

## 🎯 测试目标

本测试套件专为热控数据处理系统设计，旨在评估 Redis 在不同配置和负载下的性能表现，为系统优化提供数据支撑。

## 📋 测试场景

### 1. 基本操作性能测试
- **SET/GET 操作**：测试基础键值对存储和读取性能
- **并发线程数**：10 个线程
- **每线程操作数**：1000 次操作
- **评估指标**：TPS（每秒事务数）、平均响应时间

### 2. Pipeline 批量操作测试
- **批量处理**：使用 Redis Pipeline 减少网络往返
- **操作类型**：批量 SET 和 GET
- **性能对比**：与单个操作的性能差异

### 3. 哈希表操作测试
- **HSET/HGET 操作**：测试哈希数据结构性能
- **应用场景**：存储卫星配置信息
- **字段数量**：每个哈希键包含多个字段

### 4. 列表操作测试
- **LPUSH/LRANGE 操作**：测试列表数据结构性能
- **应用场景**：存储历史温度数据
- **列表管理**：包含列表长度控制

### 5. 热控数据场景测试
- **实际业务模拟**：基于系统真实使用场景
- **数据类型组合**：哈希表 + 列表 + 字符串
- **业务操作**：
  - 卫星基础信息存储（哈希表）
  - 温度历史数据管理（列表）
  - 实时监控状态缓存（字符串 + TTL）

## 🚀 运行测试

### 前置条件
1. **Docker 环境运行**
   ```bash
   docker-compose up -d
   ```

2. **Redis 服务可用**
   - 地址：localhost:6379
   - 密码：123qwe!@#

3. **Java 环境**
   - JDK 8 或更高版本
   - Maven 3.6+

### 执行测试

#### 方式一：使用批处理脚本（推荐）
```bash
# Windows
run_redis_performance_test.bat

# 脚本将自动：
# 1. 编译测试代码
# 2. 执行所有测试场景
# 3. 生成 HTML 报告
# 4. 自动打开测试报告
```

#### 方式二：手动执行
```bash
cd thermal_data_processor_admin\thermal-common\thermal-common-core
mvn clean compile test-compile
mvn exec:java "-Dexec.mainClass=com.szts.thermal.redis.RedisPerformanceRunner" "-Dexec.classpathScope=test"
```

## 📊 测试报告

### 报告内容
- **测试概览**：总操作数、平均 TPS、测试场景数、总耗时
- **详细结果**：每个测试场景的性能数据和等级评估
- **性能优化建议**：基于测试结果的个性化建议

### 性能等级评估
- **优秀 (Excellent)**：TPS > 10,000
- **良好 (Good)**：TPS > 5,000
- **一般 (Average)**：TPS > 1,000
- **待优化 (Poor)**：TPS ≤ 1,000

### 报告文件
- **位置**：项目根目录
- **文件名**：thermal_redis_performance_report.html
- **格式**：HTML（包含 CSS 样式和交互效果）

## 🔧 性能优化参考

### 连接池配置
```java
JedisPoolConfig poolConfig = new JedisPoolConfig();
poolConfig.setMaxTotal(50);      // 最大连接数
poolConfig.setMaxIdle(20);       // 最大空闲连接数
poolConfig.setMinIdle(5);        // 最小空闲连接数
poolConfig.setTestOnBorrow(true); // 获取连接时验证
```

### Redis 配置优化
参考 `docs/配置学习/redis_study.md` 中的详细配置说明：

1. **内存管理**
   - 设置合适的 maxmemory
   - 选择适当的淘汰策略

2. **网络优化**
   - 调整 tcp-backlog
   - 启用 tcp-keepalive

3. **持久化配置**
   - 根据业务需求调整 RDB/AOF
   - 缓存场景可考虑禁用持久化

## 📈 基准测试结果

### 典型性能指标（参考值）
| 测试场景 | 预期 TPS | 说明 |
|---------|---------|------|
| 基本 SET/GET | 8,000-15,000 | 取决于网络延迟和硬件配置 |
| Pipeline 操作 | 20,000-50,000 | 批量操作显著提升性能 |
| 哈希表操作 | 6,000-12,000 | 适合存储结构化数据 |
| 列表操作 | 5,000-10,000 | 包含范围查询操作 |
| 热控数据场景 | 3,000-8,000 | 综合业务场景，包含多种操作 |

### 影响因素
- **硬件配置**：CPU、内存、网络带宽
- **Redis 配置**：内存设置、持久化策略
- **网络延迟**：客户端与 Redis 服务器的距离
- **并发负载**：同时访问 Redis 的客户端数量

## 🛠️ 故障排除

### 常见问题

1. **连接失败**
   ```
   错误：Redis connection failed
   解决：检查 Docker 服务是否启动，端口 6379 是否开放
   ```

2. **认证失败**
   ```
   错误：Authentication failed
   解决：确认密码为 123qwe!@#，检查 Redis 配置
   ```

3. **编译错误**
   ```
   错误：Maven compilation failed
   解决：确保 JDK 版本 ≥ 8，检查网络连接下载依赖
   ```

4. **测试执行缓慢**
   ```
   原因：网络延迟或 Redis 配置不当
   解决：检查网络连接，参考优化建议调整配置
   ```

### 日志分析
- **Maven 测试输出**：查看控制台输出了解测试进度
- **Redis 日志**：`docker logs thermal-redis` 查看 Redis 服务状态
- **性能指标**：关注 TPS、响应时间、错误率

## 🎯 优化建议

### 短期优化
1. **调整连接池参数**：根据并发量调整连接数
2. **启用 Pipeline**：批量操作减少网络开销
3. **使用合适的数据结构**：根据业务选择最优数据类型

### 长期优化
1. **Redis 集群部署**：水平扩展处理能力
2. **读写分离**：主从架构分担读取压力
3. **缓存策略优化**：合理设置 TTL 和淘汰策略

### 监控建议
1. **性能监控**：定期执行性能测试
2. **资源监控**：监控 CPU、内存、网络使用率
3. **业务监控**：监控缓存命中率、响应时间

## 📚 相关文档

- [Redis 配置学习](redis_study.md) - 详细的 Redis 配置和优化指南
- [Docker 部署文档](../DOCKER_DEPLOYMENT.md) - 系统部署说明
- [项目结构说明](../PROJECT_STRUCTURE.md) - 项目架构文档 