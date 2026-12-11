import { PageHeader } from '../components/ui'
export function Coming({ title }: { title: string }) {
  return <div className="flex flex-col h-full"><PageHeader title={title} /><div className="p-10 text-center text-slate-500">Màn hình "{title}" đang được xây dựng.</div></div>
}
