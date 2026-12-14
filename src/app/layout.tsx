import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Rastreador Cívico Belém', description: 'Registre demandas urbanas em Belém e acompanhe as mudanças de status e o histórico de cada ocorrência.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
