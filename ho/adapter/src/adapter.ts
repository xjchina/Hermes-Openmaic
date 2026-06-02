// ============================================================
// Teacher-X 课堂上下文适配器
// 将 OpenMAIC 课堂数据转换为 Hermes API 调用格式
// ============================================================

import {
  TeacherChatRequest,
  TeacherContext,
  TeacherAction,
  ChatMessage,
} from './types.js';

export { buildTeacherSystemPrompt, extractActions, whiteboardToSummary, formatDiagnosisReport } from './client.js';

// ============================================================
// 上下文转换器
// 将 OpenMAIC 的 storeState 转换为 Teacher-X 请求上下文
// ============================================================

export interface OpenMAICStoreState {
  stage?: {
    subject?: string;
    chapter?: string;
    languageDirective?: string;
    currentStage?: string;
  };
  scenes?: Array<{
    id: string;
    title: string;
    contentSummary?: string;
  }>;
  currentSceneId?: string;
  whiteboardLedger?: {
    elements?: Array<{ type: string; content?: string }>;
    latex?: string[];
  };
}

export interface OpenMAICUserProfile {
  nickname?: string;
  level?: string;
  knownWeakness?: string[];
}

/**
 * 将 OpenMAIC storeState 转换为 Teacher-X 上下文
 */
export function fromOpenMAICStore(
  storeState: OpenMAICStoreState,
  userProfile?: OpenMAICUserProfile
): TeacherContext {
  const currentScene = storeState.currentSceneId && storeState.scenes
    ? storeState.scenes.find(s => s.id === storeState.currentSceneId)
    : undefined;

  return {
    subject: storeState.stage?.subject || '',
    chapter: storeState.stage?.chapter,
    currentStage: mapStage(storeState.stage?.currentStage),
    currentScene: currentScene ? {
      id: currentScene.id,
      title: currentScene.title,
      contentSummary: currentScene.contentSummary,
    } : undefined,
    languageDirective: storeState.stage?.languageDirective,
    studentProfile: userProfile ? {
      nickname: userProfile.nickname || '学生',
      level: userProfile.level,
      knownWeakness: userProfile.knownWeakness,
    } : undefined,
    whiteboardSummary: storeState.whiteboardLedger
      ? summarizeWhiteboard(storeState.whiteboardLedger)
      : undefined,
  };
}

/**
 * 构造完整的 Teacher Chat Request
 */
export function buildTeacherChatRequest(params: {
  sessionId: string;
  context: TeacherContext;
  messages: ChatMessage[];
  teacherVersion?: string;
  studentId?: string;
  stream?: boolean;
  allowedActions?: string[];
}): TeacherChatRequest {
  return {
    sessionId: params.sessionId,
    studentId: params.studentId,
    mode: 'classroom',
    stream: params.stream ?? false,
    teacherVersion: params.teacherVersion,
    context: params.context,
    messages: params.messages,
    outputContract: {
      format: 'structured_array',
      allowedActions: params.allowedActions ?? ['spotlight', 'laser', 'wb_draw_text', 'wb_draw_latex'],
      maxTextLength: 180,
    },
  };
}

// ============================================================
// 内部工具函数
// ============================================================

/** 映射阶段名称 */
function mapStage(stage?: string): TeacherContext['currentStage'] {
  const stageMap: Record<string, TeacherContext['currentStage']> = {
    '开场': 'opening',
    '讲解': 'lecture',
    '例题': 'example',
    '提问': 'qa',
    '讨论': 'discussion',
    '总结': 'summary',
    'opening': 'opening',
    'lecture': 'lecture',
    'example': 'example',
    'qa': 'qa',
    'discussion': 'discussion',
    'summary': 'summary',
  };
  return stage ? (stageMap[stage] || 'lecture') : 'lecture';
}

/** 白板摘要 */
function summarizeWhiteboard(ledger: {
  elements?: Array<{ type: string; content?: string }>;
  latex?: string[];
}): string {
  const parts: string[] = [];
  if (ledger.elements?.length) {
    const textItems = ledger.elements
      .filter(e => e.type === 'text' && e.content)
      .map(e => e.content);
    if (textItems.length) {
      parts.push(`文字: ${textItems.join(' | ')}`);
    }
  }
  if (ledger.latex?.length) {
    parts.push(`公式: ${ledger.latex.join(', ')}`);
  }
  return parts.join('; ');
}
