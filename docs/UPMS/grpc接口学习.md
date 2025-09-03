# UPMS gRPC接口学习文档

## 1. gRPC接口作用与典型场景

- gRPC是Google开发的高性能、跨语言的远程调用框架，基于HTTP/2协议和Protocol Buffers序列化，本项目通过gRPC接口对外提供海量数据平台服务，主要用于卫星数据的查询、订阅和处理。
- 相比Feign的基于HTTP/1.1的JSON通信，gRPC具有更高的性能和更小的传输开销，特别适合大数据量的传输场景。
- 典型场景：
  - 海量卫星数据查询（参数数据、指令数据、包数据、帧数据）
  - 实时数据订阅（通过RabbitMQ消息队列）
  - 跨系统数据集成（与其他平台或语言的系统对接）
  - 流式数据传输（大批量数据查询和传输）
  - 基础库信息获取（参数表、指令表、包表等）

## 2. 主要包结构与proto定义

### 2.1 项目结构
```
thermal_data_processor_admin/thermal-upms/thermal-upms-api/
├── src/main/java/com/szts/thermal/admin/api/
│   ├── grpc/                                    # gRPC自动生成的Java代码
│   │   ├── MassDataServerGrpc.java             # 主要gRPC服务类
│   │   ├── MassDataServerOuterClass.java       # 消息定义类
│   │   └── MassModels.java                     # 数据模型类
│   ├── proto/                                  # Protocol Buffer定义文件
│   │   ├── MassDataServer.proto                # 主服务协议定义
│   │   └── MassModels.proto                    # 数据模型定义
│   ├── feign/                                  # Feign接口定义
│   ├── dto/                                    # 数据传输对象
│   ├── vo/                                     # 视图对象
│   ├── entity/                                 # 实体类
│   └── enums/                                  # 枚举定义
```

### 2.2 Maven配置（已包含在项目中）
```xml
<!-- thermal-upms-api/pom.xml中已配置gRPC相关依赖 -->
<dependency>
    <groupId>io.grpc</groupId>
    <artifactId>grpc-netty-shaded</artifactId>
    <version>1.69.0</version>
</dependency>
<dependency>
    <groupId>io.grpc</groupId>
    <artifactId>grpc-protobuf</artifactId>
    <version>1.69.0</version>
</dependency>
<dependency>
    <groupId>io.grpc</groupId>
    <artifactId>grpc-stub</artifactId>
    <version>1.69.0</version>
</dependency>
```

## 3. 典型gRPC服务与方法定义

### 3.1 海量数据服务接口Proto定义（MassDataServer.proto）
```proto
syntax = "proto3";
import public "google/protobuf/timestamp.proto";
import public "google/protobuf/empty.proto";
import public "MassModels.proto";

package MassPlatform;

option java_package = "com.measurement.grpc";

service MassDataServer
{
    // 获取海量数据平台中可用的卫星简要信息
    rpc GetAllSatsFromMassServer(google.protobuf.Empty) returns (gSatCollectionReply){}

    // 获取指定卫星的Rabbitmq的Exchange名称及KEY,用于实时数据订阅
    rpc GetMessageQueueInfo(gSatliteThumb) returns (gMsgQueueInfoReply){}

    // 获取指定卫星的Redis配置
    rpc GetRedisInfo(gSatliteThumb) returns (gRedisInfoReply){}

    // 获取指定卫星的基础库参数表
    rpc GetBasicDbPara(gSatliteThumb) returns (gView_Paras){}

    // 获取指定卫星的基础库指令表
    rpc GetBasicDbCmd(gSatliteThumb) returns (gView_Cmds){}

    // 获取指定卫星的基础库包表
    rpc GetBasicDbPkg(gSatliteThumb) returns (gView_Pkgs){}

    // 获取指定卫星的基础库模块关联关系表
    rpc GetBasicDbRelation(gSatliteThumb) returns (gView_Sys_Relates){}

    // 获取指定卫星的基础库指令判据表
    rpc GetBasicDbCmdJudges(gSatliteThumb) returns (gView_Cmdjudges){}

    // 根据查询条件查询参数数据（流式响应）
    rpc QuerygPara(gQueryCondParaReq) returns (stream gParaCollect){}

    // 根据查询条件查询指令数据
    rpc QuerygInst(gQueryCondInstReq) returns (gInstCollect){}

    // 根据查询条件查询包数据（流式响应）
    rpc QuerygPkg(gQueryCondPkgReq) returns (stream gPkgCollect){}

    // 根据查询条件查询帧数据（流式响应）
    rpc QuerygFrame(gQueryCondFrameReq) returns (stream gFrameCollect){}

    // 获取指定卫星的所有判读规则
    rpc GetJudgeInfos(gSatliteThumb) returns (gJudgeInfoCollect){}

    // 根据查询条件查询判读结果（流式响应）
    rpc QuerygJudgeResults(gQueryCondJudgeReusltReq) returns (stream gJudgeResultCollect){}
}
```

