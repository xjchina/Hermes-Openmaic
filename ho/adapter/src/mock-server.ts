// ============================================================
// Mock Hermes API 服务器（用于开发和测试）
// 在本地模拟 Hermes Agent API 的行为
// 运行方式: npx tsx src/mock-server.ts
// ============================================================

import * as http from 'http';

const PORT = 8642;

const server = http.createServer((req, res) => {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 路由处理
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const path = url.pathname;

  if (path === '/v1/models' && req.method === 'GET') {
    // 模型列表
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      object: 'list',
      data: [
        { id: 'deepseek-chat', object: 'model', created: Date.now(), owned_by: 'deepseek' },
        { id: 'gpt-4o', object: 'model', created: Date.now(), owned_by: 'openai' },
      ],
    }));
    return;
  }

  if (path === '/v1/chat/completions' && req.method === 'POST') {
    // 收集请求体
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const parsed = JSON.parse(body);
      const userMessage = parsed.messages?.find(m => m.role === 'user')?.content || '';

      // 模拟教师回复
      const mockReply = generateMockReply(userMessage);

      const response = {
        id: `chatcmpl-${Date.now()}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: parsed.model || 'deepseek-chat',
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: mockReply,
          },
          finish_reason: 'stop',
        }],
        usage: {
          prompt_tokens: Math.ceil(JSON.stringify(parsed).length / 4),
          completion_tokens: Math.ceil(mockReply.length / 4),
          total_tokens: 0,
        },
      };

      // 模拟网络延迟（200-800ms）
      const delay = 200 + Math.random() * 600;

      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response, null, 2));
      }, delay);
    });
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

function generateMockReply(userMessage: string): string {
  if (userMessage.includes('开口')) {
    return `这是一个很好的问题！让我用一个比喻来解释。

你可以把二次函数 y=ax²+bx+c 中的 a 想象成一个"托力"。

当 a > 0 时，就像用双手从底部托起一个碗，两边往上翘，所以图像开口向上 📈。
当 a < 0 时，就像把一个碗倒扣过来，所以图像开口向下 📉。

[action:wb_draw_latex:y=ax^2+bx+c]

简单记法：
• a > 0 → 开口向上（像笑脸 😊）
• a < 0 → 开口向下（像哭脸 ☹️）

你记住了吗？`;
  }

  if (userMessage.includes('顶点')) {
    return `顶点式 y=a(x-h)²+k 转换成一般式其实很简单，只需要把括号展开：

y = a(x-h)² + k
  = a(x² - 2hx + h²) + k
  = ax² - 2ahx + ah² + k

所以一般式 y=ax²+bx+c 中：
• a = a（不变）
• b = -2ah
• c = ah² + k

[action:wb_draw_latex:y=a(x-h)^2+k=ax^2-2ahx+ah^2+k]

建议你动手算几个例子，比如把 y=2(x-3)²+1 转化成一般式，试试看？`;
  }

  return `你提了一个很好的问题！让我来回答。

"[action:spotlight:math-formula]"

从教学的角度来看，理解这个概念需要从基础出发。我们可以先回顾一下相关的知识点，然后再深入分析你这个问题的具体答案。

有什么具体的点需要我进一步解释吗？`;
}

server.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`  ✅ Mock Hermes API 服务器运行中`);
  console.log(`  📍 http://localhost:${PORT}`);
  console.log(`  📋 API 端点:`);
  console.log(`      GET  /v1/models`);
  console.log(`      POST /v1/chat/completions`);
  console.log();
  console.log(`  📝 使用方式:`);
  console.log(`      测试适配器时，将 API Base URL 设置为:`);
  console.log(`      http://localhost:${PORT}/v1`);
  console.log();
  console.log(`  按 Ctrl+C 停止服务器`);
  console.log('='.repeat(50));
});
