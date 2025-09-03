const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const { TEST_SCENARIOS } = require('./test-scenarios');

class WebSocketTestRunner {
    constructor(scenarioName) {
        this.scenario = TEST_SCENARIOS[scenarioName];
        if (!this.scenario) {
            throw new Error(`未找到测试场景: ${scenarioName}`);
        }
        
        this.config = this.scenario.config;
        this.testData = {
            connections: [],
            connectionTimes: [],
            messagesSent: 0,
            messagesReceived: 0,
            errors: new Map(),
            latencies: [],
            throughputData: {
                send: new Array(this.config.TEST_DURATION_SECONDS).fill(0),
                receive: new Array(this.config.TEST_DURATION_SECONDS).fill(0)
            },
            startTime: null,
            logs: []
        };
    }

    log(message) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] ${message}`;
        console.log(logEntry);
        this.testData.logs.push(logEntry);
    }

    // 生成大型测试消息
    generateLargeMessage() {
        if (!this.config.MESSAGE_SIZE_KB) {
            return this.config.MOCK_DEVICES;
        }
        
        const baseMessage = {
            devices: this.config.MOCK_DEVICES,
            timestamp: Date.now(),
            payload: 'X'.repeat(this.config.MESSAGE_SIZE_KB * 1024)
        };
        return baseMessage;
    }

    // 创建WebSocket连接
    async createConnection(index) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            const ws = new WebSocket(this.config.WS_URL);
            
            const connectionTimeout = setTimeout(() => {
                ws.close();
                this.log(`连接 ${index} 超时`);
                reject(new Error('Connection timeout'));
            }, this.config.CONNECTION_TIMEOUT_MS);

            ws.on('open', () => {
                clearTimeout(connectionTimeout);
                const connectionTime = Date.now() - startTime;
                this.testData.connectionTimes.push(connectionTime);
                this.log(`连接 ${index} 建立成功，耗时 ${connectionTime}ms`);
                
                // 发送订阅消息
                const subscribeMessage = this.config.MESSAGE_TEMPLATE;
                ws.send(JSON.stringify(subscribeMessage));
                this.log(`连接 ${index} 发送订阅消息: ${JSON.stringify(subscribeMessage)}`);
                
                // 设置消息发送间隔
                const interval = setInterval(() => {
                    if (ws.readyState === WebSocket.OPEN) {
                        const message = {
                            ...this.config.MESSAGE_TEMPLATE,
                            timestamp: Date.now()
                        };
                        ws.send(JSON.stringify(message));
                        this.testData.messagesSent++;
                        
                        const secondsSinceStart = Math.floor((Date.now() - this.testData.startTime) / 1000);
                        if (secondsSinceStart < this.config.TEST_DURATION_SECONDS) {
                            this.testData.throughputData.send[secondsSinceStart]++;
                        }
                    }
                }, this.config.MESSAGE_INTERVAL_MS);

                this.testData.connections.push({ ws, interval });
                resolve(ws);
            });

            ws.on('message', (data) => {
                const receiveTime = Date.now();
                this.testData.messagesReceived++;
                
                try {
                    const response = JSON.parse(data);
                    const latency = receiveTime - response.timestamp;
                    if (!isNaN(latency) && latency >= 0) {
                        this.testData.latencies.push(latency);
                        this.log(`消息延迟: ${latency}ms`);
                    }

                    if (response.code !== 200) {
                        const errorKey = `响应错误(${response.code})`;
                        this.testData.errors.set(errorKey, (this.testData.errors.get(errorKey) || 0) + 1);
                        this.log(`收到错误响应: ${errorKey}, 消息: ${response.message}`);
                    }
                    
                    const secondsSinceStart = Math.floor((receiveTime - this.testData.startTime) / 1000);
                    if (secondsSinceStart < this.config.TEST_DURATION_SECONDS) {
                        this.testData.throughputData.receive[secondsSinceStart]++;
                    }
                } catch (e) {
                    const errorKey = `消息解析错误`;
                    this.testData.errors.set(errorKey, (this.testData.errors.get(errorKey) || 0) + 1);
                    this.log(`消息解析错误: ${e.message}`);
                }
            });

            ws.on('error', (error) => {
                const errorKey = `连接错误(${error.message})`;
                this.testData.errors.set(errorKey, (this.testData.errors.get(errorKey) || 0) + 1);
                this.log(`连接 ${index} 发生错误: ${error.message}`);
            });

            ws.on('close', () => {
                this.log(`连接 ${index} 已关闭`);
                if (this.config.RECONNECT_DELAY_MS) {
                    setTimeout(() => {
                        this.log(`连接 ${index} 尝试重连`);
                        this.createConnection(index);
                    }, this.config.RECONNECT_DELAY_MS);
                }
            });
        });
    }

    // 执行突发流量测试
    async executeBurstTest() {
        if (!this.config.BURST_INTERVAL_SECONDS) return;
        
        const burstInterval = setInterval(() => {
            this.log('开始突发流量测试');
            const originalInterval = this.config.MESSAGE_INTERVAL_MS;
            this.config.MESSAGE_INTERVAL_MS = 10; // 突发期间的消息间隔
            
            setTimeout(() => {
                this.config.MESSAGE_INTERVAL_MS = originalInterval;
                this.log('结束突发流量测试');
            }, this.config.BURST_DURATION_SECONDS * 1000);
        }, this.config.BURST_INTERVAL_SECONDS * 1000);

        setTimeout(() => clearInterval(burstInterval), this.config.TEST_DURATION_SECONDS * 1000);
    }

    // 执行断线重连测试
    async executeReconnectionTest() {
        if (!this.config.DISCONNECT_INTERVAL_SECONDS) return;
        
        const disconnectInterval = setInterval(() => {
            const connectionCount = Math.floor(this.testData.connections.length * 0.2); // 断开20%的连接
            this.log(`执行断线测试，断开 ${connectionCount} 个连接`);
            
            for (let i = 0; i < connectionCount; i++) {
                const index = Math.floor(Math.random() * this.testData.connections.length);
                const connection = this.testData.connections[index];
                if (connection && connection.ws.readyState === WebSocket.OPEN) {
                    connection.ws.close();
                }
            }
        }, this.config.DISCONNECT_INTERVAL_SECONDS * 1000);

        setTimeout(() => clearInterval(disconnectInterval), this.config.TEST_DURATION_SECONDS * 1000);
    }

    // 生成测试报告
    async generateReport() {
        const template = fs.readFileSync(path.join(__dirname, 'websocket-report-template.html'), 'utf8');
        
        // 计算基础指标
        const timestamp = new Date().toLocaleString();
        const successConnections = this.testData.connections.length;
        const failedConnections = this.config.CONCURRENT_CONNECTIONS - successConnections;
        const connectionSuccessRate = ((successConnections / this.config.CONCURRENT_CONNECTIONS) * 100).toFixed(2);
        const avgConnectionTime = (this.testData.connectionTimes.reduce((a, b) => a + b, 0) / this.testData.connectionTimes.length).toFixed(2);
        
        // 计算消息统计
        const messageLossRate = ((1 - this.testData.messagesReceived / this.testData.messagesSent) * 100).toFixed(2);
        const avgMessageSize = this.config.MESSAGE_SIZE_KB ? this.config.MESSAGE_SIZE_KB * 1024 : 256;
        
        // 计算性能指标
        const sendTps = (this.testData.messagesSent / this.config.TEST_DURATION_SECONDS).toFixed(2);
        const receiveTps = (this.testData.messagesReceived / this.config.TEST_DURATION_SECONDS).toFixed(2);
        const maxLatency = this.testData.latencies.length > 0 ? Math.max(...this.testData.latencies) : 0;
        const avgLatency = this.testData.latencies.length > 0 
            ? (this.testData.latencies.reduce((a, b) => a + b, 0) / this.testData.latencies.length).toFixed(2)
            : 0;

        // 生成错误统计表格行
        let errorTableRows = '';
        this.testData.errors.forEach((count, type) => {
            const percentage = ((count / this.testData.messagesSent) * 100).toFixed(2);
            errorTableRows += `
                <tr>
                    <td>${type}</td>
                    <td>${count}</td>
                    <td>${percentage}%</td>
                </tr>`;
        });

        // 生成延迟分布数据
        const latencyBuckets = {};
        this.testData.latencies.forEach(latency => {
            const bucket = Math.floor(latency / 10) * 10;
            latencyBuckets[bucket] = (latencyBuckets[bucket] || 0) + 1;
        });

        // 生成连接时间分布数据
        const connectionTimeBuckets = {};
        this.testData.connectionTimes.forEach(time => {
            const bucket = Math.floor(time / 10) * 10;
            connectionTimeBuckets[bucket] = (connectionTimeBuckets[bucket] || 0) + 1;
        });

        // 生成日志HTML
        const logEntriesHtml = this.testData.logs
            .map(log => `<div class="log-entry">${log}</div>`)
            .join('\n');

        // 替换模板变量
        let report = template
            .replace('{{timestamp}}', timestamp)
            .replace('{{wsUrl}}', this.config.WS_URL)
            .replace('{{targetConnections}}', this.config.CONCURRENT_CONNECTIONS)
            .replace('{{duration}}', this.config.TEST_DURATION_SECONDS)
            .replace('{{messageInterval}}', this.config.MESSAGE_INTERVAL_MS)
            .replace('{{successConnections}}', successConnections)
            .replace('{{failedConnections}}', failedConnections)
            .replace('{{connectionSuccessRate}}', connectionSuccessRate)
            .replace('{{avgConnectionTime}}', avgConnectionTime)
            .replace('{{totalMessagesSent}}', this.testData.messagesSent)
            .replace('{{totalMessagesReceived}}', this.testData.messagesReceived)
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
            .replace('{{throughputTimeLabels}}', JSON.stringify([...Array(this.config.TEST_DURATION_SECONDS)].map((_, i) => `${i}s`)))
            .replace('{{sendThroughputData}}', JSON.stringify(this.testData.throughputData.send))
            .replace('{{receiveThroughputData}}', JSON.stringify(this.testData.throughputData.receive))
            .replace('{{latencyLabels}}', JSON.stringify(Object.keys(latencyBuckets).sort((a,b) => a-b).map(k => `${k}-${parseInt(k)+10}ms`)))
            .replace('{{latencyData}}', JSON.stringify(Object.keys(latencyBuckets).sort((a,b) => a-b).map(k => latencyBuckets[k])));

        const reportFileName = `websocket-test-report-${this.scenario.name}-${new Date().toISOString().replace(/[:.]/g, '-')}.html`;
        fs.writeFileSync(path.join(__dirname, reportFileName), report);
        this.log(`测试报告已生成: ${reportFileName}`);
    }

    // 执行测试
    async runTest() {
        this.log(`开始执行 ${this.scenario.name} 测试场景`);
        this.log(`描述: ${this.scenario.description}`);
        this.testData.startTime = Date.now();
        
        // 分批创建连接
        const batchSize = Math.ceil(this.config.CONCURRENT_CONNECTIONS / (this.config.RAMP_UP_SECONDS / 0.1));
        for (let i = 0; i < this.config.CONCURRENT_CONNECTIONS; i += batchSize) {
            const batch = Array(Math.min(batchSize, this.config.CONCURRENT_CONNECTIONS - i))
                .fill()
                .map((_, index) => this.createConnection(i + index));
            await Promise.all(batch).catch(console.error);
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.log(`已建立 ${this.testData.connections.length} 个连接`);

        // 执行特定场景的测试
        if (this.scenario.name === '突发流量测试') {
            await this.executeBurstTest();
        } else if (this.scenario.name === '断线重连测试') {
            await this.executeReconnectionTest();
        }

        // 运行测试持续时间
        await new Promise(resolve => setTimeout(resolve, this.config.TEST_DURATION_SECONDS * 1000));

        // 关闭所有连接
        this.testData.connections.forEach(({ ws, interval }) => {
            clearInterval(interval);
            ws.close();
        });

        // 生成报告
        await this.generateReport();
        this.log('测试完成');
        process.exit(0);
    }
}

// 导出测试运行器
module.exports = WebSocketTestRunner; 