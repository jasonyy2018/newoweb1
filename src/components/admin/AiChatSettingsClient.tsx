'use client';

import React, { useCallback, useMemo, useState, useTransition } from 'react';
import {
    Activity,
    AlertTriangle,
    Bot,
    CheckCircle2,
    Eye,
    EyeOff,
    Globe,
    KeyRound,
    Link2,
    Loader2,
    MessageSquare,
    Save,
    Send,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import {
    saveAiChatSettingsAction,
    testAiChatConnectionAction,
} from '@/app/actions/ai-chat';
import type { AiChatAdminConfig } from '@/lib/ai-chat/config';
import type { MaxKbTestResult } from '@/lib/ai-chat/maxkb';
import { MetricCard, PageHeader, Toast, type ToastState } from '@/components/admin/AdminUI';

const INPUT_CLASS =
    'h-11 w-full rounded-xl border border-[#DDD6CA] bg-white px-3 text-sm text-[#1C1917] outline-none transition placeholder:text-[#A39B8E] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15 disabled:cursor-not-allowed disabled:bg-[#F5F2EC] disabled:text-[#8B8378]';
const LABEL_CLASS = 'mb-1.5 block text-xs font-bold text-[#57534E]';
const HINT_CLASS = 'mt-1.5 text-[11px] leading-relaxed text-[#9A9286]';

function hostLabel(baseUrl: string): string {
    try {
        return new URL(baseUrl).host;
    } catch {
        return baseUrl || '未配置';
    }
}

export default function AiChatSettingsClient({ initialConfig }: { initialConfig: AiChatAdminConfig }) {
    const [form, setForm] = useState({
        enabled: initialConfig.enabled,
        mode: initialConfig.mode,
        baseUrl: initialConfig.baseUrl,
        embedToken: initialConfig.embedToken,
        appId: initialConfig.appId,
        title: initialConfig.title,
        subtitle: initialConfig.subtitle,
        welcomeMessage: initialConfig.welcomeMessage,
    });
    const [apiKey, setApiKey] = useState('');
    const [hasApiKey, setHasApiKey] = useState(initialConfig.hasApiKey);
    const [clearApiKey, setClearApiKey] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [source, setSource] = useState(initialConfig.source);
    const [dbAvailable, setDbAvailable] = useState(initialConfig.dbAvailable);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [testResult, setTestResult] = useState<MaxKbTestResult | null>(null);
    const [testError, setTestError] = useState<string | null>(null);
    const [testedAt, setTestedAt] = useState<Date | null>(null);
    const [toast, setToast] = useState<ToastState>(null);
    const [, startTransition] = useTransition();
    const closeToast = useCallback(() => setToast(null), []);

    function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
        setForm((prev) => ({ ...prev, [key]: value }));
        setSaveError(null);
    }

    const modeDescription =
        form.mode === 'embed'
            ? '使用 MaxKB 官方分享页内嵌，零改造保留知识库全部能力'
            : '通过 MaxKB 应用 API 驱动 WSAI 原生对话窗口';

    const metrics = useMemo(() => {
        const latest = testResult;
        return {
            statusValue: form.enabled ? '已启用' : '已停用',
            statusTone: form.enabled ? ('emerald' as const) : ('slate' as const),
            modeValue: form.mode === 'embed' ? '内嵌窗口' : '原生对话',
            modeTone: 'orange' as const,
            hostValue: hostLabel(form.baseUrl),
            latestValue: !latest ? '未测试' : latest.ok ? '已连通' : '连接失败',
            latestTone: !latest ? ('slate' as const) : latest.ok ? ('emerald' as const) : ('amber' as const),
        };
    }, [form.enabled, form.mode, form.baseUrl, testResult]);

    function handleSave() {
        if (saving) return;
        setSaving(true);
        setSaveError(null);
        startTransition(async () => {
            try {
                const res = await saveAiChatSettingsAction({
                    ...form,
                    apiKey,
                    clearApiKey,
                });
                if (res.success && res.data) {
                    setForm({
                        enabled: res.data.enabled,
                        mode: res.data.mode,
                        baseUrl: res.data.baseUrl,
                        embedToken: res.data.embedToken,
                        appId: res.data.appId,
                        title: res.data.title,
                        subtitle: res.data.subtitle,
                        welcomeMessage: res.data.welcomeMessage,
                    });
                    setHasApiKey(res.data.hasApiKey);
                    setApiKey('');
                    setClearApiKey(false);
                    setSource(res.data.source);
                    setDbAvailable(res.data.dbAvailable);
                    setToast({ tone: 'success', message: 'AI 客服配置已保存并同步到前台' });
                } else {
                    setSaveError(res.error || '保存失败，请稍后重试');
                    setToast({ tone: 'error', message: res.error || '保存失败' });
                }
            } catch {
                setSaveError('保存失败，请稍后重试');
                setToast({ tone: 'error', message: '保存失败，请稍后重试' });
            } finally {
                setSaving(false);
            }
        });
    }

    async function handleTest() {
        if (testing) return;
        setTesting(true);
        setTestResult(null);
        setTestError(null);
        try {
            const res = await testAiChatConnectionAction({
                mode: form.mode,
                baseUrl: form.baseUrl,
                embedToken: form.embedToken,
                appId: form.appId,
                apiKey: clearApiKey ? '' : apiKey,
                clearApiKey,
            });
            if (res.success && res.data) {
                setTestResult(res.data);
                setTestedAt(new Date());
                if (!res.data.ok) setToast({ tone: 'error', message: res.data.message });
            } else {
                setTestError(res.error || '连接测试失败');
            }
        } catch {
            setTestError('连接测试失败，请稍后重试');
        } finally {
            setTesting(false);
        }
    }

    const endpointExample =
        form.mode === 'embed'
            ? `${form.baseUrl || 'http://maxkb.example.com:8082'}/chat/${form.embedToken || '{token}'}?mode=embed`
            : `${form.baseUrl || 'http://maxkb.example.com:8082'}/api/application/${form.appId || '{appId}'}/chat/completions`;

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="客户触达"
                title="AI 客服"
                description="接入 MaxKB 知识库问答应用，统一管理前台智能客服的开关、服务地址、接入方式与展示文案；保存后无需重新部署，前台重新打开客服或切回页面标签时自动同步。"
                actions={
                    <>
                        <span
                            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                                source === 'database'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-700'
                            }`}
                        >
                            <ShieldCheck size={14} />
                            {source === 'database' ? '已保存配置' : '环境变量默认'}
                        </span>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:opacity-60"
                        >
                            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                            {saving ? '保存中...' : '保存并发布'}
                        </button>
                    </>
                }
            />

            {!dbAvailable && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <span>
                        数据库暂时不可用，当前页面展示的是环境变量中的默认配置，保存可能失败。请确认数据库服务与
                        <code className="mx-1 rounded bg-amber-100 px-1 py-0.5 font-mono">ai_chat_settings</code>
                        数据表已初始化。
                    </span>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    label="前台客服状态"
                    value={metrics.statusValue}
                    tone={metrics.statusTone}
                    icon={<Bot size={17} />}
                    hint={form.enabled ? '官网所有前台页面展示悬浮入口' : '前台入口已隐藏，配置仍会保留'}
                />
                <MetricCard
                    label="接入方式"
                    value={metrics.modeValue}
                    tone={metrics.modeTone}
                    icon={form.mode === 'embed' ? <MessageSquare size={17} /> : <Sparkles size={17} />}
                    hint={modeDescription}
                />
                <MetricCard
                    label="MaxKB 服务"
                    value={<span className="break-all text-lg">{metrics.hostValue}</span>}
                    tone="blue"
                    icon={<Globe size={17} />}
                    hint={form.baseUrl ? '服务地址可随时在下方修改' : '尚未配置服务地址'}
                />
                <MetricCard
                    label="最近连接测试"
                    value={metrics.latestValue}
                    tone={metrics.latestTone}
                    icon={<Activity size={17} />}
                    hint={
                        testResult
                            ? `${testResult.latencyMs}ms · ${testResult.message}`
                            : '点击右侧「测试连接」验证配置'
                    }
                />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                {/* Left: configuration */}
                <div className="space-y-5">
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold text-[#1C1917]">接入配置</h2>
                                <p className="mt-0.5 text-xs text-[#8B8378]">
                                    所有 API Key 仅保存在服务端，不会下发到浏览器。
                                </p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={form.enabled}
                                onClick={() => update('enabled', !form.enabled)}
                                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                                    form.enabled
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                        : 'border-[#DDD6CA] bg-[#FAF8F4] text-[#7A7368]'
                                }`}
                            >
                                <span
                                    className={`relative h-4 w-7 rounded-full transition ${form.enabled ? 'bg-emerald-500' : 'bg-[#CFC8BC]'}`}
                                >
                                    <span
                                        className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                                            form.enabled ? 'left-3.5' : 'left-0.5'
                                        }`}
                                    />
                                </span>
                                {form.enabled ? '前台已启用' : '前台已停用'}
                            </button>
                        </div>

                        <div className="mt-6">
                            <div className={LABEL_CLASS}>接入方式</div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {[
                                    {
                                        value: 'embed' as const,
                                        title: 'MaxKB 内嵌窗口',
                                        desc: '直接嵌入 MaxKB 对外分享页面，保留官方对话界面、知识库与工作流。',
                                        icon: MessageSquare,
                                    },
                                    {
                                        value: 'api' as const,
                                        title: 'API 原生对话',
                                        desc: '通过 MaxKB 应用 API（OpenAI 兼容）驱动 WSAI 自绘聊天窗口，风格统一且可定制。',
                                        icon: Sparkles,
                                    },
                                ].map((option) => {
                                    const Icon = option.icon;
                                    const active = form.mode === option.value;
                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            onClick={() => update('mode', option.value)}
                                            className={`rounded-2xl border p-4 text-left transition ${
                                                active
                                                    ? 'border-[#FF7A00] bg-[#FFF8F1] shadow-[0_10px_26px_-20px_rgba(255,122,0,0.9)]'
                                                    : 'border-[#E8E2D8] bg-white hover:border-[#FFB166] hover:bg-[#FAF8F4]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                                        active
                                                            ? 'bg-[#FF7A00] text-white'
                                                            : 'bg-[#F1EDE5] text-[#6F685E]'
                                                    }`}
                                                >
                                                    <Icon size={15} />
                                                </span>
                                                <span className="flex-1 text-sm font-bold text-[#1C1917]">
                                                    {option.title}
                                                </span>
                                                <span
                                                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                                        active
                                                            ? 'border-[#FF7A00] bg-[#FF7A00]'
                                                            : 'border-[#CFC8BC]'
                                                    }`}
                                                >
                                                    {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-xs leading-relaxed text-[#7A7368]">
                                                {option.desc}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-6 space-y-4">
                            <div>
                                <label htmlFor="maxkb-base-url" className={LABEL_CLASS}>
                                    MaxKB 服务地址
                                </label>
                                <div className="relative">
                                    <Globe
                                        size={15}
                                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0968A]"
                                    />
                                    <input
                                        id="maxkb-base-url"
                                        type="url"
                                        value={form.baseUrl}
                                        onChange={(e) => update('baseUrl', e.target.value)}
                                        placeholder="http://192.168.100.11:8082"
                                        className={`${INPUT_CLASS} pl-9 font-mono text-[13px]`}
                                        autoComplete="off"
                                        spellCheck={false}
                                    />
                                </div>
                                <p className={HINT_CLASS}>
                                    填写 MaxKB 服务的根地址，需保证本服务容器可访问；末尾无需加斜杠。
                                </p>
                            </div>

                            {form.mode === 'embed' ? (
                                <div>
                                    <label htmlFor="maxkb-embed-token" className={LABEL_CLASS}>
                                        分享访问 Token
                                    </label>
                                    <div className="relative">
                                        <Link2
                                            size={15}
                                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0968A]"
                                        />
                                        <input
                                            id="maxkb-embed-token"
                                            type="text"
                                            value={form.embedToken}
                                            onChange={(e) => update('embedToken', e.target.value)}
                                            placeholder="MaxKB 分享链接 /chat/{token} 中的 token"
                                            className={`${INPUT_CLASS} pl-9 font-mono text-[13px]`}
                                            autoComplete="off"
                                            spellCheck={false}
                                        />
                                    </div>
                                    <p className={HINT_CLASS}>
                                        在 MaxKB 应用 → 对外分享中复制访问链接，取
                                        <code className="mx-1 rounded bg-[#F1EDE5] px-1 py-0.5 font-mono">/chat/</code>
                                        后面的部分。前台以同源 <code className="font-mono">/chat</code> 代理加载。
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div>
                                        <label htmlFor="maxkb-app-id" className={LABEL_CLASS}>
                                            Application ID
                                        </label>
                                        <input
                                            id="maxkb-app-id"
                                            type="text"
                                            value={form.appId}
                                            onChange={(e) => update('appId', e.target.value)}
                                            placeholder="应用 UUID"
                                            className={`${INPUT_CLASS} font-mono text-[13px]`}
                                            autoComplete="off"
                                            spellCheck={false}
                                        />
                                        <p className={HINT_CLASS}>
                                            在 MaxKB 应用详情或 API 文档中查看。
                                        </p>
                                    </div>
                                    <div>
                                        <label htmlFor="maxkb-api-key" className={LABEL_CLASS}>
                                            应用 API Key
                                        </label>
                                        <div className="relative">
                                            <KeyRound
                                                size={15}
                                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0968A]"
                                            />
                                            <input
                                                id="maxkb-api-key"
                                                type={showKey ? 'text' : 'password'}
                                                value={apiKey}
                                                onChange={(e) => {
                                                    setApiKey(e.target.value);
                                                    setClearApiKey(false);
                                                }}
                                                placeholder={
                                                    hasApiKey ? '已保存 API Key，留空保持不变' : 'application-xxxxxxxx'
                                                }
                                                className={`${INPUT_CLASS} pl-9 pr-10 font-mono text-[13px]`}
                                                autoComplete="new-password"
                                                spellCheck={false}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowKey((v) => !v)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0968A] transition hover:text-[#57534E]"
                                                aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                                            >
                                                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                                            </button>
                                        </div>
                                        <div className="mt-1.5 flex items-center justify-between gap-2">
                                            <p className={`${HINT_CLASS} mt-0`}>
                                                通常以 <code className="font-mono">application-</code> 开头。
                                            </p>
                                            {hasApiKey && (
                                                <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-red-600">
                                                    <input
                                                        type="checkbox"
                                                        checked={clearApiKey}
                                                        onChange={(e) => {
                                                            setClearApiKey(e.target.checked);
                                                            if (e.target.checked) setApiKey('');
                                                        }}
                                                        className="h-3.5 w-3.5 rounded border-[#DDD6CA]"
                                                    />
                                                    清除已保存密钥
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="my-6 border-t border-[#F0ECE4]" />

                        <div>
                            <h3 className="text-sm font-bold text-[#1C1917]">前台展示文案</h3>
                            <p className="mt-0.5 text-xs text-[#8B8378]">
                                控制悬浮入口、对话窗口标题和欢迎提示的内容。
                            </p>
                            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label htmlFor="ai-chat-title" className={LABEL_CLASS}>
                                        客服标题
                                    </label>
                                    <input
                                        id="ai-chat-title"
                                        type="text"
                                        value={form.title}
                                        onChange={(e) => update('title', e.target.value)}
                                        placeholder="葳澄简小助理"
                                        maxLength={60}
                                        className={INPUT_CLASS}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="ai-chat-subtitle" className={LABEL_CLASS}>
                                        副标题
                                    </label>
                                    <input
                                        id="ai-chat-subtitle"
                                        type="text"
                                        value={form.subtitle}
                                        onChange={(e) => update('subtitle', e.target.value)}
                                        placeholder="WSAI 企业级智能问答"
                                        maxLength={120}
                                        className={INPUT_CLASS}
                                    />
                                </div>
                            </div>
                            <div className="mt-4">
                                <div className="mb-1.5 flex items-center justify-between">
                                    <label htmlFor="ai-chat-welcome" className={`${LABEL_CLASS} mb-0`}>
                                        欢迎语 / 引导气泡
                                    </label>
                                    <span className="text-[11px] tabular-nums text-[#A0968A]">
                                        {form.welcomeMessage.length} / 300
                                    </span>
                                </div>
                                <textarea
                                    id="ai-chat-welcome"
                                    rows={3}
                                    value={form.welcomeMessage}
                                    onChange={(e) => update('welcomeMessage', e.target.value)}
                                    maxLength={300}
                                    placeholder="您好！我是您的专属 AI 客服..."
                                    className="w-full rounded-xl border border-[#DDD6CA] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#1C1917] outline-none transition placeholder:text-[#A39B8E] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15"
                                />
                                <p className={HINT_CLASS}>
                                    内嵌模式下作为悬浮入口的引导气泡；API 原生模式下显示在对话窗口空状态。
                                </p>
                            </div>
                        </div>

                        {saveError && (
                            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                                {saveError}
                            </div>
                        )}

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE4] pt-5">
                            <span className="text-[11px] text-[#9A9286]">
                                保存后无需重新部署；已打开的前台页面会在重新打开客服或切回标签页时自动同步最新配置。
                            </span>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving}
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF7A00] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,122,0,0.9)] transition hover:bg-[#E86F00] disabled:opacity-60"
                            >
                                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                                {saving ? '保存中...' : '保存并发布'}
                            </button>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <h2 className="text-sm font-bold text-[#1C1917]">接口与代理说明</h2>
                        <div className="mt-3 space-y-3 text-xs leading-relaxed text-[#6F685E]">
                            <div className="rounded-xl border border-[#F0ECE4] bg-[#FAF8F4] p-3">
                                <div className="font-bold text-[#3F3A34]">浏览器 → WSAI 同源代理</div>
                                <code className="mt-1.5 block break-all font-mono text-[11px] text-[#8B8378]">
                                    {form.mode === 'embed'
                                        ? `/chat/${form.embedToken || '{token}'}?mode=embed`
                                        : 'POST /api/chat  (messages: [{ role, content }])'}
                                </code>
                            </div>
                            <div className="rounded-xl border border-[#F0ECE4] bg-[#FAF8F4] p-3">
                                <div className="font-bold text-[#3F3A34]">WSAI 服务端 → MaxKB</div>
                                <code className="mt-1.5 block break-all font-mono text-[11px] text-[#8B8378]">
                                    {endpointExample}
                                </code>
                            </div>
                            <p className="text-[#8B8378]">
                                公开配置接口为 <code className="font-mono">GET /api/chat/config</code>，只返回前台展示所需的开关、模式、标题和欢迎语；API Key
                                仅在服务端请求 MaxKB 时使用。
                            </p>
                        </div>
                    </section>
                </div>

                {/* Right column */}
                <div className="space-y-5">
                    {/* Connection test */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold text-[#1C1917]">连接测试</h2>
                                <p className="mt-0.5 text-xs text-[#8B8378]">
                                    使用当前表单内容探测 MaxKB，不会自动保存。
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleTest}
                                disabled={testing}
                                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#DDD6CA] bg-white px-3 text-xs font-bold text-[#3F3A34] transition hover:border-[#FF7A00]/40 hover:text-[#E56D00] disabled:opacity-60"
                            >
                                {testing ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : (
                                    <Activity size={14} />
                                )}
                                {testing ? '测试中...' : '测试连接'}
                            </button>
                        </div>

                        {testResult && (
                            <div
                                className={`mt-4 rounded-xl border p-3.5 text-xs leading-relaxed ${
                                    testResult.ok
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                        : 'border-red-200 bg-red-50 text-red-700'
                                }`}
                            >
                                <div className="flex items-center gap-1.5 font-bold">
                                    {testResult.ok ? (
                                        <CheckCircle2 size={14} />
                                    ) : (
                                        <AlertTriangle size={14} />
                                    )}
                                    {testResult.ok ? '连接成功' : '连接失败'}
                                    <span className="ml-auto font-medium tabular-nums opacity-70">
                                        {testResult.latencyMs}ms
                                    </span>
                                </div>
                                <p className="mt-1.5">{testResult.message}</p>
                            </div>
                        )}

                        {testError && (
                            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                                {testError}
                            </div>
                        )}

                        {!testResult && !testError && (
                            <div className="mt-4 rounded-xl border border-dashed border-[#E8E2D8] bg-[#FAF8F4] px-3.5 py-4 text-center text-xs text-[#9A9286]">
                                {form.mode === 'embed'
                                    ? '将探测 MaxKB 分享页面 /chat/{token} 是否可访问'
                                    : '将向 MaxKB 应用 API 发送 ping 测试请求'}
                            </div>
                        )}

                        {testedAt && (
                            <p className="mt-2 text-[11px] tabular-nums text-[#A0968A]">
                                测试时间：{testedAt.toLocaleTimeString('zh-CN', { hour12: false })}
                            </p>
                        )}
                    </section>

                    {/* Widget preview */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold text-[#1C1917]">前台效果预览</h2>
                            <span className="rounded-full bg-[#FFF1E3] px-2 py-0.5 text-[10px] font-bold text-[#E56D00]">
                                {form.mode === 'embed' ? '内嵌窗口' : '原生对话'}
                            </span>
                        </div>
                        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E8E2D8] shadow-[0_16px_40px_-28px_rgba(28,25,23,0.5)]">
                            <div className="flex items-center gap-2.5 bg-[#151412] px-3.5 py-3 text-white">
                                <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF7A00] to-[#FFB166]">
                                    <Bot size={16} />
                                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#151412]" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-xs font-bold">
                                        {form.title || '未设置标题'}
                                    </div>
                                    <div className="truncate text-[10px] text-white/45">
                                        {form.subtitle || '未设置副标题'}
                                    </div>
                                </div>
                                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                    在线
                                </span>
                            </div>
                            <div className="space-y-2.5 bg-[#FAF8F4] p-3.5">
                                <div className="flex items-start gap-2">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FFF1E3] text-[#E56D00]">
                                        <Bot size={12} />
                                    </span>
                                    <div className="rounded-2xl rounded-tl-md border border-[#EFEAE1] bg-white px-3 py-2 text-[11px] leading-relaxed text-[#57534E]">
                                        {form.welcomeMessage || '您好！请问有什么可以帮您？'}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D8] bg-white px-3 py-2 text-[11px] text-[#A0968A]">
                                    <span className="flex-1 truncate">
                                        {form.mode === 'api' ? '输入您的问题...' : '由 MaxKB 分享页面提供对话'}
                                    </span>
                                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF7A00] text-white">
                                        <Send size={11} />
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Setup guide */}
                    <section className="rounded-2xl border border-[#E8E2D8] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                        <h2 className="text-sm font-bold text-[#1C1917]">接入步骤</h2>
                        <ol className="mt-3 space-y-3">
                            {[
                                ['在 MaxKB 准备应用', '创建并发布知识库问答应用，确认应用可正常对话。'],
                                [
                                    '获取接入凭据',
                                    '内嵌模式复制对外分享链接中的 token；API 模式在应用 API 中创建 API Key 并记录 Application ID。',
                                ],
                                ['填写并测试连接', '填写服务地址与凭据，先点「测试连接」，通过后保存并发布。'],
                            ].map(([title, desc], index) => (
                                <li key={title} className="flex gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F1EDE5] text-[11px] font-bold text-[#57534E]">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-[#3F3A34]">{title}</div>
                                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#8B8378]">
                                            {desc}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            </div>

            <Toast toast={toast} onClose={closeToast} />
        </div>
    );
}
