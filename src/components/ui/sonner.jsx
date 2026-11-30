import { Toaster as Sonner } from 'sonner'

const Toaster = (props) => (
  <Sonner
    theme="light"
    position="top-right"
    toastOptions={{
      classNames: {
        toast: 'bg-white border border-slate-300 text-slate-900 rounded-xl shadow-lg',
        title: 'font-semibold text-slate-900',
        description: 'text-slate-600',
        actionButton: 'bg-emerald-700 text-white rounded-md',
        cancelButton: 'bg-slate-100 text-slate-700 rounded-md',
      },
    }}
    {...props}
  />
)

export { Toaster }
