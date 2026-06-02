import { NextRequest } from 'next/server';
import { createLogger } from '@/lib/logger';
import { apiSuccess, apiError } from '@/lib/server/api-response';
import { TeacherXClient } from '@/lib/server/teacher-x/client';
import { fromOpenMAICStore, buildTeacherChatRequest } from '@/lib/server/teacher-x/adapter';
import { sanitizeError } from '@/lib/server/teacher-x/errors';

const log = createLogger('Teacher-X Call');

/**
 * POST /api/teacher-x/call
 *
 * 调用教师 AI 分身 API
 * 仅供 OpenMAIC 后端内部调用或管理员测试，不建议直接暴露给普通用户。
 *
 * 请求体:
 * {
 *   apiBaseUrl: string,     // Hermes API 地址
 *   apiKey: string,         // Hermes API Key
 *   teacherId: string,      // 教师 ID
 *   teacherName: string,    // 教师名称
 *   sessionId: string,      // 会话 ID
 *   messages: ChatMessage[] // 对话消息
 *   stream?: boolean        // 是否流式（默认 false）
 *   storeState?: object     // OpenMAIC storeState（可选）
 * }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      apiBaseUrl,
      apiKey,
      teacherId,
      teacherName,
      sessionId,
      messages,
      stream = false,
      storeState,
      userProfile,
    } = body;

    // 参数校验
    if (!apiBaseUrl || !apiKey || !teacherId || !sessionId || !messages?.length) {
      return apiError(
        'MISSING_REQUIRED_FIELD',
        400,
        'apiBaseUrl、apiKey、teacherId、sessionId、messages 为必填项'
      );
    }

    // 创建 Teacher-X 客户端
    const client = new TeacherXClient({
      teacherId,
      name: teacherName || teacherId,
      apiBaseUrl,
      apiKey,
      enabled: true,
    });

    // 构建上下文（支持从 OpenMAIC storeState 转换）
    const context = storeState
      ? fromOpenMAICStore(storeState, userProfile)
      : {
          subject: body.subject || '',
          chapter: body.chapter,
          currentStage: body.currentStage || 'lecture',
          languageDirective: body.languageDirective || '全程使用简体中文教学',
          studentProfile: userProfile,
        } as const;

    // 构建完整请求
    const chatRequest = buildTeacherChatRequest({
      sessionId,
      context: context as any,
      messages,
      stream,
    });

    // 非流式调用
    if (!stream) {
      const response = await client.chat(chatRequest);
      log.info(`Teacher-X 调用成功: teacher=${teacherId}, latency=${response.meta.latencyMs}ms`);

      return apiSuccess({
        teacherId: response.teacherId,
        teacherVersion: response.teacherVersion,
        content: response.message.content,
        actions: response.actions,
        meta: response.meta,
      });
    }

    // 流式调用 - 返回 SSE 流
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of client.chatStream(chatRequest)) {
            const data = JSON.stringify(chunk);
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          const safe = sanitizeError(error);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', data: safe })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    log.error('Teacher-X 调用异常', error);
    const safe = sanitizeError(error);
    return apiError('INTERNAL_ERROR', 500, safe.message);
  }
}
