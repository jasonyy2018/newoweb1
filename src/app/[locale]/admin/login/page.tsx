'use client';

import { useState } from 'react';
import { adminLogin } from '@/app/actions/auth';
import { useRouter } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import { Lock, User, Loader2 } from 'lucide-react';

export default function AdminLoginPage() {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const locale = useLocale();

    async function handleSubmit(formData: FormData) {
        setLoading(true);
        setError('');
        const result = await adminLogin(formData, locale);
        if (result.success) {
            router.push('/admin');
        } else {
            setError(result.error && result.error.startsWith('Too many') ? result.error : '用户名或密码错误');
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F2EC] p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#E8E2D8] bg-white p-8 shadow-[0_24px_60px_-36px_rgba(28,25,23,0.45)]">
                <div className="text-center mb-10">
                    <div className="w-14 h-14 bg-[#151412] rounded-2xl flex items-center justify-center text-[#FF7A00] mx-auto mb-5">
                        <Lock size={26} />
                    </div>
                    <h1 className="text-2xl font-black tracking-tight text-[#1C1917]">WSAI 管理后台</h1>
                    <p className="mt-1.5 text-sm text-[#8B8378]">请输入管理员凭据以继续</p>
                </div>

                <form action={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-[#57534E] mb-2">用户名</label>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                name="username"
                                type="text"
                                required
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                placeholder="admin"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-[#57534E] mb-2">密码</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                name="password"
                                type="password"
                                required
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 border border-red-100 p-3 rounded-xl text-center font-medium">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 bg-[#FF7A00] text-white rounded-xl font-bold hover:bg-[#E86F00] transition-all shadow-[0_12px_26px_-14px_rgba(255,122,0,0.95)] flex items-center justify-center disabled:opacity-60"
                    >
                        {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : '登录'}
                    </button>
                </form>
            </div>
        </div>
    );
}
