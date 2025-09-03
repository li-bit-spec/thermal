Redis 性能优化涉及配置调整和操作优化两个方面，以下是详细的建议，涵盖配置文件、运行时参数和操作实践，旨在提升 Redis 的吞吐量、延迟和资源利用率。

### 一、Redis 配置优化
以下是 Redis 配置文件（`redis.conf`）中与性能相关的关键参数调整建议：

1. **内存管理**
   - **maxmemory**:
     - 设置 Redis 最大内存限制，例如 `maxmemory 2gb`，避免占用过多系统内存导致 swap。
     - 使用 `maxmemory-policy` 选择合适的内存淘汰策略：
       - `volatile-lru`：对设置了过期时间的键使用 LRU 淘汰（推荐）。
       - `allkeys-lru`：对所有键使用 LRU 淘汰，适合缓存场景。
       - `noeviction`：不淘汰，内存满时返回错误，适合持久化存储。
     - 示例：`maxmemory-policy volatile-lru`
   - **lazyfree-lazy-eviction**:
     - 启用 `lazyfree-lazy-eviction yes`，在内存淘汰时异步释放大对象（如大字符串或列表），减少阻塞。
   - **jemalloc**:
     - 确保 Redis 使用 jemalloc 内存分配器（默认），比 glibc 的 malloc 更高效，减少内存碎片。
     - 检查：`INFO MEMORY` 中的 `used_memory` 和 `mem_fragmentation_ratio`（理想值 1.0~1.5）。

2. **持久化配置**
   - **RDB 持久化**:
     - 调整 `save` 参数，减少频繁的 RDB 快照。例如，`save 900 1 300 10 60 10000` 表示 900 秒内 1 次变更、300 秒内 10 次变更或 60 秒内 10000 次变更触发快照。
     - 启用 `rdbcompression yes` 压缩 RDB 文件，节省磁盘 I/O，但会增加 CPU 开销。
     - 使用 `rdbchecksum yes` 确保数据完整性，但可能略微影响性能。
   - **AOF 持久化**:
     - 设置 `appendfsync` 策略：
       - `everysec`：每秒同步，平衡性能和数据安全（推荐）。
       - `always`：每次写入都同步，安全性高但性能低。
       - `no`：由操作系统决定，性能最高但可能丢失数据。
     - 启用 `auto-aof-rewrite-percentage 100` 和 `auto-aof-rewrite-min-size 64mb`，控制 AOF 文件重写，减少文件大小和恢复时间。
   - **禁用持久化**：
     - 如果 Redis 仅用作缓存，可禁用 RDB 和 AOF（`save ""` 和 `appendonly no`），提升性能但牺牲数据持久性。

3. **网络和连接**
   - **tcp-backlog**:
     - 增大 `tcp-backlog 511`（默认值）到 1024 或更高，适应高并发连接（需调整系统 `somaxconn` 参数）。
     - 示例：`sysctl -w net.core.somaxconn=1024`
   - **maxclients**:
     - 默认 10000，视硬件资源调整（如 `maxclients 20000`），但需确保系统支持足够的文件描述符（`ulimit -n`）。
   - **timeout**:
     - 设置 `timeout 300`（秒），断开空闲客户端，释放连接资源。
   - **tcp-keepalive**:
     - 启用 `tcp-keepalive 60`，检测失效连接，减少资源浪费。

4. **事件循环和线程**
   - **hz**:
     - 默认值 10，控制 Redis 事件循环频率。增加到 `hz 100` 可提升响应速度，但会增加 CPU 使用率。
     - 示例：`hz 50`（折中方案）。
   - **io-threads**（Redis 6.0+）:
     - 启用多线程 I/O 处理：`io-threads 4`（建议 2-4 线程，视 CPU 核心数）。
     - 启用 `io-threads-do-reads yes`，将读操作也交给 I/O 线程，适合高并发读场景。
     - 注意：I/O 线程不处理命令逻辑，仅优化网络 I/O。

5. **其他配置**
   - **protected-mode**:
     - 生产环境确保 `protected-mode yes`，防止未经授权的访问。
   - **bind**:
     - 绑定特定网络接口（如 `bind 127.0.0.1 192.168.1.100`），减少不必要的网络开销。
   - **loglevel**:
     - 设置 `loglevel notice`，减少不必要的日志输出，降低 I/O 负载。

### 二、操作优化
除了配置，操作层面的优化同样重要，以下是实践建议：

1. **数据结构选择**
   - **使用合适的键值类型**：
     - 优先使用简单数据类型（如字符串、哈希）而非复杂类型（如大列表或集合），减少内存和 CPU 开销。
     - 哈希表（Hash）：使用 `HSET`/`HGET` 替代多个键，减少键数量。例如，存储用户数据用 `user:1` 作为哈希，字段为 `name`、`age` 等。
   - **控制键值大小**：
     - 避免存储过大的键值（如大字符串或列表）。将大对象拆分成小对象，限制列表长度（如 `LPUSH` 后用 `LTRIM` 保持长度）。
     - 示例：`LTRIM mylist 0 999` 保持列表最多 1000 项。
   - **使用压缩**：
     - 对大数据（如 JSON）在客户端压缩后再存储，减少内存占用。

