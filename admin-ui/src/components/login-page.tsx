import { useState, useEffect } from 'react'
import { KeyRound, Zap } from 'lucide-react'
import { storage } from '@/lib/storage'

interface LoginPageProps {
  onLogin: (apiKey: string) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [apiKey, setApiKey] = useState('')
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    // Ensure dark mode for Samsung One UI aesthetic
    if (!document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.add('dark')
    }
    const savedKey = storage.getApiKey()
    if (savedKey) {
      setApiKey(savedKey)
    }
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (apiKey.trim()) {
      storage.setApiKey(apiKey.trim())
      onLogin(apiKey.trim())
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div
        className="oneui-card w-full max-w-md relative z-10"
        style={{ animation: 'oneui-enter 0.6s ease-out both' }}
      >
        {/* Logo */}
        <div className="text-center space-y-5 mb-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-primary/10 ring-1 ring-primary/20">
            <Zap className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold font-display text-foreground">
              Kiro <span className="text-muted-foreground font-normal">Admin</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              请输入 Admin API Key 以访问管理面板
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none z-10">
              <KeyRound
                className="h-4 w-4 transition-colors duration-200"
                style={{ color: focused ? '#5B9EF4' : 'hsl(var(--muted-foreground))' }}
              />
            </div>
            <input
              type="password"
              placeholder="Admin API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-muted/50 border border-border text-sm font-mono text-foreground placeholder:text-muted-foreground/50 transition-all duration-300 focus:outline-none focus:border-primary/50 focus:bg-muted/30 focus:ring-2 focus:ring-primary/10"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={!apiKey.trim()}
            className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium text-sm transition-all duration-300 hover:bg-primary/90 active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none"
          >
            登录
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 pt-5 border-t border-border/50 text-center">
          <p className="text-xs text-muted-foreground/50">
            需要安全认证
          </p>
        </div>
      </div>
    </div>
  )
}