### 3.2 主要消息类型（基于MassModels.proto）
实际的消息定义包含了丰富的卫星数据结构，包括：
- `gSatliteThumb`：卫星简要信息
- `gSatCollectionReply`：卫星集合响应
- `gMsgQueueInfoReply`：消息队列信息响应
- `gRedisInfoReply`：Redis配置响应
- `gView_Paras`：参数视图
- `gView_Cmds`：指令视图
- `gParaCollect`：参数数据集合
- `gQueryCondParaReq`：参数查询条件请求

## 4. gRPC服务端实现

### 4.1 服务实现类示例
```java
// thermal-upms-biz/src/main/java/com/szts/thermal/admin/grpc/MassDataServerImpl.java
import io.grpc.stub.StreamObserver;
import com.szts.thermal.admin.api.grpc.MassDataServerGrpc;
import com.szts.thermal.admin.api.grpc.MassDataServerOuterClass.*;

@GrpcService
@Slf4j
public class MassDataServerImpl extends MassDataServerGrpc.MassDataServerImplBase {
    
    @Autowired
    private SatelliteService satelliteService;
    
    @Autowired
    private MessageQueueService messageQueueService;
    
    @Override
    public void getAllSatsFromMassServer(Empty request, StreamObserver<gSatCollectionReply> responseObserver) {
        try {
            log.info("gRPC getAllSatsFromMassServer called");
            
            // 查询所有可用卫星信息
            List<SatelliteInfo> satellites = satelliteService.getAllAvailableSatellites();
            
            gSatCollectionReply.Builder replyBuilder = gSatCollectionReply.newBuilder();
            
            for (SatelliteInfo sat : satellites) {
                gSatliteThumb satThumb = gSatliteThumb.newBuilder()
                    .setSatId(sat.getSatId())
                    .setSatName(sat.getSatName())
                    .setStatus(sat.getStatus())
                    .build();
                replyBuilder.addSatellites(satThumb);
            }
            
            gSatCollectionReply reply = replyBuilder.build();
            responseObserver.onNext(reply);
            responseObserver.onCompleted();
            
        } catch (Exception e) {
            log.error("gRPC getAllSatsFromMassServer error", e);
            responseObserver.onError(e);
        }
    }
    
    @Override
    public void getMessageQueueInfo(gSatliteThumb request, StreamObserver<gMsgQueueInfoReply> responseObserver) {
        try {
            log.info("gRPC getMessageQueueInfo called for satellite: {}", request.getSatName());
            
            // 根据卫星信息获取对应的RabbitMQ配置
            MessageQueueConfig config = messageQueueService.getQueueConfigBySatellite(request.getSatId());
            
            gMsgQueueInfoReply reply = gMsgQueueInfoReply.newBuilder()
                .setExchangeName(config.getExchangeName())
                .setRoutingKey(config.getRoutingKey())
                .setQueueName(config.getQueueName())
                .setHost(config.getHost())
                .setPort(config.getPort())
                .build();
                
            responseObserver.onNext(reply);
            responseObserver.onCompleted();
            
        } catch (Exception e) {
            log.error("gRPC getMessageQueueInfo error", e);
            responseObserver.onError(e);
        }
    }
    
    @Override
    public void querygPara(gQueryCondParaReq request, StreamObserver<gParaCollect> responseObserver) {
        try {
            log.info("gRPC querygPara called with conditions: satelliteId={}, startTime={}, endTime={}", 
                    request.getSatelliteId(), request.getStartTime(), request.getEndTime());
            
            // 流式查询参数数据，分批返回
            satelliteService.queryParameterData(request, new DataCallback<gParaCollect>() {
                @Override
                public void onData(gParaCollect data) {
                    responseObserver.onNext(data);
                }
                
                @Override
                public void onError(Throwable error) {
                    responseObserver.onError(error);
                }
                
                @Override
                public void onCompleted() {
                    responseObserver.onCompleted();
                }
            });
            
        } catch (Exception e) {
            log.error("gRPC querygPara error", e);
            responseObserver.onError(e);
        }
    }
}
```

