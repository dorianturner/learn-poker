'use client';
import dynamic from 'next/dynamic';
export const SwRegisterLazy = dynamic(() => import('./SwRegister').then((m) => m.SwRegister), { ssr: false });
