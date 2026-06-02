// ============================================================
// Teacher-X 适配器入口
// 导出所有公共 API
// ============================================================

export { TeacherXClient } from './client.js';
export {
  TeacherXError,
  type TeacherXConfig,
  type AgentConfig,
  type AgentProvider,
  type TeacherChatRequest,
  type TeacherChatResponse,
  type TeacherContext,
  type TeacherAction,
  type ChatMessage,
  type DiagnoseRequest,
  type DiagnoseResult,
} from './types.js';
export { getErrorMessage, parseError, sanitizeError } from './errors.js';

// ============================================================
// 使用示例
// ============================================================
//
// import { TeacherXClient } from 'ho-adapter';
//
// const client = new TeacherXClient({
//   teacherId: 'teacher_001',
//   name: '张老师',
//   subject: '数学',
//   apiBaseUrl: 'http://localhost:8642/v1',
//   apiKey: 'sk-your-api-key',
//   enabled: true,
// });
//
// // 测试连接
// const result = await client.testConnection();
// console.log(result.message);
//
// // 教师对话
// const response = await client.chat({
//   sessionId: 'classroom_123',
//   mode: 'classroom',
//   stream: false,
//   context: {
//     subject: '数学',
//     chapter: '二次函数',
//     currentStage: 'example',
//   },
//   messages: [
//     { role: 'user', content: '为什么 a 大于 0 开口向上？' }
//   ],
// });
// console.log(response.message.content);