## 5. gRPC客户端调用

### 5.1 客户端配置
```java
// thermal-common/thermal-common-grpc/src/main/java/com/szts/thermal/common/grpc/MassDataGrpcClient.java
import net.devh.boot.grpc.client.inject.GrpcClient;
import com.szts.thermal.admin.api.grpc.MassDataServerGrpc;

@Component
@Slf4j
public class MassDataGrpcClient {
    
    @GrpcClient("mass-data-server")  // 服务名，对应Nacos注册的服务
    private MassDataServerGrpc.MassDataServerBlockingStub massDataStub;
    
    @GrpcClient("mass-data-server")
    private MassDataServerGrpc.MassDataServerStub massDataAsyncStub;
    
    /**
     * 获取所有可用卫星信息
     */
    public gSatCollectionReply getAllSatellites() {
        try {
            Empty request = Empty.newBuilder().build();
            
            gSatCollectionReply response = massDataStub
                .withDeadlineAfter(10, TimeUnit.SECONDS)
                .getAllSatsFromMassServer(request);
                
            log.info("Retrieved {} satellites", response.getSatellitesCount());
            return response;
            
        } catch (StatusRuntimeException e) {
            log.error("gRPC getAllSatellites error: status={}, description={}", 
                    e.getStatus(), e.getStatus().getDescription());
            throw new RuntimeException("获取卫星信息失败", e);
        }
    }
    
    /**
     * 获取指定卫星的消息队列配置
     */
    public gMsgQueueInfoReply getMessageQueueInfo(String satId, String satName) {
        try {
            gSatliteThumb request = gSatliteThumb.newBuilder()
                .setSatId(satId)
                .setSatName(satName)
                .build();
                
            gMsgQueueInfoReply response = massDataStub
                .withDeadlineAfter(5, TimeUnit.SECONDS)
                .getMessageQueueInfo(request);
                
            return response;
            
        } catch (StatusRuntimeException e) {
            log.error("gRPC getMessageQueueInfo error: {}", e.getMessage());
            throw new RuntimeException("获取消息队列配置失败", e);
        }
    }
    
    /**
     * 流式查询参数数据
     */
    public List<gParaCollect> queryParameterData(String satelliteId, long startTime, long endTime) {
        List<gParaCollect> results = new ArrayList<>();
        CountDownLatch latch = new CountDownLatch(1);
        
        gQueryCondParaReq request = gQueryCondParaReq.newBuilder()
            .setSatelliteId(satelliteId)
            .setStartTime(startTime)
            .setEndTime(endTime)
            .build();
            
        massDataAsyncStub.querygPara(request, new StreamObserver<gParaCollect>() {
            @Override
            public void onNext(gParaCollect paraData) {
                results.add(paraData);
                log.debug("Received parameter data batch with {} records", 
                         paraData.getParametersCount());
            }
            
            @Override
            public void onError(Throwable t) {
                log.error("gRPC queryParameterData error", t);
                latch.countDown();
            }
            
            @Override
            public void onCompleted() {
                log.info("Parameter data query completed, total batches: {}", results.size());
                latch.countDown();
            }
        });
        
        try {
            latch.await(30, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("参数数据查询被中断", e);
        }
        
        return results;
    }
}
```

## 6. Spring Boot配置与集成

