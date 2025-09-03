const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

// 配置参数
const CONFIG = {
    // WebSocket服务地址
    WS_URL: 'ws://localhost:4000/admin/ws/message',
    // 并发连接数
    CONCURRENT_CONNECTIONS: 100, 
    // 测试持续时间
    TEST_DURATION_SECONDS: 60,  
    // 消息发送间隔
    MESSAGE_INTERVAL_MS: 1000,  
    // 连接超时时间
    CONNECTION_TIMEOUT_MS: 10000,   
    // 连接建立时间
    RAMP_UP_SECONDS: 10 
};

// 测试数据
const TEST_DATA = {
    connections: [],
    connectionTimes: [],
    messagesSent: 0,
    messagesReceived: 0,
    errors: new Map(),
    latencies: [],
    throughputData: {
        send: new Array(CONFIG.TEST_DURATION_SECONDS).fill(0),
        receive: new Array(CONFIG.TEST_DURATION_SECONDS).fill(0)
    },
    startTime: null,
    logs: []  // 添加日志数组
};

// 模拟设备数据
const MOCK_DEVICES = [
    {
        "satelliteId": 1,
        "deviceId": 1,
        "groupType": 1,
        "scale": 2,
        "changeInterval": 5
    },
    {
        "satelliteId": 1,
        "deviceId": 2,
        "groupType": 1,
        "scale": 2,
        "changeInterval": 5
    }
];

// 添加日志记录函数
function log(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    TEST_DATA.logs.push(logEntry);
}

// 创建WebSocket连接
function createConnection(index) {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        const ws = new WebSocket(CONFIG.WS_URL);
        
        const connectionTimeout = setTimeout(() => {
            ws.close();
            log(`连接 ${index} 超时`);
            reject(new Error('Connection timeout'));
        }, CONFIG.CONNECTION_TIMEOUT_MS);

        ws.on('open', () => {
            clearTimeout(connectionTimeout);
            const connectionTime = Date.now() - startTime;
            TEST_DATA.connectionTimes.push(connectionTime);
            log(`连接 ${index} 建立成功，耗时 ${connectionTime}ms`);
            
            // 发送订阅消息
            const subscribeMessage = {
                devices: MOCK_DEVICES
            };
            ws.send(JSON.stringify(subscribeMessage));
            log(`连接 ${index} 发送订阅消息`);
            
            // 设置定时发送消息
            const interval = setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    const message = {
                        devices: MOCK_DEVICES,
                        timestamp: Date.now()
                    };
                    ws.send(JSON.stringify(message));
                    TEST_DATA.messagesSent++;
                    // 记录发送吞吐量
                    const secondsSinceStart = Math.floor((Date.now() - TEST_DATA.startTime) / 1000);
                    if (secondsSinceStart < CONFIG.TEST_DURATION_SECONDS) {
                        TEST_DATA.throughputData.send[secondsSinceStart]++;
                    }
                }
            }, CONFIG.MESSAGE_INTERVAL_MS);

            TEST_DATA.connections.push({ ws, interval });
            resolve(ws);
        });

        ws.on('message', (data) => {
            const receiveTime = Date.now();
            TEST_DATA.messagesReceived++;
            
            try {
                const response = JSON.parse(data);
                // 计算消息延迟
                const latency = receiveTime - response.timestamp;
                if (!isNaN(latency) && latency >= 0) {
                    TEST_DATA.latencies.push(latency);
                    log(`消息延迟: ${latency}ms`);
                }

                if (response.code !== 200) {
                    const errorKey = `响应错误(${response.code})`;
                    TEST_DATA.errors.set(errorKey, (TEST_DATA.errors.get(errorKey) || 0) + 1);
                    log(`收到错误响应: ${errorKey}, 消息: ${response.message}`);
                }
                
                // 记录接收吞吐量
                const secondsSinceStart = Math.floor((receiveTime - TEST_DATA.startTime) / 1000);
                if (secondsSinceStart < CONFIG.TEST_DURATION_SECONDS) {
                    TEST_DATA.throughputData.receive[secondsSinceStart]++;
                }
            } catch (e) {
                const errorKey = `消息解析错误`;
                TEST_DATA.errors.set(errorKey, (TEST_DATA.errors.get(errorKey) || 0) + 1);
                log(`消息解析错误: ${e.message}`);
            }
        });

        ws.on('error', (error) => {
            const errorKey = `连接错误(${error.message})`;
            TEST_DATA.errors.set(errorKey, (TEST_DATA.errors.get(errorKey) || 0) + 1);
            log(`连接 ${index} 发生错误: ${error.message}`);
        });

        ws.on('close', () => {
            log(`连接 ${index} 已关闭`);
        });
    });
}