2. **命令优化**
   - **批量操作**：
     - 使用 `MSET`/`MGET` 替代多次 `SET`/`GET`，减少网络往返。
     - 示例：`MSET key1 val1 key2 val2`。
   - **Pipeline**:
     - 使用 Pipeline 批量发送命令，减少 RTT（往返时间）。例如，Python 的 `redis-py` 支持 `pipeline()`。
     - 示例：
       ```python
       pipe = redis.pipeline()
       pipe.set('key1', 'val1')
       pipe.set('key2', 'val2')
       pipe.execute()
       ```
   - **避免高复杂度命令**：
     - 尽量少用 `KEYS *`（O(N) 复杂度），改用 `SCAN` 迭代获取键。
     - 对大集合（如 Set、List）避免 `SMEMBERS` 或 `LRANGE 0 -1`，使用 `SSCAN` 或 `LRANGE` 指定范围。
   - **Lua 脚本**：
     - 使用 Lua 脚本合并多条命令，减少网络开销。
     - 示例：
       ```lua
       local value = redis.call('GET', KEYS[1])
       redis.call('SET', KEYS[1], value + ARGV[1])
       return value
       ```

3. **连接管理**
   - **使用连接池**：
     - 客户端（如 `redis-py`、`Jedis`）使用连接池，避免频繁创建/销毁连接。
     - 示例（Python）：
       ```python
       import redis
       pool = redis.ConnectionPool(host='localhost', port=6379)
       r = redis.Redis(connection_pool=pool)
       ```
   - **长连接**：
     - 避免短连接，保持客户端与 Redis 的长连接，减少连接建立开销。

4. **监控与调优**
   - **监控性能指标**：
     - 使用 `INFO` 命令查看关键指标：
       - `used_memory`：内存使用量。
       - `rdb_last_bgsave_time_sec`：RDB 快照耗时。
       - `instantaneous_ops_per_sec`：每秒操作数。
       - `evicted_keys`：淘汰的键数量。
     - 示例：`INFO MEMORY` 或 `INFO STATS`。
   - **慢查询日志**：
     - 启用慢查询日志：`slowlog-log-slower-than 10000`（微秒，10ms），`slowlog-max-len 128`。
     - 查看慢查询：`SLOWLOG GET 10`。
   - **延迟监控**：
     - 使用 `LATENCY DOCTOR` 诊断延迟问题，`LATENCY HISTOGRAM` 查看延迟分布。
   - **Redis Sentinel/Cluster**：
     - 高可用场景使用 Sentinel 或 Cluster，但注意 Cluster 的槽分配和节点均衡，避免热点。

5. **系统级优化**
   - **操作系统配置**：
     - 禁用透明大页（THP）：`echo never > /sys/kernel/mm/transparent_hugepage/enabled`。
     - 调整 `vm.overcommit_memory`：`sysctl -w vm.overcommit_memory=1`，避免内存分配失败。
     - 增加文件描述符：`ulimit -n 65535`。
   - **NUMA 优化**：
     - 绑定 Redis 到特定 CPU 核心，使用 `numactl` 或 `taskset` 减少内存访问延迟。
     - 示例：`numactl --cpunodebind=0 --membind=0 redis-server redis.conf`。
   - **网络优化**：
     - 使用高性能网卡（如 10GbE），减少网络延迟。
     - 调整 TCP 参数：`sysctl -w net.ipv4.tcp_rmem='4096 87380 16777216'`。

### 三、场景特定优化
1. **缓存场景**：
   - 使用 `EXPIRE` 设置键过期时间，结合 `volatile-lru` 淘汰策略。
   - 避免缓存穿透：对空结果设置短 TTL（如 `SETEX key 60 "null"`）。
   - 避免缓存雪崩：为键设置随机 TTL，防止同时失效。

2. **队列场景**：
   - 使用 List 实现队列（`LPUSH`/`RPOP`），但控制列表长度，避免过长。
   - 考虑 Redis Streams（Redis 5.0+）替代 List，支持消费者组和消息确认。

3. **高并发写入**：
   - 分片键名（如 `user:{shard}:id`），分散热点。
   - 使用 Redis Cluster 水平扩展，均衡负载。

### 四、注意事项
- **测试调整效果**：在生产环境调整前，使用工具（如 `redis-benchmark`）测试性能变化。
- **备份与恢复**：定期备份 RDB/AOF 文件，验证恢复流程。
- **版本选择**：使用最新稳定版 Redis（如 7.0+），获得性能改进和新特性。
- **安全**：启用 `requirepass` 设置密码，防止未授权访问。

### 五、工具与资源
- **性能测试**：`redis-benchmark -h localhost -p 6379 -n 100000 -c 50`。
- **监控工具**：Redis Exporter + Prometheus + Grafana。
- **文档参考**：Redis 官方文档（`redis.io`）、`CONFIG` 命令说明。