### 6.1 服务端配置
```yaml
# thermal-upms-biz/src/main/resources/application.yml
grpc:
  server:
    port: 9090                    # gRPC服务端口
    max-message-size: 16MB        # 大数据传输需要更大的消息限制
    max-header-list-size: 8192    
    keep-alive-time: 30s          
    keep-alive-timeout: 5s        
    permit-keep-alive-without-calls: true
    max-connection-idle: 300s     # 数据查询可能耗时较长
    
spring:
  application:
    name: thermal-upms-biz
  cloud:
    nacos:
      discovery:
        server-addr: localhost:8848
        metadata:
          grpc-port: 9090         
```

### 6.2 客户端配置
```yaml
# 客户端应用的application.yml
grpc:
  client:
    mass-data-server:             # 对应@GrpcClient的名称
      address: discovery:///thermal-upms-biz  
      enable-keep-alive: true
      keep-alive-without-calls: true
      keep-alive-time: 30s
      keep-alive-timeout: 5s
      max-inbound-message-size: 16MB
      negotiationType: plaintext
```

## 7. 服务间调用流程图

```mermaid
graph LR
  A(客户端应用) -->|gRPC调用| B(Nacos服务注册中心)
  B -->|服务发现| C(UPMS gRPC服务:9090)
  C -->|MassDataServer| D(海量数据平台实现)
  D -->|查询卫星数据| E[(时序数据库InfluxDB)]
  D -->|获取基础库信息| F[(MySQL数据库)]
  D -->|Redis配置| G[(Redis缓存)]
  D -->|消息队列配置| H[(RabbitMQ)]
  D -->|Protocol Buffers序列化| I(响应数据)
  I -->|HTTP/2流式传输| A
  
  subgraph "gRPC调用链路"
    J[客户端Stub] --> K[gRPC Channel]
    K --> L[负载均衡器]
    L --> M[服务端Handler]
    M --> N[MassDataServerImpl]
  end
```

## 8. 实战开发与调试技巧（结合本项目）

### 8.1 本地开发环境搭建
```bash
# 1. 启动基础服务
cd thermal_data_processor_admin/docker
docker-compose up -d nacos mysql redis

# 2. 启动UPMS服务
cd thermal_data_processor_admin/thermal-upms/thermal-upms-biz
mvn spring-boot:run

# 3. 检查gRPC服务是否启动
netstat -an | grep 9090
# 应该看到：TCP    0.0.0.0:9090    0.0.0.0:0    LISTENING
```

### 8.2 grpcurl调试工具使用
```bash
# 安装grpcurl（如果还没安装）
go install github.com/fullstorydev/grpcurl/cmd/grpcurl@latest

# 查看可用服务
grpcurl -plaintext localhost:9090 list

# 查看MassDataServer服务的方法
grpcurl -plaintext localhost:9090 list MassPlatform.MassDataServer

# 调用获取所有卫星信息
grpcurl -plaintext -d '{}' \
  localhost:9090 MassPlatform.MassDataServer/GetAllSatsFromMassServer

# 调用获取消息队列信息
grpcurl -plaintext -d '{"satId":"SAT001","satName":"测试卫星"}' \
  localhost:9090 MassPlatform.MassDataServer/GetMessageQueueInfo
```

### 8.3 BloomRPC图形化调试
1. 下载BloomRPC：https://github.com/uw-labs/bloomrpc
2. 导入proto文件：
   - `thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassDataServer.proto`
   - `thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassModels.proto`
3. 连接服务：`localhost:9090`
4. 选择服务：`MassPlatform.MassDataServer`
5. 测试各种方法调用

### 8.4 代码调试技巧
```java
// 在MassDataServerImpl中添加断点调试
@Override
public void getAllSatsFromMassServer(Empty request, StreamObserver<gSatCollectionReply> responseObserver) {
    // 设置断点，查看请求
    log.debug("Request received: {}", request.toString());
    
    // 业务逻辑处理...
    
    // 设置断点，查看响应
    log.debug("Response: satellites count = {}", reply.getSatellitesCount());
}
```