// 生成测试报告
async function generateReport() {
    const template = fs.readFileSync(path.join(__dirname, 'websocket-report-template.html'), 'utf8');
    
    // 计算基础指标
    const timestamp = new Date().toLocaleString();
    const successConnections = TEST_DATA.connections.length;
    const failedConnections = CONFIG.CONCURRENT_CONNECTIONS - successConnections;
    const connectionSuccessRate = ((successConnections / CONFIG.CONCURRENT_CONNECTIONS) * 100).toFixed(2);
    const avgConnectionTime = (TEST_DATA.connectionTimes.reduce((a, b) => a + b, 0) / TEST_DATA.connectionTimes.length).toFixed(2);
    
    // 计算消息统计
    const messageLossRate = ((1 - TEST_DATA.messagesReceived / TEST_DATA.messagesSent) * 100).toFixed(2);
    const avgMessageSize = 256; // 假设平均消息大小为256字节
    
    // 计算性能指标
    const sendTps = (TEST_DATA.messagesSent / CONFIG.TEST_DURATION_SECONDS).toFixed(2);
    const receiveTps = (TEST_DATA.messagesReceived / CONFIG.TEST_DURATION_SECONDS).toFixed(2);
    const maxLatency = TEST_DATA.latencies.length > 0 ? Math.max(...TEST_DATA.latencies) : 0;
    const avgLatency = TEST_DATA.latencies.length > 0 
        ? (TEST_DATA.latencies.reduce((a, b) => a + b, 0) / TEST_DATA.latencies.length).toFixed(2)
        : 0;

    // 生成错误统计表格行
    let errorTableRows = '';
    TEST_DATA.errors.forEach((count, type) => {
        const percentage = ((count / TEST_DATA.messagesSent) * 100).toFixed(2);
        errorTableRows += `
            <tr>
                <td>${type}</td>
                <td>${count}</td>
                <td>${percentage}%</td>
            </tr>`;
    });

    // 生成延迟分布数据
    const latencyBuckets = {};
    TEST_DATA.latencies.forEach(latency => {
        const bucket = Math.floor(latency / 10) * 10;
        latencyBuckets[bucket] = (latencyBuckets[bucket] || 0) + 1;
    });

    // 生成连接时间分布数据
    const connectionTimeBuckets = {};
    TEST_DATA.connectionTimes.forEach(time => {
        const bucket = Math.floor(time / 10) * 10;
        connectionTimeBuckets[bucket] = (connectionTimeBuckets[bucket] || 0) + 1;
    });

    // 生成日志HTML
    const logEntriesHtml = TEST_DATA.logs
        .map(log => `<div class="log-entry">${log}</div>`)
        .join('\n');

    // 替换模板变量
    let report = template
        .replace('{{timestamp}}', timestamp)
        .replace('{{wsUrl}}', CONFIG.WS_URL)
        .replace('{{targetConnections}}', CONFIG.CONCURRENT_CONNECTIONS)
        .replace('{{duration}}', CONFIG.TEST_DURATION_SECONDS)
        .replace('{{messageInterval}}', CONFIG.MESSAGE_INTERVAL_MS)
        .replace('{{successConnections}}', successConnections)
        .replace('{{failedConnections}}', failedConnections)
        .replace('{{connectionSuccessRate}}', connectionSuccessRate)
        .replace('{{avgConnectionTime}}', avgConnectionTime)
        .replace('{{totalMessagesSent}}', TEST_DATA.messagesSent)
        .replace('{{totalMessagesReceived}}', TEST_DATA.messagesReceived)
        .replace('{{messageLossRate}}', messageLossRate)
        .replace('{{avgMessageSize}}', avgMessageSize)
        .replace('{{sendTps}}', sendTps)
        .replace('{{receiveTps}}', receiveTps)
        .replace('{{maxLatency}}', maxLatency)
        .replace('{{avgLatency}}', avgLatency)
        .replace('{{errorTableRows}}', errorTableRows)
        .replace('{{logEntries}}', logEntriesHtml)
        .replace('{{connectionTimeLabels}}', JSON.stringify(Object.keys(connectionTimeBuckets).sort((a,b) => a-b).map(k => `${k}-${parseInt(k)+10}ms`)))
        .replace('{{connectionTimeData}}', JSON.stringify(Object.keys(connectionTimeBuckets).sort((a,b) => a-b).map(k => connectionTimeBuckets[k])))
        .replace('{{throughputTimeLabels}}', JSON.stringify([...Array(CONFIG.TEST_DURATION_SECONDS)].map((_, i) => `${i}s`)))
        .replace('{{sendThroughputData}}', JSON.stringify(TEST_DATA.throughputData.send))
        .replace('{{receiveThroughputData}}', JSON.stringify(TEST_DATA.throughputData.receive))
        .replace('{{latencyLabels}}', JSON.stringify(Object.keys(latencyBuckets).sort((a,b) => a-b).map(k => `${k}-${parseInt(k)+10}ms`)))
        .replace('{{latencyData}}', JSON.stringify(Object.keys(latencyBuckets).sort((a,b) => a-b).map(k => latencyBuckets[k])));

    const reportFileName = `websocket-test-report-${new Date().toISOString().replace(/[:.]/g, '-')}.html`;
    fs.writeFileSync(path.join(__dirname, reportFileName), report);
    console.log(`测试报告已生成: ${reportFileName}`);
}

// 主测试函数
async function runTest() {
    console.log('开始WebSocket压力测试...');
    TEST_DATA.startTime = Date.now();
    
    // 分批创建连接
    const batchSize = Math.ceil(CONFIG.CONCURRENT_CONNECTIONS / (CONFIG.RAMP_UP_SECONDS / 0.1));
    for (let i = 0; i < CONFIG.CONCURRENT_CONNECTIONS; i += batchSize) {
        const batch = Array(Math.min(batchSize, CONFIG.CONCURRENT_CONNECTIONS - i))
            .fill()
            .map((_, index) => createConnection(i + index));
        await Promise.all(batch).catch(console.error);
        await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`已建立 ${TEST_DATA.connections.length} 个连接`);

    // 运行测试持续时间
    await new Promise(resolve => setTimeout(resolve, CONFIG.TEST_DURATION_SECONDS * 1000));

    // 关闭所有连接
    TEST_DATA.connections.forEach(({ ws, interval }) => {
        clearInterval(interval);
        ws.close();
    });

    // 生成报告
    await generateReport();
    console.log('测试完成');
    process.exit(0);
}

// 运行测试
runTest().catch(console.error); 