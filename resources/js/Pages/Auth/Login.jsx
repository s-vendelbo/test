import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import { ShieldCheck, Gamepad2, ArrowRight } from 'lucide-react';

export default function Login() {
    const { flash = {} } = usePage().props;

    return (
        <>
            <Head title="Sign In" />

            <div className="min-h-screen bg-[#080d12] text-white flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-md">
                    <div className="text-center mb-10">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-5">
                            <ShieldCheck size={30} className="text-emerald-400" />
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight">
                            SkinBuddy <span className="text-emerald-400">Pro</span>
                        </h1>

                        <p className="text-slate-400 mt-2">
                            Your CS2 Inventory. Your Investments. Your Edge.
                        </p>
                    </div>

                    <div className="bg-[#101820] border border-white/10 rounded-2xl p-8 shadow-2xl">
                        <h2 className="text-2xl font-semibold mb-2">
                            Welcome to SkinBuddy
                        </h2>

                        <p className="text-slate-400 text-sm mb-8">
                            Sign in securely using your Steam account.
                        </p>

                        {flash.error && (
                            <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                                {flash.error}
                            </div>
                        )}

                        <a
                            href="/auth/steam/redirect"
                            className="w-full flex items-center justify-center gap-3 bg-[#171a21] hover:bg-[#222832] border border-white/10 text-white font-semibold rounded-xl py-4 transition"
                        >
                            <Gamepad2 size={22} />
                            Continue with Steam
                            <ArrowRight size={18} />
                        </a>

                        <div className="mt-7 text-center text-xs text-slate-500 leading-relaxed">
                            Your Steam account is your SkinBuddy identity.
                            <br />
                            No email address or password required.
                        </div>
                    </div>

                    <p className="text-center text-xs text-slate-600 mt-8">
                        Secure access to your CS2 portfolio.
                    </p>
                </div>
            </div>
        </>
    );
}
