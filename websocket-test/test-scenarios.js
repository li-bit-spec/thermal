// WebSocket测试场景配置

// 基础配置
const BASE_CONFIG = {
    WS_URL: 'ws://127.0.0.1:4000/admin/ws/message',  // WebSocket服务地址
    CONNECTION_TIMEOUT_MS: 10000,                    // 连接超时时间
    MOCK_DEVICES: [{                                 // 模拟设备数据
        satelliteId: 1,
        deviceId: 1,
        groupType: 1,
        scale: 2,
        changeInterval: 5,
        dataType: 1
    }]
};

// 测试场景定义
const TEST_SCENARIOS = {
    // 0. 单连接测试 - 用于调试
    singleConnection: {
        name: '单连接测试',
        description: '调试WebSocket连接问题',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 1,      // 只建立1个连接
            TEST_DURATION_SECONDS: 30,      // 30秒
            MESSAGE_INTERVAL_MS: 5000,      // 5秒1条消息
            RAMP_UP_SECONDS: 1,
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 1. 基准测试 - 正常负载
    normalLoad: {
        name: '正常负载测试',
        description: '模拟正常业务负载情况',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 100,
            TEST_DURATION_SECONDS: 300,  // 5分钟
            MESSAGE_INTERVAL_MS: 1000,   // 1秒1条消息
            RAMP_UP_SECONDS: 10,
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 2. 高并发测试
    highConcurrency: {
        name: '高并发测试',
        description: '模拟大量用户同时连接的场景',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 1000,
            TEST_DURATION_SECONDS: 180,   // 3分钟
            MESSAGE_INTERVAL_MS: 1000,
            RAMP_UP_SECONDS: 30,
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 3. 高频消息测试
    highFrequency: {
        name: '高频消息测试',
        description: '模拟频繁消息交互的场景',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 100,
            TEST_DURATION_SECONDS: 180,
            MESSAGE_INTERVAL_MS: 100,    // 0.1秒1条消息
            RAMP_UP_SECONDS: 10,
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 4. 长连接稳定性测试
    longConnection: {
        name: '长连接稳定性测试',
        description: '测试长时间连接的稳定性',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 50,
            TEST_DURATION_SECONDS: 3600,  // 1小时
            MESSAGE_INTERVAL_MS: 5000,    // 5秒1条消息
            RAMP_UP_SECONDS: 10,
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 5. 突发流量测试
    burstTraffic: {
        name: '突发流量测试',
        description: '模拟突发大量消息的场景',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 200,
            TEST_DURATION_SECONDS: 300,
            MESSAGE_INTERVAL_MS: 50,      // 高频消息
            RAMP_UP_SECONDS: 5,
            BURST_INTERVAL_SECONDS: 30,   // 每30秒突发一次
            BURST_DURATION_SECONDS: 5,     // 突发持续5秒
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 6. 连接断开重连测试
    reconnection: {
        name: '断线重连测试',
        description: '测试连接断开后的重连机制',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 50,
            TEST_DURATION_SECONDS: 300,
            MESSAGE_INTERVAL_MS: 1000,
            RAMP_UP_SECONDS: 10,
            DISCONNECT_INTERVAL_SECONDS: 60, // 每60秒断开一次
            RECONNECT_DELAY_MS: 1000,        // 1秒后重连
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    },

    // 7. 大消息测试
    largeMessage: {
        name: '大消息测试',
        description: '测试发送和接收大型消息的性能',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 50,
            TEST_DURATION_SECONDS: 180,
            MESSAGE_INTERVAL_MS: 2000,
            RAMP_UP_SECONDS: 10,
            MESSAGE_SIZE_KB: 100,          // 100KB消息大小
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES.map(device => ({
                    ...device,
                    extraData: 'X'.repeat(100 * 1024)  // 添加额外数据以达到指定大小
                }))
            }
        }
    },

    // 8. 混合负载测试
    mixedLoad: {
        name: '混合负载测试',
        description: '模拟真实环境中的混合负载情况',
        config: {
            ...BASE_CONFIG,
            CONCURRENT_CONNECTIONS: 500,
            TEST_DURATION_SECONDS: 600,    // 10分钟
            MESSAGE_INTERVAL_MS: 1000,
            RAMP_UP_SECONDS: 30,
            VARIABLE_LOAD: true,          // 启用可变负载
            LOAD_VARIATION_INTERVAL: 60,    // 每60秒改变一次负载
            MESSAGE_TEMPLATE: {
                devices: BASE_CONFIG.MOCK_DEVICES
            }
        }
    }
};

module.exports = {
    BASE_CONFIG,
    TEST_SCENARIOS
}; 