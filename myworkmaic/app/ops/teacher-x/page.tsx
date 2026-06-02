'use client';

import { useCallback, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

// ==================== Types ====================

interface TeacherConfig {
  id: string;
  name: string;
  subject: string;
  apiBaseUrl: string;
  apiKey: string;
  defaultVersion: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

interface TestResult {
  connected: boolean;
  message: string;
  latencyMs?: number;
}

// ==================== Component ====================

export default function TeacherXAdminPage() {
  const [teachers, setTeachers] = useState<TeacherConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    subject: '',
    apiBaseUrl: 'http://localhost:8642/v1',
    apiKey: '',
    defaultVersion: 'published',
  });
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load teachers
  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/teacher-x/teachers');
      const data = await res.json();
      if (data.success && data.data?.teachers) {
        setTeachers(data.data.teachers);
      }
    } catch (err) {
      console.error('Failed to load teachers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  // Test connection
  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/teacher-x/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiBaseUrl: form.apiBaseUrl,
          apiKey: form.apiKey,
        }),
      });
      const data = await res.json();
      setTestResult(data.data || data);
    } catch (err) {
      setTestResult({ connected: false, message: '请求失败: ' + String(err) });
    } finally {
      setTesting(false);
    }
  };

  // Save teacher
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/teacher-x/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setShowForm(false);
        setForm({
          name: '',
          subject: '',
          apiBaseUrl: 'http://localhost:8642/v1',
          apiKey: '',
          defaultVersion: 'published',
        });
        setTestResult(null);
        loadTeachers();
      } else {
        alert('保存失败: ' + (data.error || '未知错误'));
      }
    } catch (err) {
      alert('保存异常: ' + String(err));
    } finally {
      setSaving(false);
    }
  };

  // Delete teacher
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除该教师配置吗？')) return;
    try {
      await fetch(`/api/teacher-x/teachers/${id}`, { method: 'DELETE' });
      loadTeachers();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">教师 API 配置</h1>

      {/* Add button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="mb-6 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          + 新增教师 API 配置
        </button>
      )}

      {/* Form */}
      {showForm && (
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <h2 className="text-lg font-semibold mb-4">新增教师 API</h2>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">教师名称</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                placeholder="如: 张老师"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">学科</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                placeholder="如: 数学"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">API Base URL</label>
              <input
                type="text"
                value={form.apiBaseUrl}
                onChange={(e) => setForm({ ...form, apiBaseUrl: e.target.value })}
                className="w-full px-3 py-2 border rounded font-mono text-sm"
                placeholder="http://localhost:8642/v1"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">API Key</label>
              <input
                type="password"
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                className="w-full px-3 py-2 border rounded font-mono text-sm"
                placeholder="sk-..."
              />
            </div>
          </div>

          {/* Test connection */}
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={handleTestConnection}
              disabled={testing || !form.apiBaseUrl || !form.apiKey}
              className="px-3 py-1.5 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 text-sm"
            >
              {testing ? '测试中...' : '测试连接'}
            </button>
            {testResult && (
              <span
                className={cn(
                  'text-sm',
                  testResult.connected ? 'text-green-600' : 'text-red-600',
                )}
              >
                {testResult.connected ? '✅ ' : '❌ '}
                {testResult.message}
                {testResult.latencyMs != null && ` (${testResult.latencyMs}ms)`}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !form.name || !form.apiKey}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setTestResult(null);
              }}
              className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Teacher list */}
      {loading ? (
        <div className="text-gray-500">加载中...</div>
      ) : teachers.length === 0 ? (
        <div className="text-gray-400 border rounded-lg p-8 text-center">
          暂无教师配置，请点击上方按钮新增
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium">教师名称</th>
                <th className="px-4 py-2 text-left text-sm font-medium">学科</th>
                <th className="px-4 py-2 text-left text-sm font-medium">API 地址</th>
                <th className="px-4 py-2 text-left text-sm font-medium">状态</th>
                <th className="px-4 py-2 text-left text-sm font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{t.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{t.subject || '-'}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{t.apiBaseUrl}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'px-2 py-0.5 text-xs rounded-full',
                        t.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500',
                      )}
                    >
                      {t.status === 'active' ? '启用' : '停用'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