### 8.5 性能测试
```bash
# 使用ghz进行压力测试
go install github.com/bojand/ghz/cmd/ghz@latest

# 压测获取卫星信息接口
ghz --insecure \
  --proto thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassDataServer.proto \
  --call MassPlatform.MassDataServer.GetAllSatsFromMassServer \
  -d '{}' \
  -c 10 -n 100 \
  localhost:9090

# 压测参数数据查询（流式）
ghz --insecure \
  --proto thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassDataServer.proto \
  --call MassPlatform.MassDataServer.QuerygPara \
  -d '{"satelliteId":"SAT001","startTime":1640995200,"endTime":1641081600}' \
  -c 5 -n 50 \
  localhost:9090
```

## 9. 常见问题与排查

| 问题类型 | 现象 | 排查建议 |
|---------|------|----------|
| 服务启动失败 | gRPC端口绑定失败 | 检查端口占用：`netstat -an \| grep 9090`<br/>检查防火墙配置 |
| 连接超时 | DEADLINE_EXCEEDED | 检查网络连通性<br/>调整客户端超时时间<br/>检查服务端负载 |
| 协议不兼容 | UNIMPLEMENTED | 检查proto文件版本一致性<br/>重新编译生成Java代码 |
| 大数据传输失败 | RESOURCE_EXHAUSTED | 增加max-message-size配置<br/>检查内存使用情况 |
| 流式调用中断 | CANCELLED | 检查网络稳定性<br/>增加keep-alive配置 |
| 服务发现失败 | UNAVAILABLE | 检查Nacos连接<br/>确认服务注册成功 |

### 9.1 日志配置增强调试
```yaml
# application.yml中增加gRPC调试日志
logging:
  level:
    io.grpc: DEBUG
    net.devh.boot.grpc: DEBUG
    com.szts.thermal.admin.grpc: DEBUG
    com.measurement.grpc: DEBUG  # 包含gRPC生成的代码
    
# 针对海量数据传输的监控
grpc:
  server:
    metric:
      enabled: true
      counter-for-each-method: true
```

### 9.2 监控集成
```java
// 自定义拦截器实现海量数据传输监控
@Component
public class MassDataMetricsInterceptor implements ServerInterceptor {
    
    @Autowired
    private MeterRegistry meterRegistry;
    
    @Override
    public <ReqT, RespT> ServerCall.Listener<ReqT> interceptCall(
            ServerCall<ReqT, RespT> call,
            Metadata headers,
            ServerCallHandler<ReqT, RespT> next) {
        
        String methodName = call.getMethodDescriptor().getFullMethodName();
        Timer.Sample sample = Timer.start(meterRegistry);
        
        // 特别监控数据查询方法
        boolean isDataQuery = methodName.contains("Query");
        
        return new ForwardingServerCallListener<ReqT>() {
            @Override
            protected ServerCall.Listener<ReqT> delegate() {
                return next.startCall(call, headers);
            }
            
            @Override
            public void onComplete() {
                sample.stop(Timer.builder("grpc.server.calls")
                    .tag("method", methodName)
                    .tag("type", isDataQuery ? "data_query" : "config_query")
                    .tag("status", "success")
                    .register(meterRegistry));
                super.onComplete();
            }
        };
    }
}
```

## 10. 进阶用法

### 10.1 数据压缩与优化
```java
// 针对大数据量传输的优化配置
@Configuration
public class GrpcCompressionConfig {
    
    @Bean
    public NettyChannelBuilder channelBuilder() {
        return NettyChannelBuilder.forTarget("dns:///thermal-upms-service")
            .defaultLoadBalancingPolicy("round_robin")
            .keepAliveTime(30, TimeUnit.SECONDS)
            .keepAliveTimeout(5, TimeUnit.SECONDS)
            .keepAliveWithoutCalls(true)
            .maxInboundMessageSize(32 * 1024 * 1024)  // 32MB for large data
            .compressorRegistry(CompressorRegistry.getDefaultInstance())
            .decompressorRegistry(DecompressorRegistry.getDefaultInstance())
            .usePlaintext();
    }
}
```

