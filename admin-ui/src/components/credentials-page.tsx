import { RefreshCw, Plus, Key, CheckCircle2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CredentialCard } from '@/components/credential-card'
import { useCredentials } from '@/hooks/use-credentials'

interface CredentialsPageProps {
  onViewBalance: (id: number) => void
  onAddCredential: () => void
}

// Samsung One UI Accent Colors
const ACCENT = {
  default: '#8E8E93',
  success: '#4ECC8F',
  primary: '#5B9EF4',
} as const

// Samsung One UI Stat Pill Component
function StatCard({
  title,
  value,
  icon: Icon,
  variant = 'default',
  delay = 0,
}: {
  title: string
  value: string | number
  icon: React.ElementType
  variant?: 'default' | 'success' | 'primary'
  delay?: number
}) {
  const color = ACCENT[variant]

  return (
    <div className="oneui-pill" style={{ animationDelay: `${delay}ms` }}>
      <div className="p-2.5 rounded-2xl bg-muted/50 flex-shrink-0">
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-muted-foreground tracking-wide uppercase">
          {title}
        </p>
        <p className="text-[28px] font-extrabold leading-none tracking-tight font-display tabular-nums text-foreground mt-1">
          {value}
        </p>
      </div>
      <div
        className="absolute top-5 right-5 w-2 h-2 rounded-full opacity-50"
        style={{ backgroundColor: color }}
      />
    </div>
  )
}

export function CredentialsPage({ onViewBalance, onAddCredential }: CredentialsPageProps) {
  const { data, refetch, isRefetching } = useCredentials()

  const handleRefresh = () => {
    refetch()
    toast.success('已刷新凭据列表')
  }

  return (
    <div className="space-y-8">
      {/* Stats Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="凭据总数"
          value={data?.total || 0}
          icon={Key}
          delay={0}
        />
        <StatCard
          title="可用凭据"
          value={data?.available || 0}
          icon={CheckCircle2}
          variant="success"
          delay={80}
        />
        <StatCard
          title="当前活跃"
          value={data?.currentId ? `#${data.currentId}` : '-'}
          icon={Zap}
          variant="primary"
          delay={160}
        />
      </div>

      {/* Credentials List */}
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold font-display">凭据管理</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              管理 API 凭据和配置
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isRefetching}
              className="oneui-btn-refresh"
            >
              <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
              <span className="text-sm font-medium">刷新</span>
            </button>
            <Button onClick={onAddCredential} size="sm" className="gap-2 rounded-full px-5">
              <Plus className="h-4 w-4" />
              添加凭据
            </Button>
          </div>
        </div>

        {/* Credentials Grid */}
        {data?.credentials.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Key className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium">暂无凭据</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                点击下方按钮添加第一个凭据
              </p>
              <Button onClick={onAddCredential} size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                添加凭据
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data?.credentials.map((credential, index) => (
              <div
                key={credential.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <CredentialCard
                  credential={credential}
                  onViewBalance={onViewBalance}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
