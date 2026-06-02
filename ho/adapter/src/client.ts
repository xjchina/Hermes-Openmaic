// ============================================================
// Hermes API / Teacher-X 客户端
// 封装对 Hermes Agent API 的 HTTP 调用
// ============================================================

import OpenAI from 'openai';
import {
  TeacherChatRequest,
  TeacherChatResponse,
  TeacherXConfig,
  TeacherXError,
  TeacherAction,
  ChatMessage,
} from './types.js';

export class TeacherXClient {
  private openai: OpenAI;
  private config: TeacherXConfig;

  constructor(config: TeacherXConfig) {
    this.config = config;
    this.openai = new OpenAI({
      baseURL: config.apiBaseUrl.replace(/\/+$/, ''),
      apiKey: config.apiKey,
      timeout: 60_000,
      maxRetries: 2,
    });
  }

  /** 获取配置信息 */
  getConfig(): TeacherXConfig {
    return this.config;
  }

  /** 测试 API 连接 */
  async testConnection(): Promise<{
    success: boolean;
    message: string;
    latencyMs?: number;
  }> {
    const startTime = Date.now();
    try {
      const models = await this.openai.models.list();
      const latencyMs = Date.now() - startTime;
      return {
        success: true,
        message: `连接成功！可用模型: ${models.data.map(m => m.id).join(', ')}`,
        latencyMs,
      };
    } catch (error: unknown) {
      const latencyMs = Date.now() - startTime;
      const message = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        message: `连接失败: ${message}`,
        latencyMs,
      };
    }
  }

  /**
   * 教师课堂对话（非流式）
   * 将 OpenMAIC 课堂上下文转换为 Hermes Chat API 调用
   */
  async chat(request: TeacherChatRequest): Promise<TeacherChatResponse> {
    const startTime = Date.now();

    try {
      // 委托给 adapter 构建 system prompt
      const systemMessage = buildTeacherSystemPrompt(this.config, request);

      // 构建 messages
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemMessage },
        ...request.messages.map(m => ({
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        })),
      ];

      // 调用 OpenAI 兼容 API
      const completion = await this.openai.chat.completions.create({
        model: 'deepseek-chat',
        messages,
        temperature: 0.4,
        max_tokens: request.outputContract?.maxTextLength ?? 2000,
      });

      const latencyMs = Date.now() - startTime;
      const content = completion.choices[0]?.message?.content || '';

      return {
        teacherId: this.config.teacherId,
        teacherVersion: request.teacherVersion || 'published',
        message: {
          role: 'teacher',
          content,
        },
        actions: extractActions(content),
        meta: {
          latencyMs,
          tokenUsage: {
            input: completion.usage?.prompt_tokens || 0,
            output: completion.usage?.completion_tokens || 0,
          },
          source: 'teacher-x',
        },
      };
    } catch (error: unknown) {
      const latencyMs = Date.now() - startTime;
      if (error instanceof OpenAI.APIError) {
        throw new TeacherXError(
          `Hermes API 调用失败: ${error.message}`,
          error.status === 401 ? 'API_KEY_MISSING'
            : error.status === 404 ? 'TEACHER_NOT_FOUND'
            : 'INTERNAL_ERROR',
          error.status,
          error
        );
      }
      throw new TeacherXError(
        `连接 Hermes 失败: ${error instanceof Error ? error.message : String(error)}`,
        'CONNECTION_FAILED',
        undefined,
        error
      );
    }
  }

  /**
   * 流式聊天
   * 返回 AsyncGenerator，逐块输出文本和动作
   */
  async *chatStream(
    request: TeacherChatRequest
  ): AsyncGenerator<{
    type: 'text_delta' | 'action' | 'done';
    data: unknown;
  }> {
    const systemMessage = buildTeacherSystemPrompt(this.config, request);

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemMessage },
      ...request.messages.map(m => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
      })),
    ];

    const stream = await this.openai.chat.completions.create({
      model: 'deepseek-chat',
      messages,
      temperature: 0.4,
      max_tokens: request.outputContract?.maxTextLength ?? 2000,
      stream: true,
    });

    let fullContent = '';
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullContent += delta;
        yield { type: 'text_delta' as const, data: { delta } };
      }
    }

    // 提取动作
    const actions = extractActions(fullContent);
    for (const action of actions) {
      yield { type: 'action' as const, data: action };
    }

    yield {
      type: 'done' as const,
      data: {
        teacherVersion: request.teacherVersion || 'published',
        usage: { input: 0, output: fullContent.length },
      },
    };
  }
}

