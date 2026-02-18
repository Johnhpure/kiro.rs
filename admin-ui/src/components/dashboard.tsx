import { useState } from 'react'
import { LogOut, Moon, Sun, Zap, Key, BarChart3, ScrollText } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { storage } from '@/lib/storage'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CredentialsPage } from '@/components/credentials-page'
import { LogsPage } from '@/components/logs-page'
import { StatsPage } from '@/components/stats-page'
import { BalanceDialog } from '@/components/balance-dialog'
import { AddCredentialDialog } from '@/components/add-credential-dialog'
import { useCredentials } from '@/hooks/use-credentials'

interface DashboardProps {
  onLogout: () => void
}

export function Dashboard({ onLogout }: DashboardProps) {
  const [selectedCredentialId, setSelectedCredentialId] = useState<number | null>(null)
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      // Default to dark mode for Samsung One UI 8.0 aesthetic
      if (!document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.add('dark')
      }
      return true
    }
    return true
  })

  const queryClient = useQueryClient()
  const { isLoading, error, refetch } = useCredentials()

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
    document.documentElement.classList.toggle('dark')
  }

  const handleViewBalance = (id: number) => {
    setSelectedCredentialId(id)
    setBalanceDialogOpen(true)
  }

  const handleLogout = () => {
    storage.removeApiKey()
    queryClient.clear()
    onLogout()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-muted rounded-full" />
            <div className="absolute top-0 left-0 w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-muted-foreground text-sm">加载中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <span className="text-destructive text-xl">!</span>
            </div>
            <div>
              <h3 className="font-semibold text-lg">加载失败</h3>
              <p className="text-muted-foreground text-sm mt-1">{(error as Error).message}</p>
            </div>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => refetch()} variant="default">
                重试
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                重新登录
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-7xl flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <span className="font-bold text-lg font-display">Kiro</span>
              <span className="text-muted-foreground text-sm ml-1.5 font-light">Admin</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              className="rounded-xl"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="rounded-xl text-muted-foreground hover:text-foreground"
              aria-label="Logout"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="credentials" className="space-y-8">
          {/* Tab Navigation */}
          <div className="flex items-center justify-between">
            <TabsList className="grid w-full max-w-lg grid-cols-3 h-12">
              <TabsTrigger value="credentials" className="gap-2 data-[state=active]:glow-sm">
                <Key className="h-4 w-4" />
                <span className="hidden sm:inline">凭据管理</span>
              </TabsTrigger>
              <TabsTrigger value="logs" className="gap-2 data-[state=active]:glow-sm">
                <ScrollText className="h-4 w-4" />
                <span className="hidden sm:inline">API 日志</span>
              </TabsTrigger>
              <TabsTrigger value="stats" className="gap-2 data-[state=active]:glow-sm">
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">统计看板</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab Content */}
          <TabsContent value="credentials">
            <CredentialsPage
              onViewBalance={handleViewBalance}
              onAddCredential={() => setAddDialogOpen(true)}
            />
          </TabsContent>

          <TabsContent value="logs">
            <LogsPage />
          </TabsContent>

          <TabsContent value="stats">
            <StatsPage />
          </TabsContent>
        </Tabs>
      </main>

      {/* Dialogs */}
      <BalanceDialog
        credentialId={selectedCredentialId}
        open={balanceDialogOpen}
        onOpenChange={setBalanceDialogOpen}
      />

      <AddCredentialDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
      />
    </div>
  )
}