### 10.2 流式数据处理优化
```java
// 优化流式数据查询，支持分页和限流
@Override
public void querygPara(gQueryCondParaReq request, StreamObserver<gParaCollect> responseObserver) {
    try {
        // 实现背压控制，避免内存溢出
        final int BATCH_SIZE = 1000;
        final AtomicInteger processedCount = new AtomicInteger(0);
        
        satelliteService.queryParameterDataWithPaging(
            request.getSatelliteId(),
            request.getStartTime(), 
            request.getEndTime(),
            BATCH_SIZE,
            new PagingCallback<List<ParameterData>>() {
                @Override
                public void onPage(List<ParameterData> pageData) {
                    // 将一页数据转换为gRPC消息
                    gParaCollect.Builder collectBuilder = gParaCollect.newBuilder();
                    pageData.forEach(param -> {
                        // 转换数据格式
                        collectBuilder.addParameters(convertToGrpcParam(param));
                    });
                    
                    responseObserver.onNext(collectBuilder.build());
                    processedCount.addAndGet(pageData.size());
                    
                    // 简单的背压控制
                    if (processedCount.get() % 10000 == 0) {
                        try {
                            Thread.sleep(10); // 短暂休眠避免过载
                        } catch (InterruptedException e) {
                            Thread.currentThread().interrupt();
                        }
                    }
                }
                
                @Override
                public void onComplete() {
                    log.info("Parameter query completed, total records: {}", processedCount.get());
                    responseObserver.onCompleted();
                }
                
                @Override
                public void onError(Exception e) {
                    log.error("Parameter query error", e);
                    responseObserver.onError(e);
                }
            }
        );
        
    } catch (Exception e) {
        log.error("gRPC querygPara error", e);
        responseObserver.onError(e);
    }
}
```

### 10.3 集成时序数据库
```java
// 与InfluxDB集成，处理时序数据查询
@Service
public class InfluxDbDataService {
    
    @Autowired
    private InfluxDBClient influxClient;
    
    public void queryTimeSeriesData(String satelliteId, long startTime, long endTime, 
                                   DataCallback<gParaCollect> callback) {
        String flux = String.format(
            "from(bucket: \"satellite_data\")" +
            "  |> range(start: %d, stop: %d)" +
            "  |> filter(fn: (r) => r[\"satellite_id\"] == \"%s\")" +
            "  |> filter(fn: (r) => r[\"_measurement\"] == \"parameters\")",
            startTime, endTime, satelliteId
        );
        
        QueryApi queryApi = influxClient.getQueryApi();
        queryApi.query(flux, (cancellable, record) -> {
            // 处理查询结果，转换为gRPC格式
            gParaCollect data = convertInfluxRecordToGrpc(record);
            callback.onData(data);
        }, (error) -> {
            callback.onError(error);
        }, () -> {
            callback.onCompleted();
        });
    }
}
```

## 11. 与Feign接口对比

| 特性 | gRPC (MassDataServer) | Feign (RemoteUserService) |
|------|------|-------|
| 使用场景 | 海量数据查询、流式传输 | 普通业务接口调用 |
| 传输协议 | HTTP/2 | HTTP/1.1 |
| 序列化 | Protocol Buffers | JSON |
| 性能 | 高（适合大数据量） | 中等（适合轻量级调用） |
| 流式支持 | 支持（QuerygPara等） | 不支持 |
| 跨语言支持 | 强（多语言客户端） | 有限（主要Java） |
| 学习成本 | 高（需要proto定义） | 低（HTTP接口） |
| 调试难度 | 中等（专用工具） | 低（HTTP工具） |

## 12. 参考文档
- [gRPC官方文档](https://grpc.io/docs/)
- [Protocol Buffers文档](https://developers.google.com/protocol-buffers)
- [项目gRPC服务定义] - `thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassDataServer.proto`
- [项目数据模型定义] - `thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/proto/MassModels.proto`
- [gRPC Java生成代码] - `thermal_data_processor_admin/thermal-upms/thermal-upms-api/src/main/java/com/szts/thermal/admin/api/grpc/`

> 文档版本：v1.0  
> 更新时间：2024-06-25  
> 基于项目实际gRPC服务：MassPlatform.MassDataServer