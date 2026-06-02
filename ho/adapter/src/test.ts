// ============================================================
// Teacher-X 适配器 - 集成测试脚本
// 运行方式: npx tsx src/test.ts
// ============================================================

import { TeacherXClient } from './client.js';
import { TeacherXConfig } from './types.js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// 加载 .env 文件
dotenv.config({ path: path.resolve(import.meta.dirname, '..', '..', 'docker', 'data', '.env') });

async function main() {
  console.log('='.repeat(60));
  console.log('  Teacher-X API 集成测试');
  console.log('='.repeat(60));
  console.log();

  // 读取配置（优先用环境变量，兜底用默认值）
  const config: TeacherXConfig = {
    teacherId: 'teacher_001',
    name: '测试教师',
    subject: '数学',
    apiBaseUrl: process.env.HERMES_API_URL || 'http://localhost:8642/v1',
    apiKey: process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || process.env.HERMES_API_KEY || '',
    enabled: true,
  };

  const client = new TeacherXClient(config);

  // 测试 1: 连接测试
  console.log('[测试 1/3] 连接测试...');
  const connResult = await client.testConnection();
  if (connResult.success) {
    console.log(`  ✅ ${connResult.message}`);
    console.log(`     延迟: ${connResult.latencyMs}ms`);
  } else {
    console.log(`  ❌ ${connResult.message}`);
    console.log('  请检查:');
    console.log('    1. Hermes Agent 是否已启动 (docker ps)');
    console.log('    2. API 地址是否正确');
    console.log('    3. Docker Desktop 是否运行');
    process.exit(1);
  }
  console.log();

  // 测试 2: 教师课堂对话
  console.log('[测试 2/3] 教师课堂对话...');
  const response = await client.chat({
    sessionId: 'test_session_001',
    mode: 'classroom',
    stream: false,
    context: {
      subject: '数学',
      chapter: '二次函数',
      currentStage: 'example',
      currentScene: {
        id: 'scene_001',
        title: '二次函数图像性质',
        contentSummary: '讲解开口方向、对称轴和顶点',
      },
      languageDirective: '全程使用简体中文教学',
      studentProfile: {
        nickname: '小董',
        level: '高中',
        knownWeakness: ['函数图像', '顶点式'],
      },
    },
    messages: [
      { role: 'user', content: '老师，为什么 a 大于 0 开口向上？' },
    ],
  });

  console.log(`  教师: ${response.message.content}`);
  console.log();
  if (response.actions.length > 0) {
    console.log(`  课堂动作 (${response.actions.length} 个):`);
    for (const action of response.actions) {
      console.log(`    - type: ${action.type}, params:`, action.params);
    }
  }
  console.log(`  延迟: ${response.meta.latencyMs}ms`);
  console.log(`  Token: 输入 ${response.meta.tokenUsage.input} / 输出 ${response.meta.tokenUsage.output}`);
  console.log();

  // 测试 3: 流式对话
  console.log('[测试 3/3] 流式对话...');
  console.log('  教师回复 (流式):');
  let fullText = '';
  for await (const chunk of client.chatStream({
    sessionId: 'test_session_002',
    mode: 'classroom',
    stream: true,
    context: {
      subject: '数学',
      chapter: '二次函数',
      currentStage: 'qa',
    },
    messages: [
      { role: 'user', content: '顶点式怎么转换成一般式？' },
    ],
  })) {
    if (chunk.type === 'text_delta') {
      const delta = (chunk.data as { delta: string }).delta;
      fullText += delta;
      process.stdout.write(delta);
    } else if (chunk.type === 'action') {
      console.log();
      console.log(`  [动作] ${JSON.stringify(chunk.data)}`);
    } else if (chunk.type === 'done') {
      console.log();
      console.log(`  [完成] 总长度 ${fullText.length} 字符`);
    }
  }
  console.log();

  console.log('='.repeat(60));
  console.log('  全部测试完成！');
  console.log('='.repeat(60));
}

main().catch((err) => {
  console.error('测试失败:', err);
  process.exit(1);
});
