const WebSocketTestRunner = require('./test-runner');
const { TEST_SCENARIOS } = require('./test-scenarios');

// 获取命令行参数
const scenarioName = process.argv[2];

// 验证场景名称
if (!scenarioName) {
    console.log('请指定测试场景名称。可用场景：');
    Object.keys(TEST_SCENARIOS).forEach(name => {
        console.log(`- ${name}: ${TEST_SCENARIOS[name].description}`);
    });
    process.exit(1);
}

if (!TEST_SCENARIOS[scenarioName]) {
    console.log(`错误：未找到测试场景 "${scenarioName}"`);
    console.log('可用场景：');
    Object.keys(TEST_SCENARIOS).forEach(name => {
        console.log(`- ${name}: ${TEST_SCENARIOS[name].description}`);
    });
    process.exit(1);
}

// 运行测试
console.log(`开始执行测试场景: ${scenarioName}`);
console.log(`描述: ${TEST_SCENARIOS[scenarioName].description}`);

const runner = new WebSocketTestRunner(scenarioName);
runner.runTest().catch(error => {
    console.error('测试执行失败:', error);
    process.exit(1);
}); 