// ============================================================
// Adapter 函数：构建课堂上下文 + 提取课堂动作
// ============================================================

/**
 * 构建 Teacher System Prompt
 * 将 OpenMAIC 课堂上下文注入到 system message 中
 */
export function buildTeacherSystemPrompt(config: TeacherXConfig, request: TeacherChatRequest): string {
  const { context } = request;
  const parts: string[] = [];

  // 1. 角色设定
  parts.push(`你是教师"${config.name}"的 AI 分身。`);
  parts.push('请用你的教学风格和专业知识回答学生问题。');
  parts.push('');

  // 2. 课堂上下文
  if (context.subject) {
    parts.push(`学科: ${context.subject}`);
  }
  if (context.chapter) {
    parts.push(`当前章节: ${context.chapter}`);
  }
  if (context.currentStage) {
    const stageMap: Record<string, string> = {
      opening: '课堂开场',
      lecture: '知识点讲解',
      example: '例题演练',
      qa: '问答互动',
      discussion: '讨论环节',
      summary: '课堂总结',
    };
    parts.push(`课堂阶段: ${stageMap[context.currentStage] || context.currentStage}`);
  }
  if (context.currentScene) {
    parts.push(`当前场景: ${context.currentScene.title}`);
    if (context.currentScene.contentSummary) {
      parts.push(`场景摘要: ${context.currentScene.contentSummary}`);
    }
  }
  if (context.languageDirective) {
    parts.push(context.languageDirective);
  }
  parts.push('');

  // 3. 学生信息
  if (context.studentProfile) {
    const p = context.studentProfile;
    parts.push(`当前学生: ${p.nickname || '未知'}`);
    if (p.level) parts.push(`年级/水平: ${p.level}`);
    if (p.knownWeakness?.length) {
      parts.push(`已知薄弱点: ${p.knownWeakness.join('、')}`);
    }
    parts.push('');
  }

  // 4. 白板状态
  if (context.whiteboardSummary) {
    parts.push(`白板内容: ${context.whiteboardSummary}`);
    parts.push('');
  }

  // 5. 输出约束
  if (request.outputContract) {
    const contract = request.outputContract;
    parts.push('回答要求:');
    if (contract.maxTextLength) {
      parts.push(`- 回复长度不超过 ${contract.maxTextLength} 个字符`);
    }
    parts.push(`- 可以使用的课堂动作: ${contract.allowedActions.join(', ')}`);
    parts.push('');
  }

  return parts.join('\n');
}

/**
 * 从回复文本中提取课堂动作
 * 支持格式: [action:spotlight:elementId] 或 [action:wb_draw_latex:y=ax^2]
 */
export function extractActions(content: string): TeacherAction[] {
  const actions: TeacherAction[] = [];
  const pattern = /\[action:(\w+):([^\]]+)\]/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(content)) !== null) {
    const [_, type, params] = match;
    actions.push({
      type: type as TeacherAction['type'],
      params: { value: params },
    });
  }

  return actions;
}

/**
 * 将 OpenMAIC 白板状态转换为上下文摘要
 */
export function whiteboardToSummary(whiteboardState: {
  elements?: Array<{ type: string; content?: string }>;
  latex?: string[];
}): string {
  const parts: string[] = [];
  if (whiteboardState.elements?.length) {
    const textElements = whiteboardState.elements
      .filter(e => e.type === 'text' && e.content)
      .map(e => e.content);
    if (textElements.length) {
      parts.push(`白板文字: ${textElements.join('; ')}`);
    }
  }
  if (whiteboardState.latex?.length) {
    parts.push(`数学公式: ${whiteboardState.latex.join(', ')}`);
  }
  return parts.join('\n');
}

/**
 * 将诊断 API 响应格式化为教师可读的报告
 */
export function formatDiagnosisReport(diagnosis: {
  weakPoints: string[];
  knowledgeMap: Record<string, { mastery: number; evidence: string[] }>;
}): string {
  const lines: string[] = ['## 诊断报告', ''];
  lines.push('### 薄弱点');
  diagnosis.weakPoints.forEach(w => lines.push(`- ${w}`));
  lines.push('');
  lines.push('### 知识掌握度');
  for (const [topic, info] of Object.entries(diagnosis.knowledgeMap)) {
    const level = info.mastery < 0.3 ? '薄弱' : info.mastery < 0.6 ? '一般' : '良好';
    lines.push(`- ${topic}: ${level} (掌握度 ${Math.round(info.mastery * 100)}%)`);
    info.evidence.forEach(e => lines.push(`  - 依据: ${e}`));
  }
  return lines.join('\n');
}
